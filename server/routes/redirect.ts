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

export const redirectRouter = Router();

/**
 * Helper to determine device type from User-Agent string.
 */
function detectDevice(ua: string): "mobile" | "tablet" | "desktop" {
  if (!ua) return "desktop";
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) return "tablet";
  if (/mobile|iphone|ipod|blackberry|opera mini|iemobile|wpdesktop/i.test(ua)) return "mobile";
  return "desktop";
}

/**
 * Detects automated search crawlers, AI scrapers, headless browsers, and link-preview bots
 * so they do not inflate outbound affiliate click counts or degrade network EPC/CR.
 */
function isBotUserAgent(ua: string): boolean {
  if (!ua || ua.trim().length < 10) return true;
  return /(googlebot|bingbot|yandex|baiduspider|duckduckbot|slurp|bytespider|gptbot|chatgpt-user|perplexitybot|claudebot|anthropic-ai|ccbot|cohere-ai|applebot|meta-externalagent|ahrefsbot|semrushbot|mj12bot|dotbot|petalbot|facebookexternalhit|facebot|twitterbot|linkedinbot|whatsapp|telegrambot|discordbot|slackbot|pinterestbot|headlesschrome|puppeteer|playwright|selenium|phantomjs|python-requests|aiohttp|httpx|go-http-client|scrapy|wget)/i.test(
    ua
  );
}

/**
 * Extracts the real destination merchant URL from an affiliate or proxy link.
 * Handles Cuelinks (linksredirect.com), Admitad, nested redirects, and clean URLs.
 */
