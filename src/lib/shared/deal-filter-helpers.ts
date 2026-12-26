/**
 * @file src/lib/shared/deal-filter-helpers.ts
 * @description Shared deal filtering, expiry parsing, sorting, and pagination helpers
 * used across Express routes and Vercel serverless API handlers.
 */

export interface FilterableDeal {
  id: string;
  storeName: string;
  storeSlug?: string;
  category?: string;
  title?: string;
  code?: string;
  discount?: string;
  badge?: string;
  expiresIn?: string;
  endDate?: string;
  terms?: string;
  usesCount?: number;
  targetCountry?: string;
}

export interface DealFilterOptions {
  category?: string;
  store?: string;
  badge?: string;
  q?: string;
  country?: string;
}

export function normalizeCountryCode(country?: string): string {
  const c = (country || "").toUpperCase().trim();
  if (!c || c === "ALL") return "";
  if (c === "INDIA" || c === "IN") return "IN";
  if (c === "USA" || c === "US" || c === "UNITED STATES") return "US";
  if (c === "UK" || c === "GB" || c === "UNITED KINGDOM") return "GB";
  if (c === "MEXICO" || c === "MX" || c === "MÉXICO") return "MX";
  if (c === "GLOBAL" || c === "WW" || c === "00" || c === "WORLDWIDE") return "GLOBAL";
  return c;
}

export function matchesCountryFilter(dealTargetCountry?: string, requestedCountry?: string): boolean {
  const reqCode = normalizeCountryCode(requestedCountry);
  if (!reqCode || reqCode === "GLOBAL") return true;

  const rawTarget = (dealTargetCountry || "").trim();
  if (!rawTarget) return true;

  const tokens = rawTarget
    .toUpperCase()
    .split(/[\s,|]+/)
    .map((t) => normalizeCountryCode(t))
    .filter(Boolean);

  if (tokens.length === 0 || tokens.includes("GLOBAL")) return true;
  return tokens.includes(reqCode);
}

export function parseExpiryTimestamp(endDate?: string): number | null {
  if (!endDate) return null;
  const clean = String(endDate).trim();
  if (!clean) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    return new Date(`${clean}T23:59:59.999Z`).getTime();
  }
  if (clean.endsWith("T00:00:00.000Z") || clean.endsWith("T00:00:00Z") || clean.endsWith("T00:00:00+00:00")) {
    const datePart = clean.slice(0, 10);
    return new Date(`${datePart}T23:59:59.999Z`).getTime();
  }
  const parsed = new Date(clean).getTime();
  return isNaN(parsed) ? null : parsed;
}

export function parseDealDiscount(text?: string): number {
  if (!text) return 0;
  const pctMatch = text.match(/([0-9]+)\s*%/);
  if (pctMatch) return parseInt(pctMatch[1], 10);
  const rupeeMatch = text.match(/(?:₹|Rs\.?)\s*([0-9,]+)/i);
  if (rupeeMatch) {
    const val = parseInt(rupeeMatch[1].replace(/,/g, ""), 10);
    return Math.min(100, Math.round(val / 50));
  }
  return 0;
}

export function parseExpiryDays(expiresIn?: string): number {
  if (!expiresIn) return 999;
  if (expiresIn.includes("day left") || expiresIn.includes("1 day")) return 1;
  const match = expiresIn.match(/([0-9]+)\s*days?/i);
  return match ? parseInt(match[1], 10) : 30;
}

export function filterDealsByQuery<T extends FilterableDeal>(deals: T[], options: DealFilterOptions): T[] {
  let result = deals;
  const category = (options.category || "").toLowerCase().trim();
  const store = (options.store || "").toLowerCase().trim();
  const badge = (options.badge || "").toLowerCase().trim();
  const q = (options.q || "").toLowerCase().trim();

  if (category && category !== "all") {
    result = result.filter((d) => {
      const dCat = (d.category || "").toLowerCase();
      return dCat !== "" && (dCat === category || dCat.includes(category) || category.includes(dCat));
    });
  }

  if (store && store !== "all") {
    const cleanStore = store.replace(/[^a-z0-9]/g, "");
    result = result.filter((d) => {
      const dStore = (d.storeName || d.storeSlug || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      return dStore !== "" && (dStore.includes(cleanStore) || cleanStore.includes(dStore));
    });
  }

  if (badge && badge !== "all") {
    result = result.filter((d) => (d.badge || "").toLowerCase() === badge);
  }

  if (q) {
    result = result.filter(
      (d) =>
        (d.title || "").toLowerCase().includes(q) ||
        (d.storeName || "").toLowerCase().includes(q) ||
        (d.code || "").toLowerCase().includes(q) ||
        (d.discount || "").toLowerCase().includes(q) ||
        (d.terms || "").toLowerCase().includes(q)
    );
  }

  if (options.country) {
    result = result.filter((d) => matchesCountryFilter(d.targetCountry, options.country));
  }

  return result;
}

export function sortDealsList<T extends FilterableDeal>(deals: T[], sortBy = "trending", order = "desc"): T[] {
  const sorted = [...deals];
  sorted.sort((a, b) => {
    let diff = 0;
    if (sortBy === "trending") {
      diff = (b.usesCount || 0) - (a.usesCount || 0);
    } else if (sortBy === "discount") {
      diff = parseDealDiscount(b.discount) - parseDealDiscount(a.discount);
    } else if (sortBy === "expiring") {
      diff = parseExpiryDays(a.expiresIn) - parseExpiryDays(b.expiresIn);
    } else if (sortBy === "verified") {
      diff = (a.badge === "Verified" ? -1 : 1) - (b.badge === "Verified" ? -1 : 1);
    } else if (sortBy === "store") {
      diff = (a.storeName || "").localeCompare(b.storeName || "");
    }
    return order === "asc" ? -diff : diff;
  });
  return sorted;
}

export function paginateList<T>(
  items: T[],
  rawLimit?: number,
  rawOffset?: number,
  defaultLimit = 100,
  maxLimit = 2000
): { items: T[]; limit: number; offset: number; hasMore: boolean } {
  const limit =
    rawLimit === undefined || isNaN(rawLimit)
      ? defaultLimit
      : rawLimit <= 0
      ? maxLimit
      : Math.min(rawLimit, maxLimit);
  const offset = rawOffset === undefined || isNaN(rawOffset) ? 0 : Math.max(0, rawOffset);
  const sliced = items.slice(offset, offset + limit);
  return {
    items: sliced,
    limit,
    offset,
    hasMore: offset + limit < items.length,
  };
}
