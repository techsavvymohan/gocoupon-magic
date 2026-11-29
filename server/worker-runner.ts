/**
 * @file server/worker-runner.ts
 * @description Dedicated Background Worker Process for GoCoupon VPS.
 *
 * Runs 24/7 Cuelinks sync, Admitad sync, price watching, and Telegram bots
 * isolated from the Express HTTP server process. This ensures that heavy
 * batch ingestion never blocks the Node.js event loop for web visitors.
 *
 * Usage:
 *   npx tsx --env-file=.env server/worker-runner.ts
 */

import "./env.js";
import { startBackgroundWorkers, stopBackgroundWorkers } from "./workers/price-watcher.js";

console.log("\n=================================================");
console.log("⚙️  GoCoupon Dedicated Background Worker Process");
console.log("⚡ Mode: Isolated 24/7 Worker (Event-Loop Protected)");
console.log("=================================================\n");

// Start 24/7 background syncer workers
startBackgroundWorkers();

// Graceful Shutdown handler
function handleShutdown(signal: string) {
  console.log(`\n[Worker Process] Received ${signal}. Stopping background workers gracefully...`);
  stopBackgroundWorkers();
  process.exit(0);
}

process.on("SIGTERM", () => handleShutdown("SIGTERM"));
process.on("SIGINT", () => handleShutdown("SIGINT"));
