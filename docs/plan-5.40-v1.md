# Kronus v5.4 — Knowledge Graph Second Brain

**Status:** Architecture (v1 — design only, not yet in implementation)
**Date:** 2026-03-29
**Author:** ai-engineer agent
**Branch:** v5.4 (branch from main after v5.3 merge)

---

## Vision

Kronus v5.4 turns the `~/second-brain/` markdown files from a passive file system into an
active, queryable knowledge graph. Today the filesystem MCP gives Claude raw read/write
access — it cannot answer "what is connected to this?", "what are my active projects?", or
"how does this idea relate to that one?". v5.4 closes that gap.

**brain-mcp** is a new stdio MCP server that indexes every markdown file in `~/second-brain/`
into a SQLite knowledge graph, exposes 13 graph-aware tools to Claude Code, and provides a
live graph visualization UI. It is a pure additive layer: no existing files, MCPs, or daemon
processes are modified.

---

## 1. Architecture Overview

### 1.1 Position in the Kronus Ecosystem

```
                    ┌──────────────────────────────────────┐
                    │          CLAUDE CODE SESSION          │
                    │                                      │
                    │  filesystem MCP ── raw file I/O      │
                    │  memory MCP ────── session entities  │
                    │  notion MCP ────── external KB       │
                    │  brain-mcp ─────── graph intelligence│ ← NEW
                    └──────────────┬───────────────────────┘
                                   │ stdio (JSON-RPC 2.0)
                    ┌──────────────▼───────────────────────┐
                    │           brain-mcp server            │
                    │                                      │
                    │  MCP tool handlers                   │
                    │       ↕                              │
                    │  SQLite database (~/.kronus/brain.sqlite)│
                    │       ↕                              │
                    │  Indexer + file watcher              │
                    └──────────────┬───────────────────────┘
                                   │ fs.watch
                    ┌──────────────▼───────────────────────┐
                    │         ~/second-brain/               │
                    │  Projects/  Areas/  Resources/  Archive/│
                    │  *.md files with [[wikilinks]]        │
                    └──────────────────────────────────────┘
```

### 1.2 Three-Layer MCP Stack

| MCP | What it does | What it does NOT do |
|-----|-------------|---------------------|
| filesystem MCP | Raw read/write any file under ~/second-brain/ | Understand structure, links, tags |
| memory MCP | Session-scoped entity graph (in-memory KG) | Persist to files, understand PARA |
| brain-mcp (new) | File-backed KG, graph traversal, FTS, PARA semantics | Session memory, write to anything except ~/second-brain/ |

**Rule:** brain-mcp NEVER writes to files directly. All file writes go through filesystem MCP (or
brain_create / brain_update tools which delegate to the OS). This preserves the user's ability
to edit files manually and keeps the indexer as the single source of truth.

### 1.3 Data Flow

```
WRITE PATH (new note)
─────────────────────
User/Claude → brain_create(path, content) → write file to ~/second-brain/
                                          → file watcher fires
                                          → indexer parses file
                                          → upsert node + edges in SQLite
                                          → return node record

READ PATH (query)
────────────────────
User/Claude → brain_search("AI systems") → SQLite FTS5 query
                                         → score + rank rows
                                         → return top-N nodes with snippets

WATCH PATH (user edits manually)
────────────────────────────────────
User edits file in editor → fs.watch event → hash check → if changed: re-index
                                          → update nodes + edges + FTS
```

### 1.4 Component Inventory

| Component | Path | Language | Runtime |
|-----------|------|----------|---------|
| brain-mcp server | `brain/src/index.ts` | TypeScript | Bun |
| SQLite indexer | `brain/src/indexer.ts` | TypeScript | Bun |
| Markdown parser | `brain/src/parser.ts` | TypeScript | Bun |
| File watcher | `brain/src/watcher.ts` | TypeScript | Bun |
| MCP tools | `brain/src/tools/` | TypeScript | Bun |
| Graph UI | `brain/ui/` | Vanilla HTML + D3.js | Static |
| Config | `brain/src/config.ts` | TypeScript | Bun |
| SQLite DB | `~/.kronus/brain.sqlite` | SQLite | Bun bun:sqlite |
| Tests | `brain/tests/` | TypeScript | Bun test |

---

## 2. SQLite Schema

### 2.1 Design Principles

- Use Bun's built-in `bun:sqlite` — no ORM, no Drizzle, no external deps
- All writes go through a single `Indexer` class to prevent schema drift
- WAL mode enabled for concurrent reads (Claude + watcher simultaneously)
- FTS5 for full-text search with BM25 scoring
- Content hash column prevents redundant re-indexing on unchanged files
- Vector column stubbed as NULL now, reserved for future embeddings

### 2.2 Schema DDL

```sql
-- ─────────────────────────────────────────────────────────────
-- nodes: one row per markdown file
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS nodes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  path        TEXT    NOT NULL UNIQUE,   -- relative to brain root, e.g. "Projects/ai-rag.md"
  title       TEXT    NOT NULL,          -- from YAML frontmatter `title:` or H1, or basename
  para_type   TEXT    NOT NULL           -- 'project' | 'area' | 'resource' | 'archive'
              CHECK(para_type IN ('project','area','resource','archive','inbox')),
  tags        TEXT    NOT NULL DEFAULT '[]',  -- JSON array: ["ai","rag","production"]
  aliases     TEXT    NOT NULL DEFAULT '[]',  -- JSON array: alternate names for wikilink resolution
  status      TEXT,                      -- from frontmatter: 'active' | 'done' | 'someday' | NULL
  frontmatter TEXT    NOT NULL DEFAULT '{}',  -- JSON blob of full YAML frontmatter
  content     TEXT    NOT NULL DEFAULT '',    -- raw markdown body (stripped of frontmatter)
  content_hash TEXT   NOT NULL DEFAULT '',    -- MD5(raw file bytes) for change detection
  word_count  INTEGER NOT NULL DEFAULT 0,
  heading_tree TEXT   NOT NULL DEFAULT '[]',  -- JSON: [{level:1,text:"Intro"},{level:2,...}]
  embedding   BLOB    DEFAULT NULL,      -- RESERVED: float32[] for future vector search
  created_at  TEXT    NOT NULL,          -- ISO8601, from frontmatter `created:` or file ctime
  modified_at TEXT    NOT NULL,          -- ISO8601, from file mtime (authoritative)
  indexed_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_nodes_para     ON nodes(para_type);
CREATE INDEX IF NOT EXISTS idx_nodes_status   ON nodes(status);
CREATE INDEX IF NOT EXISTS idx_nodes_modified ON nodes(modified_at DESC);

-- ─────────────────────────────────────────────────────────────
-- edges: directed relationships between nodes
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS edges (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id   INTEGER NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
  target_id   INTEGER NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
  edge_type   TEXT    NOT NULL
              CHECK(edge_type IN ('wikilink','tag_co','heading_ref','semantic','manual')),
  -- wikilink:    [[explicit link]] in source → target file
  -- tag_co:      both source and target share a tag (auto-computed on index)
  -- heading_ref: source mentions target title in a heading (fuzzy)
  -- semantic:    future: vector similarity above threshold
  -- manual:      user-created via brain_link tool (future)
  weight      REAL    NOT NULL DEFAULT 1.0,  -- semantic: cosine sim; others: 1.0
  context     TEXT,                           -- snippet of text around the link
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_edges_unique
  ON edges(source_id, target_id, edge_type);  -- prevent duplicate edges
CREATE INDEX IF NOT EXISTS idx_edges_source ON edges(source_id);
CREATE INDEX IF NOT EXISTS idx_edges_target ON edges(target_id);
CREATE INDEX IF NOT EXISTS idx_edges_type   ON edges(edge_type);

-- ─────────────────────────────────────────────────────────────
-- fts: FTS5 full-text search over title + content + tags
-- external-content table pointing to nodes — no data duplication
-- ─────────────────────────────────────────────────────────────
CREATE VIRTUAL TABLE IF NOT EXISTS nodes_fts USING fts5(
  title,
  content,
  tags,          -- tags JSON string is included; FTS tokenizes it
  content='nodes',
  content_rowid='id',
  tokenize='porter unicode61'  -- stemming for better recall
);

-- triggers to keep FTS in sync with nodes table
CREATE TRIGGER IF NOT EXISTS nodes_fts_insert AFTER INSERT ON nodes BEGIN
  INSERT INTO nodes_fts(rowid, title, content, tags)
  VALUES (new.id, new.title, new.content, new.tags);
END;

CREATE TRIGGER IF NOT EXISTS nodes_fts_update AFTER UPDATE ON nodes BEGIN
  INSERT INTO nodes_fts(nodes_fts, rowid, title, content, tags)
  VALUES ('delete', old.id, old.title, old.content, old.tags);
  INSERT INTO nodes_fts(rowid, title, content, tags)
  VALUES (new.id, new.title, new.content, new.tags);
END;

CREATE TRIGGER IF NOT EXISTS nodes_fts_delete AFTER DELETE ON nodes BEGIN
  INSERT INTO nodes_fts(nodes_fts, rowid, title, content, tags)
  VALUES ('delete', old.id, old.title, old.content, old.tags);
END;

-- ─────────────────────────────────────────────────────────────
-- metadata: singleton row tracking index state
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS metadata (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Seed the metadata table on first run via application code:
-- INSERT OR IGNORE INTO metadata VALUES ('last_full_scan', null);
-- INSERT OR IGNORE INTO metadata VALUES ('brain_root', '~/second-brain');
-- INSERT OR IGNORE INTO metadata VALUES ('schema_version', '1');
-- INSERT OR IGNORE INTO metadata VALUES ('total_nodes', '0');
-- INSERT OR IGNORE INTO metadata VALUES ('total_edges', '0');
```

