// brain-mcp Phase 2 — MCP Server with stdio transport
// brain-mcp Phase 3 — HTTP server for UI (Bun.serve, same process)

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { resolve, join, dirname } from "path";
import { fileURLToPath } from "url";

import { getDb, closeDb } from "./db.js";
import { loadConfig } from "./config.js";
import { Indexer } from "./indexer.js";
import { BrainWatcher } from "./watcher.js";

import { brainSearch, type SearchParams } from "./tools/search.js";
import { brainGraph, type GraphParams } from "./tools/graph.js";
import { brainBacklinks, type BacklinksParams } from "./tools/backlinks.js";
import { brainOutlinks, type OutlinksParams } from "./tools/outlinks.js";
import { brainTags, type TagsParams } from "./tools/tags.js";
import { brainRecent, type RecentParams } from "./tools/recent.js";
import { brainCreate, type CreateParams } from "./tools/create.js";
import { brainUpdate, type UpdateParams } from "./tools/update.js";
import { brainOrphans, type OrphansParams } from "./tools/orphans.js";
import { brainClusters, type ClustersParams } from "./tools/clusters.js";
import { brainMap, type MapParams } from "./tools/map.js";
import { brainPath, type PathParams } from "./tools/path.js";
import { brainSuggest, type SuggestParams } from "./tools/suggest.js";

// ─── Bootstrap ────────────────────────────────────────────────────────────────

const config = loadConfig();
const db = getDb();
const indexer = new Indexer(db, config.brainRoots);

// Initial scan — log to stderr so it doesn't pollute MCP JSON-RPC on stdout
const scanResult = indexer.initialScan();
console.error(
  `[brain] Initial scan: ${scanResult.indexed} indexed, ${scanResult.skipped} unchanged, ${scanResult.removed} removed`
);

// Start file watcher for incremental updates
const watcher = new BrainWatcher();
watcher.start(config.brainRoots, indexer);

// ─── MCP Server ───────────────────────────────────────────────────────────────

const server = new Server(
  { name: "brain-mcp", version: "0.1.0" },
  { capabilities: { tools: {} } }
);

