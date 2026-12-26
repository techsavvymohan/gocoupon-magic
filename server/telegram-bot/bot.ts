/**
 * @file server/telegram-bot/bot.ts
 * @description Core Telegram Bot Engine for broadcasting verified loot deals and coupons.
 */

import fs from "node:fs";
import path from "node:path";
import { getTelegramConfig } from "./config.js";
import { getLiveDealsPool, isDealValid } from "../services/providers/cuelinks-client.js";
import { parseExpiryTimestamp } from "../../src/lib/shared/deal-filter-helpers.js";
import type { DealRecord } from "../../src/lib/server-data/deals-db.js";
import { DIRECT_AFFILIATE_DEALS } from "../../src/lib/server-data/direct-affiliates.js";

const DATA_DIR = path.resolve(process.cwd(), "server", "data");
const POSTS_FILE = path.join(DATA_DIR, "telegram-posts.json");

export interface PostedTelegramRecord {
  dealId: string;
  dedupKey?: string;
  title: string;
  storeName?: string;
  code?: string;
  endDate?: string;
  chatId?: string;
  messageId?: number;
  timestamp: number;
  deleted?: boolean;
}

function getDealDedupKey(deal: { storeName?: string; code?: string; title?: string }): string {
  const store = (deal.storeName || "").toLowerCase().trim();
  const code = (deal.code || "").toUpperCase().trim();
  const title = (deal.title || "").toLowerCase().slice(0, 40).replace(/[^a-z0-9]/g, "");
  return `${store}_${code}_${title}`;
}

// Permanent in-memory sets & history so posted coupons are never repeated
const postedDealIds = new Set<string>();
const postedDedupKeys = new Set<string>();
let postedHistory: PostedTelegramRecord[] = [];

// Hydrate all previously posted deals from disk on boot (no 24h expiry!)
try {
  if (fs.existsSync(POSTS_FILE)) {
    const raw = JSON.parse(fs.readFileSync(POSTS_FILE, "utf-8"));
    if (Array.isArray(raw)) {
      postedHistory = raw.filter((item): item is PostedTelegramRecord => Boolean(item && item.dealId));
      for (const item of postedHistory) {
        postedDealIds.add(String(item.dealId));
        if (item.dedupKey) {
          postedDedupKeys.add(item.dedupKey);
        } else if (item.title) {
          postedDedupKeys.add(getDealDedupKey(item));
        }
      }
    }
  }
} catch (err: unknown) {
  console.warn("[TelegramBot] Error hydrating posted deals:", err instanceof Error ? err.message : String(err));
}

function savePostedHistory() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(POSTS_FILE, JSON.stringify(postedHistory, null, 2), "utf-8");
  } catch (err: unknown) {
    console.warn("[TelegramBot] Error saving post to disk:", err instanceof Error ? err.message : String(err));
  }
}

function persistPostedDeal(deal: DealRecord, chatId: string, messageId?: number) {
  const dealId = String(deal.id);
  const dedupKey = getDealDedupKey(deal);
  postedDealIds.add(dealId);
  postedDedupKeys.add(dedupKey);

  postedHistory.unshift({
    dealId,
    dedupKey,
    title: deal.title,
    storeName: deal.storeName,
    code: deal.code || undefined,
    endDate: deal.endDate || undefined,
    chatId,
    messageId,
    timestamp: Date.now(),
    deleted: false,
  });

  savePostedHistory();
}

/**
 * Formats a deal into an eye-catching, high-converting Telegram HTML post
 * with clear attribution call-to-actions.
 */
