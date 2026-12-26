import { createFileRoute } from "@tanstack/react-router";
import { MarketDealsHub } from "@/components/site/MarketDealsHub";
import { createSeoHead } from "@/lib/seo";

const faqs = [
  {
    q: "Which Indian brands are live on GoCoupon?",
    a: "GoCoupon features verified Indian partner offers from Bewakoof, Lenovo India, Acer India, Asus India, Palmonas, Mivi, Hostinger India, and more.",
  },
  {
    q: "Can I stack bank card offers in India?",
    a: "Yes, many Indian merchants allow stacking instant HDFC, ICICI, SBI, and Axis bank card discounts on top of active store offers.",
  },
];

export const Route = createFileRoute("/india-coupons")({
  head: () =>
    createSeoHead({
      title: "India Coupons & Verified Promo Codes (2026) | GoCoupon",
      description:
        "Find active Indian coupon codes, laptop deals, fashion discounts, and verified INR offers from Bewakoof, Lenovo India, Acer, Asus, and Palmonas.",
      path: "/india-coupons",
      keywords: "india coupons, indian promo codes, bewakoof coupons, lenovo india offers",
    }),
  component: IndiaCouponsPage,
});

function IndiaCouponsPage() {
  return (
    <MarketDealsHub
      storeName="India Coupons & Offers"
      routePath="/india-coupons"
      category="India"
      eyebrow="India Deals Hub"
      title="India Coupons & Verified INR Offers (2026)"
      description="Shop India-approved affiliate deals across Bewakoof, Lenovo India, Acer, Asus, Mivi, Palmonas, and more."
      bullets={[
        "India-approved campaigns with INR pricing and pan-India delivery",
        "Stackable with HDFC, ICICI, SBI, Axis & UPI instant discounts",
        "Expired offers automatically pruned from active listings",
      ]}
      countryFilter="IN"
      fallbackStoreUrl="https://gocoupon.io/offers"
      savingHacks={[
        { title: "Stack UPI & Bank Cards", description: "Combine store offers with HDFC, SBI, ICICI, or Axis instant card discounts." },
        { title: "Use Verified Partner Links", description: "Click directly through GoCoupon so merchant tracking and savings activate properly." },
      ]}
      storePolicies={[
        { label: "Region", value: "India (INR)", description: "Pan-India shipping & UPI / Card / NetBanking support" },
        { label: "Returns", value: "7–15 Days", description: "Standard Indian D2C & electronics return windows" },
      ]}
      faqs={faqs}
    />
  );
}