### 2.3 Schema Design Rationale

| Decision | Why |
|----------|-----|
| Tags stored as JSON text | Avoids a junction table; easy to query with `json_each(tags)` |
| content stored in nodes | Needed for FTS external-content; avoids re-reading files on every search |
| content_hash for dedup | MD5 of raw bytes — watcher fires on any save, hash check prevents work |
| embedding BLOB NULL | Zero-cost placeholder; adding a vector index later doesn't require schema migration |
| WAL mode | Set at connection open: `PRAGMA journal_mode=WAL;` — safe concurrent reads |
| ON DELETE CASCADE | Deleting a node auto-removes its edges — clean orphan prevention |
| FTS5 porter stemming | "indexing" matches "index", "indexed" — dramatically better recall for technical notes |

### 2.4 Useful Queries

```sql
-- Backlinks for a node
SELECT n.path, n.title, e.context
FROM edges e JOIN nodes n ON e.source_id = n.id
WHERE e.target_id = ? AND e.edge_type = 'wikilink';

-- Orphan nodes (no edges at all)
SELECT path, title FROM nodes
WHERE id NOT IN (SELECT source_id FROM edges)
  AND id NOT IN (SELECT target_id FROM edges);

-- Top connected nodes (hubs in the graph)
SELECT n.path, n.title, COUNT(*) as degree
FROM edges e JOIN nodes n ON e.source_id = n.id OR e.target_id = n.id
GROUP BY n.id ORDER BY degree DESC LIMIT 20;

-- Shortest path (handled in application layer via BFS over adjacency, not SQL)

-- Tag co-occurrence count (to find implicit clusters)
SELECT t1.value as tag1, t2.value as tag2, COUNT(*) as shared_nodes
FROM nodes, json_each(nodes.tags) t1, json_each(nodes.tags) t2
WHERE t1.value < t2.value
GROUP BY t1.value, t2.value ORDER BY shared_nodes DESC;
```

---

## 3. Indexer Design

### 3.1 Indexer Class Responsibilities

```
Indexer
├── initialScan()          — walk entire ~/second-brain/ tree, index all .md files
├── indexFile(path)        — parse + upsert one file
├── removeFile(path)       — delete node + cascade-delete edges
├── resolveWikilink(text)  — [[page-name]] → node.id or null
├── computeTagEdges(nodeId)— after upsert, create tag_co edges to sharing-tag nodes
└── updateMetadata()       — update total_nodes, total_edges, last_full_scan
```

### 3.2 Markdown Parser Output

For each `.md` file, the parser extracts:

```typescript
interface ParsedNote {
  title: string;           // frontmatter.title → H1 heading → filename without ext
  frontmatter: Record<string, unknown>;  // raw YAML
  tags: string[];          // merge: frontmatter.tags + inline #tags in body
  aliases: string[];       // frontmatter.aliases
  status?: string;         // frontmatter.status
  created_at?: string;     // frontmatter.created or file ctime
  wikilinks: Wikilink[];   // [{target: "page-name", alias?: "display text", context: "surrounding text"}]
  headings: Heading[];     // [{level: 1|2|3, text: "...", anchor: "..."}]
  content: string;         // body with frontmatter stripped
  word_count: number;
}

interface Wikilink {
  raw: string;       // "[[target|alias]]" or "[[target]]"
  target: string;    // "target" (normalized: lowercase, spaces→hyphens)
  alias?: string;    // display text if provided
  context: string;   // up to 100 chars around the link for edge.context
}
```

**Wikilink parsing rules:**
- Match `[[anything]]` and `[[anything|display text]]`
- Normalize target: lowercase, trim whitespace, spaces to hyphens
- Context: take up to 50 chars before and after the `[[...]]` span
- Transclusion embeds (`![[file.png]]`) are ignored for link purposes

**PARA-type inference:**
```
path starts with "Projects/"  → para_type = 'project'
path starts with "Areas/"     → para_type = 'area'
path starts with "Resources/" → para_type = 'resource'
path starts with "Archive/"   → para_type = 'archive'
else                           → para_type = 'inbox'
```

**Tag extraction:**
1. YAML frontmatter `tags: [ai, rag, production]` or `tags: ai, rag`
2. Inline `#ai` `#rag` in body text (hashtag followed by word chars, not inside code blocks)
3. Deduplicate, lowercase, sort

### 3.3 Wikilink Resolution

Resolution order for `[[page-name]]`:
1. Exact path match: find node where `basename(path, '.md') === target`
2. Alias match: find node where `aliases` JSON array contains target
3. Fuzzy title match: find node where `lower(title) === target`
4. Unresolved: insert edge with `target_id = NULL` (dangling link — useful for "wanted pages")

**Dangling links** are stored with a special convention in the edges table:
```sql
-- For unresolved wikilinks, create a stub "wanted" node
-- OR: store in a separate "dangling_links" table (simpler)
CREATE TABLE IF NOT EXISTS dangling_links (
  source_id INTEGER NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
  target_text TEXT NOT NULL,   -- the raw unresolved target
  context TEXT,
  PRIMARY KEY (source_id, target_text)
);
```

### 3.4 File Watcher (Incremental Indexing)

```typescript
// Bun's built-in fs.watch equivalent — use Node.js-compatible API
import { watch } from 'fs';

class BrainWatcher {
  private watcher: FSWatcher;
  private debounceMap: Map<string, Timer> = new Map();
  private DEBOUNCE_MS = 500;  // wait 500ms after last event before indexing

  start(brainRoot: string, indexer: Indexer) {
    this.watcher = watch(brainRoot, { recursive: true }, (event, filename) => {
      if (!filename?.endsWith('.md')) return;
      const abs = path.join(brainRoot, filename);
      this.debounce(abs, () => this.handleChange(abs, event, indexer));
    });
  }

  private debounce(key: string, fn: () => void) {
    clearTimeout(this.debounceMap.get(key));
    this.debounceMap.set(key, setTimeout(fn, this.DEBOUNCE_MS));
  }

  private async handleChange(abs: string, event: string, indexer: Indexer) {
    if (event === 'rename' && !existsSync(abs)) {
      await indexer.removeFile(abs);  // deletion
    } else {
      await indexer.indexFile(abs);   // create or update (hash check inside)
    }
  }
}
```

**Event handling matrix:**

