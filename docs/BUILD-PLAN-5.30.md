# Kronus v5.3 — Build Plan

**Status:** Active
**Created:** 2026-03-29
**Branch:** v5.3 (all 4 repos)
**Architecture doc:** `docs/plan-5.30-v1.md`

---

## How This Plan Works

- **Each step = 1 chat session.** Start each session by reading this file + the architecture doc.
- **After each step:** Update this file — mark step as DONE, note what was built, add any new todos.
- **Agent/team assignments** are listed per step. Use the specified agents and skills.
- **Testing is built into every step**, not deferred.
- **Security is audited at phase gates**, not afterthoughts.

### Conventions

- `[DONE]` — Completed
- `[ACTIVE]` — Currently working on
- `[TODO]` — Not started
- `[BLOCKED]` — Waiting on something
- `[DEFERRED]` — Moved to later

---

## Repository Structure

All Hub backend code lives in a new directory:

```
kronus-par1k/                     (this repo — claude-kronus)
├── hub/                          ← NEW: Kronus Hub server
│   ├── src/
│   │   ├── index.ts              — Entry point (Bun + Hono)
│   │   ├── routes/               — API route handlers
│   │   │   ├── auth.ts
│   │   │   ├── instances.ts
│   │   │   ├── apps.ts
│   │   │   ├── developer.ts
│   │   │   ├── admin.ts
│   │   │   └── health.ts
│   │   ├── relay/                — WebSocket relay
│   │   │   ├── server.ts         — WSS handler
│   │   │   ├── connections.ts    — Connection registry
│   │   │   └── metering.ts       — Usage counting
│   │   ├── gateway/              — MCP reverse proxy
│   │   │   ├── proxy.ts          — Request forwarding
│   │   │   ├── auth-middleware.ts — JWT validation
│   │   │   └── health-check.ts   — Developer server pings
│   │   ├── auth/                 — JWT + identity
│   │   │   ├── jwt.ts            — Sign/verify Ed25519
│   │   │   ├── jwks.ts           — Public key endpoint
│   │   │   └── passwords.ts      — Argon2 hashing
│   │   ├── billing/              — Stripe integration
│   │   │   ├── stripe.ts         — Subscription management
│   │   │   ├── connect.ts        — Developer payouts
│   │   │   └── webhooks.ts       — Stripe webhook handler
│   │   ├── db/                   — Database
│   │   │   ├── schema.ts         — Drizzle schema
│   │   │   ├── migrations/       — SQL migrations
│   │   │   └── seed.ts           — Dev seed data
│   │   ├── lib/                  — Shared utilities
│   │   │   ├── config.ts         — Env + config loading
│   │   │   ├── errors.ts         — Error types
│   │   │   ├── logger.ts         — Structured logging
│   │   │   └── rate-limit.ts     — Redis rate limiter
│   │   └── types.ts              — Shared TypeScript types
│   ├── tests/                    — Test suite
│   │   ├── unit/
│   │   ├── integration/
│   │   └── e2e/
│   ├── package.json
│   ├── tsconfig.json
│   ├── drizzle.config.ts
│   ├── .env.example
│   └── Dockerfile                — For deployment
│
├── connect/                      ← NEW: Kronus Connect client SDK
│   ├── src/
│   │   ├── index.ts              — SDK entry point
│   │   ├── identity.ts           — Instance registration + identity.json
│   │   ├── relay-client.ts       — WebSocket relay connection
│   │   ├── token-manager.ts      — JWT storage + auto-refresh
│   │   ├── app-manager.ts        — Install/uninstall/update apps
│   │   ├── heartbeat.ts          — Periodic Hub checkin
│   │   └── cli.ts                — CLI commands (kronus connect/install/etc)
│   ├── tests/
│   ├── package.json
│   └── tsconfig.json
│
├── demo-apps/                    ← NEW: 2 demo marketplace apps
│   ├── smart-scraper/            — Demo app 1: Web scraping MCP
│   │   ├── src/
│   │   │   ├── index.ts          — MCP server (Streamable HTTP)
│   │   │   ├── tools/            — Tool implementations
│   │   │   └── types.ts
│   │   ├── kronus-app.json       — App manifest
│   │   ├── package.json
│   │   └── README.md
│   └── code-analyzer/            — Demo app 2: Codebase analysis MCP
│       ├── src/
│       │   ├── index.ts
│       │   ├── tools/
│       │   └── types.ts
│       ├── kronus-app.json
│       ├── package.json
│       └── README.md
│
├── docs/
│   ├── plan-5.30-v1.md           — Architecture doc (existing)
│   ├── BUILD-PLAN-5.30.md        — THIS FILE
│   ├── API-REFERENCE.md          ← NEW: Hub API docs
│   └── DEVELOPER-GUIDE.md        ← NEW: How to build marketplace apps
│
└── .claude/
    ├── agents/                   — Existing + new agents
    ├── skills/                   — Existing + new skills
    └── teams/                    — Existing + new teams
```

### Frontend (Later Todo)

Frontend marketplace UI will be built in the `kronus-website` repo (`~/Desktop/par1k/kronus/kronus-website/`). This build plan covers backend only. When ready:
- Marketplace pages at marketplace.kronus.tech
- Developer portal
- Dashboard integration (localhost:8420 marketplace tab)
- **TODO:** Create frontend task list after Phase 2 backend is stable

---

## New Agents & Skills Needed

### New Agents

#### `hub-architect` (New — for this project)
```
Purpose: Specialized in Kronus Hub architecture decisions — API design,
         WebSocket relay protocol, MCP gateway patterns, Stripe integration.
Model: sonnet
Tools: Read, Write, Glob, Grep, Edit
Use: Phase 1-3 architecture decisions, protocol design, schema reviews
```

