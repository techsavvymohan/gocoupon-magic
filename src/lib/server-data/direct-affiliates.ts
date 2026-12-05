/**
 * @file src/lib/server-data/direct-affiliates.ts
 * @description Direct SaaS & AI Affiliate Partners Registry for GoCoupon.io.
 *
 * Single source of truth used by:
 * 1. server/routes/redirect.ts (preserves exact referral links & bypasses Cuelinks wrapping)
 * 2. src/lib/server-data/stores-db.ts (registers partner stores in /stores & SEO pages)
 * 3. src/lib/server-data/deals-db.ts (exposes verified partner deals in /offers & /api/deals)
 */

import type { DealRecord } from "./deals-db.js";
import type { StoreRecord } from "./stores-db.js";

export interface DirectAffiliatePartner {
  id: string;
  name: string;
  slug: string;
  domains: string[];
  affiliateUrl: string;
  referralParam: string;
  category: "General" | "Electronics" | "Education";
  discount: string;
  title: string;
  description: string;
  terms: string;
}

export const DIRECT_SAAS_PARTNERS: DirectAffiliatePartner[] = [
  {
    id: "dir-trtc",
    name: "Trtc",
    slug: "trtc",
    domains: ["trtc.io"],
    affiliateUrl: "https://trtc.io/?ref=payal",
    referralParam: "ref=payal",
    category: "General",
    discount: "Partner Offer",
    title: "Trtc — Verified Partner Access & Creator Tools",
    description: "Get started with Trtc using GoCoupon's official partner referral link.",
    terms: "Valid for new Trtc sign-ups and subscriptions via verified partner link.",
  },
  {
    id: "dir-rendair",
    name: "Rendair AI",
    slug: "rendair-ai",
    domains: ["try.rendair.ai", "rendair.ai"],
    affiliateUrl: "https://try.rendair.ai/payal-chouhan",
    referralParam: "payal-chouhan",
    category: "Electronics",
    discount: "Special Trial",
    title: "Rendair AI — Architectural & 3D AI Rendering",
    description: "Create photorealistic architectural renders in seconds with Rendair AI.",
    terms: "Valid on Rendair AI plans via GoCoupon partner link.",
  },
  {
    id: "dir-senseicopilot",
    name: "Sensei Copilot",
    slug: "senseicopilot",
    domains: ["senseicopilot.com"],
    affiliateUrl: "https://senseicopilot.com/?ref=payal",
    referralParam: "ref=payal",
    category: "Education",
    discount: "Partner Offer",
    title: "Sensei Copilot — Real-Time AI Interview & Meeting Assistant",
    description: "Unlock live AI copilot assistance for interviews and technical calls.",
    terms: "Valid on Sensei Copilot subscriptions.",
  },
  {
    id: "dir-uxpilot",
    name: "UX Pilot",
    slug: "uxpilot",
    domains: ["uxpilot.ai"],
    affiliateUrl: "https://uxpilot.ai/?via=go",
    referralParam: "via=go",
    category: "Electronics",
    discount: "AI Design Suite",
    title: "UX Pilot — AI UI/UX Wireframes & Figma Design Generator",
    description: "Generate wireframes, UI flows, and Figma-ready designs with UX Pilot AI.",
    terms: "Valid for new UX Pilot workspaces and Pro plans.",
  },
  {
    id: "dir-geekbot",
    name: "Geekbot",
    slug: "geekbot",
    domains: ["geekbot.com"],
    affiliateUrl: "https://geekbot.com/?via=3f4f65",
    referralParam: "via=3f4f65",
    category: "General",
    discount: "Free for 10 Users",
    title: "Geekbot — Automated Async Standups for Slack & MS Teams",
    description: "Run asynchronous standups, retrospectives, and team check-ins effortlessly.",
    terms: "Free for teams up to 10 participants; partner perks on paid plans.",
  },
  {
    id: "dir-thumbnail",
    name: "Thumbnail.ai",
    slug: "thumbnail-ai",
    domains: ["thumbnail.ai"],
    affiliateUrl: "https://thumbnail.ai?via=payal11",
    referralParam: "via=payal11",
    category: "Electronics",
    discount: "Creator Deal",
    title: "Thumbnail.ai — AI YouTube Thumbnail Maker & CTR Optimizer",
    description: "Design high-CTR YouTube thumbnails powered by AI in seconds.",
    terms: "Valid on Thumbnail.ai creator plans.",
  },
  {
    id: "dir-dume",
    name: "Dume.ai",
    slug: "dume-ai",
    domains: ["dume.ai"],
    affiliateUrl: "https://dume.ai?via=payal309",
    referralParam: "via=payal309",
    category: "Electronics",
    discount: "Partner Access",
    title: "Dume.ai — AI Productivity & Workflow Automation",
    description: "Automate daily work and research with Dume.ai.",
    terms: "Valid via GoCoupon verified partner link.",
  },
  {
    id: "dir-unifidy",
    name: "Unifidy",
    slug: "unifidy",
    domains: ["unifidy.com"],
    affiliateUrl: "https://unifidy.com/?ref=payal",
    referralParam: "ref=payal",
    category: "General",
    discount: "Partner Offer",
    title: "Unifidy — Unified Business & SaaS Platform",
    description: "Streamline operations with Unifidy using GoCoupon's partner link.",
    terms: "Valid for new Unifidy accounts.",
  },
  {
    id: "dir-coupler",
    name: "Coupler.io",
    slug: "coupler-io",
    domains: ["app.coupler.io", "coupler.io"],
    affiliateUrl: "https://app.coupler.io/register/sign_up?ref=go-d48c6b",
    referralParam: "ref=go-d48c6b",
    category: "Electronics",
    discount: "Free Trial",
    title: "Coupler.io — No-Code Data Integration & Automated Reporting",
    description: "Sync 60+ business apps to Looker Studio, Power BI, Google Sheets, and BigQuery.",
    terms: "Free plan available + 14-day trial on paid tiers.",
  },
  {
    id: "dir-everbee",
    name: "EverBee",
    slug: "everbee",
    domains: ["everbee.io"],
    affiliateUrl: "https://www.everbee.io/?via=go",
    referralParam: "via=go",
    category: "General",
    discount: "Free Forever Plan",
    title: "EverBee — Etsy Product Research & E-Commerce Analytics",
    description: "Discover winning Etsy products, keyword volumes, and competitor revenue.",
    terms: "Start free on EverBee via GoCoupon partner link.",
  },
  {
    id: "dir-firecrawl",
    name: "Firecrawl",
    slug: "firecrawl",
    domains: ["firecrawl.link", "firecrawl.dev"],
    affiliateUrl: "https://firecrawl.link/payal-chouhan",
    referralParam: "payal-chouhan",
    category: "Electronics",
    discount: "500 Free Credits",
    title: "Firecrawl — Turn Any Website Into LLM-Ready Markdown & JSON",
    description: "Scrape, crawl, and extract structured web data for AI agents at scale.",
    terms: "Includes free starter credits for developers and AI teams.",
  },
  {
    id: "dir-aragon",
    name: "Aragon AI",
    slug: "aragon-ai",
    domains: ["aragon.ai"],
    affiliateUrl: "https://www.aragon.ai/?via=go-partner",
    referralParam: "via=go-partner",
    category: "Electronics",
    discount: "Studio Quality",
    title: "Aragon AI — Professional AI Headshots in Minutes",
    description: "Turn casual selfies into studio-grade LinkedIn and corporate headshots.",
    terms: "Valid on all Aragon AI headshot packages.",
  },
  {
    id: "dir-sourcely",
    name: "Sourcely",
    slug: "sourcely",
    domains: ["sourcely.net"],
    affiliateUrl: "https://www.sourcely.net/?via=go",
    referralParam: "via=go",
    category: "Education",
    discount: "Academic AI",
    title: "Sourcely — AI Academic Research & Citation Finder",
    description: "Find credible academic sources, summaries, and formatted citations fast.",
    terms: "Valid on Sourcely student and researcher plans.",
  },
  {
    id: "dir-gojiberry",
    name: "Gojiberry",
    slug: "gojiberry",
    domains: ["gojiberry.ai"],
    affiliateUrl: "https://gojiberry.ai/?ref=payal",
    referralParam: "ref=payal",
    category: "General",
    discount: "Partner Offer",
    title: "Gojiberry — AI B2B Intent Signals & Lead Generation",
    description: "Identify high-intent B2B buyers and automate outbound outreach.",
    terms: "Valid for new Gojiberry workspaces.",
  },
  {
    id: "dir-readdy",
    name: "Readdy.ai",
    slug: "readdy-ai",
    domains: ["readdy.ai"],
    affiliateUrl: "https://readdy.ai/?via=go",
    referralParam: "via=go",
    category: "Electronics",
    discount: "AI Web Builder",
    title: "Readdy.ai — Build Production Websites & UIs from Prompts",
    description: "Design and ship responsive websites and apps in minutes with Readdy AI.",
    terms: "Valid on Readdy.ai plans via GoCoupon.",
  },
  {
    id: "dir-rentcast",
    name: "RentCast",
    slug: "rentcast",
    domains: ["rentcast.io"],
    affiliateUrl: "https://rentcast.io?via=go-3fa556",
    referralParam: "via=go-3fa556",
    category: "General",
    discount: "Real Estate API",
    title: "RentCast — Property Data, Rent Estimates & Real Estate API",
    description: "Access nationwide US property records, valuations, and rental market analytics.",
    terms: "Valid on RentCast web app and developer API plans.",
  },
  {
    id: "dir-tagshop",
    name: "Tagshop.ai",
    slug: "tagshop-ai",
    domains: ["tagshop.ai"],
    affiliateUrl: "https://tagshop.ai?via=go-fba655",
    referralParam: "via=go-fba655",
    category: "Electronics",
    discount: "AI UGC Video",
    title: "Tagshop.ai — AI UGC Video Ads & Shoppable Galleries",
    description: "Generate high-converting AI UGC video ads from product URLs automatically.",
    terms: "Valid on Tagshop.ai creator and brand plans.",
  },
  {
    id: "dir-tagshop-alt",
    name: "Tagshop.ai",
    slug: "tagshop-ai-direct",
    domains: ["tagshop.ai"],
    affiliateUrl: "https://tagshop.ai?via=go-fba655&fp_sid=noid",
    referralParam: "fp_sid=noid",
    category: "Electronics",
    discount: "Partner Access",
    title: "Tagshop.ai — Direct Partner Variant (No-ID Attribution)",
    description: "Create AI avatars and shoppable UGC reels for e-commerce campaigns.",
    terms: "Retained as direct partner variant with fp_sid=noid attribution.",
  },
  {
    id: "dir-leaddyno",
    name: "LeadDyno",
    slug: "leaddyno",
    domains: ["leaddyno.com"],
    affiliateUrl: "https://www.leaddyno.com/?afmc=f1w",
    referralParam: "afmc=f1w",
    category: "General",
    discount: "30-Day Trial",
    title: "LeadDyno — Affiliate Marketing & Referral Tracking Software",
    description: "Launch and automate your SaaS or e-commerce affiliate program with LeadDyno.",
    terms: "Includes 30-day free trial via GoCoupon partner link.",
  },
  {
    id: "dir-gohighlevel",
    name: "GoHighLevel Certifications",
    slug: "gohighlevel",
    domains: ["gohighlevel.com"],
    affiliateUrl: "https://www.gohighlevel.com/certifications?fp_ref=go-c90adc",
    referralParam: "fp_ref=go-c90adc",
    category: "Education",
    discount: "Official Certification",
    title: "GoHighLevel Certifications — All-in-One Agency CRM & Training",
    description: "Get officially certified on GoHighLevel CRM, funnels, and marketing automation.",
    terms: "Valid on GoHighLevel Certifications & partner programs.",
  },
  {
    id: "dir-hyros",
    name: "HYROS",
    slug: "hyros",
    domains: ["hyros.com"],
    affiliateUrl: "http://hyros.com/affiliate-grow.html?fpr=gocoupon",
    referralParam: "fpr=gocoupon",
    category: "Electronics",
    discount: "Ad Attribution",
    title: "HYROS — AI Ad Tracking & Attribution for High-Scale Brands",
    description: "Maximize ROAS with print-level ad attribution across Meta, Google, and TikTok.",
    terms: "Preserves original HTTP partner URL as supplied.",
  },
  {
    id: "dir-systeme",
    name: "Systeme.io",
    slug: "systeme-io",
    domains: ["systeme.io"],
    affiliateUrl: "https://systeme.io/?sa=sa028776318841336cd90177a56012fff43130f6d5",
    referralParam: "sa=sa028776318841336cd90177a56012fff43130f6d5",
    category: "General",
    discount: "Free Forever Plan",
    title: "Systeme.io — All-in-One Sales Funnels, Email & Courses",
    description: "Build sales funnels, send unlimited emails, and host online courses in one tool.",
    terms: "Free forever plan available; no credit card required.",
  },
  {
    id: "dir-tapfiliate",
    name: "Tapfiliate",
    slug: "tapfiliate",
    domains: ["tapfiliate.com"],
    affiliateUrl: "https://tapfiliate.com?ref=mmflnzq",
    referralParam: "ref=mmflnzq",
    category: "General",
    discount: "14-Day Free Trial",
    title: "Tapfiliate — Cloud Affiliate & Referral Tracking Platform",
    description: "Create, track, and optimize affiliate & influencer programs with Tapfiliate.",
    terms: "Includes 14-day free trial via GoCoupon partner link.",
  },
  {
    id: "dir-expertise",
    name: "Expertise.ai",
    slug: "expertise-ai",
    domains: ["expertise.ai"],
    affiliateUrl: "https://expertise.ai/?via=go",
    referralParam: "via=go",
    category: "Electronics",
    discount: "AI Sales Agent",
    title: "Expertise.ai — AI Inbound Sales & Website Lead Conversion",
    description: "Convert website visitors into qualified pipeline with an AI sales agent.",
    terms: "Valid for new Expertise.ai deployments via GoCoupon.",
  },
];