| OS event | File exists? | Action |
|----------|-------------|--------|
| `rename` | No | `removeFile(path)` |
| `rename` | Yes | `indexFile(path)` (new file) |
| `change` | Yes | `indexFile(path)` (hash check inside — may be no-op) |

**Debounce rationale:** Text editors fire multiple rapid events on save. 500ms debounce
collapses a burst of events into one re-index call.

### 3.5 Initial Scan Strategy

```
1. PRAGMA journal_mode=WAL;
2. BEGIN TRANSACTION
3. Walk ~/second-brain/ recursively (Bun.Glob("**/*.md"))
4. For each .md file:
   a. Read file bytes
   b. Compute MD5 hash
   c. SELECT content_hash FROM nodes WHERE path = ?
   d. If hash matches → skip (no-op)
   e. If not found → INSERT new node
   f. If found but hash differs → UPDATE node
5. Delete nodes whose paths no longer exist on disk
6. Compute all tag_co edges (batch operation)
7. COMMIT
8. UPDATE metadata SET value = NOW() WHERE key = 'last_full_scan'
```

Full scan on a 1000-note second brain: estimated <1 second on warm disk (dominated by
SQLite WAL flush). Hash checks make it safe to run on every startup.

### 3.6 PARA-Aware Semantics

The indexer understands PARA beyond just directory prefix. It also infers:

- **Project status:** If `status: active` in frontmatter + in Projects/ → currently active project
- **Stale projects:** Projects/ file not modified in 30 days without `status: done` → flag in brain_map()
- **Resource type:** Resources/ files with tag `#template` → templateable content
- **Archive check:** Files in Projects/ or Areas/ with `status: done` that aren't in Archive/ → suggests archiving

These semantics are computed as derived fields on nodes, not separate tables.

---

## 4. MCP Server Tools

### 4.1 Server Setup

```typescript
// brain/src/index.ts — MCP server bootstrap
// Transport: stdio (JSON-RPC 2.0 over stdin/stdout)
// Started by: Claude Code via mcp.json command
// Lifecycle: starts fresh per Claude session, watcher runs in-process
```

The server performs an initial scan on startup (fast due to hash-check dedup), starts the
file watcher, then enters the JSON-RPC event loop. No daemon process — it lives and dies
with the Claude Code session.

### 4.2 Tool Specifications

All tools follow the Kronus agent-output conventions: structured JSON responses.

---

#### `brain_search`

**Purpose:** Full-text + filtered search across all notes

**Input schema:**
```json
{
  "query": "string (required) — FTS5 query string, supports phrases and operators",
  "filters": {
    "para_type": "project|area|resource|archive|inbox (optional)",
    "tags": ["array of tag strings — all must match (optional)"],
    "status": "active|done|someday (optional)",
    "modified_after": "ISO8601 date (optional)",
    "modified_before": "ISO8601 date (optional)"
  },
  "limit": "integer, default 10, max 50"
}
```

**Output schema:**
```json
{
  "results": [
    {
      "path": "Projects/ai-rag.md",
      "title": "AI RAG System Design",
      "para_type": "project",
      "tags": ["ai", "rag", "production"],
      "snippet": "...highlighted match context...",
      "score": 3.14,
      "modified_at": "2026-03-25T10:00:00Z",
      "word_count": 847
    }
  ],
  "total": 23,
  "query": "AI systems"
}
```

**Implementation notes:**
- FTS5 BM25 scoring: `SELECT *, bm25(nodes_fts) as score FROM nodes_fts WHERE nodes_fts MATCH ?`
- If filters are applied, join back to `nodes` table to filter
- Snippet: FTS5 `snippet(nodes_fts, 1, '<b>', '</b>', '...', 20)` — 20 tokens around match
- If query is empty string, return `brain_recent` equivalent

---

#### `brain_graph`

**Purpose:** Fetch a node and all its direct connections (one hop)

**Input schema:**
```json
{
  "path": "string (required) — relative path like 'Projects/ai-rag.md'"
}
```

**Output schema:**
```json
{
  "node": {
    "path": "Projects/ai-rag.md",
    "title": "AI RAG System Design",
    "para_type": "project",
    "tags": ["ai", "rag"],
    "status": "active",
    "word_count": 847,
    "modified_at": "2026-03-25T10:00:00Z",
    "headings": [{"level": 1, "text": "AI RAG System Design"}, {"level": 2, "text": "Architecture"}]
  },
  "outlinks": [
    {"path": "Resources/vector-dbs.md", "title": "Vector Databases", "edge_type": "wikilink", "context": "...see [[vector-dbs]] for comparison..."}
  ],
  "backlinks": [
    {"path": "Projects/client-qa.md", "title": "Client Q&A System", "edge_type": "wikilink", "context": "...using [[ai-rag]] architecture..."}
  ],
  "tag_neighbors": [
    {"path": "Areas/ai-learning.md", "title": "AI Learning Notes", "shared_tags": ["ai"]}
  ],
  "dangling_outlinks": ["obsidian-setup", "future-feature-x"]
}
```

---

#### `brain_backlinks`

**Purpose:** What notes link TO a given note (inverse graph query)

**Input schema:**
```json
{
  "path": "string (required)"
}
```

**Output schema:**
```json
{
  "path": "Resources/vector-dbs.md",
  "title": "Vector Databases",
  "backlinks": [
    {
      "source_path": "Projects/ai-rag.md",
      "source_title": "AI RAG System Design",
      "context": "...see [[vector-dbs]] for pgvector comparison...",
      "source_para_type": "project",
      "source_modified_at": "2026-03-25T10:00:00Z"
    }
  ],
  "count": 3
}
```

---

#### `brain_outlinks`

**Purpose:** What notes does a given note link TO

**Input schema:** `{ "path": "string (required)" }`

**Output schema:** Same structure as `brain_backlinks` but `outlinks` key, showing targets.

---

#### `brain_tags`

**Purpose:** Enumerate the tag taxonomy or get all notes with a specific tag

**Input schema:**
```json
{
  "tag": "string (optional) — if omitted, returns full tag index"
}
```

**Output schema (no tag filter — full index):**
```json
{
  "tags": [
    {"tag": "ai", "count": 23, "para_distribution": {"project": 8, "resource": 12, "area": 3}},
    {"tag": "rag", "count": 7, "para_distribution": {"project": 5, "resource": 2}},
    {"tag": "client", "count": 14, "para_distribution": {"project": 12, "area": 2}}
  ],
  "total_unique_tags": 47
}
```

**Output schema (with tag filter):**
```json
{
  "tag": "rag",
  "notes": [
    {"path": "Projects/ai-rag.md", "title": "AI RAG System Design", "modified_at": "2026-03-25T10:00:00Z"}
  ],
  "count": 7
}
```

---

#### `brain_recent`

**Purpose:** Recently modified notes — daily review, standup prep, "what was I working on?"

**Input schema:**
```json
{
  "n": "integer, default 10, max 100 (optional)",
  "days": "integer — filter to notes modified within N days (optional)",
  "para_type": "filter by PARA type (optional)"
}
```

**Output schema:**
```json
{
  "notes": [
    {
      "path": "Projects/kronus-v54.md",
      "title": "Kronus v5.4 Design",
      "para_type": "project",
      "tags": ["kronus", "architecture"],
      "modified_at": "2026-03-29T09:15:00Z",
      "word_count": 2341,
      "status": "active"
    }
  ],
  "count": 10,
  "filter": {"days": 7}
}
```

---

#### `brain_create`

**Purpose:** Create a new note with proper frontmatter, auto-linking, and immediate indexing

**Input schema:**
```json
{
  "path": "string (required) — relative path, e.g. 'Projects/new-feature.md'",
  "content": "string (required) — markdown body (frontmatter will be prepended)",
  "title": "string (optional) — defaults to basename",
  "tags": ["optional array of tag strings"],
  "status": "string (optional) — active|done|someday",
  "links": ["optional array of paths to auto-generate [[wikilinks]] to in the note body"]
}
```

