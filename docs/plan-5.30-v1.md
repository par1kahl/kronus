# Kronus v5.3 — Platform & Marketplace

**Status:** Planning (v1 — federated-first architecture)
**Date:** 2026-03-29
**Versioning:** 5.30, 5.31, 5.32, 5.33, 5.34, 5.35

---

## Vision

Kronus becomes a **platform**. Today it's a local tool — agents, skills, MCP servers running on one person's machine. v5.3 turns it into a connected ecosystem where:

- Anyone can install Kronus and run it locally (free, open-source core)
- Kronus instances connect to **Kronus Hub** (our central server)
- A **marketplace** lets people discover, install, and pay for apps
- Apps are MCP servers, skills, agents, or workflows — built by us or the community
- Developer-hosted apps run on **developer's servers** — users connect via Hub gateway, never see source code
- We track usage, gate access, handle payments, take commission
- Everyone's Claude Code runs on **their own machine** — we never run Claude Code ourselves

This is the difference between "a CLI tool" and "a platform with network effects."

---

## Architecture Decision: Federated-First

### Why Federated?

We do NOT run compute (Claude Code, Docker containers, MCP servers) on our infrastructure. Everyone runs their own Kronus locally. Developers host their own MCP servers. The Hub is purely a **trust layer**.

### What the Hub IS
- **Registry:** App catalog, search, metadata, reviews
- **Auth:** JWT issuer, instance registration, subscription validation
- **Payments:** Stripe + Stripe Connect (marketplace payouts)
- **WebSocket Relay:** Brokers connections between Kronus instances (and meters them)
- **MCP Gateway:** Reverse proxy to developer-hosted MCP servers (with auth + metering)

### What the Hub IS NOT
- No Docker containers, no container orchestration
- No Claude Code execution
- No user code/data storage (beyond app manifests + assets)
- No Anthropic API proxying

### Federated vs Centralized Comparison

