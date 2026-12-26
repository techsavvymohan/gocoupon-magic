import { Link } from "@tanstack/react-router";
import { useDeals } from "@/hooks/use-deals";
import { SeoLandingPage, type VerifiedCoupon, type SavingHack, type StorePolicy } from "@/components/site/SeoLandingPage";
import { AffiliateDisclosure } from "@/components/affiliate/AffiliateDisclosure";

export interface MarketDealsHubProps {
  storeName: string;
  routePath: string;
  category: string;
  eyebrow: string;
  title: string;
  description: string;
  bullets: string[];
  countryFilter?: string;
  searchQuery?: string;
  categoryFilter?: string;
  fallbackStoreUrl: string;
  savingHacks: SavingHack[];
  storePolicies: StorePolicy[];
  faqs: Array<{ q: string; a: string }>;
}

const HUB_NAV_LINKS = [
  { label: "US Coupons", to: "/us-coupons" },
  { label: "UK Discount Codes", to: "/uk-coupons" },
  { label: "India Coupons", to: "/india-coupons" },
  { label: "Cupones México", to: "/mx-cupones" },
  { label: "Software Deals", to: "/software-deals" },
  { label: "Hosting Deals", to: "/hosting-deals" },
  { label: "VPN Deals", to: "/vpn-deals" },
] as const;

export function MarketDealsHub(props: MarketDealsHubProps) {
  const { deals, isLoading } = useDeals({
    country: props.countryFilter,
    q: props.searchQuery,
    category: props.categoryFilter,
    limit: 30,
  });

  const verifiedCoupons: VerifiedCoupon[] = deals.map((d, idx) => ({
    code:
      d.code && !["ACTIVATEOFFER", "DEALACTIVATED", "DISCOUNT ACTIVATED"].includes(d.code.toUpperCase())
        ? d.code
        : "",
    discount: d.discount || (d.code ? "Verified Code" : "Active Offer"),
    description: `${d.storeName}: ${d.title}`,
    minSpend: d.minOrder || "No minimum spend",
    category: d.category || props.category,
    expiry: d.expiresIn || "Active Today",
    isExclusive: idx === 0,
    dealLink: d.link,
  }));

  return (
    <SeoLandingPage
      eyebrow={props.eyebrow}
      title={props.title}
      description={
        isLoading && verifiedCoupons.length === 0
          ? `${props.description} Loading live eligible offers...`
          : props.description
      }
      primaryCtaLabel="Browse All Live Offers"
      primaryCtaTo="/offers"
      bullets={props.bullets}
      storeName={props.storeName}
      category={props.category}
      verifiedCoupons={verifiedCoupons}
      savingHacks={props.savingHacks}
      storePolicies={props.storePolicies}
      faqs={props.faqs}
      storeUrl={props.fallbackStoreUrl}
      breadcrumb={[
        { name: "Home", path: "/" },
        { name: props.storeName, path: props.routePath },
      ]}
    >
      <div className="space-y-6">
        <div className="rounded-2xl border border-border bg-card p-6">
          <h2 className="text-lg font-bold text-foreground mb-3">
            Explore Regional &amp; Category Deal Hubs
          </h2>
          <div className="flex flex-wrap gap-2">
            {HUB_NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="inline-flex items-center rounded-full border border-border bg-background px-4 py-1.5 text-sm font-medium text-foreground hover:border-primary hover:text-primary transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
        <AffiliateDisclosure />
      </div>
    </SeoLandingPage>
  );
}