**Output schema:**
```json
{
  "created": true,
  "path": "Projects/new-feature.md",
  "node_id": 142,
  "frontmatter_generated": {
    "title": "New Feature",
    "created": "2026-03-29",
    "tags": ["kronus"],
    "status": "active"
  },
  "links_injected": ["Resources/architecture-patterns.md"]
}
```

**Implementation note:** brain_create writes the file via `Bun.write()` then immediately
calls `indexer.indexFile()` synchronously rather than waiting for the watcher (avoids a
race condition where the tool returns before the node exists in SQLite).

---

#### `brain_update`

**Purpose:** Update a note's content or frontmatter, re-index immediately

**Input schema:**
```json
{
  "path": "string (required)",
  "content": "string (optional) — new markdown body; if omitted, only frontmatter is patched",
  "frontmatter_patch": {
    "status": "done",
    "tags": ["ai", "rag", "completed"]
  }
}
```

**Output schema:**
```json
{
  "updated": true,
  "path": "Projects/ai-rag.md",
  "changes": {
    "content": true,
    "frontmatter": {"status": {"from": "active", "to": "done"}}
  },
  "new_edge_count": 5
}
```

---

#### `brain_orphans`

**Purpose:** Find notes with no incoming or outgoing wikilinks (isolated nodes)

**Input schema:** `{ "para_type": "optional filter" }`

**Output schema:**
```json
{
  "orphans": [
    {
      "path": "Resources/old-notes.md",
      "title": "Old Notes",
      "para_type": "resource",
      "word_count": 230,
      "modified_at": "2025-12-01T00:00:00Z",
      "tags": []
    }
  ],
  "count": 12,
  "suggestion": "Consider linking orphans to relevant notes or archiving unused ones."
}
```

---

#### `brain_clusters`

**Purpose:** Identify connected components and topic clusters in the graph

**Input schema:** `{ "min_size": "integer, default 3 — minimum cluster size to include" }`

**Output schema:**
```json
{
  "clusters": [
    {
      "id": 1,
      "size": 18,
      "top_tags": ["ai", "rag", "production"],
      "central_nodes": ["Projects/ai-rag.md", "Resources/vector-dbs.md"],
      "sample_titles": ["AI RAG System Design", "Vector Databases", "Client Q&A System"]
    },
    {
      "id": 2,
      "size": 9,
      "top_tags": ["client", "proposal", "freelance"],
      "central_nodes": ["Areas/freelance.md"],
      "sample_titles": ["Freelance Strategy", "Client Proposals", "Upwork Profile"]
    }
  ],
  "singleton_count": 4,
  "total_nodes": 89,
  "algorithm": "union-find on wikilink edges"
}
```

**Implementation note:** Run union-find (disjoint set) on the wikilink edges in-memory after
fetching all edges from SQLite. Do NOT attempt graph algorithms in SQL — pull the adjacency
list and compute in TypeScript.

---

#### `brain_map`

**Purpose:** High-level snapshot of the entire knowledge graph — situational awareness

**Input schema:** `{}` (no parameters)

**Output schema:**
```json
{
  "total_nodes": 89,
  "total_edges": 234,
  "para_breakdown": {
    "project": {"count": 12, "active": 7, "done": 3, "stale": 2},
    "area": {"count": 18},
    "resource": {"count": 45},
    "archive": {"count": 11},
    "inbox": {"count": 3}
  },
  "top_tags": ["ai", "client", "production", "rag", "kronus"],
  "top_hubs": [
    {"path": "Areas/ai-learning.md", "title": "AI Learning Notes", "degree": 23}
  ],
  "orphan_count": 12,
  "cluster_count": 5,
  "recent_activity": {
    "modified_last_24h": 3,
    "modified_last_7d": 14,
    "modified_last_30d": 31
  },
  "stale_projects": [
    {"path": "Projects/old-project.md", "last_modified": "2025-11-01T00:00:00Z", "days_stale": 148}
  ],
  "dangling_links_count": 8,
  "health_score": 0.78
}
```

**Health score formula:**
```
health_score = (
  (1 - orphan_count / total_nodes) * 0.3 +      -- connectivity
  (active_projects / max(total_projects,1)) * 0.3 + -- project hygiene
  (1 - dangling_links / max(total_edges,1)) * 0.2 + -- link integrity
  (modified_last_30d / max(total_nodes,1)) * 0.2    -- recency
) clamped to [0,1]
```

---

#### `brain_path`

**Purpose:** Shortest path between two notes (degrees of separation)

**Input schema:**
```json
{
  "from": "Projects/ai-rag.md",
  "to": "Areas/freelance.md"
}
```

**Output schema:**
```json
{
  "found": true,
  "path": [
    {"path": "Projects/ai-rag.md", "title": "AI RAG System Design"},
    {"path": "Areas/ai-learning.md", "title": "AI Learning Notes"},
    {"path": "Areas/freelance.md", "title": "Freelance Strategy"}
  ],
  "hops": 2,
  "edge_types": ["wikilink", "tag_co"]
}
```

**Implementation:** BFS over in-memory adjacency map built from all edges. Max depth: 6
(returns `{"found": false}` if no path within 6 hops). Ignore `semantic` edge type for now
(too many false connections until embeddings are tuned).

---

#### `brain_suggest`

**Purpose:** Recommend related notes based on shared tags, backlinks, and title similarity

**Input schema:**
```json
{
  "path": "string (required)",
  "limit": "integer, default 5, max 20"
}
```

**Output schema:**
```json
{
  "path": "Projects/ai-rag.md",
  "suggestions": [
    {
      "path": "Resources/vector-dbs.md",
      "title": "Vector Databases",
      "relevance_score": 0.91,
      "reasons": ["shared_tags: ai, rag", "backlinked_by_same_sources: 3 nodes"]
    },
    {
      "path": "Projects/client-qa.md",
      "title": "Client Q&A System",
      "relevance_score": 0.78,
      "reasons": ["wikilinks_to_same_targets: vector-dbs.md, embeddings.md"]
    }
  ]
}
```

**Scoring formula (no vectors needed):**
```
relevance(a, b) =
  (shared_tags / max(tags_a + tags_b, 1)) * 0.4 +
  (shared_outlink_targets / max(outlinks_a + outlinks_b, 1)) * 0.35 +
  (shared_backlink_sources / max(backlinks_a + backlinks_b, 1)) * 0.25
```

---

### 4.3 Tool Summary Table

| Tool | SQLite operations | In-memory compute | Writes files? |
|------|-------------------|-------------------|---------------|
| brain_search | FTS5 MATCH query | None | No |
| brain_graph | 3 SELECTs (node + edges) | None | No |
| brain_backlinks | 1 SELECT with JOIN | None | No |
| brain_outlinks | 1 SELECT with JOIN | None | No |
| brain_tags | 2 queries (index or filter) | json_each | No |
| brain_recent | 1 SELECT ORDER BY mtime | None | No |
| brain_create | INSERT + trigger | Re-index call | Yes |
| brain_update | UPDATE + trigger | Re-index call | Yes |
| brain_orphans | 2 SELECTs + NOT IN | None | No |
| brain_clusters | SELECT all edges | Union-Find BFS | No |
| brain_map | 7-8 aggregate queries | Score formula | No |
| brain_path | SELECT all edges | BFS | No |
| brain_suggest | 3 SELECTs | Score formula | No |

---

## 5. UI Design

### 5.1 Placement Decision

**Recommendation: standalone web page at `http://localhost:4242` served by brain-mcp.**

Rationale:
- The daemon dashboard runs on port 8420. Modifying its source code to add a tab would touch
  the daemon — hard constraint says DO NOT TOUCH daemon.
- A standalone static page served by brain-mcp keeps all brain UI code inside the brain module.
- Port 4242 is intentionally a different range from daemon (8420) and Hub dev (3000).
- Brain UI does NOT need to run continuously — it only needs to be live while brain-mcp is
  running (i.e., during a Claude session).
- In the future, a "Brain" link can be added to the daemon dashboard as a simple `<a>` href
  pointing to `http://localhost:4242` with no structural changes to the daemon.

