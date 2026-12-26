import { createFileRoute } from "@tanstack/react-router";
import { MarketDealsHub } from "@/components/site/MarketDealsHub";
import { createSeoHead } from "@/lib/seo";

const faqs = [
  {
    q: "How do UK discount codes work on GoCoupon?",
    a: "Click any UK-eligible offer to activate the tracked merchant link and reveal the promo code if one is required at checkout.",
  },
  {
    q: "Are these offers valid for UK billing and shipping?",
    a: "Yes, this hub filters for GB/UK and global multi-region campaigns supporting UK checkout in GBP.",
  },
];

export const Route = createFileRoute("/uk-coupons")({
  head: () =>
    createSeoHead({
      title: "UK Discount Codes & Voucher Deals (2026) | GoCoupon",
      description:
        "Save in GBP with verified UK discount codes, voucher offers, tech deals, and global software subscriptions available in the United Kingdom.",
      path: "/uk-coupons",
      keywords: "uk discount codes, uk voucher codes, uk promo codes 2026, british online deals",
    }),
  component: UkCouponsPage,
});

function UkCouponsPage() {
  return (
    <MarketDealsHub
      storeName="UK Discount Codes"
      routePath="/uk-coupons"
      category="United Kingdom"
      eyebrow="UK Deals Hub"
      title="UK Discount Codes & Verified Voucher Deals (2026)"
      description="Explore active UK-compatible deals across electronics, fashion, hosting, and software subscriptions in GBP."
      bullets={[
        "Filtered for United Kingdom (GB) and global multi-geo offers",
        "Supports GBP pricing and UK delivery eligibility",
        "Tracked merchant links updated automatically",
      ]}
      countryFilter="GB"
      fallbackStoreUrl="https://gocoupon.io/offers"
      savingHacks={[
        { title: "Verify GBP Pricing", description: "Check UK storefront currency and VAT-inclusive pricing at checkout." },
        { title: "Auto-Applied Offers", description: "Many UK partner deals apply automatically via our tracked merchant link." },
      ]}
      storePolicies={[
        { label: "Region", value: "United Kingdom (GBP)", description: "Eligible for UK billing and delivery" },
        { label: "Returns", value: "14–30 Days", description: "UK Consumer Rights & merchant return policies apply" },
      ]}
      faqs={faqs}
    />
  );
}