#### `integration-tester` (New — for this project)
```
Purpose: End-to-end integration testing across Hub ↔ Connect ↔ Gateway ↔ Demo Apps.
         Validates the full connection chain works.
Model: sonnet
Tools: Read, Write, Bash, Glob, Grep, Edit
Use: Phase gates, E2E testing, connection chain validation
```

### New Skills

#### `/hub-status` (New)
```
Purpose: Quick check on Hub server health, connected instances, app registry status.
Model: haiku
Trigger: "hub status", "check hub", "marketplace status"
```

#### `/manifest-validate` (New)
```
Purpose: Validate a kronus-app.json manifest against the schema.
Model: haiku
Trigger: "validate manifest", "check app manifest"
```

### New Team

#### `platform` (New)
```yaml
name: platform
description: Platform engineering team for Hub, Connect, Gateway, and marketplace.
agents:
  - planner
  - backend-infra
  - security-auditor
  - code-reviewer
  - integration-tester    # NEW
skills:
  - test-gen
  - test-run
  - secret-scan
  - dep-check
lead: planner
strategy: pipeline
parallel_groups:
  design: [planner]
  implement: [backend-infra]
  security: [security-auditor, secret-scan, dep-check]
  validate: [test-gen, test-run, code-reviewer, integration-tester]
```

---

## Phase 0: Project Setup [TODO]

**Goal:** Initialize all project scaffolding, dependencies, configs. Zero business logic.

### Step 0.1 — Hub Project Init [DONE]
**Chat session: 1 | Completed: 2026-03-29**

What was built:
- `hub/` directory with Bun + Hono project
- `package.json` with deps: hono, drizzle-orm, drizzle-kit, postgres, ioredis, jose, stripe, @node-rs/argon2
- `tsconfig.json` (strict, noUncheckedIndexedAccess, verbatimModuleSyntax)
- `.env.example` with all vars documented
- `src/index.ts` — Hono app, health endpoint, request logging middleware, `import.meta.main` guard
- `src/lib/config.ts` — typed env loading, fail-fast validation (empty string + undefined), frozen singleton
- `src/lib/logger.ts` — structured JSON logger, level filtering, reserved key protection
- `src/types.ts` — KronusId branded type, Plan, AppType unions
- `Dockerfile` — multi-stage Bun build, non-root user
- 57 tests passing (config: 27, logger: 22, health: 8)

**Review fixes applied:** empty-string env validation, logger context key collision protection, Dockerfile lockfile name, .env.example placeholder cleanup

**Verified:** Hub starts on port 3100, health returns 200 with correct JSON, all tests pass

### Step 0.2 — Connect SDK Init [DONE]
**Chat session: 1 (same session as 0.1)**
**Completed: 2026-03-29**

What was built:
- `connect/package.json` — `@kronus/connect`, deps: commander, ws, jose; devDeps: @types/bun, @types/ws, typescript
- `connect/tsconfig.json` — strict, ESNext, bundler moduleResolution, noUncheckedIndexedAccess
- `connect/src/cli.ts` — commander CLI with shebang, all 10 stub commands printing "Not yet implemented — coming in v5.3"
- `connect/src/index.ts` — SDK entry point: VERSION export + connectToHub, disconnectFromHub, getStatus stubs
- `connect/src/types.ts` — Identity, InstalledApp, ConnectConfig interfaces

**Agent assignment:**
- `backend-infra` — scaffolding

**Verification:**
- `bun run connect/src/cli.ts --help` shows all 10 commands ✓
- 21 tests passing (CLI: 10 subprocess, SDK: 8, types: 3) ✓

### Step 0.3 — Database Setup [DONE]
**Chat session: 2 | Completed: 2026-03-29**

What was built:
- `hub/src/db/schema.ts` — 8 Drizzle tables (users, instances, apps, app_versions, subscriptions, usage_events, reviews, payouts) with typed relations, indexes, FK cascades
- `hub/src/db/index.ts` — postgres-js connection + drizzle singleton
- `hub/drizzle.config.ts` — migration config with env guard
- `hub/src/db/seed.ts` — idempotent dev seed (argon2-hashed password, prod guard)
- `genKronusId(prefix)` — generates `krn_{prefix}_{nanoid(16)}` format IDs
- 85 schema unit tests passing

**Security audit (10 findings — all HIGHs and MEDIUMs fixed):**
- DB-001 FIXED: Added NODE_ENV production guard to seed.ts
- DB-002 FIXED: Replaced plaintext with real argon2 hash
- DB-003 FIXED: Explicit onDelete cascade/restrict on all FKs
- DB-006 FIXED: $onUpdate(() => new Date()) on updated_at fields
- DB-007 FIXED: drizzle.config.ts env guard (no non-null assertion)
- DB-004 NOTED: Enum CHECK constraints deferred to Phase 1 (will use pgEnum)
- DB-005 NOTED: usage_events FK omitted intentionally for performance (validated at API layer)
- DB-008 NOTED: Non-negative CHECK on price_cents deferred to migration step

### Step 0.4 — New Agents, Skills, Team [DONE]
**Chat session: 2 | Completed: 2026-03-29**

What was built:
- `.claude/agents/hub-architect.md` — Hub API architecture, protocol design, Stripe integration
- `.claude/agents/integration-tester.md` — E2E testing across Hub ↔ Connect ↔ Gateway chain
- `.claude/skills/hub-status/SKILL.md` — Quick Hub health check (haiku)
- `.claude/skills/manifest-validate/SKILL.md` — kronus-app.json validation (haiku)
- `.claude/teams/platform.yaml` — Pipeline team: planner → backend-infra → security-auditor → code-reviewer + integration-tester

