import { createFileRoute } from "@tanstack/react-router";
import { MarketDealsHub } from "@/components/site/MarketDealsHub";
import { createSeoHead } from "@/lib/seo";

const faqs = [
  {
    q: "Are software deals valid for new and existing users?",
    a: "Most SaaS and creative software discounts apply to new annual subscriptions or first-time workspaces; check each offer's terms before checkout.",
  },
  {
    q: "Do I need a promo code for Wondershare or AI software deals?",
    a: "Many software partners apply the promotional pricing automatically through the partner link, while select plans include an additional promo code.",
  },
];

export const Route = createFileRoute("/software-deals")({
  head: () =>
    createSeoHead({
      title: "Best Software Deals & SaaS Promo Codes (2026) | GoCoupon",
      description:
        "Save on video editing, productivity, and AI software subscriptions with verified Wondershare, SaaS, and creator tool discounts.",
      path: "/software-deals",
      keywords: "software deals, saas promo codes, wondershare discount, ai tool coupons 2026",
    }),
  component: SoftwareDealsPage,
});

function SoftwareDealsPage() {
  return (
    <MarketDealsHub
      storeName="Software & SaaS Deals"
      routePath="/software-deals"
      category="Software"
      eyebrow="Software & SaaS"
      title="Best Software Deals & SaaS Promo Codes (2026)"
      description="Compare active software discounts, introductory annual pricing, and verified SaaS partner offers."
      bullets={[
        "Verified discounts on Wondershare, AI tools, and creator SaaS",
        "Clear distinction between introductory term pricing and renewals",
        "Instant digital license delivery worldwide",
      ]}
      searchQuery="software"
      fallbackStoreUrl="https://gocoupon.io/offers"
      savingHacks={[
        { title: "Choose Annual Billing", description: "Annual SaaS plans typically save 20–40% compared to monthly renewals." },
        { title: "Check Renewal Terms", description: "Introductory discounts often apply to the first billing term—review renewal rates before subscribing." },
      ]}
      storePolicies={[
        { label: "Delivery", value: "Instant Digital", description: "License keys and workspace access activate immediately" },
        { label: "Refunds", value: "14–30 Days", description: "Money-back guarantee on most annual SaaS plans" },
      ]}
      faqs={faqs}
    />
  );
}
