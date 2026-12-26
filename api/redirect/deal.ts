import type { IncomingMessage, ServerResponse } from "node:http";
import {
  ADMITAD_DOMAINS,
  CJ_DOMAINS,
  CUELINKS_DOMAINS,
  extractMerchantDestination,
  isBotUserAgent,
  isUrlHost,
  matchAdmitadCampaignLink,
  matchEarnKaroDirectLink,
  resolveMerchantHomepageFallback,
  sanitizeRedirectTarget,
} from "../../src/lib/shared/redirect-helpers.js";
import { findDirectAffiliatePartner } from "../../src/lib/server-data/direct-affiliates.js";

export interface VercelApiRequest extends IncomingMessage {
  query?: Record<string, string | string[] | undefined>;
  cookies?: Record<string, string>;
  body?: unknown;
}

export interface VercelApiResponse extends ServerResponse {
  status?: (code: number) => VercelApiResponse;
  json?: (body: unknown) => void;
  send?: (body: unknown) => void;
  redirect?: (statusOrUrl: string | number, url?: string) => void;
}

const CUELINKS_PUB_ID = process.env.CUELINKS_PUBLISHER_ID || process.env.VITE_CUELINKS_PUB_ID || "272970";
const CUELINKS_CHANNEL_ID = process.env.CUELINKS_CHANNEL_ID || process.env.VITE_CUELINKS_CHANNEL_ID || "318931";
const AMAZON_IN_TAG = process.env.VITE_AMAZON_IN_PARTNER_TAG || "gocoupon0e-21";
const AMAZON_US_TAG = process.env.VITE_AMAZON_US_PARTNER_TAG || "gocouponus-20";

function isHomepageUrl(url?: string | null): boolean {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    const p = parsed.pathname.trim().toLowerCase();
    return (
      p === "" ||
      p === "/" ||
      p === "/index.html" ||
      p === "/home" ||
      p === "/home/" ||
      p === "/in" ||
      p === "/in/"
    );
  } catch {
    return false;
  }
}

function extractSearchQuery(title?: string | null, storeName = ""): string {
  if (!title) return "";
  let clean = title.trim();
  if (storeName && storeName.length > 2) {
    const escaped = storeName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    clean = clean.replace(new RegExp(`\\b${escaped}\\b`, "gi"), " ");
  }
  clean = clean.replace(
    /\b(tatacliq|tata\s*cliq|croma|nykaa|myntra|firstcry|pepperfry|bewakoof|flipkart|amazon|boat|meesho|coursera|makemytrip)\b/gi,
    " "
  );
  clean = clean.replace(
    /\b(flat|extra|save|upto|up\s+to|get|min|minimum|max|maximum)\s*(₹|rs\.?|inr|\$)?\s*\d+(\s*(%|percent|k|lac|lakh))?(\s*off)?\b/gi,
    " "
  );
  clean = clean.replace(/(\b|\d+)%\s*off\b/gi, " ");
  clean = clean.replace(/\b(₹|rs\.?|inr|\$)\s*\d+(\s*off)?\b/gi, " ");
  clean = clean.replace(/\b\d+%\b/gi, " ");
  clean = clean.replace(/\b\d+\s*(off|discount|cashback)\b/gi, " ");
  clean = clean.replace(
    /\b(above|orders?\s*above|min\s*order|purchase\s*above|worth)\s*(₹|rs\.?|inr|\$)?\s*\d+\b/gi,
    " "
  );
  clean = clean.replace(
    /\b(save|saving|savings|extra|upto|up\s*to|flat|get|enjoy|avail|buy|coupon|deal|deals|code|offers?|promo|voucher|exclusive|fest|festival|sale|today|verified|instant|discount|cashback|free\s*shipping|free\s*delivery)\b/gi,
    " "
  );
  clean = clean.replace(
    /\b(first\s*order|first\s*purchase|first\s*user|sitewide|storewide|selected\s*products?|all\s*orders?|with\s+neupass|with\s+card)\b/gi,
    " "
  );
  clean = clean.replace(/\b(on|at|with|for|and|or|in|to|from|by|your|across|eligible)\b/gi, " ");
  clean = clean.replace(/[^\w\s-]/g, " ").replace(/\s+/g, " ").trim();
  const tokens = clean.split(/\s+/).filter((w) => w.length >= 2);
  if (tokens.length === 0) return "";
  return tokens.slice(0, 4).join(" ");
}

