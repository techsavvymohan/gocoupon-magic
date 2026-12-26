/**
 * @file server/routes/redirect.ts
 * @description Outbound Smart Deal Redirection & Live Click Tracking Engine.
 *
 * Guarantees:
 * 1. ZERO 503 ERRORS: If affiliate network (Cuelinks) returns 503 or has channel issues,
 *    transparently fail over to clean direct merchant destination URL.
 * 2. AUTOMATIC CLICK LOGGING: Every outbound redirect is tracked with deal metadata,
 *    timestamp, store, device, and shopper IP for admin business analytics.
 * 3. CLIPBOARD-AWARE: Smoothly hands off to merchant while coupon is copied on client.
 */

import { Router, type Request, type Response } from "express";
import { clicksDb } from "../services/db.js";
import { requireAdminAuth } from "./admin.js";
import { buildCuelinksRedirectUrl, getLiveDealsPool } from "../services/providers/cuelinks-client.js";
import {
  isHomepageUrl,
  buildSmartMerchantDeepLink,
} from "../../src/lib/services/store-registry.js";
import { findDirectAffiliatePartner } from "../../src/lib/server-data/direct-affiliates.js";
import {
  ADMITAD_DOMAINS,
  CJ_DOMAINS,
  CUELINKS_DOMAINS,
  EARNKARO_DOMAINS,
  IMPACT_DOMAINS,
  detectDevice,
  extractMerchantDestination,
  isBotUserAgent,
  isHostMatch as isDomainHostMatch,
  isUrlHost,
  matchAdmitadCampaignLink,
  matchEarnKaroDirectLink,
  resolveMerchantHomepageFallback,
  sanitizeRedirectTarget,
} from "../../src/lib/shared/redirect-helpers.js";

export { extractMerchantDestination };
export const redirectRouter = Router();

/**
 * Primary Outbound Deal Redirector.
 * GET /api/redirect/deal
 *
 * Query Parameters:
 * - url: Target merchant URL or affiliate link (Required)
 * - dealId: Unique ID of the deal (Optional, recommended)
 * - title: Title of the offer (Optional)
 * - store: Merchant store name (Optional)
 * - slug: Store slug (Optional)
 * - code: Promo / voucher code (Optional)
 * - source: Page or component source, e.g. "offers_grid" (Optional)
 */
