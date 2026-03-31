<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/kronus-logo.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/kronus-logo.svg" />
    <img src="assets/kronus-logo.svg" alt="Kronus" width="80" />
  </picture>
</p>

<h1 align="center">Kronus</h1>

<p align="center"><strong>Your AI Second Brain. Powered by Claude Code.</strong></p>
<p align="center"><em>Full power of AI for anyone, from anywhere, with everyone.</em></p>

<p align="center">
  <a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License: MIT" /></a>
  <a href="https://claude.ai/claude-code"><img src="https://img.shields.io/badge/Claude-Code-blue" alt="Claude Code" /></a>
  <img src="https://img.shields.io/badge/Version-5.3-green" alt="Version: 5.3" />
  <img src="https://img.shields.io/badge/Private%20Beta-Invites%20Going%20Out-orange" alt="Public Beta: Invites Going Out" />
</p>

---

## What is Kronus?

Your AI second brain. It remembers your decisions, connects to your tools, and stays with you whether you're on your phone, your laptop, or switching between them mid-thought.

Kronus doesn't replace you with AI. It integrates AI into how you already work. The AI executes. You decide.

Kronus isn't just for developers. A professor builds a grading system through Telegram. A banker creates a portfolio dashboard with a voice command. A doctor builds a patient tracker. Claude Code writes the code. They describe the outcome. Through Telegram, a dashboard, and voice, anyone gets Claude Code's full building power. No terminal required.

Start a task from your desk. Pick it up on your phone while walking to lunch. Your teammate's Kronus is in the same Telegram group, already caught up. Their context, your context, shared project memory. No sync issues. No re-explaining. Just one smooth experience across devices and people.

Under the hood, it's powered by Claude Code. Full reasoning, full terminal access, full building power. Kronus adds the memory, the connections, the team layer, and a dashboard that puts everything under one roof.

---

## Why Kronus

### Brain

Your AI's persistent intelligence. Memory, knowledge graph, todos, journal, morning briefings. Monday morning starts where Friday left off.

- Decisions, architectural choices, rejected approaches. Auto-extracted from every session, stored as structured data, searchable.
- Connected context across sessions. Who owns what module, what depends on what, how components relate.
- Todos extracted from sessions, tracked, surfaced in briefings. Not a notes app. Automatic.
- Morning briefings delivered to your personal DM. What changed overnight, what's blocked, what needs attention.

### Connections

How Kronus reaches you and your tools. Telegram, terminal, APIs, MCP servers. Start a task on your laptop, check progress from your phone.

- Telegram interface with per-project groups and personal assistant DM. Send commands from your phone, get results back.
- Terminal: Claude Code native. Full file system access, shell execution.
- MCP servers: GitHub, Playwright, Brave Search, Context7, Filesystem, Memory, Notion, Slack, Linear. Plus add your own.

### Tools

What Kronus can do. Personalized agents and skills from a setup interview. Team swarms. Cost-routed to the cheapest model that handles the job.

- Agents personalized from your setup interview. Planner, frontend-dev, backend-infra, code-reviewer, security-auditor, and more.
- Skills: single-command workflows. /test-gen, /upwork-proposal, /secret-scan, /seo-article, /dep-check, and more.
- Team swarms: engineering, security, business, content. One command spawns coordinated parallel agents.
- Cost routing: Haiku for extraction, Sonnet for implementation, Opus for orchestration only.
- Professional templates: the setup interview adapts to any profession. Agents for medical research, financial analysis, legal review, academic work. Not a fixed developer toolbox.

### Shield

Security is architecture, not a checkbox. Scope guard, local-first infrastructure, approval flows, audit trails. Everything runs on your machine.

- Scope guard: file-level access control. Agent requests permission before touching files outside scope.
- Local-first: daemon, sessions, memory, dashboard all run on your machine. Your API key, your data.
- Every sensitive operation gated. Deploy, delete, external API calls. The human decides.
- Every access request logged. Who requested, what file, what action, what the outcome was.

### Dashboard

Your control center. Sessions, brain, projects. Designed for everyone: developers check agent logs, managers track costs, clients view project status, professors monitor their tools.

- Sessions: live activity feed, real-time token cost tracking, agent logs with file access details.
- Brain: knowledge graph visualization, todo list, journal entries, memory search.
- Projects: group memory, access control, approval queues, per-project cost breakdown.

---

## One Prompt = Full Workflow

Other AI tools do one edit per prompt. Kronus executes complete pipelines.

<!-- Workflow diagram placeholder -->

This is real. [Krontent](https://github.com/par1kahl/krontent) is a production app built this way: a full AI content factory with 6 content types, 72 components, and 13 platform export formats. V6.0 with 221 passing tests. [Kron-demo](https://github.com/par1kahl/kron-demo) applies the same pattern to product demo videos: 18 Remotion components, 9 layouts, and an AI video analysis pipeline that turns raw screen recordings into polished demos. The Kronus app ecosystem is growing.

This same power extends beyond code. A professor says "build me a test generator for my course." A consultant says "create a proposal template that pulls from our past projects." Claude Code builds it. Kronus delivers it through whatever interface they prefer.

---

## Quick Start

> **Private beta launching. Invites going out now.** [Request access at kronus.tech](https://kronus.tech) or reach out on [Twitter](https://x.com/par1kahl).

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

- **[Krontent](https://github.com/par1kahl/krontent)** - AI content factory. 6 content types (carousel, single post, slide reel, kinetic typography, data storytelling, talking head), 72 components, 13 platform formats, Remotion rendering. V6.0
- **[kron-demo](https://github.com/par1kahl/kron-demo)** - AI demo video platform. 18 Remotion components, 9 layouts, video analysis pipeline, MCP server. Record your screen, AI builds a polished demo
- **Kronus Hub** (v5.3) - App marketplace with MCP gateway, WebSocket relay, Stripe billing
- **Kronus Brain** (v5.4) - Knowledge graph second brain with SQLite indexing and D3 visualization

---

## Roadmap

| Version | What | Status |
|---------|------|--------|
| v4.1 | Telegram daemon, personas, scope guard, dashboard | Shipped |
| v5.0 | Open source, install wizard, Docker deployment | Shipped |
| v5.3 | Hub server, marketplace, MCP gateway, Stripe billing | Built, entering beta |
| v5.4 | Knowledge graph second brain, SQLite indexer, D3 UI | Architecture complete |
| v6.1 | Voice Mode, scheduled tasks, notification digests | Planned |
| v6.2 | Computer Use agent, natural language dashboard, GUI recipes | Planned |
| v6.3 | Professional templates, cross-instance memory, professional tool ecosystem | Planned |
| v6.4 | Policy engine, client portal, approval delegation | Planned |
| v6.5 | Multi-channel (Slack, Discord), OpenClaw integration | Planned |

v5.x focuses on Hub marketplace and knowledge graph. v6.x brings voice, Computer Use, professional templates, and multi-channel support. Making Claude Code accessible to every profession.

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

---

## License

MIT. Full power of AI in your hands. If Kronus looks interesting, [request beta access](https://kronus.tech) and give it a :star: so others can find it.

---

<p align="center">
  Built by <a href="https://github.com/par1kahl">@par1kahl</a> · <a href="https://x.com/par1kahl">Twitter</a> · <a href="https://kronus.tech">kronus.tech</a>
</p>
