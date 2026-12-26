/**
 * @file server/workers/price-watcher.ts
 * @description 24/7 In-Process Background Worker for GoCoupon VPS Server.
 *
 * Runs periodically inside the persistent Node.js process:
 * - Checks registered price alerts
 * - Automatically purges expired cache entries
 */

import { memoryAlertRegistrations } from "../routes/alerts.js";
import { alertsDb, dealsDb, queryPg, pruneExpiredCoupons } from "../services/db.js";
import { sendPriceDropEmail } from "../services/email.js";
import { lookupLiveProductPrice } from "../services/price-lookup.js";
import {
  syncLiveCuelinksDeals,
  syncCuelinksTransactions,
  fetchCuelinksCampaigns,
  getCuelinksConfig,
  getLiveDealsPool,
} from "../services/providers/cuelinks-client.js";
import { syncAdmitadDeals, getAdmitadConfig } from "../services/providers/admitad-client.js";
import { syncCjDeals, getCjConfig } from "../services/providers/cj-client.js";

let watcherInterval: NodeJS.Timeout | null = null;
let telegramInterval: NodeJS.Timeout | null = null;
let admitadTickCount = 0; // Run Admitad sync every 4th Cuelinks tick (~60 min)

export function startBackgroundWorkers(intervalMs: number = 15 * 60 * 1000) {
  if (watcherInterval) {
    return;
  }

  console.log(`⏱️ [Worker] 24/7 Dynamic Cuelinks & Price Watcher started (interval: ${intervalMs / 1000}s)`);

  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // STEP 0: Restore admin & featured deals from Supabase on startup
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  setTimeout(async () => {
    try {
      const { supabaseAdmin } = await import("../services/db.js");
      if (supabaseAdmin) {
        console.log("🔄 [Worker] Restoring admin & featured deals from Supabase...");
        const { data, error } = await supabaseAdmin
          .from("gocoupon_deals")
          .select("*")
          .or("source.eq.admin,is_featured.eq.true,campaign_source.eq.manual")
          .order("featured_priority", { ascending: true });

        if (error) {
          console.warn("⚠️ [Worker] Could not restore admin deals from Supabase:", error.message);
        } else if (data && data.length > 0) {
          // Map snake_case DB columns → camelCase DealRecord
          const { getLiveDeals, setLiveDeals } = await import("../../src/lib/server-data/deals-db.js");
          type DealRecordType = ReturnType<typeof getLiveDeals>[number];
          const { setLiveDealsPool } = await import("../services/providers/cuelinks-client.js");

          const adminDeals: DealRecordType[] = (data as Array<Record<string, unknown>>).map((d) => ({
            id: String(d.id || ""),
            storeName: String(d.store_name || ""),
            storeSlug: String(d.store_slug || ""),
            storeLogo: d.store_logo ? String(d.store_logo) : undefined,
            title: String(d.title || ""),
            code: String(d.code || ""),
            discount: String(d.discount || ""),
            category: String(d.category || "General") as DealRecordType["category"],
            badge: String(d.badge || "Verified") as DealRecordType["badge"],
            verified: Boolean(d.verified),
            verifiedDate: String(d.verified_date || ""),
            expiresIn: String(d.expires_in || ""),
            endDate: d.end_date ? String(d.end_date) : undefined,
            minOrder: d.min_order ? String(d.min_order) : undefined,
            terms: String(d.terms || ""),
            link: String(d.link || ""),
            usesCount: Number(d.uses_count || 0),
            rating: d.rating !== undefined ? Number(d.rating) : undefined,
            votesCount: d.votes_count !== undefined ? Number(d.votes_count) : undefined,
            source: d.source ? String(d.source) : undefined,
            status: d.status ? (String(d.status) as DealRecordType["status"]) : undefined,
            type: d.type ? (String(d.type) as DealRecordType["type"]) : undefined,
            isFeatured: Boolean(d.is_featured),
            featuredPriority: d.featured_priority !== undefined ? Number(d.featured_priority) : undefined,
            campaignSource: d.campaign_source ? String(d.campaign_source) : undefined,
            verificationStatus: d.verification_status ? String(d.verification_status) : undefined,
          }));

          // Merge into the existing pool (never overwrite — only add missing)
          const currentDeals = getLiveDeals();
          const dealMap = new Map(currentDeals.map((d) => [String(d.id), d]));
          let added = 0;
          for (const d of adminDeals) {
            if (!dealMap.has(String(d.id))) {
              dealMap.set(String(d.id), d);
              added++;
            }
          }
          const merged = Array.from(dealMap.values());
          setLiveDeals(merged);
          setLiveDealsPool(merged);
          console.log(`✅ [Worker] Restored ${adminDeals.length} admin/featured deals from Supabase (${added} newly added to memory).`);
        } else {
          console.log("ℹ️ [Worker] No admin/featured deals found in Supabase yet.");
        }
      } else {
        console.warn("⚠️ [Worker] supabaseAdmin not available — admin deal restore skipped.");
      }
    } catch (err: unknown) {
      console.warn("⚠️ [Worker] Admin deal restore from Supabase failed:", err instanceof Error ? err.message : String(err));
    }
  }, 500); // Run FIRST, 500ms after boot

  // Initial Admitad & CJ high-payout sync 2s after boot (Cuelinks ingestion opt-in only)
  setTimeout(async () => {
    try {
      const admitadConfig = getAdmitadConfig();
      if (admitadConfig.isConfigured) {
        console.log("🌍 [Worker] Bootstrapping Admitad international & high-payout deals sync...");
        const result = await syncAdmitadDeals();
        console.log(`✅ [Worker] Admitad boot sync done: ${result.synced} deals merged.`);
      }

      const cjConfig = getCjConfig();
      if (cjConfig.isConfigured) {
        console.log("🌐 [Worker] Bootstrapping CJ Affiliate high-payout deals sync...");
        const cjResult = await syncCjDeals();
        console.log(`✅ [Worker] CJ boot sync done: ${cjResult.synced} deals merged.`);
      }

      if (process.env.ENABLE_CUELINKS_INGESTION === "true") {
        const config = getCuelinksConfig();
        if (config.isConfigured) {
          console.log("🔥 [Worker] Bootstrapping Cuelinks live deals sync (opt-in enabled)...");
          await Promise.allSettled([
            syncLiveCuelinksDeals(0),
            fetchCuelinksCampaigns({ limit: 50 }),
          ]);
        }
      } else {
        console.log("ℹ️ [Worker] Cuelinks deal ingestion paused (focusing on Admitad, CJ & Direct International partners).");
      }

      const liveDeals = getLiveDealsPool();
      if (liveDeals.length > 0) {
        const upserted = await dealsDb.upsertDeals(liveDeals);
        console.log(`⚡ [Worker] Synced ${upserted} live deals to Supabase PostgreSQL.`);
      }
    } catch (err: unknown) {
      console.warn("⚠️ [Worker] Initial affiliate sync failed:", err instanceof Error ? err.message : String(err));
    }
  }, 2000);

  // Sync recent Cuelinks transactions (for legacy reconciliation) 10s after boot
  setTimeout(async () => {
    try {
      syncCuelinksTransactions().catch((e) => console.warn("⚠️ [Worker] Boot Cuelinks transaction sync notice:", e.message));
    } catch (err: unknown) {
      console.warn("⚠️ [Worker] Transaction sync notice:", err instanceof Error ? err.message : String(err));
    }
  }, 10000);

  // Telegram Automated Deal Broadcast & Expired Message Cleanup
  setTimeout(async () => {
    try {
      const { getTelegramConfig, postNextTopDeal, cleanupExpiredTelegramPosts } = await import("../telegram-bot/index.js");
      const tgConfig = getTelegramConfig();
      if (tgConfig.isConfigured && tgConfig.autoPostEnabled) {
        console.log(`📢 [TelegramBot] Automated deal broadcaster active (channel: ${tgConfig.channelId}, interval: ${tgConfig.intervalMinutes}m)`);
        setTimeout(async () => {
          await cleanupExpiredTelegramPosts().catch((e) => console.warn("[TelegramBot] Initial cleanup error:", e.message));
          postNextTopDeal().catch((e) => console.warn("[TelegramBot] Initial post error:", e.message));
        }, 30000);
        telegramInterval = setInterval(async () => {
          await cleanupExpiredTelegramPosts().catch((e) => console.warn("[TelegramBot] Periodic cleanup error:", e.message));
          postNextTopDeal().catch((e) => console.warn("[TelegramBot] Periodic post error:", e.message));
        }, tgConfig.intervalMinutes * 60 * 1000);
        if (telegramInterval.unref) telegramInterval.unref();
      }
    } catch (err: unknown) {
      console.warn("[TelegramBot] Worker init notice:", err instanceof Error ? err.message : String(err));
    }
  }, 5000);

  watcherInterval = setInterval(async () => {
    admitadTickCount++;

    // 0. Auto-prune expired deals and coupons from Supabase & live pool
    pruneExpiredCoupons().catch((e: unknown) => console.warn("[Worker] Expired pruner notice:", e instanceof Error ? e.message : String(e)));
    try {
      // 1. Primary 24/7 Sync: Admitad International & CJ Affiliate high-payout deals
      const admitadConfig = getAdmitadConfig();
      if (admitadConfig.isConfigured) {
        await syncAdmitadDeals().catch((e: Error) =>
          console.warn("⚠️ [Worker] Admitad sync error:", e.message)
        );
      }

      const cjConfig = getCjConfig();
      if (cjConfig.isConfigured && admitadTickCount % 2 === 0) {
        await syncCjDeals().catch((e: Error) =>
          console.warn("⚠️ [Worker] CJ sync error:", e.message)
        );
      }

      // Cuelinks ingestion is opt-in only (ENABLE_CUELINKS_INGESTION=true)
      if (process.env.ENABLE_CUELINKS_INGESTION === "true") {
        const config = getCuelinksConfig();
        if (config.isConfigured) {
          await Promise.allSettled([
            syncLiveCuelinksDeals(0),
            fetchCuelinksCampaigns({ limit: 40 }),
          ]);
        }
      }

      const liveDeals = getLiveDealsPool();
      if (liveDeals.length > 0) {
        await dealsDb.upsertDeals(liveDeals).catch((e) =>
          console.warn("⚠️ [Worker] Supabase deals sync error:", e?.message)
        );
      }
      const { cleanupExpiredTelegramPosts } = await import("../telegram-bot/index.js");
      await cleanupExpiredTelegramPosts().catch((e) =>
        console.warn("⚠️ [TelegramBot] Post-sync cleanup error:", e?.message)
      );

      // 2. Supabase Keep-Alive Heartbeat: ensures Supabase Free Tier never auto-pauses due to 7-day inactivity
      await queryPg("SELECT 1").catch((e) =>
        console.warn("⚠️ [Worker] Supabase keep-alive ping notice:", e?.message)
      );

      // 3. Hourly Cuelinks transactions reconciliation (every 4th tick = 60 min)
      if (admitadTickCount % 4 === 0) {
        syncCuelinksTransactions().catch((e: Error) =>
          console.warn("⚠️ [Worker] Cuelinks transactions sync error:", e.message)
        );
      }

      // 3. Check active price alerts & dispatch automated notification emails
      let activeAlerts = await alertsDb.getActiveAlerts().catch(() => []);
      if (!activeAlerts || activeAlerts.length === 0) {
        activeAlerts = Array.from(memoryAlertRegistrations.values()).filter((a) => a.active);
      }

      if (activeAlerts.length > 0) {
        console.log(`🔍 [Worker] Checking ${activeAlerts.length} active price alerts...`);
        for (const alert of activeAlerts) {
          const liveCheck = await lookupLiveProductPrice(alert);
          if (liveCheck.found && liveCheck.price !== null && liveCheck.price <= alert.targetPrice) {
            console.log(
              `🔔 [Worker] Target met for ${alert.productTitle}: live ₹${liveCheck.price} <= target ₹${alert.targetPrice} (${liveCheck.source})`
            );

            if (alert.email) {
              sendPriceDropEmail({
                to: alert.email,
                productTitle: alert.productTitle,
                storeName: alert.store || "Amazon / Flipkart",
                currentPrice: liveCheck.price,
                targetPrice: alert.targetPrice,
                productUrl: `https://gocoupon.io/compare?q=${encodeURIComponent(alert.productTitle)}`,
              }).catch((err) => console.error("[Worker Email Dispatch Error]:", err.message));
            }

            // Flag as alerted in memory and persist deactivation in PostgreSQL
            alert.active = false;
            memoryAlertRegistrations.set(alert.id, alert);
            alertsDb.deactivateAlert(alert.id).catch((err) =>
              console.warn("[Worker] Failed to deactivate alert in DB:", err?.message)
            );
          }
        }
      }
    } catch (err: unknown) {
      console.error("❌ [Worker] Error running background 24/7 sync:", err instanceof Error ? err.message : String(err));
    }
  }, intervalMs);

  if (watcherInterval.unref) {
    watcherInterval.unref();
  }
}

export function stopBackgroundWorkers() {
  if (watcherInterval) {
    clearInterval(watcherInterval);
    watcherInterval = null;
    console.log("🛑 [Worker] Background Price Watcher stopped.");
  }
  if (telegramInterval) {
    clearInterval(telegramInterval);
    telegramInterval = null;
    console.log("🛑 [Worker] Telegram auto-poster stopped.");
  }
}