### 5.2 Technology Stack

| Choice | Rationale |
|--------|-----------|
| D3.js v7 (CDN) | Force-directed graph, zero npm dep in UI, battle-tested for network graphs |
| Vanilla HTML/CSS/JS | No build step needed — brain-mcp serves a single `index.html` file |
| Fetch API to brain-mcp REST endpoints | brain-mcp exposes 2-3 REST endpoints alongside its stdio MCP interface |
| Dark mode | CSS `prefers-color-scheme: dark` + explicit toggle |

**Note:** brain-mcp serves the UI via an HTTP server on port 4242 in addition to its stdio
MCP transport. The HTTP server is a simple Bun.serve() instance started alongside the MCP
event loop. They share the same SQLite connection pool (read-only for the HTTP endpoint).

### 5.3 UI Feature Set

**Primary view: Force-directed graph**
```
┌────────────────────────────────────────────────────────────────┐
│ KRONUS BRAIN                   [Search...]    [Filter: ALL ▾]  │
│                                                                │
│   ●━━━━●                                                       │
│  /     |\                                                      │
│ ●       ●━━●   (force-directed nodes, colored by PARA type)    │
│  \         |                                                   │
│   ●━━━━━━━━●                                                   │
│                                                                │
│ PARA: ■Projects ■Areas ■Resources ■Archive  [Orphans] [Reset] │
├────────────────────────────────────────────────────────────────┤
│ SELECTED: AI RAG System Design                                 │
│ Path: Projects/ai-rag.md  Tags: #ai #rag #production          │
│ Modified: 2026-03-25  Words: 847  Links: 4 out, 2 in          │
│ [View Note] [Copy Path] [Find Related]                        │
└────────────────────────────────────────────────────────────────┘
```

**Node visual encoding:**
- Color: PARA type (project=blue, area=green, resource=amber, archive=gray, inbox=red)
- Size: degree (number of edges — hub nodes appear larger)
- Opacity: recency (recently modified = full opacity, stale = 50%)
- Border: dashed for orphans, solid for connected

**Interactions:**
- Click node → show detail panel (right side or bottom)
- Double-click node → open file in default editor (macOS: `open <path>`)
- Hover node → show tooltip (title, tags, word count)
- Search bar → filter visible nodes in-graph (FTS5 via REST API)
- PARA filter buttons → toggle visibility of PARA types
- "Orphans" button → highlight orphan nodes in red
- Scroll/pinch → zoom
- Drag → pan

**Detail panel (selected node):**
- Full title + tags + status badge
- Word count + last modified
- Backlinks list (clickable — selects linked node in graph)
- Outlinks list (clickable)
- "Open in editor" button
- "Find path to..." input

### 5.4 REST Endpoints (for UI consumption)

brain-mcp exposes these HTTP endpoints alongside its stdio server:

```
GET  /api/graph        → all nodes + edges (paginated/sampled for large graphs)
GET  /api/node?path=   → single node detail (brain_graph equivalent)
GET  /api/search?q=    → brain_search equivalent
GET  /api/map          → brain_map summary
GET  /api/tags         → brain_tags (no filter)
GET  /                 → serve index.html
GET  /graph.js         → serve D3 visualization script
GET  /style.css        → serve styles
```

These endpoints are read-only. No write endpoints exposed via HTTP (writes go through MCP).

---

## 6. Integration Points

### 6.1 .claude/mcp.json Addition

```json
{
  "mcpServers": {
    "brain": {
      "command": "bun",
      "args": ["run", "/Users/par1k/Desktop/par1k/claude-kronus/brain/src/index.ts"],
      "env": {
        "BRAIN_ROOT": "/Users/par1k/second-brain",
        "BRAIN_DB": "/Users/par1k/.kronus/brain.sqlite",
        "BRAIN_UI_PORT": "4242"
      }
    }
  }
}
```

**Existing MCPs are NOT modified:**
- filesystem MCP continues to provide raw file access (brain-mcp does not replace it)
- memory MCP continues to manage session entities (different purpose entirely)
- notion MCP continues to provide Notion access

### 6.2 Layered Access Pattern

Claude should use the MCPs in this order of preference:

```
Question type                           → Preferred MCP
─────────────────────────────────────────────────────────
"Read the contents of X.md"             → filesystem MCP (raw read)
"What links to X.md?"                   → brain-mcp (brain_backlinks)
"Search my notes for topic Y"           → brain-mcp (brain_search)
"Create a new note"                     → brain_create (brain-mcp writes file + indexes)
"What's my brain health summary?"       → brain-mcp (brain_map)
"What did I work on this week?"         → brain-mcp (brain_recent)
"Remember X for this session"           → memory MCP (session entity)
"Add to my Notion database"             → notion MCP
```

### 6.3 Daemon Dashboard Integration (Read-Only Link)

The daemon dashboard at port 8420 can be updated to include a "Brain" tab that is simply
an iframe or link pointing to `http://localhost:4242`. This is a **one-line HTML change**
to the dashboard template — it does NOT modify daemon logic, session handling, or the daemon
source code. Since the daemon is in a separate repo, this change goes in the main Kronus repo's
dashboard template (if one exists) or is deferred until Phase 4 confirmation.

### 6.4 Daily Briefing Skill Enhancement

The `/daily-briefing` skill can be enhanced to call `brain_map` + `brain_recent` to include
second brain activity in the morning briefing. This is an additive prompt change to the
existing skill — no structural changes needed.

### 6.5 Kronus Hub (v6+ consideration)

brain-mcp is designed so its SQLite schema and tool API are stable enough to eventually
become a first-party marketplace app. A developer could wrap brain-mcp in an MCP gateway
manifest and publish it as "Brain — Knowledge Graph for Claude". The tool names, input/output
schemas, and config format defined here should be treated as a stable API from day one.

---

## 7. Phase Breakdown (BUILD-PLAN Format)

### Phase 0: Foundation

**Goal:** Project scaffold, SQLite initialized, config loading, DB health check.

#### Step 0.1 — Project Scaffold
- **Agent:** backend-infra
- **Work:**
  - Create `brain/` directory under kronus-par1k root
  - `brain/package.json` (Bun project, no external deps beyond `@modelcontextprotocol/sdk`)
  - `brain/tsconfig.json` (strict mode)
  - `brain/src/config.ts` — read BRAIN_ROOT, BRAIN_DB, BRAIN_UI_PORT from env
  - `brain/src/db.ts` — open SQLite with WAL mode, run schema migrations
  - `brain/src/schema.sql` — the full DDL from Section 2.2
  - `~/.kronus/` directory creation in setup script
- **Skill:** /test-gen for config.ts and db.ts
- **Verification:**
  - `bun run brain/src/db.ts` creates `~/.kronus/brain.sqlite` with correct schema
  - `PRAGMA table_info(nodes)` returns 16 columns
  - `PRAGMA journal_mode` returns `wal`
  - Unit tests pass for config loading (env vars present/missing/defaults)

#### Step 0.2 — Schema Validation + Migrations
- **Agent:** backend-infra
- **Work:**
  - Schema version check on startup: read `metadata.schema_version`, run pending migrations
  - Migration runner: `brain/src/migrations/` directory, ordered SQL files
  - Initial migration: `001_initial.sql` = full schema DDL
- **Skill:** /test-gen
- **Verification:**
  - Running migration twice is idempotent (all `IF NOT EXISTS`)
  - Schema version stored correctly in metadata table
  - Corrupt DB scenario handled gracefully (error logged, process exits with code 1)

---

### Phase 1: Indexer

**Goal:** Parse all markdown files, populate SQLite, file watcher working.

#### Step 1.1 — Markdown Parser
- **Agent:** backend-infra
- **Work:**
  - `brain/src/parser.ts` — implement full ParsedNote extraction
  - YAML frontmatter parsing (use `js-yaml` OR hand-roll simple parser for zero-dep)
  - Wikilink regex: `\[\[([^\]|]+)(?:\|([^\]]+))?\]\]`
  - Inline tag regex: `(?<![`\w])#([a-zA-Z][a-zA-Z0-9_-]+)` (not inside code blocks)
  - Heading extraction: ATX headings `#{1,6} text`
  - Content stripper: remove YAML frontmatter block from content
  - Word count: `content.split(/\s+/).filter(Boolean).length`
