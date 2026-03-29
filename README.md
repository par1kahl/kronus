<p align="center">
  <img src="assets/kronus-logo.svg" alt="Kronus" width="80" />
</p>

<h1 align="center">Kronus</h1>

<p align="center"><strong>Your AI Second Brain. Powered by Claude Code.</strong></p>
<p align="center"><em>Full power of AI for anyone, from anywhere, with everyone.</em></p>

<p align="center">
  <a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License: MIT" /></a>
  <a href="https://claude.ai/claude-code"><img src="https://img.shields.io/badge/Claude-Code-blue" alt="Claude Code" /></a>
  <img src="https://img.shields.io/badge/Version-5.3-green" alt="Version: 5.3" />
  <img src="https://img.shields.io/badge/Beta-April%201-orange" alt="Beta: April 1" />
</p>

---

## What is Kronus?

Your AI second brain. It remembers your decisions, connects to your tools, and stays with you whether you're on your phone, your laptop, or switching between them mid-thought.

Kronus doesn't replace you with AI. It integrates AI into how you already work. The AI executes. You decide.

Start a task from your desk. Pick it up on your phone while walking to lunch. Your teammate's Kronus is in the same Telegram group, already caught up. Their context, your context, shared project memory. No sync issues. No re-explaining. Just one smooth experience across devices and people.

Under the hood, it's powered by Claude Code. Full reasoning, full terminal access, full building power. Kronus adds the memory, the connections, the team layer, and a dashboard that puts everything under one roof.

---

## Why Kronus

### <img src="assets/brain.svg" width="20" /> Brain

Your AI's persistent intelligence. Memory, knowledge graph, todos, journal, morning briefings. Monday morning starts where Friday left off.

- Decisions, architectural choices, rejected approaches. Auto-extracted from every session, stored as structured data, searchable.
- Connected context across sessions. Who owns what module, what depends on what, how components relate.
- Todos extracted from sessions, tracked, surfaced in briefings. Not a notes app. Automatic.
- Morning briefings delivered to your personal DM. What changed overnight, what's blocked, what needs attention.

### <img src="assets/connections.svg" width="20" /> Connections

How Kronus reaches you and your tools. Telegram, terminal, APIs, MCP servers. Start a task on your laptop, check progress from your phone.

- Telegram interface with per-project groups and personal assistant DM. Send commands from your phone, get results back.
- Terminal: Claude Code native. Full file system access, shell execution.
- 9 MCP servers: GitHub, Playwright, Brave Search, Context7, Filesystem, Memory, Notion, Slack, Linear. Plus add your own.

### <img src="assets/tools.svg" width="20" /> Tools

What Kronus can do. Personalized agents and skills from a setup interview. Team swarms. Cost-routed to the cheapest model that handles the job.

- Agents personalized from your setup interview. Planner, frontend-dev, backend-infra, code-reviewer, security-auditor, and more.
- Skills: single-command workflows. /test-gen, /upwork-proposal, /secret-scan, /seo-article, /dep-check, and more.
- Team swarms: engineering, security, business, content. One command spawns coordinated parallel agents.
- Cost routing: Haiku for extraction, Sonnet for implementation, Opus for orchestration only.

### <img src="assets/shield.svg" width="20" /> Shield

Security is architecture, not a checkbox. Scope guard, local-first infrastructure, approval flows, audit trails. Everything runs on your machine.

- Scope guard: file-level access control. Agent requests permission before touching files outside scope.
- Local-first: daemon, sessions, memory, dashboard all run on your machine. Your API key, your data.
- Every sensitive operation gated. Deploy, delete, external API calls. The human decides.
- Every access request logged. Who requested, what file, what action, what the outcome was.

### <img src="assets/dashboard.svg" width="20" /> Dashboard

Your control center. Sessions panel, brain panel, projects panel. Accessible to everyone, not just developers.

- Sessions: live activity feed, real-time token cost tracking, agent logs with file access details.
- Brain: knowledge graph visualization, todo list, journal entries, memory search.
- Projects: group memory, access control, approval queues, per-project cost breakdown.

---

## One Prompt = Full Workflow

