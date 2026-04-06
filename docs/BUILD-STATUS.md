# Kronus Build Status

**Last updated:** 2026-03-30

---

## v5.3 — Platform & Marketplace

**Branch:** v5.3 (26 commits ahead of main)
**Status:** Complete, entering beta testing
**Architecture:** docs/plan-5.30-v1.md
**Build plan:** docs/BUILD-PLAN-5.30.md

### Components Built

| Component | Location | Source Files | Tests |
|-----------|----------|-------------|-------|
| Hub Server | hub/src/ | 30 | 632 core + 166 fuzz |
| Connect SDK | connect/src/ | 9 | 127 |
| Smart Scraper | demo-apps/smart-scraper/ | 6 | 12 |
| Code Analyzer | demo-apps/code-analyzer/ | 8 | 24 |
| Platform Assets | .claude/agents, skills, teams | 5 new | - |
| Documentation | docs/ | 4 files | - |

### Hub API Surface (31 endpoints)

```
Auth:       POST /auth/register, /login, /refresh
            GET /.well-known/jwks.json
Instances:  POST /instances/register, /heartbeat
            DELETE /instances/:id
Apps:       GET /apps, /apps/:slug
            POST /apps/:slug/install, /subscribe
Developer:  POST /developer/apps, /apps/:id/versions
            PUT /developer/apps/:id
            GET /developer/analytics, /payouts
Gateway:    POST /mcp/:slug
            GET /mcp/:slug (SSE)
Billing:    GET /billing/subscription, /portal, /usage
            POST /billing/subscribe/:plan, /webhooks
Admin:      GET /admin/apps/review, /metrics, /health
            POST /admin/apps/:id/approve, /reject, /suspend
Relay:      WSS /relay/connect
Health:     GET /health
```

### Connect CLI Commands (10)

```
kronus connect       kronus apps          kronus install <app>
kronus disconnect    kronus apps search   kronus uninstall <app>
kronus status        kronus apps update   kronus usage
                     kronus publish <dir>
```

---

## v5.4 — Knowledge Graph Second Brain

**Branch:** v5.4 (8 commits ahead of v5.3)
**Status:** Complete
**Architecture:** docs/plan-5.40-v1.md

### Components Built

| Component | Location | Source Files | Tests |
|-----------|----------|-------------|-------|
| Brain-MCP Server | brain/src/ | 8 core | 286 |
| MCP Tools | brain/src/tools/ | 13 tools | (included above) |
| Graph UI | brain/ui/ | 3 files | (visual) |
| SQLite Schema | brain/src/migrations/ | 1 migration | (included above) |

### Brain-MCP Tools (13)

```
brain_search      brain_tags        brain_create      brain_clusters
brain_graph       brain_recent      brain_update      brain_map
brain_backlinks   brain_orphans     brain_path        brain_suggest
brain_outlinks
```

### Performance

| Metric | 1000 notes |
|--------|-----------|
| Initial scan | 1.25s |
| Search p95 | 1ms |
| Clusters | 15ms |
| Map p95 | 5ms |

---

## Infrastructure

### Repos

| Repo | Purpose | Branch |
|------|---------|--------|
| kronus-par1k | Personal system (dev) | v5.4 (active) |
| kronus | User template (release) | main (synced to v5.3) |
| kronus-par1k-daemon | Running daemon | main (untouched) |
| kronus-daemon | User daemon template | main |
| kronus-website | Website | main |

### Running Services

| Service | Port | Status |
|---------|------|--------|
| Daemon Dashboard | 8420 | Running (PID in daemon.pid) |
| Brain Graph UI | 4242 | Available when brain-mcp runs |
| Hub Server | 3100 | Not deployed (Docker Compose ready) |
| Smart Scraper | 3200 | Not deployed |
| Code Analyzer | 3201 | Not deployed |

### Tags

| Tag | Repo | Commit |
|-----|------|--------|
| v5.0-stable | All 4 repos | Pre-v5.3 rollback point |

---

## Roadmap

| Version | What | Status |
|---------|------|--------|
| v4.1 | Telegram daemon, personas, scope guard, dashboard | Shipped |
| v5.0 | Open source, install wizard, Docker deployment | Shipped |
| v5.3 | Hub, marketplace, MCP gateway, Stripe billing | Built, testing |
| v5.4 | Knowledge graph second brain | Built |
| v5.4+ | Vector embeddings for semantic search | When vault >200 notes |
| v5.5 | Cross-project knowledge, Telegram /brain | Planned |
| v6.0 | Teams, shared knowledge graphs, managed hosting | Planned |

---

## Launch Checklist

- [x] Wire brain-mcp into .claude/mcp.json
- [x] Fix all 6 deferred security findings (HUB-23, HUB-04, HUB-67, HUB-53, HUB-39/58, HUB-22)
- [x] Sync v5.4 to kronus user template repo
- [ ] Test v5.3 Hub with Docker Compose (needs Docker Desktop)
- [ ] Deploy Hub to Hetzner VPS
- [ ] Deploy demo apps to Railway/Fly
- [ ] Configure Stripe with real keys
- [ ] Build frontend marketplace UI (kronus-website)
- [ ] Make par1kahl/kronus public (needs Parik approval)
- [ ] Send beta invites