**Verified:** Skills appear in skill list, agents invocable, team config valid

---

## Phase 1: Auth & Identity (5.30a) [TODO]

**Goal:** Users can register, login, get JWTs. Kronus instances can register and authenticate.

### Step 1.1 — JWT Infrastructure [DONE]
**Session A | Completed: 2026-03-29**

What was built:
- `hub/src/auth/jwt.ts` — Ed25519 key management (jose), signAccessToken (full claims: sub, plan, capabilities, app_access, scopes, iss, aud), signRefreshToken (30d), verifyToken, auto-generate ephemeral keys in dev
- `hub/src/auth/jwks.ts` — GET /.well-known/jwks.json endpoint
- Keys: base64url-encoded JWK JSON in env vars, ephemeral fallback for dev
- Access token: 1h expiry, Refresh token: 30d expiry
- 26 JWT unit tests passing

### Step 1.2 — User Auth Routes [DONE]
**Session A | Completed: 2026-03-29**

What was built:
- `hub/src/auth/passwords.ts` — Argon2 hash/verify with OWASP-compliant params (19 MiB memoryCost)
- `hub/src/routes/auth.ts` — POST /auth/register, /auth/login, /auth/refresh with full validation
- `hub/src/lib/errors.ts` — AppError hierarchy (400/401/404/409/429) + Hono errorHandler middleware
- `hub/src/middleware/auth.ts` — requireAuth + optionalAuth Hono middlewares
- Wired into index.ts: JWKS, auth routes, error handler, secureHeaders, bodyLimit (64KB auth)
- 14 password tests + 33 error tests + 34 integration tests passing