export function formatDealTelegram(deal: DealRecord): {
  html: string;
  redirectUrl: string;
  buttonText: string;
} {
  const store = escapeHtml(deal.storeName || "Partner Store");
  const title = escapeHtml(deal.title || "Exclusive Verified Deal");
  const discount = escapeHtml(deal.discount || "Special Offer");
  const code = deal.code ? escapeHtml(deal.code.trim().toUpperCase()) : "";
  const rating = deal.rating ? `⭐ <b>Rating:</b> ${deal.rating}/5 (Verified)\n` : "";
  const uses = deal.usesCount ? `👥 <b>Used:</b> ${deal.usesCount}+ shoppers today\n` : "";

  const appUrl = (process.env.APP_URL || "https://gocoupon.io").replace(/\/$/, "");
  const destinationUrl = ((deal as any).link || (deal as any).url || (deal as any).affiliateUrl || "").trim();

  // Construct high-precision parameters so the redirect engine knows the exact merchant destination
  const params = new URLSearchParams();
  params.set("dealId", String(deal.id));
  if (destinationUrl) {
    params.set("url", destinationUrl);
  }
  if (deal.storeName) {
    params.set("store", deal.storeName);
  }
  if (deal.storeSlug) {
    params.set("slug", deal.storeSlug);
  }
  if (deal.code) {
    params.set("code", deal.code);
  }
  params.set("source", "telegram");

  const redirectUrl = `${appUrl}/api/redirect/deal?${params.toString()}`;

  const hasCode = Boolean(code && code !== "NO CODE" && code !== "DIRECT DEAL");

  let msg = `🔥 <b>LOOT DEAL: ${title}</b>\n`;
  msg += `━━━━━━━━━━━━━━━━━━━━━━\n`;
  msg += `🏬 <b>Store:</b> ${store}\n`;
  msg += `💰 <b>Discount:</b> <b>${discount}</b>\n`;

  if (hasCode) {
    msg += `🎟️ <b>Coupon Code:</b> 🔒 <b>Exclusive Code</b> <i>(Unlock via button below)</i>\n`;
  }

  msg += rating;
  msg += uses;
  msg += `━━━━━━━━━━━━━━━━━━━━━━\n`;
  msg += `🛍️ <b>How to Avail Discount:</b>\n`;
  if (hasCode) {
    msg += `1️⃣ Tap <b>"Claim Deal & Activate Code"</b> button below\n`;
    msg += `2️⃣ Offer & coupon discount activate instantly on the store\n\n`;
  } else {
    msg += `1️⃣ Tap <b>"Claim Deal & Activate Offer"</b> button below\n`;
    msg += `2️⃣ Discount will be automatically applied on the store\n\n`;
  }
  msg += `⚡ <i>Verified & Hand-Picked by <a href="${appUrl}">GoCoupon.io</a></i>`;

  return {
    html: msg,
    redirectUrl,
    buttonText: hasCode ? `🛒 Claim Deal & Activate Code ➔` : `🛒 Grab Deal Now ➔`,
  };
}

