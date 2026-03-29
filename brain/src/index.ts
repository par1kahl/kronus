// brain-mcp entry point — Phase 0 scaffold
// MCP server implementation added in Phase 1 (Step 1.x)
import { getDb, closeDb } from "./db.js";

const db = getDb();
console.log("[brain] Database ready. MCP server coming in Phase 1.");
db; // suppress unused-variable lint; db is kept open for the server lifetime

process.on("SIGINT", () => {
  closeDb();
  process.exit(0);
});

process.on("SIGTERM", () => {
  closeDb();
  process.exit(0);
});