- **Skill:** /test-gen with edge cases: empty file, only frontmatter, no wikilinks, deeply nested headings, malformed YAML
- **Verification:**
  - 12 unit tests covering: standard note, frontmatter-only, wikilinks with aliases, inline tags vs code-block tags, multi-level headings, UTF-8 content
  - Parser handles malformed YAML without throwing (returns empty frontmatter)

#### Step 1.2 — Indexer Core
- **Agent:** backend-infra
- **Work:**
  - `brain/src/indexer.ts` — Indexer class
  - `indexFile(absPath)`: parse → hash check → upsert node → upsert edges → upsert FTS
  - `removeFile(absPath)`: DELETE node (CASCADE handles edges)
  - `resolveWikilink(target)`: path/alias/title match query
  - Tag edge computation: after node upsert, find nodes sharing tags, create `tag_co` edges
  - `initialScan()`: Bun.Glob walk + batch indexer
  - Dangling links table population
- **Skill:** /test-gen
- **Verification:**
  - Index 10 synthetic notes with known wikilinks → verify correct edge count in SQLite
  - Re-index same files with no changes → verify content_hash prevents re-work (spy on write calls)
  - Delete note → verify edges are cascade-deleted
  - Tag co-occurrence edges created correctly for 2 notes sharing a tag

#### Step 1.3 — File Watcher
- **Agent:** backend-infra
- **Work:**
  - `brain/src/watcher.ts` — BrainWatcher class
  - `fs.watch()` with recursive option + 500ms debounce
  - Delete detection (rename event + file not found)
  - Watcher error handling (directory not found, permission error)
- **Skill:** /test-gen (mock fs.watch for unit tests)
- **Verification:**
  - Create file → indexed within 700ms
  - Edit file → re-indexed within 700ms, hash check fires
  - Delete file → node removed within 700ms
  - Rapid saves (5 saves in 100ms) → only 1 re-index call (debounce test)

#### Step 1.4 — Integration + Initial Scan CLI
- **Agent:** backend-infra
- **Work:**
  - `brain/src/scan.ts` — CLI script for one-shot full scan (debugging + CI)
  - Wire initialScan into server startup
  - Log output: `Scanning ~/second-brain/ ... 89 notes indexed, 234 edges, 12 orphans (2.1s)`
  - Progress tracking via metadata table
- **Skill:** /test-gen, /test-run against actual ~/second-brain/ (8 files)
- **Verification:**
  - `bun run brain/src/scan.ts` completes in <5s on current 8-file second brain
  - All 8 notes appear in nodes table with correct PARA types
  - Wikilinks between notes (if any) reflected in edges table
  - Re-running scan is idempotent (same node count, no duplicates)

---

### Phase 2: MCP Server

**Goal:** All 13 tools implemented, stdio transport working, Claude can call them.

#### Step 2.1 — MCP Server Scaffold + Core Tools
- **Agent:** backend-infra (primary), ai-engineer (tool schema review)
- **Work:**
  - `brain/src/index.ts` — MCP server using `@modelcontextprotocol/sdk`
  - stdio transport setup
  - Tool registration for: brain_search, brain_graph, brain_backlinks, brain_outlinks, brain_recent, brain_map
  - `brain/src/tools/` directory with one file per tool (clean separation)
  - Input validation: Zod schemas for each tool's input
- **Skill:** /test-gen
- **Verification:**
  - Start server in test mode, send valid JSON-RPC calls, verify correct responses
  - Invalid input returns MCP error response (not a crash)
  - brain_map returns correct counts matching SQLite state
  - brain_search returns ranked results for "AI" query

#### Step 2.2 — Remaining Tools
- **Agent:** backend-infra
- **Work:**
  - brain_tags, brain_create, brain_update, brain_orphans, brain_clusters, brain_path, brain_suggest
  - BFS implementation for brain_path and brain_clusters
  - Suggestion scoring formula (Section 4.2)
  - brain_create: write file via Bun.write, immediate synchronous re-index
- **Skill:** /test-gen with edge cases per tool (orphan search, disconnected graph, path not found)
- **Skill:** /test-run against actual ~/second-brain/
- **Verification:**
  - brain_clusters returns at least 1 cluster on connected notes
  - brain_path finds 2-hop path for notes known to be connected
  - brain_create creates a real file AND indexes it (both assertions)
  - brain_orphans correctly identifies isolated notes
  - All 13 tools return valid JSON (schema validation test)

#### Step 2.3 — mcp.json Integration
- **Agent:** backend-infra
- **Work:**
  - Add brain-mcp entry to `.claude/mcp.json`
  - Test tool availability from a fresh Claude Code session
  - Document tool usage in agent/skill system prompt additions (which tools brain-aware agents should call)
- **Skill:** /test-run (integration test: call brain_map from Claude)
- **Skill:** /security-audit on tool input validation (ensure no path traversal in brain_create path param)
- **Verification:**
  - `/mcp` in Claude Code shows brain tools listed
  - brain_map returns correctly from Claude's perspective
  - Path traversal attempt in brain_create is rejected: `"path": "../../etc/passwd"` → error

---

### Phase 3: UI

**Goal:** Graph visualization at localhost:4242, force-directed, filterable.

#### Step 3.1 — HTTP Server + Static Assets
- **Agent:** frontend-dev
- **Work:**
  - Add Bun.serve() to brain/src/index.ts on BRAIN_UI_PORT
  - REST endpoints: /api/graph, /api/node, /api/search, /api/map, /api/tags
  - Serve `brain/ui/index.html`, `brain/ui/graph.js`, `brain/ui/style.css` as static files
  - CORS: allow localhost only (no credentials, no sensitive data on read-only endpoints)