export function formatDealTelegramHtml(deal: DealRecord): string {
  return formatDealTelegram(deal).html;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Sends a raw text message to a specified Telegram Chat or Channel ID.
 */
export async function sendTelegramMessage(
  text: string,
  targetChatId?: string,
  options?: {
    parseMode?: "HTML" | "Markdown";
    disableWebPreview?: boolean;
    replyMarkup?: {
      inline_keyboard: Array<Array<{ text: string; url?: string; callback_data?: string }>>;
    };
  }
): Promise<{ success: boolean; messageId?: number; error?: string }> {
  const { token, channelId } = getTelegramConfig();
  const chat = targetChatId || channelId;

  if (!token) {
    return { success: false, error: "TELEGRAM_BOT_TOKEN is missing." };
  }
  if (!chat) {
    return { success: false, error: "TELEGRAM_CHANNEL_ID is not configured." };
  }

  const endpoint = `https://api.telegram.org/bot${token}/sendMessage`;

  // Default to disabling web preview so large link banners/cards do NOT clutter the channel
  const shouldDisablePreview = options?.disableWebPreview !== undefined ? options.disableWebPreview : true;

  try {
    const payload: any = {
      chat_id: chat.startsWith("@") || chat.startsWith("-") ? chat : `@${chat}`,
      text,
      parse_mode: options?.parseMode || "HTML",
      disable_web_page_preview: shouldDisablePreview,
      link_preview_options: {
        is_disabled: shouldDisablePreview,
      },
    };

    if (options?.replyMarkup) {
      payload.reply_markup = options.replyMarkup;
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data: any = await res.json();
    if (data && data.ok) {
      return { success: true, messageId: data.result?.message_id };
    } else {
      console.warn("[TelegramBot] Telegram API error:", data?.description || "Unknown error");
      return { success: false, error: data?.description || "Failed sending message." };
    }
  } catch (err: any) {
    console.error("[TelegramBot] Network dispatch error:", err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Automatically picks the best unposted deal and publishes it to the channel.
 */
export async function postNextTopDeal(specificDealId?: string): Promise<{
  success: boolean;
  deal?: DealRecord;
  messageId?: number;
  error?: string;
}> {
  const { channelId } = getTelegramConfig();
  if (!channelId) {
    return {
      success: false,
      error: "Telegram Channel ID not configured. Set TELEGRAM_CHANNEL_ID in .env (e.g. @gocoupon_deals)",
    };
  }

  const livePool = getLiveDealsPool();

  let dealToPost: DealRecord | undefined;

  if (specificDealId) {
    const seenIds = new Set(livePool.map((d) => String(d.id)));
    const allDeals = [...DIRECT_AFFILIATE_DEALS.filter((d) => !seenIds.has(String(d.id))), ...livePool];
    dealToPost = allDeals.find((d) => String(d.id) === String(specificDealId));
  } else {
    // Only post NEW valid deals from the live API pool (Admitad/CJ/Admin/International), skipping Cuelinks unless opted in
    const allowCuelinks = process.env.ENABLE_CUELINKS_TELEGRAM === "true";
    const candidates = livePool.filter((d) => {
      if (!isDealValid(d)) return false;
      if (!allowCuelinks && d.source === "cuelinks") return false;
      const dealId = String(d.id);
      if (postedDealIds.has(dealId)) return false;
      if (postedDedupKeys.has(getDealDedupKey(d))) return false;
      return Boolean(d.discount || d.code);
    });

    if (candidates.length === 0) {
      return {
        success: false,
        error: "No new unposted Admitad/CJ/International API coupons available right now.",
      };
    }

    // Sort by priority: Admitad/CJ/Admin first, then featured, verified, and highest usesCount
    const sourceRank = (src?: string) =>
      src === "admitad" ? 0 : src === "cj" ? 1 : src === "admin" ? 2 : 3;
    candidates.sort((a, b) => {
      const rankDiff = sourceRank(a.source) - sourceRank(b.source);
      if (rankDiff !== 0) return rankDiff;
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      if (a.verified !== b.verified) return a.verified ? -1 : 1;
      return (b.usesCount || 0) - (a.usesCount || 0);
    });

    dealToPost = candidates[0];
  }

  if (!dealToPost) {
    return { success: false, error: "No eligible deal found to post." };
  }

  const formatted = formatDealTelegram(dealToPost);
  const result = await sendTelegramMessage(formatted.html, undefined, {
    disableWebPreview: true,
    replyMarkup: {
      inline_keyboard: [
        [
          {
            text: formatted.buttonText,
            url: formatted.redirectUrl,
          },
        ],
      ],
    },
  });

  if (result.success) {
    const formattedChatId = channelId.startsWith("@") || channelId.startsWith("-") ? channelId : `@${channelId}`;
    persistPostedDeal(dealToPost, formattedChatId, result.messageId);
    console.log(`📢 [TelegramBot] Successfully posted new deal to ${channelId}: "${dealToPost.title}" (msgId: ${result.messageId})`);
    return {
      success: true,
      deal: dealToPost,
      messageId: result.messageId,
    };
  } else {
    return {
      success: false,
      deal: dealToPost,
      error: result.error,
    };
  }
}

/**
 * Deletes a message from a Telegram chat/channel.
 */
export async function deleteTelegramMessage(
  chatId: string,
  messageId: number
): Promise<{ success: boolean; notFound?: boolean; error?: string }> {
  const { token } = getTelegramConfig();
  if (!token) return { success: false, error: "TELEGRAM_BOT_TOKEN is missing." };

  const normalizedChat = chatId.startsWith("@") || chatId.startsWith("-") ? chatId : `@${chatId}`;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/deleteMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: normalizedChat,
        message_id: messageId,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; description?: string };
    if (data?.ok) {
      return { success: true };
    }
    const desc = (data?.description || "").toLowerCase();
    if (desc.includes("message to delete not found") || desc.includes("message can't be deleted")) {
      return { success: false, notFound: true, error: data?.description };
    }
    return { success: false, error: data?.description || "Failed deleting message." };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Checks all previously posted Telegram messages and deletes any whose deal has expired.
 * Retains deal IDs in telegram-posts.json so expired/deleted deals are never re-posted.
 */
export async function cleanupExpiredTelegramPosts(): Promise<{
  checked: number;
  deleted: number;
}> {
  const { channelId, isConfigured } = getTelegramConfig();
  if (!isConfigured) return { checked: 0, deleted: 0 };

  const livePool = getLiveDealsPool();
  const liveMap = new Map(livePool.map((d) => [String(d.id), d]));
  const now = Date.now();

  let checked = 0;
  let deletedCount = 0;
  let historyModified = false;

  for (const record of postedHistory) {
    if (record.deleted || !record.messageId) continue;
    checked++;

    const endMs = parseExpiryTimestamp(record.endDate);
    const liveDeal = liveMap.get(String(record.dealId));

    let isExpired = false;
    if (endMs !== null && endMs < now) {
      isExpired = true;
    } else if (liveDeal && !isDealValid(liveDeal)) {
      isExpired = true;
    } else if (livePool.length > 0 && !liveDeal) {
      // Deal was pruned from the live pool
      isExpired = true;
    }

    if (!isExpired) continue;

    const targetChat = record.chatId || channelId;
    const res = await deleteTelegramMessage(targetChat, record.messageId);
    if (res.success || res.notFound) {
      record.deleted = true;
      historyModified = true;
      if (res.success) {
        deletedCount++;
        console.log(`🗑️ [TelegramBot] Deleted expired deal from Telegram (msgId: ${record.messageId}): "${record.title}"`);
      }
    } else {
      console.warn(`[TelegramBot] Could not delete expired message ${record.messageId}: ${res.error}`);
    }
  }

  if (historyModified) {
    savePostedHistory();
  }

  return { checked, deleted: deletedCount };
}
