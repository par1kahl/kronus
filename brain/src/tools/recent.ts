// brain-mcp Phase 2 — Tool: brain_recent

import { type Database } from "bun:sqlite";

export interface RecentParams {
  days?: number;
  para_type?: string;
  limit?: number;
}

interface RecentRow {
  path: string;
  title: string;
  para_type: string;
  tags: string;
  word_count: number;
  modified_at: string;
}

export interface RecentNote {
  path: string;
  title: string;
  para_type: string;
  tags: string[];
  word_count: number;
  modified_at: string;
}

export interface RecentResponse {
  notes: RecentNote[];
  total: number;
  days: number | null;
}

export function brainRecent(db: Database, params: RecentParams): RecentResponse {
  const limit = Math.min(params.limit ?? 20, 100);
  const days = params.days ?? null;

  let sql =
    "SELECT path, title, para_type, tags, word_count, modified_at FROM nodes WHERE 1=1";
  const sqlParams: (string | number)[] = [];

  if (days !== null) {
    sql += " AND modified_at >= datetime('now', ?)";
    sqlParams.push(`-${days} days`);
  }

  if (params.para_type) {
    sql += " AND para_type = ?";
    sqlParams.push(params.para_type);
  }

  sql += " ORDER BY modified_at DESC LIMIT ?";
  sqlParams.push(limit);

  const rows = db.query<RecentRow, (string | number)[]>(sql).all(...sqlParams);

  const notes = rows.map((r) => ({
    ...r,
    tags: JSON.parse(r.tags) as string[],
  }));

  return { notes, total: notes.length, days };
}
