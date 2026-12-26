/**
 * @file src/lib/shared/redirect-helpers.ts
 * @description Shared outbound affiliate redirect, bot detection, and URL sanitization helpers
 * used by both Express (`server/routes/redirect.ts`) and Vercel serverless (`api/redirect/deal.ts`).
 */

export const EARNKARO_DIRECT_LINKS: Record<string, string> = {
  flipkart: "https://fktr.in/xL95eGk",
  ajio: "https://ajiio.in/5gIGQ46",
  "dot-and-key": "https://bitli.in/Q8p6Tb5",
  dotandkey: "https://bitli.in/Q8p6Tb5",
  mcaffeine: "https://bitli.in/30c3jZD",
  shopsy: "https://bitli.in/X8hNAWk",
  themancompany: "https://bitli.in/Aiq8ef4",
  "the-man-company": "https://bitli.in/Aiq8ef4",
};

export const ADMITAD_DIRECT_CAMPAIGNS: Record<string, string> = {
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
  lenovo: "https://tjzuh.com/g/ea3sq3dsml9fa8ccb538e452830f0f/",
  "lenovo-india": "https://tjzuh.com/g/ea3sq3dsml9fa8ccb538e452830f0f/",
  casetify: "https://bywiola.com/g/tv8h1uy8ni9fa8ccb5382f7a77e67e/",
  answear: "https://hxbok.com/g/h29o15jdr69fa8ccb538a76d99edd2/",
  "answear-ua": "https://hxbok.com/g/h29o15jdr69fa8ccb538a76d99edd2/",
  "adidas-id": "https://rzekl.com/g/8zqenae8589fa8ccb5382d166b81fd/",
};

export const KNOWN_MERCHANT_HOMEPAGES: Record<string, string> = {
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
  acer: "https://www.acer.com",
  asus: "https://www.asus.com",
  walmart: "https://www.walmart.com",
  raynatours: "https://www.raynatours.com",
  "rayna-tours": "https://www.raynatours.com",
  chicme: "https://www.chicme.com",
  wondershare: "https://www.wondershare.com",
  hellomolly: "https://www.hellomolly.com",
  "hello-molly": "https://www.hellomolly.com",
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
  sharkninja: "https://www.sharkninja.mx",
  "sharkninja-mx": "https://www.sharkninja.mx",
  "sharkninja-mexico": "https://www.sharkninja.mx",
  casetify: "https://www.casetify.com",
  answear: "https://answear.ua",
};

export const ADMITAD_DOMAINS = [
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
  "bywiola.com",
];

export const CJ_DOMAINS = [
  "tkqlhce.com",
  "anrdoezrs.net",
  "dpbolvw.net",
  "jdoqocy.com",
  "kqzyfj.com",
  "emjcd.com",
  "qksrv.net",
  "cj.com",
];

export const CUELINKS_DOMAINS = ["linksredirect.com", "clnk.in", "cuelinks.com"];

export const EARNKARO_DOMAINS = ["myntr.it", "fktr.in", "ajiio.in", "bitli.in", "earnkaro.com"];

export const IMPACT_DOMAINS = ["impact.com", "sjv.io"];

export function detectDevice(ua: string): "mobile" | "tablet" | "desktop" {
  if (!ua) return "desktop";
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) return "tablet";
  if (/mobile|iphone|ipod|blackberry|opera mini|iemobile|wpdesktop/i.test(ua)) return "mobile";
  return "desktop";
}

export function isBotUserAgent(ua: string): boolean {
  if (!ua || ua.trim().length < 10) return true;
  return /(googlebot|bingbot|bingpreview|yandex|baiduspider|duckduckbot|slurp|bytespider|gptbot|chatgpt-user|perplexitybot|claudebot|anthropic-ai|ccbot|cohere-ai|applebot|meta-externalagent|ahrefsbot|semrushbot|mj12bot|dotbot|petalbot|facebookexternalhit|facebot|twitterbot|linkedinbot|whatsapp|telegrambot|discordbot|slackbot|pinterestbot|headlesschrome|puppeteer|playwright|selenium|phantomjs|python-requests|aiohttp|httpx|go-http-client|scrapy|wget|curl\/|axios\/|node-fetch|undici|linkchecker|uptimerobot)/i.test(
    ua
  );
}

