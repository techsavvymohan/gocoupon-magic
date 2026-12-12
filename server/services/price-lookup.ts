/**
 * @file server/services/price-lookup.ts
 * @description Live price lookup helper for Price Drop Alerts.
 * Checks real product URL metadata or live Google Shopping (SerpApi) prices,
 * ignoring synthetic/sandbox fallback data so alerts only fire on genuine price drops.
 */

import { searchGoogleShopping } from "./providers/serpapi-client.js";
import { resolveLiveUrlAndCompetitors } from "../../src/lib/services/url-metadata-extractor.js";

export interface LivePriceCheckResult {
  found: boolean;
  price: number | null;
  source: string;
}

export async function lookupLiveProductPrice(alert: {
  productId: string;
  productTitle: string;
  store?: string;
}): Promise<LivePriceCheckResult> {
  // 1. If productId is a direct product URL, extract live page metadata
  if (/^https?:\/\//i.test(alert.productId)) {
    try {
      const res = await resolveLiveUrlAndCompetitors(alert.productId);
      const price = res?.metadata?.price;
      if (typeof price === "number" && price > 0) {
        return { found: true, price, source: "live_url_metadata" };
      }
    } catch (err: any) {
      console.warn("[PriceLookup] URL metadata check failed:", err?.message || err);
    }
  }

  // 2. Otherwise query SerpApi Google Shopping (skipping synthetic sandbox responses)
  const query = (alert.productTitle || "").trim();
  if (query.length >= 2) {
    try {
      const serpRes = await searchGoogleShopping({ query, country: "in" });
      if (serpRes.source !== "serpapi_sandbox" && Array.isArray(serpRes.offers) && serpRes.offers.length > 0) {
        const storeLower = (alert.store || "").toLowerCase();
        const storeMatched = storeLower
          ? serpRes.offers.filter(
              (o) =>
                o.price > 0 &&
                (o.merchantName.toLowerCase().includes(storeLower) || storeLower.includes(o.merchantName.toLowerCase()))
            )
          : [];
        const candidates = storeMatched.length > 0 ? storeMatched : serpRes.offers.filter((o) => o.price > 0);
        if (candidates.length > 0) {
          const lowest = Math.min(...candidates.map((o) => o.price));
          return { found: true, price: lowest, source: serpRes.source };
        }
      }
    } catch (err: any) {
      console.warn("[PriceLookup] SerpApi price check failed:", err?.message || err);
    }
  }

  return { found: false, price: null, source: "unavailable" };
}