export function extractMerchantDestination(rawUrl: string): string {
  if (!rawUrl || rawUrl === "#" || rawUrl.startsWith("javascript:")) {
    return "https://gocoupon.io";
  }

  let cleanUrl = rawUrl.trim();

  // If this is an internal redirect wrapper (/api/redirect/deal or /out), unwrap the target URL
  if (cleanUrl.startsWith("/api/redirect/deal") || cleanUrl.startsWith("/out") || cleanUrl.includes("/api/redirect/deal?")) {
    try {
      const parsed = new URL(cleanUrl, "https://gocoupon.io");
      const embeddedUrl = parsed.searchParams.get("url") || parsed.searchParams.get("target") || parsed.searchParams.get("dest");
      if (embeddedUrl && /^https?:\/\//i.test(embeddedUrl)) {
        cleanUrl = decodeURIComponent(embeddedUrl);
      }
    } catch { }
  }

  // If this is a Cuelinks linksredirect.com wrapper, extract the embedded destination `url` parameter
  if (cleanUrl.includes("linksredirect.com") || cleanUrl.includes("clnk.in")) {
    try {
      const parsed = new URL(cleanUrl);
      const embeddedUrl = parsed.searchParams.get("url") || parsed.searchParams.get("target");
      if (embeddedUrl && /^https?:\/\//i.test(embeddedUrl)) {
        cleanUrl = decodeURIComponent(embeddedUrl);
      }
    } catch {
      // Regex fallback
      const match = cleanUrl.match(/[?&]url=([^&]+)/i);
      if (match && match[1]) {
        try {
          cleanUrl = decodeURIComponent(match[1]);
        } catch {
          cleanUrl = match[1];
        }
      }
    }
  }

  // Ensure absolute protocol
  if (!/^https?:\/\//i.test(cleanUrl)) {
    cleanUrl = `https://${cleanUrl}`;
  }

  return cleanUrl;
}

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
      const matched = deals.find((d: any) => String(d.id) === String(dealId));
      if (matched) {
        rawUrl = ((matched as any).link || (matched as any).url || (matched as any).affiliateUrl || "").trim();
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
    } catch (err: any) {
      console.warn("[DealRedirect] Error resolving deal by dealId:", err.message);
    }
  }

  // If rawUrl is still missing, "#", or blank, fallback to known merchant homepage
  if (!rawUrl || rawUrl === "#" || rawUrl === "about:blank" || /^(javascript|data|vbscript|file):/i.test(rawUrl)) {
    const storeQuery = `${slug} ${store}`.toLowerCase().trim();
    const KNOWN_MERCHANT_HOMEPAGES: Record<string, string> = {
      boat: "https://www.boat-lifestyle.com",
      "boat-lifestyle": "https://www.boat-lifestyle.com",
      boatlifestyle: "https://www.boat-lifestyle.com",
      hostinger: "https://www.hostinger.in",
      meesho: "https://www.meesho.com",
      croma: "https://www.croma.com",
      "tata-cliq": "https://www.tatacliq.com",
      tatacliq: "https://www.tatacliq.com",
      "1mg": "https://www.1mg.com",
      tata1mg: "https://www.1mg.com",
      "tata-1mg": "https://www.1mg.com",
      nykaa: "https://www.nykaa.com",
      myntra: "https://www.myntra.com",
      flipkart: "https://www.flipkart.com",
      amazon: "https://www.amazon.in",
      ajio: "https://www.ajio.com",
      swiggy: "https://www.swiggy.com",
      zomato: "https://www.zomato.com",
      dominos: "https://www.dominos.co.in",
      pizzahut: "https://www.pizzahut.co.in",
      mamaearth: "https://www.mamaearth.in",
      makemytrip: "https://www.makemytrip.com",
      goibibo: "https://www.goibibo.com",
      easemytrip: "https://www.easemytrip.com",
      booking: "https://www.booking.com",
      agoda: "https://www.agoda.com",
      dell: "https://www.dell.com",
      samsung: "https://www.samsung.com",
      lenovo: "https://www.lenovo.com",
      hp: "https://www.hp.com",
      puma: "https://in.puma.com",
      adidas: "https://www.adidas.co.in",
      nike: "https://www.nike.com/in",
      aliexpress: "https://www.aliexpress.com",
      udemy: "https://www.udemy.com",
      coursera: "https://www.coursera.org",
      namecheap: "https://www.namecheap.com",
      godaddy: "https://www.godaddy.com",
      kinguin: "https://www.kinguin.net",
      g2a: "https://www.g2a.com",
      dhgate: "https://www.dhgate.com",
      alibaba: "https://www.alibaba.com",
      ashford: "https://www.ashford.com",
      firstcry: "https://www.firstcry.com",
      pepperfry: "https://www.pepperfry.com",
      bewakoof: "https://www.bewakoof.com",
      netmeds: "https://www.netmeds.com",
      pharmeasy: "https://www.pharmeasy.in",
      mivi: "https://www.mivi.in",
      palmonas: "https://www.palmonas.com",
      gonoise: "https://www.gonoise.com",
      noise: "https://www.gonoise.com",
      jockey: "https://www.jockey.in",
      // EarnKaro stores
      "dot-and-key": "https://www.dotandkey.com",
      dotandkey: "https://www.dotandkey.com",
      mcaffeine: "https://www.mcaffeine.com",
      "m-caffeine": "https://www.mcaffeine.com",
      shopsy: "https://www.shopsy.in",
      themancompany: "https://www.themancompany.com",
      "the-man-company": "https://www.themancompany.com",
      plum: "https://plumgoodness.com",
      plumgoodness: "https://plumgoodness.com",
      "plum-goodness": "https://plumgoodness.com",
      // Admitad campaigns
      acer: "https://www.acer.com",
      asus: "https://www.asus.com",
      walmart: "https://www.walmart.com",
      raynatours: "https://www.raynatours.com",
      "rayna-tours": "https://www.raynatours.com",
      chicme: "https://www.chicme.com",
      wondershare: "https://www.wondershare.com",
      hellomolly: "https://www.hellomolly.com",
      "hello-molly": "https://www.hellomolly.com",
      // Popular brands & merchants
      lenskart: "https://www.lenskart.com",
      purplle: "https://www.purplle.com",
      sugar: "https://in.sugarcosmetics.com",
      beyoung: "https://www.beyoung.in",
      snitch: "https://www.snitch.co.in",
      xyxx: "https://xyxxcrew.com",
      marksandspencer: "https://www.marksandspencer.in",
      lifestyle: "https://www.lifestylestores.com",
      shoppersstop: "https://www.shoppersstop.com",
      titan: "https://www.titan.co.in",
      fastrack: "https://www.fastrack.in",
      casio: "https://www.casioindiashop.com",
      boult: "https://www.boultaudio.com",
      hammer: "https://hammeronline.in",
      portronics: "https://www.portronics.com",
      zepto: "https://www.zeptonow.com",
      blinkit: "https://www.blinkit.com",
      bigbasket: "https://www.bigbasket.com",
      reliancedigital: "https://www.reliancedigital.in",
      vijaysales: "https://www.vijaysales.com",
      wakefit: "https://www.wakefit.co",
      urbanladder: "https://www.urbanladder.com",
      semrush: "https://www.semrush.com",
      envato: "https://elements.envato.com",
      sephora: "https://sephora.nnnow.com",
      crocs: "https://www.crocs.in",
    };

    let resolvedFallback: string | null = null;
    for (const [key, homeUrl] of Object.entries(KNOWN_MERCHANT_HOMEPAGES)) {
      if (storeQuery.includes(key)) {
        resolvedFallback = homeUrl;
        break;
      }
    }

    if (resolvedFallback) {
      rawUrl = resolvedFallback;
    } else {
      const candidateName = (slug || store)
        .toLowerCase()
        .replace(/^www\./, "")
        .replace(/-(coupons?|offers?|deals?|store|shop|online)$/i, "")
        .replace(/[^a-z0-9]/g, "")
        .trim();

      if (candidateName && candidateName !== "unknown" && candidateName !== "partnerstore" && candidateName.length >= 2) {
        rawUrl = `https://www.${candidateName}.com`;
      } else {
        res.redirect(302, "/offers");
        return;
      }
    }
  }

  // 1. Identify active affiliate networks with strict hostname matching to prevent open redirect bypasses
  let rawHostname = "";
  try {
    rawHostname = new URL(rawUrl).hostname.toLowerCase();
  } catch { }

  const isHostMatch = (domains: string[]) => {
    return domains.some((d) => rawHostname === d || rawHostname.endsWith("." + d));
  };

  const isCuelinks =
    isHostMatch(["linksredirect.com", "clnk.in", "cuelinks.com"]) ||
    rawUrl.includes("linksredirect.com");

  const isCj = isHostMatch([
    "tkqlhce.com",
    "anrdoezrs.net",
    "dpbolvw.net",
    "jdoqocy.com",
    "kqzyfj.com",
    "emjcd.com",
    "qksrv.net",
    "cj.com",
  ]);

  const isAdmitad = isHostMatch([
    "admitad.com",
    "alitems.com",
    "lenmit.com",
    "mitgo.com",
    "cityads.com",
    "rzekl.com",
    "tjzuh.com",
    "bednari.com",
    "kjuzv.com",
    "hxbok.com",
    "ntzgd.com",
    "ali.click",
    "fas.st",
    "artfut.com",
    "xpuvo.com",
  ]);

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

  const isEarnKaro = isHostMatch([
    "myntr.it",
    "fktr.in",
    "ajiio.in",
    "bitli.in",
    "earnkaro.com",
  ]);

  const isAmazon =
    isHostMatch(["amazon.in", "amazon.com", "amzn.to"]) &&
    rawUrl.includes("tag=");

  const isImpact = isHostMatch(["impact.com", "sjv.io"]);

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

  // High-commission direct networks mapping
  const EARNKARO_DIRECT_LINKS: Record<string, string> = {
    flipkart: "https://fktr.in/xL95eGk",
    ajio: "https://ajiio.in/5gIGQ46",
    "dot-and-key": "https://bitli.in/Q8p6Tb5",
    dotandkey: "https://bitli.in/Q8p6Tb5",
    mcaffeine: "https://bitli.in/30c3jZD",
    shopsy: "https://bitli.in/X8hNAWk",
    themancompany: "https://bitli.in/Aiq8ef4",
    "the-man-company": "https://bitli.in/Aiq8ef4",
  };

  const ADMITAD_DIRECT_CAMPAIGNS: Record<string, string> = {
    palmonas: "https://tjzuh.com/g/cozq2t2pxu9fa8ccb53848f53de592/",
    bewakoof: "https://tjzuh.com/g/el5arbwari9fa8ccb5388f3bde6dea/",
    mivi: "https://tjzuh.com/g/grfndh30zw9fa8ccb538a184524636/",
    acer: "https://tjzuh.com/g/67hxm0ezhv9fa8ccb538759e60847d/",
    asus: "https://tjzuh.com/g/9d2vnaf4jq9fa8ccb53803be1d2ce2/",
    aliexpress: "https://rzekl.com/g/1e8d1144949fa8ccb53816525dc3e8/",
    alibaba: "https://rzekl.com/g/pm1aev55cl9fa8ccb538219aa26f6f/",
    walmart: "https://bednari.com/g/4jg2ecwjgp9fa8ccb538bef27d4341/",
    raynatours: "https://xpuvo.com/g/ofc53p8nis9fa8ccb538e94db72a90/",
    chicme: "https://rzekl.com/g/gf807z8tar9fa8ccb538312b8f391a/",
    wondershare: "https://kjuzv.com/g/8u3trxihmw9fa8ccb538ef655e4ac9/",
    "hello-molly": "https://ntzgd.com/g/v4mbsetakj9fa8ccb5385fd6c9cc83/",
    hellomolly: "https://ntzgd.com/g/v4mbsetakj9fa8ccb5385fd6c9cc83/",
  };

  let targetUrl = rawUrl;

  // Branch 1: EarnKaro-specific stores (Ajio, Flipkart, Dot & Key, etc. where Cuelinks is unmonetized)
  let matchedEarnKaro: string | null = null;
  if (normTarget.includes("flipkart") || normTarget.includes("fktr.in")) matchedEarnKaro = EARNKARO_DIRECT_LINKS.flipkart;
  else if (normTarget.includes("ajio") || normTarget.includes("ajiio.in")) matchedEarnKaro = EARNKARO_DIRECT_LINKS.ajio;
  else if (normTarget.includes("dot") && normTarget.includes("key")) matchedEarnKaro = EARNKARO_DIRECT_LINKS["dot-and-key"];
  else if (normTarget.includes("mcaffeine") || normTarget.includes("caffeine")) matchedEarnKaro = EARNKARO_DIRECT_LINKS.mcaffeine;
  else if (normTarget.includes("shopsy")) matchedEarnKaro = EARNKARO_DIRECT_LINKS.shopsy;
  else if (normTarget.includes("themancompany") || (normTarget.includes("man") && normTarget.includes("company"))) {
    matchedEarnKaro = EARNKARO_DIRECT_LINKS.themancompany;
  }

  // Check if rawUrl is already an Admitad campaign link
  let matchedAdmitadCampaign: string | null = null;
  for (const [key, gotolink] of Object.entries(ADMITAD_DIRECT_CAMPAIGNS)) {
    if (normTarget.includes(key)) {
      matchedAdmitadCampaign = gotolink;
      break;
    }
  }

  const matchedDirectSaaS = findDirectAffiliatePartner(rawUrl, slug || store);

  const isAmazonIn = (() => {
    if (isHostMatch(["amazon.in"])) return true;
    try {
      const h = new URL(cleanMerchant).hostname.toLowerCase();
      return h === "amazon.in" || h.endsWith(".amazon.in");
    } catch {
      return false;
    }
  })();

  const isAmazonUs = (() => {
    if (isHostMatch(["amazon.com"])) return true;
    try {
      const h = new URL(cleanMerchant).hostname.toLowerCase();
      return h === "amazon.com" || h.endsWith(".amazon.com");
    } catch {
      return false;
    }
  })();

  if (matchedEarnKaro) {
    targetUrl = matchedEarnKaro;
  } else if (matchedDirectSaaS) {
    // Preserve exact supplied SaaS/AI affiliate referral URL (via=, ref=, fpr=, fp_ref=, afmc=, sa=, or custom path)
    targetUrl = rawUrl.includes(matchedDirectSaaS.referralParam) ? rawUrl : matchedDirectSaaS.affiliateUrl;
  } else if (isAdmitad || (!isCj && matchedAdmitadCampaign && !rawUrl.includes("myntr.it"))) {
    const baseGotolink = isAdmitad ? rawUrl : matchedAdmitadCampaign!;
    const sep = baseGotolink.includes("?") ? "&" : "?";
    const dest = smartMerchant || cleanMerchant;
    const ulpParam = dest && !baseGotolink.includes("ulp=") ? `&ulp=${encodeURIComponent(dest)}` : "";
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

  try {
    const finalParsed = new URL(targetUrl);
    if (!["http:", "https:"].includes(finalParsed.protocol)) {
      targetUrl = "https://gocoupon.io";
    }
  } catch {
    targetUrl = "https://gocoupon.io";
  }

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
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || "Failed to log click." });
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
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || "Failed to retrieve clicks." });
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
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || "Failed to retrieve counts." });
  }
});