export function isHostMatch(hostname: string, domains: string[]): boolean {
  if (!hostname) return false;
  const h = hostname.toLowerCase();
  return domains.some((d) => h === d || h.endsWith("." + d));
}

export function isUrlHost(urlStr: string, domains: string[]): boolean {
  try {
    const h = new URL(urlStr).hostname.toLowerCase();
    return isHostMatch(h, domains);
  } catch {
    return false;
  }
}

export function extractMerchantDestination(rawUrl: string): string {
  if (!rawUrl || rawUrl === "#" || rawUrl.startsWith("javascript:")) {
    return "https://gocoupon.io";
  }

  let cleanUrl = rawUrl.trim();

  if (cleanUrl.startsWith("/api/redirect/deal") || cleanUrl.startsWith("/out") || cleanUrl.includes("/api/redirect/deal?")) {
    try {
      const parsed = new URL(cleanUrl, "https://gocoupon.io");
      const embeddedUrl = parsed.searchParams.get("url") || parsed.searchParams.get("target") || parsed.searchParams.get("dest");
      if (embeddedUrl && /^https?:\/\//i.test(embeddedUrl)) {
        cleanUrl = decodeURIComponent(embeddedUrl);
      }
    } catch { }
  }

  if (cleanUrl.includes("linksredirect.com") || cleanUrl.includes("clnk.in")) {
    try {
      const parsed = new URL(cleanUrl);
      const embeddedUrl = parsed.searchParams.get("url") || parsed.searchParams.get("target");
      if (embeddedUrl && /^https?:\/\//i.test(embeddedUrl)) {
        cleanUrl = decodeURIComponent(embeddedUrl);
      }
    } catch {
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

  if (!/^https?:\/\//i.test(cleanUrl)) {
    cleanUrl = `https://${cleanUrl}`;
  }

  return cleanUrl;
}

export function resolveMerchantHomepageFallback(slug: string, store: string): string | null {
  const storeQuery = `${slug} ${store}`.toLowerCase().trim();
  for (const [key, homeUrl] of Object.entries(KNOWN_MERCHANT_HOMEPAGES)) {
    if (storeQuery.includes(key)) {
      return homeUrl;
    }
  }

  const candidateName = (slug || store)
    .toLowerCase()
    .replace(/^www\./, "")
    .replace(/-(coupons?|offers?|deals?|store|shop|online)$/i, "")
    .replace(/[^a-z0-9]/g, "")
    .trim();

  if (candidateName && candidateName !== "unknown" && candidateName !== "partnerstore" && candidateName.length >= 2) {
    return `https://www.${candidateName}.com`;
  }

  return null;
}

export function matchEarnKaroDirectLink(normTarget: string): string | null {
  if (normTarget.includes("flipkart") || normTarget.includes("fktr.in")) return EARNKARO_DIRECT_LINKS.flipkart;
  if (normTarget.includes("ajio") || normTarget.includes("ajiio.in")) return EARNKARO_DIRECT_LINKS.ajio;
  if (normTarget.includes("dot") && normTarget.includes("key")) return EARNKARO_DIRECT_LINKS["dot-and-key"];
  if (normTarget.includes("mcaffeine") || normTarget.includes("caffeine")) return EARNKARO_DIRECT_LINKS.mcaffeine;
  if (normTarget.includes("shopsy")) return EARNKARO_DIRECT_LINKS.shopsy;
  if (normTarget.includes("themancompany") || (normTarget.includes("man") && normTarget.includes("company"))) {
    return EARNKARO_DIRECT_LINKS.themancompany;
  }
  return null;
}

export function matchAdmitadCampaignLink(normTarget: string): string | null {
  for (const [key, gotolink] of Object.entries(ADMITAD_DIRECT_CAMPAIGNS)) {
    if (normTarget.includes(key)) {
      return gotolink;
    }
  }
  return null;
}

export function sanitizeRedirectTarget(targetUrl: string): string {
  try {
    const parsed = new URL(targetUrl);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return targetUrl;
    }
  } catch { }
  return "https://gocoupon.io";
}