function buildSmartDeepLink(merchantUrl: string, storeOrSlug = "", dealTitle = ""): string {
  if (!merchantUrl || !isHomepageUrl(merchantUrl)) return merchantUrl;
  const query = extractSearchQuery(dealTitle, storeOrSlug);
  if (!query || query.length < 3) return merchantUrl;
  const qNorm = encodeURIComponent(query);
  const sNorm = `${storeOrSlug} ${merchantUrl}`.toLowerCase();

  if (sNorm.includes("tatacliq")) return `https://www.tatacliq.com/search/?searchCategory=all&text=${qNorm}`;
  if (sNorm.includes("croma")) return `https://www.croma.com/searchB?q=${qNorm}`;
  if (sNorm.includes("nykaa")) return `https://www.nykaa.com/search/result/?q=${qNorm}`;
  if (sNorm.includes("firstcry")) return `https://www.firstcry.com/search?q=${qNorm}`;
  if (sNorm.includes("pepperfry")) return `https://www.pepperfry.com/site_product/search?q=${qNorm}`;
  if (sNorm.includes("boat")) return `https://www.boat-lifestyle.com/search?q=${qNorm}`;
  if (sNorm.includes("bewakoof")) return `https://www.bewakoof.com/search/${qNorm}`;
  if (sNorm.includes("1mg")) return `https://www.1mg.com/search/all?name=${qNorm}`;
  if (sNorm.includes("netmeds")) return `https://www.netmeds.com/catalogsearch/result?q=${qNorm}`;
  if (sNorm.includes("lenovo")) return `https://www.lenovo.com/in/en/search?fq=&text=${qNorm}`;
  if (sNorm.includes("meesho")) return `https://www.meesho.com/search?q=${qNorm}`;
  if (sNorm.includes("coursera")) return `https://www.coursera.org/search?query=${qNorm}`;
  if (sNorm.includes("myntra")) return `https://www.myntra.com/${encodeURIComponent(query.toLowerCase().replace(/\s+/g, "-"))}`;
  if (sNorm.includes("flipkart")) return `https://www.flipkart.com/search?q=${qNorm}`;
  if (sNorm.includes("ajio")) return `https://www.ajio.com/search/?text=${qNorm}`;
  if (sNorm.includes("amazon.in")) return `https://www.amazon.in/s?k=${qNorm}`;

  return merchantUrl;
}

