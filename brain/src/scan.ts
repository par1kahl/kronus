import { getDb, closeDb } from "./db.js";
import { loadConfig } from "./config.js";

interface SqliteTableRow {
  name: string;
}

interface PragmaTableInfoRow {
  cid: number;
  name: string;
  type: string;
  notnull: number;
  dflt_value: string | null;
  pk: number;
}

interface JournalModeRow {
  journal_mode: string;
}

interface MetadataRow {
  value: string;
}

const config = loadConfig();
const db = getDb();

// Verify schema is present and well-formed
const tables = db
  .query<SqliteTableRow, []>(
    "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
  )
  .all();

console.log("Tables:", tables.map((t) => t.name));

const nodeColumns = db
  .query<PragmaTableInfoRow, []>("PRAGMA table_info(nodes)")
  .all();

console.log(`nodes table: ${nodeColumns.length} columns`);

const journalMode = db
  .query<JournalModeRow, []>("PRAGMA journal_mode")
  .get();

console.log(`Journal mode: ${journalMode?.journal_mode ?? "unknown"}`);

const version = db
  .query<MetadataRow, []>(
    "SELECT value FROM metadata WHERE key = 'schema_version'"
  )
  .get();

console.log(`Schema version: ${version?.value ?? "not found"}`);

console.log(`\nBrain root: ${config.brainRoot}`);
console.log(`DB path:    ${config.dbPath}`);
console.log(`UI port:    ${config.uiPort}`);

closeDb();