/**
 * Matches a URL, store slug, or store name against our direct SaaS affiliate partners.
 * Ensures exact supplied referral links are preserved and NEVER overwritten by Cuelinks.
 */
export function findDirectAffiliatePartner(
  rawUrl: string,
  slugOrStore = ""
): DirectAffiliatePartner | null {
  const lowerUrl = (rawUrl || "").toLowerCase();
  const lowerSlug = (slugOrStore || "").toLowerCase().trim();

  // Check exact Tagshop fp_sid=noid variant first if URL contains it
  if (lowerUrl.includes("tagshop.ai") && lowerUrl.includes("fp_sid=noid")) {
    return DIRECT_SAAS_PARTNERS.find((p) => p.id === "dir-tagshop-alt") || null;
  }

  for (const partner of DIRECT_SAAS_PARTNERS) {
    if (partner.domains.some((d) => lowerUrl.includes(d))) {
      return partner;
    }
    if (
      lowerSlug &&
      (lowerSlug === partner.slug ||
        lowerSlug === partner.name.toLowerCase() ||
        lowerSlug.replace(/[^a-z0-9]/g, "") === partner.slug.replace(/[^a-z0-9]/g, ""))
    ) {
      return partner;
    }
  }

  return null;
}

/**
 * Store records for STORES_DB (deduplicated by primary brand slug).
 */
