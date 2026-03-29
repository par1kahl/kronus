// brain-mcp Phase 2 — Tool: brain_orphans

import { type Database } from "bun:sqlite";

export interface OrphansParams {
  para_type?: string;
  limit?: number;
}

interface OrphanRow {
  path: string;
  title: string;
  para_type: string;
  tags: string;
  word_count: number;
  modified_at: string;
}

export interface OrphanNote {
  path: string;
  title: string;
  para_type: string;
  tags: string[];
  word_count: number;
  modified_at: string;
}

export interface OrphansResponse {
  orphans: OrphanNote[];
  total: number;
}

export function brainOrphans(db: Database, params: OrphansParams): OrphansResponse {
  const limit = Math.min(params.limit ?? 50, 200);

  let sql = `
    SELECT path, title, para_type, tags, word_count, modified_at
    FROM nodes
    WHERE id NOT IN (SELECT DISTINCT source_id FROM edges)
      AND id NOT IN (SELECT DISTINCT target_id FROM edges)
  `;
  const sqlParams: (string | number)[] = [];

  if (params.para_type) {
    sql += " AND para_type = ?";
    sqlParams.push(params.para_type);
  }

  sql += " ORDER BY modified_at DESC LIMIT ?";
  sqlParams.push(limit);

  const rows = db.query<OrphanRow, (string | number)[]>(sql).all(...sqlParams);

  const orphans = rows.map((r) => ({
    ...r,
    tags: JSON.parse(r.tags) as string[],
  }));

  return { orphans, total: orphans.length };
}