- **Skill:** /test-gen (REST endpoint tests: response shape, 404 handling, CORS headers)
- **Verification:**
  - GET /api/map returns brain_map JSON
  - GET /api/graph returns nodes + edges arrays
  - GET / returns 200 with HTML content-type
  - CORS header present on /api/* responses

#### Step 3.2 — Force-Directed Graph Visualization
- **Agent:** frontend-dev
- **Work:**
  - `brain/ui/index.html` — single-page app structure
  - `brain/ui/graph.js` — D3.js force simulation
  - Node visual encoding (color, size, opacity per Section 5.3)
  - Zoom/pan (d3.zoom)
  - Node click → detail panel
  - PARA filter buttons
  - Search bar → filter visible nodes (client-side first, then FTS API call)
  - Dark mode CSS variables
  - Responsive layout (CSS grid/flex)
- **Skill:** None specific (Playwright visual test if time permits, otherwise manual review)
- **Verification:**
  - Open browser to localhost:4242, graph renders with nodes visible
  - Click a node, detail panel shows correct info
  - Filter by "project" hides non-project nodes
  - Search for "AI" highlights matching nodes
  - No console errors in browser devtools

#### Step 3.3 — Note Detail Panel + Editor Integration
- **Agent:** frontend-dev
- **Work:**
  - Detail panel: backlinks list, outlinks list, tags, word count, modified date
  - "Open in editor" button: call `/api/open?path=` endpoint which runs `open <path>` (macOS)
  - "Find path to..." input: calls /api/path?from=&to=, draws path in graph
  - Node selection persists on URL hash (shareable deep links)
- **Verification:**
  - Click "Open in editor" opens file in default macOS app (Obsidian or VS Code)
  - URL hash updates on node selection
  - "Find path" highlights the path in the graph

---

### Phase 4: Integration

**Goal:** All integration points wired, end-to-end tested, no regressions.

#### Step 4.1 — Agent + Skill Enhancement
- **Agent:** ai-engineer (prompt updates)
- **Work:**
  - Update memory-retriever agent to prefer brain_search over filesystem MCP for second brain queries
  - Update daily-briefing skill to call brain_map + brain_recent
  - Update standup-update skill to call brain_recent(para_type=project)
  - Add `brain-aware` section to `.claude/agents/memory-retriever.md`
  - Document which tools each agent should call in their YAML/MD agent files
- **Skill:** /test-gen for updated daily-briefing (mock brain-mcp responses)
- **Verification:**
  - `/daily-briefing` output includes second brain activity section
  - `/standup-update` mentions recently modified project notes

#### Step 4.2 — Security Audit
- **Agent:** security-auditor
- **Skill:** /audit
- **Focus areas:**
  - Path traversal in brain_create and brain_update (reject paths outside BRAIN_ROOT)
  - SQLite injection: all queries must use prepared statements (parameterized)
  - HTTP endpoints: no auth needed (localhost-only, read-only), but verify CORS is restrictive
  - File watcher scope: only watch BRAIN_ROOT, not `/` or `~`
  - brain_create should not overwrite existing files without explicit `overwrite: true` param
- **Verification:**
  - Zero SQL injection vectors (automated scan of query construction)
  - Zero path traversal vectors (manual test + automated scan)
  - All HTTP endpoints return 405 for POST/PUT/DELETE (read-only enforcement)

#### Step 4.3 — End-to-End Test Suite
- **Agent:** integration-tester
- **Skill:** /test-run
- **Work:**
  - E2E test: create note via brain_create → verify in SQLite → verify file on disk
  - E2E test: add wikilink to note → watcher fires → edge appears in brain_backlinks
  - E2E test: brain_search returns correct note → brain_graph shows its connections
  - E2E test: brain_map health score changes after adding orphan note
  - Performance test: brain_search on 1000 synthetic notes < 200ms
- **Verification:**
  - All E2E tests pass
  - Performance benchmark logged in test output
  - No regressions in existing MCP servers (run baseline Claude session and verify filesystem + memory MCPs still work)

---

### Phase 5: Polish

**Goal:** Search quality improvements, performance, documentation, cleanup.

#### Step 5.1 — Search Quality Improvements
- **Agent:** ai-engineer
- **Work:**
  - FTS5 query enhancement: support natural language → convert to FTS5 operators
    ("AI systems" → `AI AND systems OR "AI systems"`)
  - Rank boosting: notes modified in last 30 days get a 1.2x score multiplier
  - Project notes boosted over archive notes (PARA-aware ranking)
  - brain_suggest quality review: validate scoring formula on real second-brain content
- **Verification:**
  - Search for "kronus architecture" returns relevant notes (manual review)
  - Active projects appear before archived ones for same-relevance queries

#### Step 5.2 — Performance + Scale Testing
- **Agent:** backend-infra
- **Skill:** /test-gen (performance tests)
- **Work:**
  - Generate 1000 synthetic markdown notes (script in `brain/tests/fixtures/gen-notes.ts`)
  - Benchmark: initial scan time, brain_search latency, brain_clusters on dense graph
  - Optimize: add missing indexes if query plans show full scans
  - SQLite connection pool: maximum 1 write connection, N read connections (WAL allows concurrent reads)
- **Targets:**
  - Initial scan 1000 notes: < 10 seconds
  - brain_search p95: < 100ms
  - brain_clusters on 1000 nodes: < 2 seconds
  - brain_map p95: < 500ms

#### Step 5.3 — Documentation + Agent Guidance
- **Agent:** proposal-writer (documentation style)
- **Skill:** /github-readme for brain/ module
- **Work:**
  - `brain/README.md` — setup, configuration, tool reference
  - `.claude/rules/brain-usage.md` — when to use brain-mcp vs filesystem MCP vs memory MCP
  - Add brain-mcp to main CLAUDE.md MCP servers table
  - Update BUILD-PLAN-5.40.md as steps complete
- **Verification:**
  - Documentation covers all 13 tools with examples
  - brain-usage.md rule is in `.claude/rules/` and loaded by Claude Code

---

### Phase Overview Table

| Phase | Steps | Primary Agent(s) | Key Output |
|-------|-------|-----------------|------------|
| 0: Foundation | 0.1, 0.2 | backend-infra | brain/ scaffold + SQLite schema |
| 1: Indexer | 1.1, 1.2, 1.3, 1.4 | backend-infra | Parser + Indexer + Watcher |
| 2: MCP Server | 2.1, 2.2, 2.3 | backend-infra + ai-engineer | 13 tools working, mcp.json wired |
| 3: UI | 3.1, 3.2, 3.3 | frontend-dev | Graph at localhost:4242 |
| 4: Integration | 4.1, 4.2, 4.3 | ai-engineer + security-auditor + integration-tester | Full pipeline tested |
| 5: Polish | 5.1, 5.2, 5.3 | ai-engineer + backend-infra + proposal-writer | Search quality + perf + docs |

**New agents needed:** None — existing 10 agents cover all phases.

**New skills useful (optional):**
- `/brain-sync` skill — haiku — quick standup for "show me my brain health + recent activity" (wraps brain_map + brain_recent into a formatted digest)
- `/brain-capture` skill — haiku — rapid note capture: takes free-form text, infers PARA type + tags, calls brain_create

**Teams:** No swarm needed for v5.4. Phase 4 integration could use `engineering` team but
single-agent pipeline is sufficient given the scope.

---

## 8. Risk Analysis

### 8.1 Daemon Safety

**Risk:** Changes to mcp.json, agent files, or any file under `~/.claude/daemon/` could
disrupt the running Telegram daemon.

**Mitigations:**
- brain-mcp is added to `mcp.json` with a new `brain` key — no existing keys modified
- The daemon is in `~/.claude/daemon/` (separate repo) — the `brain/` directory is in the
  main kronus-par1k repo, zero overlap
- File watcher scope is strictly `BRAIN_ROOT` (`~/second-brain/`) — it cannot fire on daemon files
- brain-mcp is a new stdio process, not a long-running daemon — no port conflicts with 8420
- Port 4242 for the UI server is not used by any current process (verify: `lsof -i :4242` before launch)

**Blast radius if brain-mcp crashes:** Claude Code loses brain tools in that session. The
daemon continues running unaffected. Filesystem MCP still works. No data is lost.

### 8.2 Second Brain File Safety

**Risk:** brain_create or brain_update overwrites or corrupts existing markdown files.

**Mitigations:**
- brain_create: check if file exists before writing, require `overwrite: true` to overwrite
- brain_update: read existing file, parse, apply patch, write atomically (write to `.tmp`, then rename)
- Content hash in SQLite: if a manual edit occurs between an MCP read and write, the hash mismatch
  will alert the tool (optimistic locking pattern)
- All writes are to `~/second-brain/` only — path validation in brain_create:
  ```typescript
  const abs = path.resolve(BRAIN_ROOT, userPath);
  if (!abs.startsWith(BRAIN_ROOT)) throw new Error('Path outside brain root');
  ```
- Backups: the user's existing git repo or Time Machine handles this — brain-mcp does not need to

### 8.3 Performance at Scale

| Scale | Nodes | Edges | Concern | Mitigation |
|-------|-------|-------|---------|------------|
| Current | 8 | <20 | None | — |
| Small | 100 | 300 | None | Covered by existing indexes |
| Medium | 1000 | 5000 | brain_clusters BFS might be slow | BFS on in-memory adjacency map is O(V+E) — 1000 nodes is trivial |
| Large | 10000 | 50000 | Initial scan time, brain_map aggregation | Incremental indexing means scan is fast; add denormalized counts to metadata table |
| Very large | 100000+ | Not expected for personal second brain | — | SQLite handles 10M+ rows fine; FTS5 scales to millions |

**SQLite performance notes:**
- WAL mode: reads never block reads, writes only briefly block writes
- All write operations are single-file, single-process — no locking contention
- The only concurrent access pattern is: watcher writes + MCP server reads → WAL handles this perfectly

### 8.4 SQLite Locking

**Pattern:** brain-mcp process = 1 write connection (indexer) + N read connections (tool handlers)

Under WAL mode:
- Reads and writes can proceed concurrently (WAL is a separate write-ahead file)
- Multiple readers: fully concurrent, no blocking
- One writer at a time: the indexer is the only writer, it holds a brief exclusive lock per batch

**Risk scenario:** Watcher fires during a long brain_clusters computation (which pulls all edges).
Under WAL, this is safe — the cluster BFS reads a consistent snapshot, the indexer's write
completes separately.

**Connection strategy:**
```typescript
// One shared read connection (thread-safe in Bun's SQLite)
const db = new Database(BRAIN_DB, { readonly: true });
// One write connection for indexer
const writeDb = new Database(BRAIN_DB);
writeDb.run('PRAGMA journal_mode=WAL');
```

### 8.5 MCP Server Crash Isolation

brain-mcp is started by Claude Code as a child process via stdio. If it crashes:
1. Claude Code will log an MCP disconnection error
2. The Claude session continues — all other MCPs still work
3. No data loss — SQLite is durable, WAL is crash-safe
4. Restart: close and reopen the Claude Code session, or restart MCP via `/mcp restart`

**Crash causes to harden against:**
- Malformed markdown that causes parser to throw → catch at indexer level, log and skip
- SQLite schema mismatch on startup → schema version check + graceful error message
- BRAIN_ROOT directory not found → clear error on startup, not during tool calls
- Port 4242 already in use → log warning, disable HTTP server, MCP tools still work

---

## 9. Future Expansion

### 9.1 Vector Embeddings Layer (v5.4+)

**When to add:** When you have >200 notes and find that keyword search misses conceptually
related notes that don't share exact words.

**Design:**
- Add `embedding BLOB` column to `nodes` (already reserved as NULL placeholder)
- Embedding model: `text-embedding-3-small` (OpenAI) — 1536 dimensions, $0.02/1M tokens
  - Cost to embed 1000 notes at 500 tokens avg: ~$0.01 — essentially free
- Store as `Float32Array` serialized to bytes (no vector DB needed for personal scale)
- Similarity search: compute cosine similarity in-process (TypeScript, no SQL needed for <10k nodes)
- Add `brain_semantic_search(query)` tool — embeds query on-the-fly, cosine sort, return top-N
- The `semantic` edge_type in the edges table was reserved for auto-detected semantic links
  (connect notes with cosine sim > 0.85)

**Why not add now:** keyword search + tag/link traversal covers 90% of use cases. Embeddings
add an OpenAI API dependency and latency. Add when the gap is felt, not speculatively.

### 9.2 Semantic Linking (Auto-detect Related Notes)

**Design:** Run nightly job (or on-demand via `brain_relink()` tool) that:
1. Embeds all notes without embeddings (incremental)
2. For each note, find top-5 most similar by cosine sim
3. Insert `semantic` edges for pairs with sim > 0.85
4. This enriches `brain_suggest` and `brain_clusters` automatically

### 9.3 Cross-Project Knowledge

**Vision:** Search across not just `~/second-brain/` but also:
- Project-level context files in `~/.claude/projects/*/memory/`
- Agent memory files in `.claude/agent-memory/`

**Design:**
- Add `source_root` column to nodes to track which root a note came from
- BRAIN_ROOTS config: `["~/second-brain", "~/.claude/projects"]`
- brain_search gains a `source` filter
- This unifies the fragmented memory landscape (filesystem brain + agent memory + session memory)

### 9.4 Mobile Access via Telegram

**Design:** New Telegram command `/brain <query>` in the daemon that calls brain_search
and returns top-3 results formatted as a Telegram message. This requires:
1. brain-mcp exposes a REST API (already designed in Section 5.4)
2. Daemon adds a brain proxy: if message starts with `/brain`, call brain API and reply
3. This does NOT require the daemon to import brain-mcp code — HTTP call only

**This is a daemon-adjacent feature — design carefully to avoid daemon source modification.**
One approach: a thin Telegram bot separate from the daemon that shares the port 4242 REST API.

### 9.5 Shared Knowledge Graphs (Teams, v6+)

**Vision:** Two Kronus users share a knowledge graph (e.g., co-founders, partners).

**Design:** brain-mcp becomes a Kronus Hub app. Notes are synced via the WebSocket relay
(v5.3 infrastructure). Conflicts handled by last-write-wins on note content (CRDTs if
needed later). The SQLite stays local but is synced — same federated-first architecture.

This is a v6 feature — the SQLite schema and tool API are designed to support it without
breaking changes (source_root column, schema_version migrations).

---

## 10. Repository Structure

```
kronus-par1k/
└── brain/
    ├── src/
    │   ├── index.ts           — MCP server entry + HTTP server (port 4242)
    │   ├── config.ts          — Env config (BRAIN_ROOT, BRAIN_DB, BRAIN_UI_PORT)
    │   ├── db.ts              — SQLite connection, schema migration runner
    │   ├── parser.ts          — Markdown parser (ParsedNote output)
    │   ├── indexer.ts         — Indexer class (indexFile, removeFile, initialScan)
    │   ├── watcher.ts         — BrainWatcher (fs.watch + debounce)
    │   ├── schema.sql         — Full DDL (authoritative source)
    │   ├── migrations/
    │   │   └── 001_initial.sql
    │   └── tools/
    │       ├── search.ts      — brain_search
    │       ├── graph.ts       — brain_graph, brain_backlinks, brain_outlinks
    │       ├── tags.ts        — brain_tags
    │       ├── recent.ts      — brain_recent
    │       ├── create.ts      — brain_create
    │       ├── update.ts      — brain_update
    │       ├── orphans.ts     — brain_orphans
    │       ├── clusters.ts    — brain_clusters
    │       ├── map.ts         — brain_map
    │       ├── path.ts        — brain_path
    │       └── suggest.ts     — brain_suggest
    ├── ui/
    │   ├── index.html         — Single-page graph visualization
    │   ├── graph.js           — D3.js force-directed graph
    │   └── style.css          — Dark mode, responsive
    ├── tests/
    │   ├── unit/
    │   │   ├── parser.test.ts
    │   │   ├── indexer.test.ts
    │   │   └── watcher.test.ts
    │   ├── integration/
    │   │   ├── tools.test.ts  — MCP tool handler tests
    │   │   └── e2e.test.ts    — Full create→watch→query pipeline
    │   └── fixtures/
    │       ├── sample-notes/  — Synthetic .md files for testing
    │       └── gen-notes.ts   — Script to generate 1000 test notes
    ├── package.json
    ├── tsconfig.json
    └── README.md
