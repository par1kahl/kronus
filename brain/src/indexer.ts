// brain-mcp Phase 1 — Indexer core

import { type Database } from "bun:sqlite";
import { readFileSync, statSync, existsSync } from "fs";
import { relative, basename, extname } from "path";
import { createHash } from "crypto";
import { parseNote } from "./parser.js";

interface NodeRow {
  id: number;
  content_hash: string;
}

interface IdRow {
  id: number;
}

interface CountRow {
  count: number;
}

interface PathRow {
  path: string;
}

export interface ScanResult {
  indexed: number;
  skipped: number;
  removed: number;
}

export class Indexer {
  constructor(
    private readonly db: Database,
    private readonly brainRoot: string
  ) {}

  // Index a single file — returns true if the file was changed/new, false if skipped
  indexFile(absPath: string): boolean {
    const raw = readFileSync(absPath, "utf-8");
    const hash = createHash("md5").update(raw).digest("hex");
    const relPath = relative(this.brainRoot, absPath);

    // Hash check — skip if unchanged
    const existing = this.db
      .query<NodeRow, [string]>("SELECT id, content_hash FROM nodes WHERE path = ?")
      .get(relPath);

    if (existing && existing.content_hash === hash) return false;

    const stat = statSync(absPath);
    const parsed = parseNote(raw, basename(absPath, extname(absPath)));
    const paraType = this.inferParaType(relPath);

    // Upsert node
    this.db
      .query<void, [
        string, string, string, string, string, string | null,
        string, string, string, number, string, string, string
      ]>(`
        INSERT INTO nodes (
          path, title, para_type, tags, aliases, status,
          frontmatter, content, content_hash, word_count,
          heading_tree, created_at, modified_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(path) DO UPDATE SET
          title        = excluded.title,
          para_type    = excluded.para_type,
          tags         = excluded.tags,
          aliases      = excluded.aliases,
          status       = excluded.status,
          frontmatter  = excluded.frontmatter,
          content      = excluded.content,
          content_hash = excluded.content_hash,
          word_count   = excluded.word_count,
          heading_tree = excluded.heading_tree,
          modified_at  = excluded.modified_at,
          indexed_at   = strftime('%Y-%m-%dT%H:%M:%SZ','now')
      `)
      .run(
        relPath,
        parsed.title,
        paraType,
        JSON.stringify(parsed.tags),
        JSON.stringify(parsed.aliases),
        parsed.status ?? null,
        JSON.stringify(parsed.frontmatter),
        parsed.content,
        hash,
        parsed.word_count,
        JSON.stringify(parsed.headings),
        parsed.created_at ?? stat.birthtimeMs > 0
          ? (parsed.created_at ?? new Date(stat.birthtimeMs).toISOString())
          : new Date().toISOString(),
        stat.mtime.toISOString()
      );

    // Get node ID after upsert
    const node = this.db
      .query<IdRow, [string]>("SELECT id FROM nodes WHERE path = ?")
      .get(relPath);

    if (!node) return true; // should not happen

    // Clear old outgoing edges and dangling links for this node
    this.db
      .query<void, [number]>("DELETE FROM edges WHERE source_id = ?")
      .run(node.id);
    this.db
      .query<void, [number]>("DELETE FROM dangling_links WHERE source_id = ?")
      .run(node.id);

    // Wikilink edges
    for (const link of parsed.wikilinks) {
      const target = this.resolveWikilink(link.target);
      if (target) {
        this.db
          .query<void, [number, number, string]>(
            "INSERT OR IGNORE INTO edges (source_id, target_id, edge_type, context) VALUES (?, ?, 'wikilink', ?)"
          )
          .run(node.id, target.id, link.context);
      } else {
        this.db
          .query<void, [number, string, string]>(
            "INSERT OR IGNORE INTO dangling_links (source_id, target_text, context) VALUES (?, ?, ?)"
          )
          .run(node.id, link.target, link.context);
      }
    }

    // Tag co-occurrence edges
    this.computeTagEdges(node.id, parsed.tags);

    return true;
  }

  // Second pass: try to resolve dangling links after all nodes are indexed
  resolveDanglingLinks(): void {
    const dangling = this.db
      .query<{ source_id: number; target_text: string; context: string | null }, []>(
        "SELECT source_id, target_text, context FROM dangling_links"
      )
      .all();

    for (const d of dangling) {
      const target = this.resolveWikilink(d.target_text);
      if (target) {
        this.db
          .query<void, [number, number, string | null]>(
            "INSERT OR IGNORE INTO edges (source_id, target_id, edge_type, context) VALUES (?, ?, 'wikilink', ?)"
          )
          .run(d.source_id, target.id, d.context);
        this.db
          .query<void, [number, string]>(
            "DELETE FROM dangling_links WHERE source_id = ? AND target_text = ?"
          )
          .run(d.source_id, d.target_text);
      }
    }
  }