// ─── Tool Definitions ─────────────────────────────────────────────────────────

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "brain_search",
      description:
        "Full-text search across all notes in the knowledge graph using BM25 scoring. Empty query returns recent notes.",
      inputSchema: {
        type: "object",
        properties: {
          query: { type: "string", description: "Search query (FTS5 syntax supported)" },
          filters: {
            type: "object",
            properties: {
              para_type: {
                type: "string",
                enum: ["project", "area", "resource", "archive", "inbox"],
                description: "Filter by PARA type",
              },
              tags: {
                type: "array",
                items: { type: "string" },
                description: "Filter: notes must include ALL of these tags",
              },
              status: {
                type: "string",
                description: "Filter by status (active, done, someday, etc.)",
              },
              source: {
                type: "string",
                enum: ["personal", "project"],
                description: "Filter by source: 'personal' (second brain) or 'project' (Claude project memories)",
              },
            },
          },
          limit: {
            type: "number",
            description: "Max results to return (default 10, max 50)",
          },
        },
        required: ["query"],
      },
    },
    {
      name: "brain_graph",
      description:
        "Get a node's full graph context: outlinks, backlinks, tag neighbors, and dangling links.",
      inputSchema: {
        type: "object",
        properties: {
          path: {
            type: "string",
            description: "Relative path of the note (e.g. Projects/my-note.md)",
          },
        },
        required: ["path"],
      },
    },
    {
      name: "brain_backlinks",
      description: "List all notes that link to a given note via [[wikilinks]].",
      inputSchema: {
        type: "object",
        properties: {
          path: { type: "string", description: "Relative path of the target note" },
        },
        required: ["path"],
      },
    },
    {
      name: "brain_outlinks",
      description:
        "List all notes that a given note links to, plus its unresolved (dangling) links.",
      inputSchema: {
        type: "object",
        properties: {
          path: { type: "string", description: "Relative path of the source note" },
        },
        required: ["path"],
      },
    },
    {
      name: "brain_tags",
      description:
        "With no tag: returns the full tag index with counts. With a tag: returns all notes containing that tag.",
      inputSchema: {
        type: "object",
        properties: {
          tag: { type: "string", description: "Tag to filter by (omit for full index)" },
          limit: { type: "number", description: "Max results (default 100)" },
        },
      },
    },
    {
      name: "brain_recent",
      description: "List recently modified notes, with optional days/type/source filters.",
      inputSchema: {
        type: "object",
        properties: {
          days: {
            type: "number",
            description: "Only notes modified in the last N days",
          },
          para_type: {
            type: "string",
            enum: ["project", "area", "resource", "archive", "inbox"],
            description: "Filter by PARA type",
          },
          source: {
            type: "string",
            enum: ["personal", "project"],
            description: "Filter by source: 'personal' or 'project'",
          },
          limit: { type: "number", description: "Max results (default 20, max 100)" },
        },
      },
    },
    {
      name: "brain_create",
      description:
        "Create a new note in the knowledge graph with generated frontmatter. Immediately indexes the file.",
      inputSchema: {
        type: "object",
        properties: {
          path: {
            type: "string",
            description: "Relative path within brainRoot (e.g. Projects/new-idea.md)",
          },
          title: { type: "string", description: "Note title" },
          content: {
            type: "string",
            description: "Markdown body content (defaults to # Title placeholder)",
          },
          tags: {
            type: "array",
            items: { type: "string" },
            description: "Tags to add to frontmatter",
          },
          para_type: {
            type: "string",
            enum: ["project", "area", "resource", "archive", "inbox"],
            description: "PARA category (inferred from path if omitted)",
          },
          status: { type: "string", description: "Status field for frontmatter" },
        },
        required: ["path", "title"],
      },
    },
    {
      name: "brain_update",
      description:
        "Update an existing note's frontmatter or content. Reads first to preserve unchanged fields.",
      inputSchema: {
        type: "object",
        properties: {
          path: { type: "string", description: "Relative path of the note to update" },
          title: { type: "string", description: "New title (updates frontmatter)" },
          content: {
            type: "string",
            description: "Replaces body content entirely if provided",
          },
          tags: {
            type: "array",
            items: { type: "string" },
            description: "Replaces tags in frontmatter if provided",
          },
          status: { type: "string", description: "Replaces or adds status in frontmatter" },
          append: {
            type: "string",
            description: "Appends text to the end of the note (instead of replacing content)",
          },
        },
        required: ["path"],
      },
    },
    {
      name: "brain_orphans",
      description:
        "Find notes that have no incoming or outgoing links — isolated nodes in the graph.",
      inputSchema: {
        type: "object",
        properties: {
          para_type: {
            type: "string",
            enum: ["project", "area", "resource", "archive", "inbox"],
            description: "Filter orphans by PARA type",
          },
          source: {
            type: "string",
            enum: ["personal", "project"],
            description: "Filter by source: 'personal' or 'project'",
          },
          limit: { type: "number", description: "Max results (default 50, max 200)" },
        },
      },
    },
    {
      name: "brain_clusters",
      description:
        "Find connected clusters of notes using Union-Find. Returns components sorted by size.",
      inputSchema: {
        type: "object",
        properties: {
          min_size: {
            type: "number",
            description: "Minimum cluster size to include (default 2)",
          },
          limit: {
            type: "number",
            description: "Max clusters to return (default 20, max 100)",
          },
        },
      },
    },
    {
      name: "brain_map",
      description:
        "Get an aggregate overview of the knowledge graph: counts, PARA breakdown, top tags, hubs, and health score.",
      inputSchema: {
        type: "object",
        properties: {},
      },
    },
    {
      name: "brain_path",
      description:
        "Find the shortest path between two notes using BFS over all edges. Max depth 6.",
      inputSchema: {
        type: "object",
        properties: {
          source: {
            type: "string",
            description: "Relative path of the source note",
          },
          target: {
            type: "string",
            description: "Relative path of the target note",
          },
        },
        required: ["source", "target"],
      },
    },
    {
      name: "brain_suggest",
      description:
        "Suggest related notes scored by shared tags (40%), shared outlinks (35%), and shared backlinks (25%).",
      inputSchema: {
        type: "object",
        properties: {
          path: { type: "string", description: "Relative path of the note to find suggestions for" },
          limit: { type: "number", description: "Max suggestions (default 10, max 50)" },
        },
        required: ["path"],
      },
    },
  ],
}));

// ─── Tool Dispatch ─────────────────────────────────────────────────────────────

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    let result: unknown;

    switch (name) {
      case "brain_search":
        result = brainSearch(db, args as SearchParams);
        break;

      case "brain_graph":
        result = brainGraph(db, args as GraphParams);
        break;

      case "brain_backlinks":
        result = brainBacklinks(db, args as BacklinksParams);
        break;

      case "brain_outlinks":
        result = brainOutlinks(db, args as OutlinksParams);
        break;

      case "brain_tags":
        result = brainTags(db, args as TagsParams);
        break;

      case "brain_recent":
        result = brainRecent(db, args as RecentParams);
        break;

      case "brain_create":
        result = brainCreate(db, args as CreateParams, config.brainRoot);
        break;

      case "brain_update":
        result = brainUpdate(db, args as UpdateParams, config.brainRoot);
        break;

      case "brain_orphans":
        result = brainOrphans(db, args as OrphansParams);
        break;

      case "brain_clusters":
        result = brainClusters(db, args as ClustersParams);
        break;

      case "brain_map":
        result = brainMap(db, args as MapParams);
        break;

      case "brain_path":
        result = brainPath(db, args as PathParams);
        break;

      case "brain_suggest":
        result = brainSuggest(db, args as SuggestParams);
        break;

      default:
        throw new Error(`Unknown tool: ${name}`);
    }

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (err) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            error: err instanceof Error ? err.message : String(err),
          }),
        },
      ],
      isError: true,
    };
  }
});

