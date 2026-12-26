import { createFileRoute } from "@tanstack/react-router";
import { MarketDealsHub } from "@/components/site/MarketDealsHub";
import { createSeoHead } from "@/lib/seo";

const faqs = [
  {
    q: "Which US stores have active deals on GoCoupon?",
    a: "GoCoupon aggregates live US-eligible offers from Walmart US, CASETiFY, Wondershare, Hostinger, ExpressVPN, and verified international partners.",
  },
  {
    q: "Are US coupon codes verified before checkout?",
    a: "Yes. Codes imported from live affiliate feeds are checked against expiration timestamps, and automatic deal links route directly to the merchant.",
  },
];

export const Route = createFileRoute("/us-coupons")({
  head: () =>
    createSeoHead({
      title: "US Coupons & Promo Codes (2026) — Verified Deals | GoCoupon",
      description:
        "Discover active US coupon codes, Walmart US rollbacks, software deals, and verified online store discounts curated for US shoppers.",
      path: "/us-coupons",
      keywords: "us coupons, usa promo codes, walmart us deals, us discount codes 2026",
    }),
  component: UsCouponsPage,
});

function UsCouponsPage() {
  return (
    <MarketDealsHub
      storeName="US Coupons & Deals"
      routePath="/us-coupons"
      category="United States"
      eyebrow="US Deals Hub"
      title="US Coupons & Verified Promo Codes (2026)"
      description="Browse active United States deals filtered for US merchant availability across Walmart US, tech, fashion, and SaaS in USD."
      bullets={[
        "Live US-eligible retail, SaaS, and electronics offers",
        "Filtered for USD checkout and US shipping availability",
        "Direct tracked merchant links with zero expired clutter",
      ]}
      countryFilter="US"
      fallbackStoreUrl="https://gocoupon.io/offers"
      savingHacks={[
        { title: "Check USD Eligibility", description: "All offers on this page are filtered for US shipping and USD checkout." },
        { title: "Combine Promo + Cashback", description: "Use verified coupon codes alongside US credit card portal rewards." },
      ]}
      storePolicies={[
        { label: "Region", value: "United States (USD)", description: "Eligible for US billing and domestic shipping" },
        { label: "Returns", value: "14–30 Days", description: "Standard US merchant return policies apply" },
      ]}
      faqs={faqs}
    />
  );
}