```

**Database:** `~/.kronus/brain.sqlite` (outside the repo — not committed)

**Config location:** `brain/src/config.ts` reads from env. Values set in `.claude/mcp.json`
under the `brain` server's `env` block.

---

## 11. Open Questions (Decisions to Make at Implementation Time)

1. **YAML parser:** Hand-roll a minimal parser (zero deps, handles 95% of YAML) vs `js-yaml`
   (full spec, 30KB). Recommendation: `js-yaml` — the dep is tiny and well-tested.

2. **fs.watch vs chokidar:** Native `fs.watch` has known edge cases on macOS (misses some events,
   especially rename-on-save patterns). `chokidar` is more reliable but adds a dep.
   Recommendation: start with `fs.watch`, document the known macOS quirk, switch to chokidar if
   watcher misses events in practice.

3. **brain_create frontmatter injection:** Should brain_create always inject a frontmatter block
   even if the content already has one? Decision: merge strategy — if content has frontmatter,
   merge tool params into it; if not, prepend.

4. **HTTP server always-on vs opt-in:** Should the HTTP server (port 4242) start automatically
   or require `BRAIN_UI=true` env var? Recommendation: always-on when brain-mcp starts (it's
   lightweight), with a `BRAIN_UI_PORT=0` convention to disable if there's a port conflict.

5. **Tag normalization:** Decide on one canonical form for tags: lowercase, hyphenated, no spaces.
   `#AI Systems` → `ai-systems`. This should be documented in `.claude/rules/brain-usage.md`.

---

*Architecture v1 — 2026-03-29. Ready for implementation on v5.4 branch.*