// ─── Start stdio transport ────────────────────────────────────────────────────

const transport = new StdioServerTransport();
await server.connect(transport);

console.error("[brain] MCP server ready on stdio");

// ─── HTTP server for UI (runs alongside MCP stdio) ────────────────────────────

// Resolve the ui/ directory relative to this source file
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const uiDir = join(__dirname, "..", "ui");

// Allow brain UI (:4242) and daemon dashboard (:8420) origins
const ALLOWED_ORIGINS = new Set([
  `http://localhost:${config.uiPort}`,
  "http://localhost:8420",
]);

const uiServer = Bun.serve({
  port: config.uiPort,
  hostname: "127.0.0.1",

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);

    // CORS: allow brain UI + daemon dashboard origins
    const origin = req.headers.get("origin");
    const corsOrigin = origin && ALLOWED_ORIGINS.has(origin) ? origin : `http://localhost:${config.uiPort}`;
    const corsHeaders = {
      "Access-Control-Allow-Origin": corsOrigin,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
    };

    // Reject unknown cross-origin requests
    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return new Response("Forbidden", { status: 403 });
    }

    if (req.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    // ── REST API ──────────────────────────────────────────────────────────────

    if (url.pathname === "/api/graph") {
      const nodes = db
        .query(
          "SELECT id, path, title, para_type, tags, word_count, modified_at, status, source_root FROM nodes"
        )
        .all();
      const edges = db
        .query("SELECT source_id, target_id, edge_type FROM edges")
        .all();
      return Response.json({ nodes, edges }, { headers: corsHeaders });
    }

    if (url.pathname === "/api/node") {
      const path = url.searchParams.get("path");
      if (!path) {
        return Response.json(
          { error: "path required" },
          { status: 400, headers: corsHeaders }
        );
      }
      try {
        const result = brainGraph(db, { path });
        return Response.json(result, { headers: corsHeaders });
      } catch (err) {
        return Response.json(
          { error: err instanceof Error ? err.message : String(err) },
          { status: 404, headers: corsHeaders }
        );
      }
    }

    if (url.pathname === "/api/search") {
      const q = url.searchParams.get("q") ?? "";
      const result = brainSearch(db, { query: q });
      return Response.json(result, { headers: corsHeaders });
    }

    if (url.pathname === "/api/map") {
      const result = brainMap(db, {});
      return Response.json(result, { headers: corsHeaders });
    }

    if (url.pathname === "/api/tags") {
      const result = brainTags(db, {});
      return Response.json(result, { headers: corsHeaders });
    }

    if (url.pathname === "/api/path") {
      const from = url.searchParams.get("from") ?? "";
      const to = url.searchParams.get("to") ?? "";
      if (!from || !to) {
        return Response.json(
          { error: "from and to are required" },
          { status: 400, headers: corsHeaders }
        );
      }
      try {
        const result = brainPath(db, { source: from, target: to } as PathParams);
        return Response.json(result, { headers: corsHeaders });
      } catch (err) {
        return Response.json(
          { error: err instanceof Error ? err.message : String(err) },
          { status: 404, headers: corsHeaders }
        );
      }
    }

    if (url.pathname === "/api/open") {
      const path = url.searchParams.get("path");
      if (!path) {
        return Response.json(
          { error: "path required" },
          { status: 400, headers: corsHeaders }
        );
      }
      // BRAIN-010: Validate path against ALL configured roots (not just personal)
      let validRoot: string | null = null;
      for (const root of config.brainRoots) {
        const resolvedRoot = resolve(root.path);
        const abs = resolve(resolvedRoot, path);
        if (abs.startsWith(resolvedRoot + "/")) {
          validRoot = resolvedRoot;
          break;
        }
      }
      if (!validRoot) {
        return Response.json(
          { error: "invalid path" },
          { status: 400, headers: corsHeaders }
        );
      }
      const abs = resolve(validRoot, path);
      Bun.spawn(["open", abs]);
      return Response.json({ opened: path }, { headers: corsHeaders });
    }

    // ── Static files ──────────────────────────────────────────────────────────

    const filePath = url.pathname === "/" ? "/index.html" : url.pathname;
    const file = Bun.file(join(uiDir, filePath));

    if (await file.exists()) {
      return new Response(file);
    }

    return new Response("Not Found", { status: 404 });
  },
});

console.error(`[brain] UI at http://localhost:${uiServer.port}`);

// ─── Graceful shutdown ────────────────────────────────────────────────────────

const shutdown = (): void => {
  console.error("[brain] Shutting down...");
  watcher.stop();
  closeDb();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
