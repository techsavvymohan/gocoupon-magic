import { createFileRoute } from "@tanstack/react-router";
import { MarketDealsHub } from "@/components/site/MarketDealsHub";
import { createSeoHead } from "@/lib/seo";

const faqs = [
  {
    q: "How do VPN subscription discounts work?",
    a: "VPN providers offer their steepest discounts (often 60–80% off) on 1-year and 2-year plans compared to month-to-month billing.",
  },
  {
    q: "Do VPN deals include a money-back guarantee?",
    a: "Most major VPN providers include a 30-day risk-free refund window on multi-month and annual subscriptions.",
  },
];

export const Route = createFileRoute("/vpn-deals")({
  head: () =>
    createSeoHead({
      title: "Best VPN Deals & Privacy Subscription Coupons (2026) | GoCoupon",
      description:
        "Compare active VPN discounts, 2-year subscription savings, and verified privacy software promo codes on GoCoupon.",
      path: "/vpn-deals",
      keywords: "vpn deals, vpn promo codes, best vpn discount 2026",
    }),
  component: VpnDealsPage,
});

function VpnDealsPage() {
  return (
    <MarketDealsHub
      storeName="VPN & Privacy Deals"
      routePath="/vpn-deals"
      category="Privacy & VPN"
      eyebrow="VPN Deals"
      title="Best VPN Deals & Privacy Subscription Coupons (2026)"
      description="Save on annual and 2-year VPN subscriptions with clear term lengths, device limits, and refund-window details."
      bullets={[
        "Multi-year VPN & privacy suite discounts (up to 65–80% off)",
        "Clear subscription term length & renewal details",
        "30-day money-back guarantee on most annual plans",
      ]}
      searchQuery="vpn"
      fallbackStoreUrl="https://gocoupon.io/offers"
      savingHacks={[
        { title: "2-Year Plans Save Most", description: "Two-year VPN plans typically cut the effective monthly cost by 65–80%." },
        { title: "Check Device Limits", description: "Look for plans covering 5–10 simultaneous devices across desktop and mobile." },
      ]}
      storePolicies={[
        { label: "Activation", value: "Instant App", description: "Works across Windows, macOS, iOS, and Android" },
        { label: "Refunds", value: "30-Day Window", description: "Risk-free refund guarantee on qualifying plans" },
      ]}
      faqs={faqs}
    />
  );
}