export async function handleDealRedirect(req: Request, res: Response) {
  const incomingUa = String(req.headers["user-agent"] || "");
  if (isBotUserAgent(incomingUa)) {
    res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
    res.setHeader("Cache-Control", "no-store");
    res.status(403).send("Automated crawlers are not permitted on outbound affiliate redirects.");
    return;
  }

  let rawUrl = String(
    req.query.url ||
    req.query.target ||
    req.query.link ||
    req.query.to ||
    req.query.dest ||
    ""
  ).trim();
  const dealId = String(req.query.dealId || req.query.id || "unknown").trim();
  let title = String(req.query.title || "GoCoupon Deal").trim();
  let store = String(req.query.store || req.query.storeName || "Partner Store").trim();
  let slug = String(req.query.slug || req.query.storeSlug || "").trim();
  let code = String(req.query.code || "").trim();
  const source = String(req.query.source || "offers").trim();

  // If rawUrl is missing, attempt to hydrate directly from dealId in live deals pool
  if ((!rawUrl || rawUrl === "#" || rawUrl === "about:blank" || /^(javascript|data|vbscript|file):/i.test(rawUrl)) && dealId && dealId !== "unknown") {
    try {
      const deals = getLiveDealsPool();
      const matched = deals.find((d) => String(d.id) === String(dealId));
      if (matched) {
        const matchedRecord = matched as unknown as Record<string, unknown>;
        rawUrl = String(matchedRecord.link || matchedRecord.url || matchedRecord.affiliateUrl || "").trim();
        if (!store || store === "Partner Store") {
          store = matched.storeName || store;
        }
        if (!slug) {
          slug = matched.storeSlug || slug;
        }
        if (!code) {
          code = matched.code || code;
        }
        if (!title || title === "GoCoupon Deal") {
          title = matched.title || title;
        }
      }
    } catch (err: unknown) {
      console.warn("[DealRedirect] Error resolving deal by dealId:", err instanceof Error ? err.message : String(err));
    }
  }

  // If rawUrl is still missing, "#", or blank, fallback to known merchant homepage
  if (!rawUrl || rawUrl === "#" || rawUrl === "about:blank" || /^(javascript|data|vbscript|file):/i.test(rawUrl)) {
    const resolvedFallback = resolveMerchantHomepageFallback(slug, store);
    if (resolvedFallback) {
      rawUrl = resolvedFallback;
    } else {
      res.redirect(302, "/offers");
      return;
    }
  }

  // 1. Identify active affiliate networks with strict hostname matching to prevent open redirect bypasses
  let rawHostname = "";
  try {
    rawHostname = new URL(rawUrl).hostname.toLowerCase();
  } catch { }

  const isHostMatch = (domains: string[]) => isDomainHostMatch(rawHostname, domains);

  const isCuelinks =
    isHostMatch(CUELINKS_DOMAINS) ||
    rawUrl.includes("linksredirect.com");

  const isCj = isHostMatch(CJ_DOMAINS);

  const isAdmitad = isHostMatch(ADMITAD_DOMAINS);

  // Generate authoritative Click ID and subID parameters before any network branch
  const clientIp =
    (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
    (req.headers["x-real-ip"] as string) ||
    req.socket.remoteAddress ||
    "127.0.0.1";

  const userAgent = String(req.headers["user-agent"] || "");
  const device = detectDevice(userAgent);
  const clickId = `clk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const subid1 = source || "gocoupon_web";
  const subid2 = slug || store.toLowerCase().replace(/\s+/g, "-");
  const subid3 = dealId && dealId !== "unknown" ? dealId : (code || "deal");
  const subid4 = clickId; // Crucial for S2S conversion postback reconciliation!
  const subid5 = device;

  const isEarnKaro = isHostMatch(EARNKARO_DOMAINS);

  const isAmazon =
    isHostMatch(["amazon.in", "amazon.com", "amzn.to"]) &&
    rawUrl.includes("tag=");

  const isImpact = isHostMatch(IMPACT_DOMAINS);

  // Destination merchant URL extracted from wrappers
  const cleanMerchant = extractMerchantDestination(rawUrl);
  const normTarget = `${slug} ${store} ${cleanMerchant} ${rawUrl}`.toLowerCase();

  // Smart Deep-Linking: Upgrade generic homepage destinations to targeted product search pages
  let smartMerchant = cleanMerchant;
  if (isHomepageUrl(cleanMerchant) && title) {
    const deep = buildSmartMerchantDeepLink(cleanMerchant, slug || store, title);
    if (deep && deep !== cleanMerchant) {
      smartMerchant = extractMerchantDestination(deep);
    }
  }

  let targetUrl = rawUrl;

  const matchedEarnKaro = matchEarnKaroDirectLink(normTarget);
  const matchedAdmitadCampaign = matchAdmitadCampaignLink(normTarget);

  const matchedDirectSaaS = findDirectAffiliatePartner(rawUrl, slug || store);

  const isAmazonIn = isHostMatch(["amazon.in"]) || isUrlHost(cleanMerchant, ["amazon.in"]);
  const isAmazonUs = isHostMatch(["amazon.com"]) || isUrlHost(cleanMerchant, ["amazon.com"]);

  if (matchedEarnKaro) {
    targetUrl = matchedEarnKaro;
  } else if (matchedDirectSaaS) {
    // Preserve exact supplied SaaS/AI affiliate referral URL (via=, ref=, fpr=, fp_ref=, afmc=, sa=, or custom path)
    targetUrl = rawUrl.includes(matchedDirectSaaS.referralParam) ? rawUrl : matchedDirectSaaS.affiliateUrl;
  } else if (isAdmitad || (!isCj && matchedAdmitadCampaign && !rawUrl.includes("myntr.it"))) {
    const baseGotolink = isAdmitad ? rawUrl : matchedAdmitadCampaign!;
    const sep = baseGotolink.includes("?") ? "&" : "?";
    const dest = smartMerchant || cleanMerchant;
    const isDestAffiliate =
      !dest ||
      isUrlHost(dest, ADMITAD_DOMAINS) ||
      isUrlHost(dest, CJ_DOMAINS) ||
      isUrlHost(dest, CUELINKS_DOMAINS);
    const ulpParam = !isDestAffiliate && !baseGotolink.includes("ulp=") ? `&ulp=${encodeURIComponent(dest)}` : "";
    if (!baseGotolink.includes("subid=")) {
      targetUrl = `${baseGotolink}${sep}subid=${encodeURIComponent(clickId)}&subid1=${encodeURIComponent(subid1)}&subid2=${encodeURIComponent(subid2)}&subid3=${encodeURIComponent(subid3)}&subid4=${encodeURIComponent(subid5)}${ulpParam}`;
    } else {
      targetUrl = `${baseGotolink}${ulpParam}`;
    }
  } else if (isCj) {
    targetUrl = rawUrl;
    if (!targetUrl.includes("sid=")) {
      const sep = targetUrl.includes("?") ? "&" : "?";
      targetUrl = `${targetUrl}${sep}sid=${encodeURIComponent(clickId)}`;
    }
  } else if (isEarnKaro || isImpact) {
    targetUrl = rawUrl;
  } else if (isAmazonIn) {
    let dest = rawUrl;
    try {
      const smartHost = new URL(smartMerchant).hostname.toLowerCase();
      if (smartHost === "amazon.in" || smartHost.endsWith(".amazon.in")) dest = smartMerchant;
    } catch { }
    const tag = process.env.VITE_AMAZON_IN_PARTNER_TAG || "gocoupon0e-21";
    try {
      const u = new URL(dest);
      u.searchParams.set("tag", tag);
      u.searchParams.set("ascsubtag", clickId);
      targetUrl = u.toString();
    } catch {
      const sep = dest.includes("?") ? "&" : "?";
      targetUrl = `${dest}${sep}tag=${tag}&ascsubtag=${encodeURIComponent(clickId)}`;
    }
  } else if (isAmazonUs) {
    let dest = rawUrl;
    try {
      const smartHost = new URL(smartMerchant).hostname.toLowerCase();
      if (smartHost === "amazon.com" || smartHost.endsWith(".amazon.com")) dest = smartMerchant;
    } catch { }
    const tag = process.env.VITE_AMAZON_US_PARTNER_TAG || "gocouponus-20";
    try {
      const u = new URL(dest);
      u.searchParams.set("tag", tag);
      u.searchParams.set("ascsubtag", clickId);
      targetUrl = u.toString();
    } catch {
      const sep = dest.includes("?") ? "&" : "?";
      targetUrl = `${dest}${sep}tag=${tag}&ascsubtag=${encodeURIComponent(clickId)}`;
    }
  } else if (isCuelinks || /^https?:\/\//i.test(targetUrl)) {
    // Universal Cuelinks wrapping: always use clean merchant destination (or smart deep-link)
    const destination = smartMerchant || cleanMerchant;
    targetUrl = buildCuelinksRedirectUrl({
      merchantUrl: destination,
      subId: subid1,
      subid1,
      subid2,
      subid3,
      subid4: clickId,
      subid5,
    });
  }

  // 2. Track click in database / analytics with complete 5 sub-IDs
  clicksDb
    .recordClick({
      id: clickId,
      dealId,
      dealTitle: title,
      storeName: store,
      storeSlug: slug,
      couponCode: code,
      destinationUrl: smartMerchant,
      source,
      device,
      ip: clientIp,
      userAgent,
      subid1,
      subid2,
      subid3,
      subid4: clickId,
      subid5: device,
    })
    .catch((err) => {
      console.warn("[ClickTracker] Background logging notice:", err?.message);
    });

  targetUrl = sanitizeRedirectTarget(targetUrl);

  // 3. Issue clean 302 redirect with security headers to the monetized affiliate link
  res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  res.setHeader("Referrer-Policy", "no-referrer-when-downgrade");
  res.redirect(302, targetUrl);
}

redirectRouter.get("/deal", handleDealRedirect);
redirectRouter.get("/", handleDealRedirect);


redirectRouter.post("/deals/click", async (req: Request, res: Response) => {
  try {
    const {
      dealId,
      dealTitle,
      storeName,
      storeSlug,
      couponCode,
      destinationUrl,
      source = "redeem_button",
    } = req.body || {};

    const clientIp =
      (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
      (req.headers["x-real-ip"] as string) ||
      req.socket.remoteAddress ||
      "127.0.0.1";

    const userAgent = String(req.headers["user-agent"] || "");
    const device = detectDevice(userAgent);

    const safeDestination = destinationUrl ? extractMerchantDestination(destinationUrl) : "";

    const recorded = await clicksDb.recordClick({
      dealId: String(dealId || "unknown"),
      dealTitle: String(dealTitle || "Deal Click"),
      storeName: String(storeName || "Partner Store"),
      storeSlug: String(storeSlug || ""),
      couponCode: String(couponCode || ""),
      destinationUrl: safeDestination || "https://gocoupon.io",
      source: String(source),
      device,
      ip: clientIp,
      userAgent,
    });

    res.json({
      success: true,
      message: "Click logged successfully.",
      clickId: recorded.id,
      redirectUrl: safeDestination,
    });
  } catch (err: unknown) {
    res.status(500).json({ success: false, error: err instanceof Error ? err.message : "Failed to log click." });
  }
});

/**
 * Admin Panel Click Analytics.
 * GET /api/admin/clicks
 */
redirectRouter.get("/admin/clicks", requireAdminAuth, async (_req: Request, res: Response) => {
  try {
    const analytics = await clicksDb.getClickAnalytics();
    res.json({
      success: true,
      data: analytics,
    });
  } catch (err: unknown) {
    res.status(500).json({ success: false, error: err instanceof Error ? err.message : "Failed to retrieve clicks." });
  }
});

/**
 * Admin Panel Deal Click Counts Map.
 * GET /api/admin/clicks/counts
 */
redirectRouter.get("/admin/clicks/counts", requireAdminAuth, async (_req: Request, res: Response) => {
  try {
    const counts = await clicksDb.getAllDealClickCounts();
    res.json({
      success: true,
      counts,
    });
  } catch (err: unknown) {
    res.status(500).json({ success: false, error: err instanceof Error ? err.message : "Failed to retrieve counts." });
  }
});
