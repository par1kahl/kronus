// brain-mcp Phase 1 — Entry point: initial scan + file watcher

import { getDb, closeDb } from "./db.js";
import { loadConfig } from "./config.js";
import { Indexer } from "./indexer.js";
import { BrainWatcher } from "./watcher.js";

const config = loadConfig();
const db = getDb();

// Initial scan on startup
const indexer = new Indexer(db, config.brainRoot);
const result = indexer.initialScan();
console.log(
  `[brain] Initial scan: ${result.indexed} indexed, ${result.skipped} unchanged, ${result.removed} removed`
);

// Start file watcher for incremental updates
const watcher = new BrainWatcher();
watcher.start(config.brainRoot, indexer);

console.log("[brain] Brain-MCP ready. Watching for changes.");

// Graceful shutdown
const shutdown = (): void => {
  watcher.stop();
  closeDb();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
