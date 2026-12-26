import fs from "node:fs";
import path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";

interface DealRecord {
  id: string;
  storeName: string;
  storeSlug: string;
  storeLogo?: string;
  category: string;
  title: string;
  code: string;
  discount: string;
  badge: string;
  verifiedDate: string;
  expiresIn: string;
  endDate?: string;
  minOrder?: string;
  terms: string;
  link: string;
  usesCount: number;
}

import {
  parseExpiryTimestamp,
  filterDealsByQuery,
  sortDealsList,
  paginateList,
} from "../src/lib/shared/deal-filter-helpers.js";

const LOCAL_STORE_LOGOS: Record<string, string> = {
  amazon: "/Brand logos/Amazon_logo.svg.webp",
  flipkart: "/Brand logos/flipkart.webp",
  myntra: "/Brand logos/myntra.webp",
  croma: "/Brand logos/croma.svg",
  reliance: "/Brand logos/reliance.svg",
  tatacliq: "/Brand logos/Tata-cliq.webp",
  ajio: "/Brand logos/Ajio.webp",
  nykaa: "/Brand logos/Nykaa.webp",
  meesho: "/Brand logos/Meesho_logo.webp",
  firstcry: "/Brand logos/FirstCry_logo.svg.webp",
  gonoise: "/Brand logos/gonoise.svg",
  noise: "/Brand logos/gonoise.svg",
  soulflower: "/Brand logos/soulflower.svg",
  rareism: "/Brand logos/rareism.svg",
  jaypore: "/Brand logos/jaypore.svg",
  asaya: "/Brand logos/asaya.svg",
  bestbuy: "/Brand logos/bestbuy.svg",
  target: "/Brand logos/target.svg",
};

function extractMerchantDomain(trackingUrl?: string, storeName?: string): string {
  if (trackingUrl) {
    try {
      const parsed = new URL(trackingUrl);
      const targetUrl = parsed.searchParams.get("url");
      if (targetUrl) {
        const u = new URL(decodeURIComponent(targetUrl));
        const host = u.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "").replace(/^shop\./, "");
        if (host && host.includes(".")) {
          return host;
        }
      }
    } catch {}
  }
  const clean = (storeName || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  return clean ? `${clean}.com` : "gocoupon.io";
}

function resolveStoreLogo(storeName: string, trackingUrl?: string, existingLogo?: string): string {
  if (
    existingLogo &&
    typeof existingLogo === "string" &&
    existingLogo.trim() !== "" &&
    !existingLogo.toLowerCase().includes("placeholder")
  ) {
    return existingLogo.trim();
  }
  return "";
}

interface VercelRequest extends IncomingMessage {
  query?: Record<string, string | string[] | undefined>;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (body: unknown) => void;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  try {
    const filePath = path.resolve(process.cwd(), "src/data/live-deals.json");
    const publicPath = path.resolve(process.cwd(), "public/data/live-deals.json");
    let snapshot: { updatedAt?: string; deals?: DealRecord[] } = {};
    if (fs.existsSync(filePath)) {
      snapshot = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    } else if (fs.existsSync(publicPath)) {
      snapshot = JSON.parse(fs.readFileSync(publicPath, "utf-8"));
    }

    const now = Date.now();
    let deals: DealRecord[] = Array.isArray(snapshot.deals) ? snapshot.deals : [];

    // Filter expired deals
    deals = deals.filter((d) => {
      if (d.expiresIn === "Expired") return false;
      const end = parseExpiryTimestamp(d.endDate);
      if (end !== null && end < now) return false;
      return true;
    }).map((d) => ({
      ...d,
      storeLogo: resolveStoreLogo(d.storeName, d.link, d.storeLogo),
    }));

    const query = req.query || {};
    const category = ((query.category as string) || "").toLowerCase().trim();
    const q = ((query.q as string) || "").toLowerCase().trim();
    const store = ((query.store as string) || (query.merchant as string) || "").toLowerCase().trim();
    const badge = (query.badge as string) || "";
    const country = (query.country as string) || "";
    const sortBy = (query.sortBy as string) || "trending";
    const order = (query.order as string) || "desc";
    const rawLimit = parseInt(query.limit as string, 10);
    const rawOffset = parseInt(query.offset as string, 10);

    deals = filterDealsByQuery(deals, { category, store, badge, q, country });
    deals = sortDealsList(deals, sortBy, order);

    const total = deals.length;
    const { items: paginated, limit, offset, hasMore } = paginateList(deals, rawLimit, rawOffset, 100, 2000);

    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=120");
    return res.status(200).json({
      deals: paginated,
      total,
      count: paginated.length,
      page: Math.floor(offset / limit) + 1,
      hasMore,
      isDynamic: true,
      provider: "Cuelinks API v3 (Live Dynamic Feed)",
      lastSyncedAt: snapshot.updatedAt || new Date().toISOString(),
      cached: false,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return res.status(500).json({ error: "Failed to load live deals", message });
  }
}