export default async function handler(req: VercelApiRequest, res: VercelApiResponse): Promise<void> {
  const incomingUa = String(req.headers["user-agent"] || "");
  if (isBotUserAgent(incomingUa)) {
    res.writeHead(403, {
      "X-Robots-Tag": "noindex, nofollow, noarchive",
      "Cache-Control": "no-store",
    });
    res.end("Automated crawlers are not permitted on outbound affiliate redirects.");
    return;
  }

  const query = req.query || (req.url ? Object.fromEntries(new URL(req.url, "http://localhost").searchParams.entries()) : {});
  let rawUrl = String(query.url || query.target || query.link || query.to || query.dest || "").trim();
  const dealId = String(query.dealId || query.id || "unknown").trim();
  let title = String(query.title || "GoCoupon Deal").trim();
  let store = String(query.store || query.storeName || "Partner Store").trim();
  let slug = String(query.slug || query.storeSlug || "").trim();
  let code = String(query.code || "").trim();
  const source = String(query.source || "offers").trim();

  // If rawUrl is missing, attempt to resolve directly from dealId in live pool
  if ((!rawUrl || rawUrl === "#" || rawUrl === "about:blank" || /^(javascript|data|vbscript|file):/i.test(rawUrl)) && dealId && dealId !== "unknown") {
    try {
      const fs = await import("node:fs");
      const path = await import("node:path");
      const dealsPath = path.resolve(process.cwd(), "src/data/live-deals.json");
      if (fs.existsSync(dealsPath)) {
        const payload = JSON.parse(fs.readFileSync(dealsPath, "utf-8"));
        const deals = Array.isArray(payload) ? payload : payload.deals || [];
        const matched = (deals as Array<Record<string, unknown>>).find((d) => String(d.id) === String(dealId));
        if (matched) {
          rawUrl = String(matched.link || matched.affiliateUrl || matched.targetUrl || matched.url || "").trim();
          if (!store || store === "Partner Store") store = String(matched.storeName || store);
          if (!slug) slug = String(matched.storeSlug || slug);
          if (!code) code = String(matched.code || code);
          if (!title || title === "GoCoupon Deal") title = String(matched.title || title);
        }
      }
    } catch {}
  }

  if (!rawUrl || rawUrl === "#" || rawUrl === "about:blank" || /^(javascript|data|vbscript|file):/i.test(rawUrl)) {
    const resolvedFallback = resolveMerchantHomepageFallback(slug, store);
    if (resolvedFallback) {
      rawUrl = resolvedFallback;
    } else {
      res.writeHead(302, { Location: "/offers" });
      res.end();
      return;
    }
  }

  const cleanMerchant = extractMerchantDestination(rawUrl);
  const normTarget = `${slug} ${store} ${cleanMerchant} ${rawUrl}`.toLowerCase();
  const smartMerchant = isHomepageUrl(cleanMerchant) && title
    ? extractMerchantDestination(buildSmartDeepLink(cleanMerchant, slug || store, title))
    : cleanMerchant;
  const clickId = `clk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const subid1 = source || "gocoupon_web";
  const subid2 = slug || store.toLowerCase().replace(/\s+/g, "-");
  const subid3 = dealId && dealId !== "unknown" ? dealId : (code || "deal");
  const subid4 = clickId;
  const subid5 = "web";

  let targetUrl = rawUrl;

  const matchedEarnKaro = matchEarnKaroDirectLink(normTarget);
  const matchedDirectSaaS = findDirectAffiliatePartner(rawUrl, slug || store);
  const matchedAdmitad = matchAdmitadCampaignLink(normTarget);

  const isAdmitad = isUrlHost(rawUrl, ADMITAD_DOMAINS);
  const isCj = isUrlHost(rawUrl, CJ_DOMAINS);
  const isCuelinks = isUrlHost(rawUrl, CUELINKS_DOMAINS) || rawUrl.includes("linksredirect.com");

  if (matchedEarnKaro) {
    targetUrl = matchedEarnKaro;
  } else if (matchedDirectSaaS) {
    targetUrl = rawUrl.includes(matchedDirectSaaS.referralParam) ? rawUrl : matchedDirectSaaS.affiliateUrl;
  } else if (isAdmitad || matchedAdmitad) {
    const base = isAdmitad ? rawUrl : matchedAdmitad!;
    const sep = base.includes("?") ? "&" : "?";
    const dest = smartMerchant || cleanMerchant;
    const isDestAffiliate =
      !dest ||
      isUrlHost(dest, ADMITAD_DOMAINS) ||
      isUrlHost(dest, CJ_DOMAINS) ||
      isUrlHost(dest, CUELINKS_DOMAINS);
    const ulpParam = !isDestAffiliate && !base.includes("ulp=") ? `&ulp=${encodeURIComponent(dest)}` : "";
    targetUrl = `${base}${sep}subid=${encodeURIComponent(clickId)}&subid1=${encodeURIComponent(subid1)}&subid2=${encodeURIComponent(subid2)}&subid3=${encodeURIComponent(subid3)}${ulpParam}`;
  } else if (isCj) {
    const sep = rawUrl.includes("?") ? "&" : "?";
    targetUrl = `${rawUrl}${sep}sid=${encodeURIComponent(clickId)}`;
  } else if (isUrlHost(rawUrl, ["amazon.in"]) || isUrlHost(cleanMerchant, ["amazon.in"])) {
    const dest = isUrlHost(smartMerchant, ["amazon.in"]) ? smartMerchant : rawUrl;
    try {
      const u = new URL(dest);
      u.searchParams.set("tag", AMAZON_IN_TAG);
      u.searchParams.set("ascsubtag", clickId);
      targetUrl = u.toString();
    } catch {
      const sep = dest.includes("?") ? "&" : "?";
      targetUrl = `${dest}${sep}tag=${AMAZON_IN_TAG}&ascsubtag=${encodeURIComponent(clickId)}`;
    }
  } else if (isUrlHost(rawUrl, ["amazon.com"]) || isUrlHost(cleanMerchant, ["amazon.com"])) {
    const dest = isUrlHost(smartMerchant, ["amazon.com"]) ? smartMerchant : rawUrl;
    try {
      const u = new URL(dest);
      u.searchParams.set("tag", AMAZON_US_TAG);
      u.searchParams.set("ascsubtag", clickId);
      targetUrl = u.toString();
    } catch {
      const sep = dest.includes("?") ? "&" : "?";
      targetUrl = `${dest}${sep}tag=${AMAZON_US_TAG}&ascsubtag=${encodeURIComponent(clickId)}`;
    }
  } else if (isCuelinks || /^https?:\/\//i.test(targetUrl)) {
    // Universal Cuelinks wrapping: ALWAYS redirect to linksredirect.com with destination
    const destination = smartMerchant || cleanMerchant;
    const encoded = encodeURIComponent(destination);
    targetUrl = `https://linksredirect.com/?pub_id=${CUELINKS_PUB_ID}&cid=${CUELINKS_CHANNEL_ID}&subid=${encodeURIComponent(subid1)}&subid2=${encodeURIComponent(subid2)}&subid3=${encodeURIComponent(subid3)}&subid4=${encodeURIComponent(clickId)}&url=${encoded}`;
  }

  targetUrl = sanitizeRedirectTarget(targetUrl);

  res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  res.setHeader("Referrer-Policy", "no-referrer-when-downgrade");
  res.writeHead(302, { Location: targetUrl });
  res.end();
}

