/**
 * @file server/routes/admin-defaults.ts
 * @description Default seed configurations and types for the GoCoupon Admin Router.
 */

export interface AdminNotification {
  id: string;
  title: string;
  message: string;
  type: "info" | "success" | "warning";
  timestamp: string;
  read: boolean;
}

export interface StoredAdminUser {
  id: string;
  name: string;
  email: string;
  passwordHash?: string;
  role: "admin" | "editor" | "viewer";
  permissions: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export const defaultSettings = {
  general: {
    siteName: "GoCoupon",
    tagline: "Auto Coupon Applier & Verified Discounts",
    supportEmail: "support@gocoupon.io",
    copyrightText: "© 2026 GoCoupon. All rights reserved.",
  },
  announcement: {
    badge: "OFFERS",
    headline: "970+ Verified Live Deals across 240+ Merchant Stores & Extra 10% Bank Offers",
    ctaLabel: "Explore Now",
    ctaLink: "/offers",
    active: true,
  },
  social: {
    facebook: "https://facebook.com/gocouponapp",
    instagram: "https://instagram.com/gocoupon.io",
    x: "https://twitter.com/gocoupon_in",
    telegram: "",
    youtube: "",
    defaultShareText: "Verified coupons, live price tracking, and instant bank card savings on GoCoupon.",
  },
  seo: {
    titleTemplate: "%s | GoCoupon",
    metaDescription: "Verified coupons, live price comparison, 30-day price history graphs, and auto-applied promo codes.",
    ogTitle: "GoCoupon - Auto Coupon Applier & Verified Discounts",
    ogDescription: "Discover 970+ verified coupons, live price comparison, and use our free Chrome extension.",
    robots: "index,follow",
  },
};

export const defaultHero = {
  eyebrow: "Verified Daily Deals & Live Price Tracker",
  titleLineOne: "Find Your Lowest Price",
  titleAccent: "In 1 Second",
  description: "GoCoupon cross-checks 500+ stores, auto-applies working coupons, exposes fake sales, and stacks bank card discounts. 100% free.",
  searchPlaceholder: "Paste any Amazon, Flipkart or store product link...",
  searchButtonLabel: "Compare Prices",
  memberCountText: "Join 150k+ smart shoppers saving daily",
  slides: [],
  festiveBanner: {
    enabled: false,
    badgeTitle: "Festive Mega-Sales 2026:",
    message: "Amazon Great Indian Festival & Flipkart Big Billion Days verified codes live!",
    linkText: "Explore Deals",
    linkUrl: "/featured-deals",
    colorScheme: "amber",
    showPingDot: true,
    expiresAt: "",
  },
};

export const defaultEvents = [
  {
    id: "evt-1",
    name: "Big Billion Days 2026",
    slug: "big-billion-days",
    keyword: "flipkart big billion days coupons",
    seoTitle: "Flipkart Big Billion Days 2026 Coupons & Bank Offers – GoCoupon",
    seoDescription: "Exclusive 10% instant discount on Axis & ICICI cards + up to 80% off on smartphones & electronics.",
    shortDescription: "India's biggest annual festive shopping festival.",
    longDescription: "Uncover verified coupon codes and stackable bank discounts during Big Billion Days.",
    status: "enabled",
    startDate: "2026-10-01",
    endDate: "2026-10-10",
  },
  {
    id: "evt-2",
    name: "Great Indian Festival 2026",
    slug: "great-indian-festival",
    keyword: "amazon great indian festival coupons",
    seoTitle: "Amazon Great Indian Festival 2026 Promo Codes – GoCoupon",
    seoDescription: "Verified Amazon promo codes, 10% instant discount with SBI cards, and coupon voucher clipping.",
    shortDescription: "Amazon India's blockbuster annual mega sale.",
    longDescription: "Shop smarter with real-time price history graphs and verified card rebates on Amazon.",
    status: "enabled",
    startDate: "2026-10-02",
    endDate: "2026-10-12",
  },
  {
    id: "evt-3",
    name: "Black Friday & Cyber Monday 2026",
    slug: "black-friday-deals",
    keyword: "black friday promo codes 2026",
    seoTitle: "Black Friday & Cyber Monday 2026 Deals | GoCoupon",
    seoDescription: "Huge tech, fashion, and gadget markdowns across Amazon, Walmart, Best Buy, and Target.",
    shortDescription: "Global holiday savings weekend.",
    longDescription: "Automated coupon testing and 30-day baseline tracker to detect fake pre-Black Friday markups.",
    status: "enabled",
    startDate: "2026-11-27",
    endDate: "2026-11-30",
  },
];

export const defaultUsers: StoredAdminUser[] = [
  {
    id: "usr-surya",
    name: "Surya",
    email: "surya@gocoupon.io",
    passwordHash: "b8ea855a7e7dde790609366079cdc175:a54f59ac44f2a95cf87ac319eea58b479e921f622c699ed266def7964ab35a350daf10cc7aeb8af55a16f5bf092c319aa8f7ccc082cfddd66aecc3c57bdec9c8",
    role: "admin",
    permissions: ["dashboard", "offers", "stores", "categories", "products", "blogs", "events", "hero", "sections", "users", "settings"],
    isActive: true,
    createdAt: "2026-09-14T19:38:00.000Z",
  },
  {
    id: "usr-mohan",
    name: "Mohan",
    email: "mohan@gocoupon.io",
    passwordHash: "775abcc661a77c8a794bf554d2c0eb81:ea5c6d70a9b7617e75ebe7d1f5ebd2d50d6e3ce8b10f5cb1ab165829bb67a664685edc9a3e4fed29f5f121c0527ceaea6d30eae03a86e924b0bf0207fb28ff5c",
    role: "admin",
    permissions: ["dashboard", "offers", "stores", "categories", "products", "blogs", "events", "hero", "sections", "users", "settings"],
    isActive: true,
    createdAt: "2026-09-14T19:38:00.000Z",
  },
];
