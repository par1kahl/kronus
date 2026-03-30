// brain-mcp Phase 2 — Tool: brain_search

import { type Database } from "bun:sqlite";

export interface SearchFilters {
  para_type?: string;
  tags?: string[];
  status?: string;
}

export interface SearchParams {
  query: string;
  filters?: SearchFilters;
  limit?: number;
}

interface SearchRow {
  path: string;
  title: string;
  para_type: string;
  tags: string;
  word_count: number;
  modified_at: string;
  snippet?: string;
  score?: number;
}

export interface SearchResult {
  path: string;
  title: string;
  para_type: string;
  tags: string[];
  word_count: number;
  modified_at: string;
  snippet?: string;
  score?: number;
}

export interface SearchResponse {
  results: SearchResult[];
  total: number;
  query: string;
}

export function brainSearch(db: Database, params: SearchParams): SearchResponse {
  const limit = Math.min(params.limit ?? 10, 50);

  if (!params.query.trim()) {
    // Empty query = recent notes, with optional filters
    let sql = "SELECT path, title, para_type, tags, word_count, modified_at FROM nodes";
    const conditions: string[] = [];
    const sqlParams: (string | number)[] = [];

    if (params.filters?.para_type) {
      conditions.push("para_type = ?");
      sqlParams.push(params.filters.para_type);
    }
    if (params.filters?.status) {
      conditions.push("status = ?");
      sqlParams.push(params.filters.status);
    }
    if (conditions.length > 0) {
      sql += " WHERE " + conditions.join(" AND ");
    }
    sql += " ORDER BY modified_at DESC LIMIT ?";
    sqlParams.push(limit);

    const rows = db.query<SearchRow, (string | number)[]>(sql).all(...sqlParams);

    let filtered: SearchRow[] = rows;
    if (params.filters?.tags?.length) {
      const required = params.filters.tags;
      filtered = rows.filter((r) => {
        const tags = JSON.parse(r.tags) as string[];
        return required.every((t) => tags.includes(t));
      });
    }

    const results = filtered.map((r) => ({
      ...r,
      tags: JSON.parse(r.tags) as string[],
    }));

    return { results, total: results.length, query: "" };
  }

  // FTS5 search with BM25 scoring
  let sql = `
    SELECT n.path, n.title, n.para_type, n.tags, n.word_count, n.modified_at,
           snippet(nodes_fts, 1, '<b>', '</b>', '...', 20) as snippet,
           bm25(nodes_fts) as score
    FROM nodes_fts
    JOIN nodes n ON n.id = nodes_fts.rowid
    WHERE nodes_fts MATCH ?
  `;
  const sqlParams: (string | number)[] = [params.query];

  if (params.filters?.para_type) {
    sql += " AND n.para_type = ?";
    sqlParams.push(params.filters.para_type);
  }
  if (params.filters?.status) {
    sql += " AND n.status = ?";
    sqlParams.push(params.filters.status);
  }

  sql += " ORDER BY score LIMIT ?";
  sqlParams.push(limit);

  // BRAIN-001: Catch FTS5 syntax errors — return sanitized message, not raw SQLite error
  let rows: SearchRow[];
  try {
    rows = db.query<SearchRow, (string | number)[]>(sql).all(...sqlParams);
  } catch {
    return { results: [], total: 0, query: params.query, error: "Invalid search query syntax" };
  }

  // Tag filter applied post-query since tags are JSON
  let filtered: SearchRow[] = rows;
  if (params.filters?.tags?.length) {
    const required = params.filters.tags;
    filtered = rows.filter((r) => {
      const tags = JSON.parse(r.tags) as string[];
      return required.every((t) => tags.includes(t));
    });
  }

  const results = filtered.map((r) => ({
    ...r,
    tags: JSON.parse(r.tags) as string[],
  }));

  return { results, total: results.length, query: params.query };
}