export const DIRECT_AFFILIATE_STORES: StoreRecord[] = DIRECT_SAAS_PARTNERS.filter(
  (p) => p.id !== "dir-tagshop-alt"
).map((p) => ({
  id: p.slug,
  name: p.name,
  slug: p.slug,
  category: p.category,
  logo: "",
  fallbackIcon: "🚀",
  badge: "Verified SaaS Partner",
  rating: 4.9,
  couponsCount: p.slug === "tagshop-ai" ? 2 : 1,
  maxDiscount: p.discount,
  cashbackRate: "Partner Deal",
  description: p.description,
  features: ["Verified Partner Link", "Direct Attribution", "Instant Access"],
  popularCoupon: {
    code: "PARTNER",
    description: p.title,
    discount: p.discount,
  },
  link: p.affiliateUrl,
}));

/**
 * Verified Deal records for DEALS_DB (includes all 24 affiliate links, keeping both Tagshop variants).
 */
export const DIRECT_AFFILIATE_DEALS: DealRecord[] = DIRECT_SAAS_PARTNERS.map((p, idx) => ({
  id: p.id,
  storeName: p.name,
  storeSlug: p.slug === "tagshop-ai-direct" ? "tagshop-ai" : p.slug,
  category: p.category,
  title: p.title,
  code: "",
  discount: p.discount,
  badge: "Verified Partner",
  verified: true,
  verifiedDate: "Verified Today",
  expiresIn: "Active",
  terms: p.terms,
  link: p.affiliateUrl,
  merchantUrl: p.affiliateUrl,
  usesCount: 15 + idx * 3,
  rating: 4.9,
  votesCount: 18 + idx,
  source: "direct_partner",
  status: "active",
  type: "deal",
  isFeatured: idx < 6,
  featuredPriority: 50 + idx,
  campaignSource: "partner",
  verificationStatus: "verified",
}));