  // Remove a file from the index (CASCADE removes edges + dangling_links)
  removeFile(absPath: string): void {
    const relPath = relative(this.brainRoot, absPath);
    this.db
      .query<void, [string]>("DELETE FROM nodes WHERE path = ?")
      .run(relPath);
  }

  // BRAIN-008: Escape LIKE wildcards to prevent unintended pattern matching
  private escapeLike(s: string): string {
    return s.replace(/[%_\\]/g, "\\$&");
  }

  // Resolve [[wikilink]] target to a node id — tries path, alias, title
  resolveWikilink(target: string): IdRow | null {
    const escaped = this.escapeLike(target);

    // 1. Exact path match: ends with /<target>.md or is <target>.md
    const byPath = this.db
      .query<IdRow, [string, string]>(
        "SELECT id FROM nodes WHERE path LIKE ? ESCAPE '\\' OR path = ?"
      )
      .get(`%/${escaped}.md`, `${target}.md`);
    if (byPath) return byPath;

    // 2. Alias match (JSON array contains the target string)
    const byAlias = this.db
      .query<IdRow, [string]>(
        "SELECT id FROM nodes WHERE aliases LIKE ? ESCAPE '\\'"
      )
      .get(`%"${escaped}"%`);
    if (byAlias) return byAlias;

    // 3. Case-insensitive title match
    const byTitle = this.db
      .query<IdRow, [string]>(
        "SELECT id FROM nodes WHERE lower(title) = ?"
      )
      .get(target.toLowerCase());

    return byTitle ?? null;
  }

  // Full initial scan: index all .md files, remove stale nodes, update metadata
  initialScan(): ScanResult {
    const glob = new Bun.Glob("**/*.md");
    const files = [
      ...glob.scanSync({ cwd: this.brainRoot, absolute: true }),
    ];

    let indexed = 0;
    let skipped = 0;

    this.db.run("BEGIN");

    try {
      for (const file of files) {
        const changed = this.indexFile(file);
        if (changed) indexed++;
        else skipped++;
      }

      // Remove nodes for files that no longer exist on disk
      const allNodes = this.db
        .query<PathRow, []>("SELECT path FROM nodes")
        .all();

      let removed = 0;
      for (const node of allNodes) {
        const absPath = `${this.brainRoot}/${node.path}`;
        if (!existsSync(absPath)) {
          this.removeFile(absPath);
          removed++;
        }
      }

      // Second pass: resolve dangling links now that all nodes exist
      this.resolveDanglingLinks();

      // Update metadata counters
      const nodeCount = this.db
        .query<CountRow, []>("SELECT COUNT(*) as count FROM nodes")
        .get() ?? { count: 0 };
      const edgeCount = this.db
        .query<CountRow, []>("SELECT COUNT(*) as count FROM edges")
        .get() ?? { count: 0 };

      this.db
        .query<void, [string]>(
          "INSERT OR REPLACE INTO metadata (key, value) VALUES ('total_nodes', ?)"
        )
        .run(String(nodeCount.count));
      this.db
        .query<void, [string]>(
          "INSERT OR REPLACE INTO metadata (key, value) VALUES ('total_edges', ?)"
        )
        .run(String(edgeCount.count));
      this.db
        .query<void, [string]>(
          "INSERT OR REPLACE INTO metadata (key, value) VALUES ('last_full_scan', ?)"
        )
        .run(new Date().toISOString());

      this.db.run("COMMIT");

      return { indexed, skipped, removed };
    } catch (err) {
      this.db.run("ROLLBACK");
      throw err;
    }
  }

  // Compute tag co-occurrence edges between this node and others sharing a tag
  private computeTagEdges(nodeId: number, tags: string[]): void {
    if (tags.length === 0) return;

    for (const tag of tags) {
      const escapedTag = this.escapeLike(tag);
      const others = this.db
        .query<IdRow, [number, string]>(
          "SELECT id FROM nodes WHERE id != ? AND tags LIKE ? ESCAPE '\\'"
        )
        .all(nodeId, `%"${escapedTag}"%`);

      for (const other of others) {
        this.db
          .query<void, [number, number]>(
            "INSERT OR IGNORE INTO edges (source_id, target_id, edge_type) VALUES (?, ?, 'tag_co')"
          )
          .run(nodeId, other.id);
      }
    }
  }

  // Infer PARA type from relative path prefix
  private inferParaType(relPath: string): string {
    if (relPath.startsWith("Projects/")) return "project";
    if (relPath.startsWith("Areas/")) return "area";
    if (relPath.startsWith("Resources/")) return "resource";
    if (relPath.startsWith("Archive/")) return "archive";
    return "inbox";
  }
}
