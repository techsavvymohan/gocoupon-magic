import { createFileRoute } from "@tanstack/react-router";
import { MarketDealsHub } from "@/components/site/MarketDealsHub";
import { createSeoHead } from "@/lib/seo";

const faqs = [
  {
    q: "How much can I save on web hosting deals?",
    a: "Multi-year introductory plans from partners like Hostinger offer up to 75–83% off standard monthly rates plus a free first-year domain.",
  },
  {
    q: "Do hosting discounts apply to renewals?",
    a: "Introductory promotional pricing applies to the initial 12, 24, or 48-month term. Subsequent renewals bill at standard provider rates.",
  },
];

export const Route = createFileRoute("/hosting-deals")({
  head: () =>
    createSeoHead({
      title: "Best Web Hosting Deals & Domain Coupons (2026) | GoCoupon",
      description:
        "Save up to 83% on WordPress, cloud, and VPS hosting plans with verified Hostinger referral discounts and free domain offers.",
      path: "/hosting-deals",
      keywords: "hosting deals, hostinger coupon code, web hosting discounts 2026, domain promo",
    }),
  component: HostingDealsPage,
});

function HostingDealsPage() {
  return (
    <MarketDealsHub
      storeName="Web Hosting Deals"
      routePath="/hosting-deals"
      category="Web Hosting"
      eyebrow="Hosting Deals"
      title="Best Web Hosting Deals & Domain Coupons (2026)"
      description="Get verified savings on WordPress, Cloud, and VPS hosting plans with transparent introductory vs. renewal terms."
      bullets={[
        "Up to 83% off introductory multi-year hosting plans + free domain",
        "Transparent introductory vs. renewal pricing notes",
        "30-day money-back guarantee on qualifying hosting plans",
      ]}
      searchQuery="hostinger"
      fallbackStoreUrl="https://gocoupon.io/hostinger-coupons"
      savingHacks={[
        { title: "Lock 24–48 Month Terms", description: "Longer initial billing cycles lock in the lowest introductory monthly rate before renewal." },
        { title: "Use Free Domain & SSL", description: "Pick plans that bundle a free first-year domain and SSL certificate." },
      ]}
      storePolicies={[
        { label: "Provisioning", value: "Instant Cloud", description: "Hosting & SSL activate immediately after checkout" },
        { label: "Guarantee", value: "30-Day Refund", description: "Risk-free 30-day money-back guarantee" },
      ]}
      faqs={faqs}
    />
  );
}