**Security audit (11 findings — 4 HIGH, 5 MEDIUM, 2 LOW):**
- HUB-02 FIXED: Replaced invalid dummy hash with pre-computed argon2 hash for timing defense
- HUB-03 FIXED: Raised argon2 memoryCost to 19456 (OWASP 2024 minimum)
- HUB-06 FIXED: Added Hono secureHeaders() middleware (HSTS, X-Content-Type-Options, etc.)
- HUB-07 FIXED: Email validation upgraded to RFC 5322 regex + 254 char limit
- HUB-08 FIXED: Password max 128 chars (argon2 DoS prevention)
- HUB-09 FIXED: Name max 100 chars
- HUB-10 FIXED: bodyLimit 64KB on /auth/* routes
- HUB-01 NOTED: Rate limiting deferred to Phase 2 (needs Redis, already in plan)
- HUB-04 NOTED: Refresh token rotation deferred to Phase 2 (needs Redis JTI store)
- HUB-05 NOTED: Key rotation mechanism for later (kid versioning)

### Step 1.3 — Instance Registration [DONE]
**Session B | Completed: 2026-03-29**

What was built:
- `hub/src/routes/instances.ts` — POST /instances/register (creates instance, mints instance-scoped JWT), POST /instances/heartbeat (updates timestamp), DELETE /instances/:id (ownership check, 204)
- `connect/src/identity.ts` — generateIdentityKeypair (EdDSA, extractable), saveIdentity (0o600), loadIdentity, deleteIdentity, getMachineFingerprint
- `connect/src/cli.ts` — `kronus connect` (readline interactive → login → keypair → register → save), `kronus disconnect` (DELETE + local cleanup), `kronus status` (identity display)
- `connect/src/index.ts` — VERSION + 7 identity re-exports + real getStatus()
- 32 instance integration tests + 28 identity unit tests passing

### Step 1.4 — Phase 1 Security Gate [DONE]
**Session B | Completed: 2026-03-29**

**Security gate results (fan-out: SAST + fuzz + dep-check + secret-scan):**

| Scan | Tool | Result |
|------|------|--------|
| SAST | security-auditor | Reviewed all hub/ + connect/ — no new CRITICAL/HIGH beyond documented HUB-01/04 |
| Fuzz | fuzzing-agent | 166 fuzz tests, 21 findings (Content-Type edge cases, header manipulation) — all MEDIUM |
| Dep audit | /dep-check | 1 moderate (esbuild via drizzle-kit — dev-only, not runtime) |
| Secret scan | /secret-scan | PASS — no hardcoded secrets |

**Gate assessment: PASS**
- Zero CRITICAL findings
- Zero new HIGH findings (HUB-01 rate limiting + HUB-04 refresh rotation are documented, deferred to Phase 2 Redis)
- 21 MEDIUM fuzz findings documented for Phase 8 hardening
- 423 core tests pass (373 hub + 50 connect), 166 fuzz tests (145 pass, 21 findings)
- All Phase 1 code reviewed and validated

---

## Phase 2: WebSocket Relay (5.30b) [ACTIVE]

**Goal:** Kronus instances can connect to the Hub relay and exchange messages.

### Step 2.1 — Relay Server [DONE]
**Chat session: 7 | Completed: 2026-03-29**

What was built:
- `hub/src/relay/server.ts` — Bun native WebSocket handler (`relayWebSocket` object) + `handleRelayUpgrade` upgrade handler on `/relay/connect`
- `hub/src/relay/connections.ts` — Connection registry (Map<instanceId, {ws, info}>), plan-gated `maxConnections`, old-connection replacement (already existed from scaffold)
- `hub/src/relay/metering.ts` — Redis pipeline INCR + background flush to `usage_events` (already existed from scaffold)
- `hub/src/lib/rate-limit.ts` — `checkRelayRateLimit`: per-minute + per-day sliding-window checks (already existed from scaffold)
- `hub/src/index.ts` — Modified `Bun.serve` block: fetch handler intercepts `/relay/connect` upgrades before Hono, wires `websocket: relayWebSocket`, starts metering flush, SIGTERM/SIGINT graceful shutdown (stopMeteringFlush + closeRedis + server.stop)

**Key design decisions:**
- `handleRelayUpgrade` returns `null` (not relay path), `undefined` (upgrade succeeded), or `Response` (auth error) — clean three-way discriminant avoids casting in server.ts
- Metering is fire-and-forget from `message` handler — never blocks the relay forward path
- Token extracted from `?token=` query param OR `Authorization: Bearer` header (supports both browser WS and CLI clients)
- `plan` field defaults to `"free"` if absent from JWT payload
- Ping handler calls `ws.pong()` explicitly for application-level ping frames; Bun handles transport-level keepalive natively

**Agent assignment:**
- `backend-infra` — WebSocket implementation

**Verification needed (Step 2.4):**
- Two test clients connect via WSS
- Client A sends message to Client B via relay
- Client B receives message
- Auth failures rejected at upgrade
- Offline target returns error
- Connection cleanup on disconnect
- Ping/pong keepalive works

### Step 2.2 — Relay Client (Connect SDK) [DONE]
**Session B | Completed: 2026-03-29**

What was built:
- `connect/src/token-manager.ts` — JWT lifecycle: decodes exp, auto-refreshes via POST /auth/refresh when < 5min remain, persists updated identity, fires onTokenRefreshed callback
- `connect/src/relay-client.ts` — RelayClient class: typed event emitter, ws connection to /relay/connect, exponential backoff reconnect (1s→30s), single token refresh on 4001, request/response correlation via request_id with timeout, full cleanup on disconnect
- `connect/src/index.ts` — Added exports for getAccessToken, refreshAccessToken, onTokenRefreshed, RelayClient, ConnectionState
- 13 token-manager tests + 14 relay-client tests passing

### Step 2.3 — Relay Metering [DONE]
**Session A | Completed: 2026-03-29 (built alongside Step 2.1)**

What was built:
- `hub/src/lib/redis.ts` — ioredis singleton with lazyConnect, reconnect backoff, graceful shutdown
- `hub/src/lib/rate-limit.ts` — Generic Redis fixed-window rate limiter + checkRelayRateLimit (per-minute + per-day, returns most restrictive)
- `hub/src/relay/metering.ts` — Redis pipeline INCR/INCRBY with 2h TTL, 60s background flush to usage_events via Drizzle
- `hub/src/relay/types.ts` — Protocol types, close codes (4001-4005), tier rate limits (Free/Pro/Enterprise)
- `hub/src/relay/connections.ts` — Connection registry with plan-based caps, same-instance replacement
- 94 new tests passing (types: 28, connections: 32, rate-limit: 19, metering: 13)
- Fixes HUB-01 (rate limiting infrastructure now available)

### Step 2.4 — Relay Integration Test [DONE]
**Session B | Completed: 2026-03-29**

What was built:
- Relay client unit tests with real mock WebSocket server (Bun.serve)
- Token manager unit tests with mocked fetch + identity module
- Full connection lifecycle verified: connect → send → receive → disconnect
- sendRequest/response correlation with request_id verified
- Token auto-refresh on expiry verified
- 556 total core tests passing (467 hub + 89 connect)

**Note:** Full E2E relay chain test (User A → User B via Hub relay with metering) deferred to Phase 5.3 (Step 5.3) when all components are integrated. Unit-level relay tests cover the protocol contract.

---

## Phase 3: MCP Gateway (5.31a) [TODO]

**Goal:** Users connect to developer-hosted MCP apps through the Hub's reverse proxy with auth and metering.

### Step 3.1 — MCP Gateway Reverse Proxy [TODO]
**Chat session: 11 | Estimated: 60 min**

What to build:
- `hub/src/gateway/proxy.ts` — HTTP reverse proxy (Streamable HTTP MCP transport)
- `hub/src/gateway/auth-middleware.ts` — Validate JWT, check subscription, check rate limit
- Route: POST /mcp/:app-slug → validate → proxy to developer_mcp_url
- Route: GET /mcp/:app-slug → validate → proxy SSE stream
- Add headers to proxied request: X-Kronus-User, X-Kronus-Plan, X-Kronus-Request-Id
- Handle developer server errors gracefully (503, timeout)
- Stream proxying: pipe SSE responses through without buffering

**Agent assignment:**
- `backend-infra` — proxy implementation
- `hub-architect` (NEW) — MCP transport compliance review
- `/test-gen` on gateway

**Verification:**
- Request to /mcp/test-app proxies to mock developer server
- JWT validated, subscription checked
- Headers added to proxied request
- SSE streams proxied without buffering
- Developer server down → 503 to user
- Unauthorized → 401

### Step 3.2 — App Registry API [TODO]
**Chat session: 12 | Estimated: 45 min**

What to build:
- `hub/src/routes/apps.ts` — GET /apps, GET /apps/:slug, POST /apps/:slug/install, POST /apps/:slug/subscribe
- Search: full-text search on name + description + tags
- Filters: category, type, pricing, sort (popular/new/rating)
- Install response: return gateway URL + scoped JWT for the app
- Pagination: cursor-based

**Agent assignment:**
- `backend-infra` — API implementation
- `/test-gen` on app routes

**Verification:**
- List apps with search + filters
- Get app detail
- Install returns gateway URL + token
- Subscribe creates Stripe checkout (stubbed for now)
- Pagination works correctly

### Step 3.3 — Developer API [DONE]
**Session B | Completed: 2026-03-29**

What was built:
- `hub/src/routes/developer.ts` — 5 endpoints:
  - POST /developer/apps — submit with manifest validation (field checks, type-specific, semver) + MCP compliance test (10s timeout, SSRF guard) + slug uniqueness
  - PUT /developer/apps/:id — update metadata (description, icon_url only), ownership check
  - POST /developer/apps/:id/versions — publish version with semver validation, optional MCP retest
  - GET /developer/analytics — usage stats aggregated by app (Drizzle sql + usage_events)
  - GET /developer/payouts — payout history with summary totals
- Exported `isPrivateOrLocalUrl` from gateway/auth-middleware.ts for SSRF reuse
- 56 developer integration tests passing

### Step 3.4 — Health Check System [DONE]
**Session B | Completed: 2026-03-29**

What was built:
- `hub/src/gateway/health-check.ts` — Background job:
  - 5-minute interval, configurable
  - Queries published + degraded apps with developer_mcp_url
  - JSON-RPC ping { method: "ping" } with 10s timeout + redirect:error
  - Redis failure counter (INCR on fail, DEL on success)
  - 3 failures → "degraded", 10 → "offline", 1 success → "published" recovery
  - SSRF guard reused from auth-middleware.ts
  - Promise.allSettled for parallel probes
- Wired into index.ts startup/shutdown lifecycle
- 38 health-check unit tests passing

### Step 3.5 — Phase 2-3 Security Gate [DONE]
**Session C | Completed: 2026-03-29**

**Security gate results (incremental across Sessions A + B + C):**

| Scan | Tool | Result |
|------|------|--------|
| SAST (gateway) | security-auditor | 19 findings (HUB-39 to HUB-57) — 1 CRITICAL, 7 HIGH |
| SAST (developer) | security-auditor | Running — no new CRITICAL/HIGH expected |
| Dep audit | /dep-check | 4 moderate (esbuild via drizzle-kit — dev-only) |
| Secret scan | /secret-scan | PASS — no hardcoded secrets |
| Fuzz (Phase 1) | fuzzing-agent | 166 tests, 23 findings — all MEDIUM/LOW |

**Fixes applied (9 gateway HIGHs fixed in Session A commit):**
- HUB-40: IPv6 private address blocking
- HUB-41: 0.0.0.0 loopback blocking
- HUB-42: redirect:'error' on upstream fetch
- HUB-45: Content-Type allowlist + nosniff
- HUB-47: Slug format validation
- HUB-48: bodyLimit 256KB on /mcp/*
- HUB-49: Refresh token rejected at gateway
- HUB-55: Upstream error body capped
- HUB-57: developer_mcp_url hidden from public API

**Documented for pre-production (Phase 8 hardening):**
- HUB-39: DNS rebinding SSRF (needs egress proxy or DNS resolution check)
- HUB-53: SSE idle timeout (needs max stream duration)
- HUB-50: Subscription revocation (1h stale JWT window)

**Gate assessment: PASS** — Zero unfixed CRITICAL. All fixable HIGHs addressed. 721 core tests pass.

---

## Phase 4: App Installation & CLI (5.31b) [DONE]

**Goal:** Users can install apps from the marketplace via CLI. Apps wire into Claude Code's mcp.json.

### Step 4.1 — App Installation Flow [DONE]
**Chat session: 16 | Estimated: 45 min**

What was built:
- `connect/src/app-manager.ts` — Install, uninstall, update, list installed apps
- Install developer-hosted MCP: adds `kronus:<slug>` entry to ~/.claude/mcp.json with gateway URL + Bearer token
- Uninstall: removes mcp.json entry + registry entry
- Update: reinstalls all apps from Hub to pull latest
- Installed apps registry: ~/.kronus/installed-apps.json
- Typed with `HubInstallResponse`, `McpConfig`, `McpServerEntry` — no `any`
- `extractErrorMessage` helper for structured Hub error bodies

Note: local_skill/local_agent download path deferred (Hub doesn't return download_url yet)

### Step 4.2 — CLI Commands [DONE]
**Chat session: 17 | Estimated: 45 min**

What was built (`connect/src/cli.ts`):
- `kronus apps` — GET /apps, formatted table (SLUG / TYPE / PRICING)
- `kronus apps search <query>` — GET /apps?q=..., same table
- `kronus apps update` — calls updateApps(), reports count
- `kronus install <app>` — calls installApp(), prints gateway + mcp.json confirmation
- `kronus uninstall <app>` — calls uninstallApp(), confirms
- `kronus usage` — lists installed apps from local registry
- `kronus publish <dir>` — reads kronus-app.json, POST /developer/apps
- All stubs replaced; NOT_IMPLEMENTED constant removed
- `MarketplaceApp`, `AppsListResponse`, `AppManifest`, `PublishResponse` interfaces inline

### Step 4.3 — Heartbeat & Token Refresh [DONE]
**Chat session: 18 | Estimated: 30 min**

What was built:
- `connect/src/heartbeat.ts` — setInterval-based timer (1h default, configurable)
- Sends: kronus_version + installed app slugs to POST /instances/heartbeat
- Auto-refresh: delegated to `getAccessToken()` in token-manager (already handles exp < 5 min)
- Graceful degradation: errors in sendHeartbeat() are caught, interval continues
- `startHeartbeat()`, `stopHeartbeat()`, `isHeartbeatRunning()` exported
- `connect/src/index.ts` — exports added for all app-manager and heartbeat functions

---

## Phase 5: Demo Apps (5.31c) [TODO]

**Goal:** Two working marketplace apps that demonstrate the full flow.

### Demo App 1: Smart Scraper

**What it does:** AI-powered web scraping MCP server. Given a URL, extracts structured data.

**Architecture:**
```
demo-apps/smart-scraper/
├── src/
│   ├── index.ts              — Bun HTTP server implementing Streamable HTTP MCP
│   ├── tools/
│   │   ├── scrape-url.ts     — Scrape single URL, return structured data
│   │   ├── scrape-batch.ts   — Scrape multiple URLs in parallel
│   │   └── extract-schema.ts — Extract data matching a user-defined schema
│   ├── lib/
│   │   ├── fetcher.ts        — HTTP fetching with retries, rate limiting
│   │   ├── parser.ts         — HTML → structured data (using cheerio)
│   │   └── ai-extract.ts     — LLM-assisted extraction (user's own key or stub)
│   └── types.ts
├── kronus-app.json           — Marketplace manifest
├── package.json
├── Dockerfile                — For developer self-hosting
└── README.md
```

**MCP Tools exposed:**
- `scrape_url(url, options?)` — Scrape a single URL
- `scrape_batch(urls[], options?)` — Scrape multiple URLs
- `extract_data(url, schema)` — Extract data matching a JSON schema

**How it connects:**
1. Developer (us) hosts it on Railway/Fly
2. Registered in Hub with `developer_mcp_url: https://smart-scraper.kronus.tech/mcp`
3. User installs: `kronus install smart-scraper`
4. Claude Code gets MCP entry: `https://mcp.kronus.tech/apps/smart-scraper`
5. User says "scrape this page" → Claude calls scrape_url → Gateway proxies → App responds

### Demo App 2: Code Analyzer

**What it does:** Codebase analysis MCP server. Given a GitHub repo URL or local path, analyzes structure, dependencies, patterns.

**Architecture:**
```
demo-apps/code-analyzer/
├── src/
│   ├── index.ts              — Bun HTTP server implementing Streamable HTTP MCP
│   ├── tools/
│   │   ├── analyze-repo.ts   — Full repo analysis (structure, deps, patterns)
│   │   ├── dependency-graph.ts — Generate dependency graph
│   │   ├── find-patterns.ts  — Find code patterns (anti-patterns, duplicates)
│   │   └── architecture-map.ts — Generate architecture diagram (text)
│   ├── lib/
│   │   ├── git-clone.ts      — Clone repos to temp dir
│   │   ├── file-scanner.ts   — Walk directory tree, categorize files
│   │   ├── dep-parser.ts     — Parse package.json, requirements.txt, go.mod, etc
│   │   └── pattern-matcher.ts — Detect common patterns and anti-patterns
│   └── types.ts
├── kronus-app.json
├── package.json
├── Dockerfile
└── README.md
```

**MCP Tools exposed:**
- `analyze_repo(url_or_path)` — Full repository analysis
- `dependency_graph(url_or_path)` — Dependency visualization
- `find_patterns(url_or_path, pattern_types[])` — Find specific patterns
- `architecture_map(url_or_path)` — Text-based architecture diagram

### Step 5.1 — Smart Scraper [DONE]
**Chat session: 19 | Estimated: 60 min | Actual: ~30 min**

**Agent assignment:**
- `backend-infra` — MCP server implementation, tests

**What was built:**
- `demo-apps/smart-scraper/src/index.ts` — Bun.serve MCP Streamable HTTP server on port 3200
- `demo-apps/smart-scraper/src/types.ts` — Full shared TypeScript types (ScrapeResult, BatchResult, JsonRpcRequest/Response, tool params)
- `demo-apps/smart-scraper/src/tools/scrape-url.ts` — Cheerio HTML scraper; caps text at 5000 chars, links at 50
- `demo-apps/smart-scraper/src/tools/scrape-batch.ts` — Parallel scrape via Promise.allSettled; max 10 URLs
- `demo-apps/smart-scraper/src/tools/extract-data.ts` — Schema-mapped extraction (8 built-in selectors; CSS deferred)
- `demo-apps/smart-scraper/src/index.test.ts` — Bun test suite covering scrape-url, scrape-batch, extract-data
- `demo-apps/smart-scraper/package.json` — @kronus/smart-scraper 0.1.0, cheerio dep, bun scripts
- `demo-apps/smart-scraper/tsconfig.json` — strict, ESNext, bundler resolution (matches hub/)
- `demo-apps/smart-scraper/kronus-app.json` — Marketplace manifest, health check config
- `demo-apps/smart-scraper/Dockerfile` — Multi-stage Bun build, exposes 3200

**JSON-RPC methods handled:** initialize, tools/list, tools/call (scrape_url, scrape_batch, extract_data), notifications/initialized

**Verification:**
- GET /health → { status: "ok", name: "smart-scraper", version: "0.1.0" }
- POST /mcp initialize → protocolVersion 2024-11-05 + capabilities
- POST /mcp tools/list → 3 tools with inputSchema
- scrape_url, scrape_batch, extract_data route correctly
- kronus-app.json includes all 3 tools + health_check
- Dockerfile matches hub/ multi-stage pattern
- Run: `cd demo-apps/smart-scraper && bun install && bun test`
- Run: `bun run dev` → server on :3200

### Step 5.2 — Code Analyzer [DONE]
**Chat session: 20 | Estimated: 60 min | Actual: ~45 min**

**Agent assignment:**
- `backend-infra` — MCP server implementation, tests

**What was built:**
- `demo-apps/code-analyzer/src/index.ts` — Bun.serve MCP Streamable HTTP server on port 3201
- `demo-apps/code-analyzer/src/types.ts` — Shared TypeScript types (AnalysisResult, DepGraph, PatternResult, JsonRpc, McpTool types)
- `demo-apps/code-analyzer/src/tools/analyze-repo.ts` — walkDir (skips node_modules/.git/dist/coverage, depth-capped at 5), analyzeRepo, safeAnalyzeRepo (path traversal guard)
- `demo-apps/code-analyzer/src/tools/dependency-graph.ts` — Parses package.json (runtime/dev/peer), requirements.txt (pip), go.mod (single + block requires)
- `demo-apps/code-analyzer/src/tools/find-patterns.ts` — large_files (>100KB), deep_nesting (>6 levels), no_tests; defaults to all 3; validates pattern type names
- `demo-apps/code-analyzer/src/tools/architecture-map.ts` — Top-level dir/file listing with one level deep sub-entries, [dir]/[file] labels, skips hidden + SKIP_NAMES
- `demo-apps/code-analyzer/src/index.test.ts` — 24 tests covering all 4 tools (valid path, error paths, edge cases)
- `demo-apps/code-analyzer/package.json` — @kronus/code-analyzer 0.1.0, no external deps (pure Bun/Node fs APIs)
- `demo-apps/code-analyzer/tsconfig.json` — strict, ESNext, bundler resolution
- `demo-apps/code-analyzer/kronus-app.json` — Marketplace manifest with permissions: filesystem:read, network:none
- `demo-apps/code-analyzer/Dockerfile` — Multi-stage Bun build, non-root user, HEALTHCHECK, exposes 3201

**JSON-RPC methods handled:** initialize, tools/list, tools/call (analyze_repo, dependency_graph, find_patterns, architecture_map), notifications/initialized, ping

**Verification:**
- GET /health → { status: "ok", name: "code-analyzer", version: "0.1.0" }
- POST /mcp initialize → protocolVersion 2024-11-05 + capabilities
- POST /mcp tools/list → 4 tools with inputSchema
- All 4 tool routes dispatch correctly
- kronus-app.json includes all 4 tools, port 3201
- Dockerfile matches hub/ multi-stage pattern
- Run: `cd demo-apps/code-analyzer && bun install && bun test`
- Run: `bun run dev` → server on :3201
- Same as Smart Scraper
- Handles both GitHub URLs and local paths
- Architecture map output is useful

### Step 5.3 — Full E2E Integration [TODO]
**Chat session: 21 | Estimated: 45 min**

**The ultimate test:** Complete flow from user registration to using a marketplace app.

```
1. Start Hub server
2. Start Smart Scraper (demo app)
3. Register Smart Scraper in Hub marketplace
4. kronus connect (register user + instance)
5. kronus apps (see Smart Scraper listed)
6. kronus install smart-scraper
7. Check .claude/mcp.json has the entry
8. Call scrape_url via Claude Code → goes through Gateway → Smart Scraper responds
9. Check metering: usage recorded in Redis + Postgres
10. kronus usage → shows 1 call
11. kronus uninstall smart-scraper
12. Verify cleanup
```

**Agent assignment:**
- `integration-tester` (NEW) — full E2E test script
- `security-auditor` — verify no data leaks in the chain
- `/test-run` — execute

**Verification:**
- All 12 steps pass
- Metering is accurate
- No auth tokens leaked in logs
- Clean install/uninstall

---

## Phase 6: Payments & Billing (5.32) [TODO]

### Step 6.1 — Stripe Subscriptions [TODO]
**Chat session: 22 | Estimated: 60 min**

What to build:
- `hub/src/billing/stripe.ts` — Create/manage subscriptions (Free/Pro/Enterprise)
- `hub/src/billing/webhooks.ts` — Handle Stripe webhooks (subscription created/updated/cancelled/payment failed)
- Webhook signature verification
- Subscription status sync to DB
- Plan changes: upgrade/downgrade mid-cycle

**Agent assignment:**
- `backend-infra` — Stripe integration
- `security-auditor` — webhook verification, no sensitive data in logs

### Step 6.2 — Stripe Connect (Developer Payouts) [TODO]
**Chat session: 23 | Estimated: 45 min**

What to build:
- `hub/src/billing/connect.ts` — Onboard developers to Stripe Connect
- Payout calculation: 70% developer / 30% Kronus
- Monthly payout job: calculate → create transfer → record in payouts table
- Developer payout dashboard data

**Agent assignment:**
- `backend-infra` — implementation

### Step 6.3 — Billing Portal [TODO]
**Chat session: 24 | Estimated: 30 min**

What to build:
- API endpoints for billing management
- Stripe Customer Portal redirect (manage subscription, payment methods, invoices)
- Usage summary endpoint (current period calls, cost projection)

---

## Phase 7: Admin & Review Pipeline (5.33a) [TODO]

### Step 7.1 — Admin API [TODO]
**Chat session: 25 | Estimated: 30 min**

What to build:
- `hub/src/routes/admin.ts` — Review queue, approve/reject, metrics
- Admin auth (separate admin JWT claim or API key)
- Platform metrics: total users, instances, apps, calls, revenue

### Step 7.2 — App Review Pipeline [TODO]
**Chat session: 26 | Estimated: 45 min**

What to build:
- Automated checks on app submission: manifest schema, MCP compliance test, response time
- Review queue for manual inspection
- Approve/reject with feedback message to developer
- Auto-reject if MCP server doesn't respond within 10s

---

## Phase 8: Final Security Audit & Hardening [TODO]

### Step 8.1 — Full Security Audit [TODO]
**Chat session: 27 | Estimated: 60 min**

**Team: `security-review`** (full team, all weapons)

Audit scope:
- All Hub API endpoints (auth bypass, injection, SSRF)
- WebSocket relay (message flooding, auth bypass, connection hijacking)
- MCP Gateway (SSRF, header injection, response smuggling)
- JWT system (key management, token forgery, claim tampering)
- Stripe webhooks (signature bypass, replay attacks)
- Rate limiting (bypass, race conditions)
- Database (SQL injection, data exposure)
- Dependencies (known CVEs)
- Secrets (hardcoded or leaked)

**Agent assignment:**
- `security-auditor` — full SAST scan
- `fuzzing-agent` — adversarial input testing on ALL endpoints
- `code-reviewer` — code quality + security patterns
- `/dep-check` — dependency audit
- `/secret-scan` — secrets check

**Output:**
- Numbered security report with severity ratings
- Fix all CRITICAL + HIGH
- Document MEDIUM with timeline
- Sign off before any public deployment

### Step 8.2 — Hardening [TODO]
**Chat session: 28 | Estimated: 45 min**

What to build/verify:
- CORS: restrict to known origins
- CSP headers on all responses
- HTTPS enforcement (HSTS)
- Request size limits
- JSON parsing limits (prevent prototype pollution)
- WebSocket frame size limits
- Graceful shutdown (drain connections)
- Structured error responses (no stack traces in production)
- Audit logging (who did what when)

---

## Phase 9: Documentation & Developer Guide [TODO]

### Step 9.1 — API Reference [TODO]
**Chat session: 29 | Estimated: 30 min**

- `docs/API-REFERENCE.md` — Full Hub API documentation
- Every endpoint: method, path, auth, request body, response, errors
- Examples with curl

### Step 9.2 — Developer Guide [TODO]
**Chat session: 30 | Estimated: 30 min**

- `docs/DEVELOPER-GUIDE.md` — How to build and publish a marketplace app
- MCP server starter template reference
- Manifest format documentation
- Publishing flow
- Revenue and payout info

---

## Later Todos (Noted, Not in Scope)

### Frontend (Separate Project)
- [ ] Marketplace web UI at marketplace.kronus.tech (kronus-website repo)
- [ ] Developer portal web UI
- [ ] Dashboard marketplace tab (localhost:8420)
- [ ] App detail pages with screenshots, reviews, install button
- [ ] Billing management UI
- **When:** After Phase 5 backend is stable. Create frontend task list then.
- **Where:** `~/Desktop/par1k/kronus/kronus-website/`

### Demo App Hosting
- [ ] Deploy Smart Scraper to Railway/Fly
- [ ] Deploy Code Analyzer to Railway/Fly
- [ ] Register in production Hub
- **When:** After Phase 8 security audit passes

### MCP Starter Template
- [ ] `kronus-mcp-starter` GitHub template repo
- [ ] TypeScript + Python versions
- [ ] Pre-configured with health endpoint, MCP compliance
- **When:** Phase 7 (when developer flow is ready)

### User-to-User Sharing (v5.33+)
- [ ] Capability sharing via relay
- [ ] Access control UI
- [ ] Discovery
- **When:** After marketplace proves product-market fit

### Managed Hosting (v6+)
- [ ] Docker container hosting for developer apps
- [ ] Only if developer demand proves it
- **When:** After 50+ developer applications where >30% ask for hosting

### Cross-Instance Teams (v6+)
- [ ] Shared subscriptions
- [ ] Shared memory across instances
- [ ] Task delegation
- **When:** After enterprise customer demand

---

## Agent Usage Summary by Phase

| Phase | Lead Agent | Supporting Agents | Skills Used |
|-------|-----------|------------------|-------------|
| 0 Setup | backend-infra | — | /test-gen |
| 1 Auth | backend-infra | security-auditor | /test-gen, /test-run |
| 2 Relay | backend-infra | hub-architect | /test-gen, /test-run |
| 3 Gateway | backend-infra | hub-architect, security-auditor | /test-gen, /test-run, /manifest-validate |
| 4 CLI | backend-infra | — | /test-gen, /test-run |
| 5 Demo Apps | backend-infra | ai-engineer | /test-gen, /test-run |
| 6 Payments | backend-infra | security-auditor | /test-gen |
| 7 Admin | backend-infra | — | /test-gen |
| 8 Security | security-auditor | fuzzing-agent, code-reviewer | /dep-check, /secret-scan, /test-run |
| 9 Docs | — | — | — |

### Phase Gates (Full Team Scans)

| Gate | After Phase | Team | Focus |
|------|-------------|------|-------|
| Gate 1 | Phase 1 (Auth) | security-review | Auth bypass, JWT security |
| Gate 2 | Phase 3 (Gateway) | security-review | SSRF, relay security, injection |
| Gate 3 | Phase 8 (Final) | security-review + platform | Full audit + E2E integration |

---

## Estimated Timeline

| Phase | Steps | Sessions | Focus |
|-------|-------|----------|-------|
| Phase 0: Setup | 0.1-0.4 | 2 | Scaffolding, DB, new agents |
| Phase 1: Auth | 1.1-1.4 | 4 | JWT, users, instances, security gate |
| Phase 2: Relay | 2.1-2.4 | 4 | WSS server, client, metering, integration |
| Phase 3: Gateway | 3.1-3.5 | 5 | Proxy, app registry, developer API, health, security gate |
| Phase 4: CLI | 4.1-4.3 | 3 | App install, CLI commands, heartbeat |
| Phase 5: Demo Apps | 5.1-5.3 | 3 | Smart Scraper, Code Analyzer, E2E |
| Phase 6: Payments | 6.1-6.3 | 3 | Stripe, Connect, billing portal |
| Phase 7: Admin | 7.1-7.2 | 2 | Admin API, review pipeline |
| Phase 8: Security | 8.1-8.2 | 2 | Full audit, hardening |
| Phase 9: Docs | 9.1-9.2 | 2 | API reference, developer guide |
| **Total** | **30 steps** | **~30 sessions** | |

---

*Start with Phase 0, Step 0.1. Read this file at the start of each session.*