| Dimension | Federated (our approach) | Centralized (alternative) |
|-----------|------------------------|--------------------------|
| **Infra cost** | ~$50-100/mo (relay + API + DB) | ~$200-500/mo (+ containers) |
| **Scaling risk** | Low (relay bandwidth only) | High (runaway containers) |
| **Claude API cost** | $0 (users' own keys) | Variable (if proxying) |
| **Breakeven** | ~5-10 Pro subs | ~15-25 Pro subs |
| **Build complexity** | Medium (WebSocket relay + reverse proxy) | Very high (Docker/K8s + sandboxing) |
| **TOS risk** | Zero (we don't run Claude) | Unknown (commercial server-side Claude) |
| **User data** | Stays on user's machine | Flows to our servers |
| **App developer friction** | Higher (must self-host MCP) | Lower (upload Docker image) |
| **Revenue ceiling** | Lower (no compute markup) | Higher (compute is high-margin) |
| **Resilience** | High (Hub down = only marketplace down, local works) | Low (Hub down = everything down) |

### Future Option: Managed Hosting (v6+)

If developer demand proves it, we can add optional managed hosting later:
- Developers who don't want to self-host opt into "Kronus Hosted"
- Hub runs their Docker container
- Higher commission (40-50% instead of 30%) to cover compute
- Only build this if demand justifies it

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                    USER'S MACHINE                        │
│                                                         │
│  Claude Code ←→ Kronus (local agents, skills, MCPs)     │
│       ↕                                                 │
│  Kronus Connect Client                                  │
│  ├── WSS to Hub relay (persistent)                      │
│  ├── JWT auth (Hub-issued)                              │
│  ├── Heartbeat + usage sync                             │
│  └── App manager (install/update/remove)                │
└───────────────────┬─────────────────────────────────────┘
                    │ WSS + HTTPS
                    │
┌───────────────────▼─────────────────────────────────────┐
│               KRONUS HUB (lightweight server)            │
│                                                         │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────┐  │
│  │  Hub API     │  │  WebSocket   │  │  MCP Gateway   │  │
│  │  (accounts,  │  │  Relay       │  │  (reverse      │  │
│  │   registry,  │  │  (Kronus ↔   │  │   proxy to     │  │
│  │   billing)   │  │   Kronus)    │  │   dev servers) │  │
│  └──────────────┘  └──────────────┘  └───────┬────────┘  │
│                                              │           │
│  ┌──────────────┐  ┌──────────────┐          │           │
│  │  PostgreSQL   │  │  Redis       │          │           │
│  │  (users, apps │  │  (sessions,  │          │           │
│  │   billing)    │  │   metering)  │          │           │
│  └──────────────┘  └──────────────┘          │           │
└──────────────────────────────────────────────┼───────────┘
                                               │ HTTPS
                    ┌──────────────────────────▼──────────┐
                    │  DEVELOPER'S INFRASTRUCTURE          │
                    │                                      │
                    │  ┌────────┐  ┌────────┐             │
                    │  │ App X  │  │ App Y  │   (Railway, │
                    │  │ (MCP)  │  │ (MCP)  │    Fly, VPS)│
                    │  └────────┘  └────────┘             │
                    └─────────────────────────────────────┘
```

---

## WebSocket Relay Architecture

The relay is the core infrastructure piece. It enables cross-Kronus communication and trustless metering.

### Why WebSocket Relay?

| Approach | NAT Traversal | Metering | Complexity | Latency |
|----------|--------------|----------|------------|---------|
| **WSS Relay (our choice)** | Works everywhere (outbound only) | Trustless (Hub sees all) | Low (~500 LOC) | +20-50ms |
| P2P (WebRTC/ICE) | Sometimes fails (symmetric NAT) | Trust-based (can be gamed) | High | ~0ms |
| Cloudflare Tunnel | Works everywhere | Trustless | Medium (dependency) | +10-30ms |
| WireGuard mesh | Requires config | None (encrypted) | Very high | ~0ms |

### Protocol

```
1. Kronus instance connects:
   WSS wss://relay.kronus.tech/connect
   Header: Authorization: Bearer <JWT>

2. Hub validates JWT, registers instance in relay map:
   relay_map[instance_id] = websocket_connection

3. To reach another instance or developer app:
   Client sends: { "target": "krn_inst_xyz" | "app:smart-scraper", "payload": <MCP JSON-RPC> }

4. Hub:
   → Validates sender's subscription/access for target
   → Increments usage counter (Redis)
   → Forwards payload to target
   → Returns response to sender

5. Reconnection: automatic with exponential backoff (1s, 2s, 4s, 8s, max 30s)
```

### Metering Through Relay

Because all traffic flows through the relay, metering is **exact and trustless**:

```
Every relayed message:
  → Redis INCR user:{user_id}:app:{app_id}:calls (per-minute bucket)
  → Redis INCRBY user:{user_id}:app:{app_id}:bytes {payload_size}
  → Async batch: flush to usage_events table every 60s
```

**Bandwidth cost:** ~$0.25 per 1M MCP calls at 25KB avg payload. Negligible.

### Rate Limits by Tier

| Tier | MCP calls/min | MCP calls/day | Concurrent connections | Price |
|------|--------------|---------------|----------------------|-------|
| Free | 10 | 100 | 1 | $0 |
| Pro | 60 | 5,000 | 5 | $9.99/mo |
| Enterprise | 300 | 50,000 | 20 | $49.99/mo |

---

## Developer-Hosted MCP Pattern

Developers run their own MCP servers. Hub provides auth + metering in front of them.

### How It Works

```
1. Developer builds MCP server, hosts at: https://api.myapp.com/mcp
2. Registers with Hub: kronus publish --url https://api.myapp.com/mcp
3. Hub creates marketplace entry + gateway endpoint
4. User installs app: kronus install myapp
5. User's Claude Code connects to: https://mcp.kronus.tech/apps/myapp
6. Hub Gateway:
   → Validates user JWT
   → Checks subscription (Redis cache → Postgres fallback)
   → Checks rate limit
   → Proxies request to https://api.myapp.com/mcp
   → Adds header: X-Kronus-User: krn_usr_xyz789
   → Adds header: X-Kronus-Plan: pro
   → Meters the call
   → Returns response to user
```

### Developer Requirements

- Run an MCP server accessible via HTTPS (Streamable HTTP transport)
- Register the URL with Hub
- Handle the `X-Kronus-User` header if they want per-user logic (optional)
- Maintain reasonable uptime (Hub health-checks every 5 min, marks unhealthy after 3 failures)

### What Developers DON'T Need To Do

- Implement auth (Hub handles it)
- Implement billing (Hub handles it)
- Implement rate limiting (Hub handles it)
- Build a storefront (Hub provides it)

### Revenue Split

- **70% to developer** / **30% to Kronus** (standard app store rate)
- Payouts via Stripe Connect (monthly)
- Minimum payout: $25

### Health Checks

```
Every 5 minutes:
  Hub → POST developer_mcp_url/mcp with JSON-RPC ping
  If 3 consecutive failures:
    → Mark app as "degraded" in marketplace
    → Notify developer via email
  If 10 consecutive failures:
    → Mark app as "offline"
    → Stop routing traffic
    → Notify developer (urgent)
```

---

## JWT Auth Architecture

### Token Design

```json
{
  "iss": "https://api.kronus.tech",
  "sub": "krn_usr_xyz789",
  "aud": "kronus-mesh",
  "iat": 1711699200,
  "exp": 1711702800,
  "instance_id": "krn_inst_abc123",
  "plan": "pro",
  "capabilities": ["mcp:invoke", "relay:connect", "apps:install"],
  "app_access": ["smart-scraper", "code-analyzer"],
  "scopes": ["read", "invoke"]
}
```

### Signing & Validation

- Hub signs with Ed25519 private key
- Public key published at `https://api.kronus.tech/.well-known/jwks.json`
- Local Kronuses cache the public key (refresh daily or on 401)
- **Offline validation:** No Hub call needed to verify a token. Signature check is local.
- Short-lived: 1-hour access tokens, 30-day refresh tokens
- Revocation: Short expiry + optional blocklist fetched during heartbeat

---

## 5.30 — Kronus Connect Protocol

The client-side SDK that every Kronus install includes. This is the bridge between a local Kronus and the Hub.

### Instance Registration

```
User runs: kronus connect
  → generates local keypair (Ed25519)
  → sends public key + machine fingerprint to Hub
  → Hub returns: instance_id + signed certificate + JWT
  → stored at: ~/.kronus/identity.json
```

```json
// ~/.kronus/identity.json
{
  "instance_id": "krn_inst_abc123",
  "hub_url": "https://api.kronus.tech",
  "public_key": "...",
  "private_key": "...",
  "access_token": "eyJhbG...",
  "refresh_token": "...",
  "registered_at": "2026-04-01T00:00:00Z",
  "user_id": "krn_usr_xyz789"
}
```

### WebSocket Relay Client

The Connect client maintains a persistent WSS connection to the Hub relay:

```typescript
// Simplified relay client lifecycle
connect():
  → WSS to wss://relay.kronus.tech/connect
  → Send auth: { type: "auth", token: access_token }
  → On success: registered in relay map
  → On token expiry: auto-refresh + reconnect

send(target, mcpMessage):
  → ws.send(JSON.stringify({ target, payload: mcpMessage }))
  → Wait for response (request_id correlation)

reconnect():
  → Exponential backoff: 1s, 2s, 4s, 8s, max 30s
  → Auto-refresh token if expired
  → Re-register in relay map
```

### Heartbeat / Telemetry

Every Kronus instance phones home periodically (configurable, default 1h). Opt-in, privacy-first.

**What we send:**
- Instance ID
- Kronus version
- Active app list (which marketplace apps are installed)
- Usage counts: sessions started, tool calls made (aggregate numbers only)
- OS, Claude Code version

**What we NEVER send:**
- Code content, file contents, conversation content
- API keys, tokens, credentials
- File paths, directory structure
- Conversation transcripts

**Why we need this:**
- License validation for paid apps
- JWT token refresh
- Usage-based billing reconciliation
- Ecosystem health metrics
- Version compatibility warnings
- Revocation list sync

### App Installation Protocol

```
User runs: kronus install <app-name>

For LOCAL apps (skills, agents):
  → Hub API: GET /apps/{name}/manifest
  → Validate: user has access (free or paid)
  → Download: skill/agent files to ~/.claude/marketplace/{app-name}/
  → Wire: update .claude/settings.json to include the app
  → Verify: checksum match

For DEVELOPER-HOSTED apps (remote MCPs):
  → Hub API: POST /apps/{name}/provision
  → Validate: user has access + active subscription
  → Hub returns: MCP gateway URL + scoped auth token
  → Wire: add to .claude/mcp.json as remote MCP with auth header
  → Token refreshes automatically via Connect client
```

### How Installed MCP Apps Appear in Claude Code

```json
// Auto-added to .claude/mcp.json by kronus install
{
  "mcpServers": {
    "kronus:smart-scraper": {
      "type": "http",
      "url": "https://mcp.kronus.tech/apps/smart-scraper",
      "headers": {
        "Authorization": "Bearer ${KRONUS_APP_TOKEN_SMART_SCRAPER}"
      }
    }
  }
}
```

The Connect client manages token rotation — updates the env var before expiry.

### CLI Commands

```bash
kronus connect              # Register this instance with Hub
kronus disconnect           # Remove instance registration
kronus apps                 # List available marketplace apps
kronus apps search <query>  # Search marketplace
kronus install <app>        # Install an app (local or remote)
kronus uninstall <app>      # Remove an app
kronus apps update          # Update all installed apps
kronus usage                # Show usage stats
kronus billing              # Open billing portal
kronus status               # Show connection status, installed apps, relay health
kronus publish <dir>        # Submit an app to marketplace (for devs)
```

---

## 5.31 — Kronus Hub (Server)

The central platform. Lightweight — no containers, no compute.

### Tech Stack

| Component | Tech | Why |
|-----------|------|-----|
| API Server | Bun + Hono | Fast, TypeScript-native, matches our stack |
| Database | PostgreSQL | Relational data: users, apps, subscriptions, usage |
| Cache/Metering | Redis | Rate limiting, session tokens, metering counters |
| WebSocket Relay | Bun native WebSocket | Built-in, fast, no extra dependency |
| MCP Gateway | Bun HTTP proxy (custom) | Reverse proxy with auth middleware for developer MCPs |
| Payments | Stripe + Stripe Connect | Subscriptions + marketplace payouts |
| Storage | R2 (Cloudflare) or S3 | App assets: icons, screenshots, local package zips |
| Auth | Ed25519 JWT + instance keys | Dual auth: user account + machine identity |
| Hosting | Hetzner VPS (CPX31: 4 vCPU, 8GB) | ~$15/mo, plenty for early stage |

### Database Schema

```sql
-- Users
CREATE TABLE users (
  id          TEXT PRIMARY KEY DEFAULT gen_kronus_id('usr'),
  email       TEXT UNIQUE NOT NULL,
  name        TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  plan        TEXT NOT NULL DEFAULT 'free',  -- free/pro/enterprise
  stripe_customer_id TEXT,
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

-- Kronus instances registered to users
CREATE TABLE instances (
  id                  TEXT PRIMARY KEY DEFAULT gen_kronus_id('inst'),
  user_id             TEXT NOT NULL REFERENCES users(id),
  public_key          TEXT NOT NULL,
  machine_fingerprint TEXT,
  kronus_version      TEXT,
  os                  TEXT,
  last_heartbeat      TIMESTAMPTZ,
  status              TEXT NOT NULL DEFAULT 'active',  -- active/inactive
  created_at          TIMESTAMPTZ DEFAULT now()
);

-- Apps in the marketplace
CREATE TABLE apps (
  id              TEXT PRIMARY KEY DEFAULT gen_kronus_id('app'),
  slug            TEXT UNIQUE NOT NULL,
  name            TEXT NOT NULL,
  description     TEXT,
  type            TEXT NOT NULL,  -- developer_mcp/local_skill/local_agent/hybrid
  developer_id    TEXT NOT NULL REFERENCES users(id),
  developer_mcp_url TEXT,  -- for developer-hosted MCPs
  pricing_model   TEXT NOT NULL DEFAULT 'free',  -- free/one_time/subscription/usage
  price_cents     INTEGER DEFAULT 0,
  status          TEXT NOT NULL DEFAULT 'draft',  -- draft/review/published/suspended
  manifest_json   JSONB NOT NULL,
  download_url    TEXT,  -- for local apps (R2/S3 URL)
  icon_url        TEXT,
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);

-- App versions
CREATE TABLE app_versions (
  id              TEXT PRIMARY KEY DEFAULT gen_kronus_id('ver'),
  app_id          TEXT NOT NULL REFERENCES apps(id),
  version         TEXT NOT NULL,
  changelog       TEXT,
  download_url    TEXT,
  developer_mcp_url TEXT,  -- can change per version
  kronus_min_version TEXT,
  published_at    TIMESTAMPTZ DEFAULT now(),
  UNIQUE(app_id, version)
);

-- User subscriptions to apps
CREATE TABLE subscriptions (
  id                      TEXT PRIMARY KEY DEFAULT gen_kronus_id('sub'),
  user_id                 TEXT NOT NULL REFERENCES users(id),
  app_id                  TEXT NOT NULL REFERENCES apps(id),
  stripe_subscription_id  TEXT,
  status                  TEXT NOT NULL DEFAULT 'active',  -- active/cancelled/past_due
  current_period_start    TIMESTAMPTZ,
  current_period_end      TIMESTAMPTZ,
  created_at              TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, app_id)
);

-- Usage metering (append-only, partitioned by month)
CREATE TABLE usage_events (
  id          BIGSERIAL,
  instance_id TEXT NOT NULL,
  app_id      TEXT NOT NULL,
  event_type  TEXT NOT NULL,  -- mcp_call/relay_message
  payload_bytes INTEGER,
  timestamp   TIMESTAMPTZ DEFAULT now()
) PARTITION BY RANGE (timestamp);

-- App reviews
CREATE TABLE reviews (
  id          TEXT PRIMARY KEY DEFAULT gen_kronus_id('rev'),
  user_id     TEXT NOT NULL REFERENCES users(id),
  app_id      TEXT NOT NULL REFERENCES apps(id),
  rating      SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT,
  created_at  TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, app_id)
);

-- Developer payouts
CREATE TABLE payouts (
  id                  TEXT PRIMARY KEY DEFAULT gen_kronus_id('pay'),
  developer_id        TEXT NOT NULL REFERENCES users(id),
  amount_cents        INTEGER NOT NULL,
  commission_cents    INTEGER NOT NULL,
  stripe_transfer_id  TEXT,
  period_start        TIMESTAMPTZ NOT NULL,
  period_end          TIMESTAMPTZ NOT NULL,
  status              TEXT NOT NULL DEFAULT 'pending',  -- pending/paid/failed
  created_at          TIMESTAMPTZ DEFAULT now()
);
```

### API Endpoints

```
Auth:
  POST   /auth/register           — Create account
  POST   /auth/login              — Get JWT (access + refresh)
  POST   /auth/refresh            — Refresh JWT
  GET    /.well-known/jwks.json   — Public key for JWT validation

Instances:
  POST   /instances/register      — Register Kronus instance (returns instance_id + JWT)
  POST   /instances/heartbeat     — Periodic checkin (usage sync, token refresh, revocation list)
  DELETE /instances/:id           — Deregister

Relay:
  WSS    /relay/connect           — WebSocket relay connection (persistent)

Apps (marketplace):
  GET    /apps                    — List/search apps (filters: category, type, pricing)
  GET    /apps/:slug              — App detail + current version
  GET    /apps/:slug/versions     — Version history
  POST   /apps/:slug/install      — Get install payload (files or MCP gateway URL + token)
  POST   /apps/:slug/subscribe    — Start paid subscription (Stripe checkout)
  DELETE /apps/:slug/unsubscribe  — Cancel subscription

Apps (developer):
  POST   /developer/apps          — Submit new app
  PUT    /developer/apps/:id      — Update app metadata
  POST   /developer/apps/:id/versions — Publish new version
  GET    /developer/analytics     — Downloads, revenue, usage, health status
  GET    /developer/payouts       — Payout history

MCP Gateway (reverse proxy to developer servers):
  POST   /mcp/:app-slug           — Streamable HTTP MCP endpoint (proxied)
  GET    /mcp/:app-slug           — SSE stream (proxied)
  (Auth: Bearer token from /apps/:slug/install response)

Admin:
  GET    /admin/apps/review       — Apps pending review
  POST   /admin/apps/:id/approve  — Approve app
  POST   /admin/apps/:id/reject   — Reject app with feedback
  GET    /admin/metrics           — Platform metrics (users, instances, calls, revenue)
  GET    /admin/health            — Developer server health status
```

### MCP Gateway — Reverse Proxy to Developer Servers

The Gateway sits between users and developer MCP servers:

```
1. User's Claude Code connects to:
   https://mcp.kronus.tech/apps/smart-scraper
   Header: Authorization: Bearer <app_token>

2. Gateway receives request:
   → Validate JWT (Ed25519 signature, expiry, app_access claim)
   → Check subscription status (Redis cache → Postgres fallback)
   → Check rate limit (Redis: INCR user:app:minute, compare to tier limit)
   → If all pass: proxy to developer's MCP server URL

3. Gateway adds headers to proxied request:
   → X-Kronus-User: krn_usr_xyz789
   → X-Kronus-Plan: pro
   → X-Kronus-Request-Id: req_abc123

4. For each call proxied:
   → Redis INCR usage counter
   → Async batch: flush to usage_events (every 60s)
   → Forward developer's response to user

5. Error handling:
   → Developer server down → 503 with "app temporarily unavailable"
   → Rate limit exceeded → 429 with retry-after header
   → Subscription expired → 402 with upgrade link
```

---

## 5.32 — App Marketplace

### App Types

| Type | Where It Runs | How User Connects | Code Protected? | Revenue Model |
|------|--------------|-------------------|-----------------|---------------|
| **Developer-hosted MCP** | Developer's server | Hub MCP Gateway (reverse proxy) | Yes (server-side) | Subscription / usage |
| **Local package** (skill/agent) | User's machine | Downloaded, runs in Claude Code | No (markdown files) | One-time / free |
| **Hybrid** | Local + remote | Skill calls MCP via Gateway | Backend protected | Subscription |
| **Workflow** | Chain of apps | Multiple connections | Varies | Bundle pricing |

### App Manifest Format

Every app needs a `kronus-app.json`:

**For developer-hosted MCP:**
```json
{
  "name": "smart-scraper",
  "display_name": "Smart Scraper",
  "version": "1.2.0",
  "description": "AI-powered web scraping MCP server that extracts structured data from any URL",
  "type": "developer_mcp",
  "author": {
    "name": "Par1k",
    "url": "https://kronus.tech",
    "stripe_connect_id": "acct_..."
  },
  "mcp_url": "https://api.smartscraper.dev/mcp",
  "pricing": {
    "model": "subscription",
    "tiers": {
      "free": { "price": 0, "limits": { "calls_per_day": 50 } },
      "pro": { "price": 999, "limits": { "calls_per_day": 5000 } }
    }
  },
  "kronus_min_version": "5.3.0",
  "mcp": {
    "tools": [
      { "name": "scrape_url", "description": "Scrape and extract structured data from a URL" },
      { "name": "scrape_batch", "description": "Scrape multiple URLs in parallel" }
    ]
  },
  "categories": ["data", "scraping", "automation"],
  "tags": ["web", "extraction", "html", "structured-data"],
  "icon": "icon.png",
  "screenshots": ["screenshot1.png", "screenshot2.png"],
  "readme": "README.md",
  "health_check": {
    "endpoint": "https://api.smartscraper.dev/health",
    "interval_seconds": 300
  }
}
```

**For local apps (skills/agents):**
```json
{
  "name": "pr-summarizer",
  "display_name": "PR Summarizer",
  "version": "1.0.0",
  "type": "local_skill",
  "pricing": { "model": "free" },
  "files": [
    { "src": "skill.md", "dest": ".claude/skills/pr-summarizer.md" },
    { "src": "rule.md", "dest": ".claude/rules/pr-summarizer.md" }
  ],
  "kronus_min_version": "5.3.0"
}
```

### First-Party Apps (Day 1 — We Build These)

We host our own MCP servers to seed the marketplace:

| App | Type | Hosting | Tier | Description |
|-----|------|---------|------|-------------|
| **Smart Scraper** | Developer MCP | Our Railway/Fly | Free/Pro | AI web scraping + structured extraction |
| **Code Analyzer** | Developer MCP | Our Railway/Fly | Free/Pro | Deep codebase analysis, architecture maps |
| **Doc Generator** | Developer MCP | Our Railway/Fly | Free/Pro | Auto-generate docs from code |
| **Lead Enricher** | Developer MCP | Our Railway/Fly | Pro | Enrich leads with company/contact data |
| **Notification Hub** | Developer MCP | Our Railway/Fly | Free | Unified notifications (email, Slack, Discord, Telegram) |
| **Prompt Library** | Local | R2 download | Free | Curated collection of production prompts |
| **Starter Skills Pack** | Local | R2 download | Free | 10 essential skills for new users |

Note: Even "our" apps follow the same developer-hosted pattern. We just happen to also be a developer on the platform. Dog-fooding the system.

### Community Developer Flow

```
1. Developer builds an MCP server locally
   → Can use any language/framework that speaks Streamable HTTP MCP
   → We provide a starter template: github.com/par1kahl/kronus-mcp-starter

2. Developer hosts it (their choice):
   → Railway ($5/mo), Fly.io, Render, VPS, home server with Cloudflare Tunnel
   → Must be accessible via HTTPS

3. Creates kronus-app.json manifest

4. Runs: kronus publish ./my-app/
   → Validates manifest (schema check, MCP compliance test against their URL)
   → Uploads assets (icon, screenshots, README) to Hub
   → Status: "pending review"

5. Our review process:
   → Automated: manifest validation, MCP tool call test, response time check
   → Manual: quality review, description check, pricing sanity
   → Approve or reject with feedback

6. Once approved:
   → App appears in marketplace
   → Users can install via: kronus install <app-name>
   → Revenue split: 70% developer / 30% Kronus

7. Developer dashboard:
   → Install counts, active users, revenue
   → Health status (uptime, response times)
   → Version management, changelogs
   → User feedback/reviews
   → Payout history (via Stripe Connect)
```

### Marketplace UI

Lives at **marketplace.kronus.tech** (web) and in the local Kronus Dashboard (localhost:8420).

Pages:
- **Browse** — Categories, featured, trending, new
- **App Detail** — Description, screenshots, pricing, reviews, install button
- **My Apps** — Installed apps, usage, billing
- **Developer Portal** — Submit, manage, analytics, health monitoring
- **Admin** — Review queue, moderation, platform metrics

---

## 5.33 — Ecosystem & User-to-User Sharing

### User Capability Sharing (Deferred Feature)

Allow one user's Kronus to expose capabilities to another user's Kronus via the WebSocket relay.

```
Alice's Kronus ──WSS──> Hub Relay <──WSS── Bob's Kronus
                          │
                    auth + meter + access control
```

**Use cases:**
- Team: Alice shares her company's DB Explorer MCP with Bob (read-only)
- Freelancer: Developer shares a custom tool with their client's Kronus
- Open: Developer shares a free tool with all Kronus users (like a mini-app without the marketplace)

**Access control:**
- Alice creates a share link: `kronus share my-db-explorer --to krn_usr_bob`
- Hub stores the share permission
- Bob's Kronus connects through relay, Hub validates access
- Alice can revoke at any time

**Deferred to v5.33+ because:**
- Requires permissions UI (who can access what)
- Availability issues (Alice's laptop sleeps → Bob can't use it)
- Discovery (how do people find shared capabilities?)
- Ship the marketplace first, sharing later

### Developer Ecosystem Tools

- **kronus-mcp-starter:** GitHub template repo for building marketplace MCP apps
- **@kronus/sdk (optional):** TypeScript SDK with helpers for building MCP apps with Kronus integration
- **Automated testing:** `kronus test my-app` runs MCP compliance tests against developer's server
- **Dev mode:** `kronus dev ./my-app/` runs a local instance of the gateway for testing before publishing

---

## 5.34 — Optional Managed Hosting (v6+ / If Demand Exists)

Only build this if developers consistently ask for hosting help.

### What It Would Be

- Developers upload a Docker image instead of hosting themselves
- Hub runs the container on our infrastructure
- Higher commission: 40-50% (to cover compute)
- Full isolation: gVisor/Firecracker, no internet, resource limits

### When To Build

- IF >30% of developer applicants say "I don't want to host my own server"
- IF we have revenue to cover the infrastructure
- IF Anthropic TOS allows commercial server-side Claude Code (for apps that need it)

### What It Would Cost

- Hetzner AX102 dedicated server: ~$90/mo
- Docker Compose initially, K8s later
- Resource limits per container: 0.5 CPU, 512MB RAM
- Estimate: ~50 apps on one server before needing to scale

---

## 5.35 — Cross-Instance Features (v6+)

### Teams

- Shared app subscriptions (org billing — one sub covers all members)
- Shared memory/context across team Kronus instances
- Task delegation: Alice's Kronus assigns work to Bob's Kronus
- Private marketplace: internal apps visible only to org members

### Analytics Dashboard

Available at dashboard.kronus.tech and localhost:8420:

```
┌─ Usage Overview ─────────────────────────────┐
│                                               │
│  Connected Apps: 7                            │
│  MCP Calls Today: 234                         │
│  Monthly Cost: $12.50                         │
│                                               │
│  ┌─ Per-App Breakdown ─────────────────────┐  │
│  │  Smart Scraper    │ 89 calls │ $3.20    │  │
│  │  Code Analyzer    │ 45 calls │ $5.10    │  │
│  │  Lead Enricher    │ 12 calls │ $2.40    │  │
│  │  Notification Hub │ 88 calls │ $0.00    │  │
│  └─────────────────────────────────────────┘  │
│                                               │
│  ┌─ Usage Graph (30 days) ─────────────────┐  │
│  │  ▁▂▃▅▇▅▃▂▁▂▃▅▇▅▃▂▁▂▃▅▇▅▃▂▁▂▃▅▇▅      │  │
│  └─────────────────────────────────────────┘  │
└───────────────────────────────────────────────┘
```

---

## Business Model

### Revenue Streams

| Stream | Model | Priority |
|--------|-------|----------|
| **Relay subscription** | Free/Pro $9.99/Enterprise $49.99 per month | Primary — charging for the trust layer |
| **Marketplace commission** | 30% cut on paid app revenue | Secondary — grows with ecosystem |
| **Kronus Pro features** | Priority relay, team features, advanced analytics | Tertiary — upsell |
| **Developer platform** | Featured placement, advanced analytics | Future |
| **Enterprise/Team plans** | Org-wide subscription ($99+/mo) | Future |

### Pricing Philosophy

- **Kronus core is always free** — drives adoption
- **Free tier is generous** — 100 MCP calls/day is enough to try things
- **Premium = higher limits + better experience** — not gated features
- **Developer-friendly splits** — 70/30 to attract builders
- **No compute costs passed through** — we're not running anything

### Cost Structure

| Cost | Estimate/mo |
|------|-------------|
| Hetzner VPS (CPX31) | ~$15 |
| Domain + SSL | ~$5 |
| Stripe fees | 2.9% + $0.30/txn |
| R2 storage | ~$2 |
| Redis (Upstash or self-hosted) | ~$5 |
| PostgreSQL (Neon free tier → $19 pro) | ~$0-19 |
| **Total fixed** | **~$30-50/mo** |

**Breakeven at ~3-5 Pro subscribers.** This is dramatically lower than the centralized model.

---

## Technical Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| **MCP Streamable HTTP immaturity** | Apps may be flaky | Build robust retry/reconnect in Connect client. Fallback to SSE transport. |
| **Relay as single point of failure** | Cross-instance and marketplace apps go down | Multi-region relay (Hetzner US + EU). Local apps keep working regardless. |
| **Developer server uptime** | Individual apps go down | Health checks, "degraded" badges, user notifications. Hub uptime != app uptime. |
| **Metering trust (if adding P2P later)** | Users under-report usage | Stay relay-only for metered traffic. P2P only for free-tier. |
| **App quality (community)** | Bad UX, platform reputation | Automated MCP compliance tests + manual review + ratings + easy uninstall. |
| **Copying local apps** | Revenue loss on local skills | Accept it — developer-hosted MCPs are the real business. Local apps drive adoption. |
| **Community chicken-and-egg** | No developers without users, no users without apps | Seed with 7+ first-party apps. Ship useful free tools to attract users first. |
| **JWT revocation lag** | Cancelled subscription works until token expires | 1-hour token expiry. Blocklist synced during heartbeat. Gateway double-checks on high-value calls. |

---

## Implementation Order

### Phase 1: Foundation (5.30) — ~2-3 weeks
1. Design Kronus Connect protocol (finalize identity.json, JWT claims, relay protocol)
2. Build instance registration CLI (`kronus connect`)
3. Hub API skeleton: auth (register/login/JWT), instances (register/heartbeat)
4. PostgreSQL schema + migrations (Drizzle ORM)
5. WebSocket relay server (Bun native WS)
6. WebSocket relay client (in Kronus Connect)

### Phase 2: Marketplace Core (5.31) — ~3-4 weeks
1. App manifest format finalized (kronus-app.json schema)
2. Hub API: apps CRUD, search, versions, install
3. MCP Gateway reverse proxy with auth + metering
4. First developer-hosted app: Smart Scraper (our own, proof of concept)
5. `kronus install` / `kronus apps` CLI
6. Basic marketplace web UI (marketplace.kronus.tech)
7. Redis metering pipeline

### Phase 3: Payments & Billing (5.32) — ~2-3 weeks
1. Stripe integration (subscriptions for relay tiers)
2. Stripe Connect (developer payouts)
3. Usage metering pipeline (Redis counters → Postgres batch flush)
4. Rate limiting enforcement (per-user, per-app, per-tier)
5. Billing portal (manage subscription, view usage, payment history)
6. Developer payout dashboard

### Phase 4: Ecosystem (5.33) — ~3-4 weeks
1. Developer portal (submit app, manage versions, view analytics)
2. App review pipeline (automated MCP compliance test + manual queue)
3. Community developer onboarding (starter template, docs, dev mode)
4. Advanced marketplace (categories, search, reviews, ratings)
5. Dashboard integration (marketplace page in localhost:8420)
6. User-to-user capability sharing (basic: invite link, manual access control)

### Phase 5+: Future (5.34, 5.35)
- Optional managed hosting (if developer demand)
- Cross-instance teams (shared subs, shared memory, task delegation)
- Enterprise features (private marketplace, dedicated relay, SLA)
- Mobile support (Telegram bot as marketplace client)

---

## Open Questions

1. ~~**Anthropic TOS:** Can we run Claude Code on servers?~~ → Deferred. We're not running server-side in v1.
2. **MCP Auth Standard:** Streamable HTTP auth is emerging. Do we use Bearer JWT, OAuth 2.0, or custom? → Leaning Bearer JWT (simplest, matches our arch).
3. **First apps:** Which 5 apps do we build first? What do Claude Code users actually want? → Need user research / community survey.
4. **Community chicken-and-egg:** Seed with our apps. Ship useful free tools first. Open developer applications after 100+ active users.
5. **Branding:** marketplace.kronus.tech (subdomain) or integrated into kronus.tech? → Subdomain for web, integrated into dashboard for local.
6. **Mobile:** Telegram bot as marketplace client? → v5.33+ — interesting but not critical.
7. **Offline mode:** When Hub is down, local apps keep working. Developer-hosted apps depend on developer + gateway. Relay connections drop but auto-reconnect.
8. **Developer hosting requirements:** Minimum uptime SLA for marketplace apps? → Start with health checks + badges, no hard SLA requirement initially.
9. **Starter template:** What language(s) for the MCP starter template? TypeScript + Python covers most developers.
10. **Pricing calibration:** Are the tier limits right? (100/5K/50K calls/day) → Adjust based on beta usage data.

---

## Inspiration / Competitive Landscape

| Product | Model | What We Learn |
|---------|-------|---------------|
| **Raycast Extensions** | Local + cloud marketplace | Great developer UX, simple manifest format |
| **Shopify App Store** | Developer-hosted + revenue share | Exactly our model! Developer hosts, platform gates + bills |
| **Vercel Marketplace** | Infrastructure integrations | MCP-like connection pattern, developer-hosted |
| **Obsidian Plugins** | Local plugins + community | Free core + community ecosystem drives adoption |
| **VSCode Extensions** | IDE marketplace | Distribution model, install flow, ratings |
| **Stripe Connect** | Marketplace payments | How to handle developer payouts at scale |
| **Cloudflare Workers** | Edge compute marketplace | Developer brings code, platform runs it (our future v6 option) |

---

*Next steps: Finalize 5.30 implementation plan. Build Hub API skeleton. Design the kronus-mcp-starter template.*