Other AI tools do one edit per prompt. Kronus executes complete pipelines.

<!-- Hero image placeholder: workflow diagram showing one prompt triggering research, generation, rendering, preview, and approval -->

This is real. [Krontent](https://github.com/par1kahl/krontent) is a production app built this way: AI-powered carousel generator with Telegram approval workflow and local rendering. One prompt triggers the full pipeline. [kron-demo](https://github.com/par1kahl/kron-demo) extends the same model to video. Same pattern: Telegram, local compute, team collaboration. The Kronus app ecosystem is growing.

---

## Quick Start

> **Kronus ships April 1st.** Beta invites are going out now. [Request access at kronus.tech](https://kronus.tech) or reach out on [Twitter](https://x.com/par1kahl).

Once you have access:

```bash
git clone https://github.com/par1kahl/kronus.git
cd kronus && ./scripts/install.sh
```

The installer interviews you, generates your personalized setup, and configures everything. Under 10 minutes.

[Full setup guide](docs/SETUP.md)

---

## Architecture

Everything runs locally on your machine with your own Claude Code subscription. No hosted backend, no third-party servers. External connections only happen when you explicitly configure them.

```
┌─────────────────────────────────────────────────────┐
│              Your Devices & Services                 │
│  Phone  -  Laptop  -  Gmail  -  Docs  -  APIs       │
└──────┬─────────────┬──────────────┬─────────────────┘
       │             │              │
┌──────▼─────────────▼──────────────▼─────────────────┐
│                  Kronus Daemon                        │
│                                                      │
│  Memory  -  Router  -  Scope Guard  -  Personas      │
│  Agent Swarms  -  Skills  -  MCP Servers             │
│  Dashboard  -  Knowledge Graph  -  Journal           │
│                                                      │
└──────┬──────────────────────────────────────────────┘
       │
┌──────▼──────────────────────────────────────────────┐
│               Claude Code Sessions                   │
│  Persistent processes with full reasoning power      │
│  One session per project, resumable across restarts  │
└─────────────────────────────────────────────────────┘
```

---

## Ecosystem

Kronus is not just one tool. It's a growing ecosystem:

- **[Krontent](https://github.com/par1kahl/krontent)** - AI carousel generator with Telegram approval workflow
- **[kron-demo](https://github.com/par1kahl/kron-demo)** - AI video generation with the same local-first pattern
- **Kronus Hub** (v5.3) - App marketplace with MCP gateway, WebSocket relay, Stripe billing
- **Kronus Brain** (v5.4) - Knowledge graph second brain with SQLite indexing and D3 visualization

---

## Documentation

- [Setup Guide](docs/SETUP.md) - Installation and personalized onboarding
- [Dashboard](docs/DASHBOARD.md) - Live sessions, costs, permissions, logs
- [Security](docs/SECURITY.md) - Scope guard, access control, audit trails
- [Agents](docs/AGENT_REFERENCE.md) - Agent system and customization
- [Skills](docs/SLASH_COMMANDS.md) - Quick-command workflows
- [Personas](docs/PERSONAS.md) - Per-project AI identity
- [API Reference](docs/API-REFERENCE.md) - Hub API documentation (v5.3)
- [Developer Guide](docs/DEVELOPER-GUIDE.md) - Build marketplace apps (v5.3)

## Roadmap

| Version | What | Status |
|---------|------|--------|
| v4.1 | Telegram daemon, personas, scope guard, dashboard | Shipped |
| v5.0 | Open source, install wizard, Docker deployment | Shipped |
| v5.3 | Hub server, marketplace, MCP gateway, Stripe billing | Built, testing |
| v5.4 | Knowledge graph second brain, SQLite indexer, D3 UI | Architecture done |
| v6.0 | Teams, shared knowledge graphs, managed hosting | Planned |

---

## License

MIT. Full power of AI in your hands. If Kronus looks interesting, [request beta access](https://kronus.tech) and give it a :star: so others can find it.

---

<p align="center">
  Built by <a href="https://github.com/par1kahl">@par1kahl</a> · <a href="https://x.com/par1kahl">Twitter</a> · <a href="https://kronus.tech">kronus.tech</a>
</p>
