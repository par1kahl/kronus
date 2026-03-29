<p align="center">
  <img src="assets/kronus-logo.svg" alt="Kronus" width="80" />
</p>

<h1 align="center">Kronus</h1>

<p align="center"><strong>Your AI Second Brain. Powered by Claude Code.</strong></p>
<p align="center"><em>Full power of AI for anyone, from anywhere, with everyone.</em></p>

<p align="center">
  <a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License: MIT" /></a>
  <a href="https://claude.ai/claude-code"><img src="https://img.shields.io/badge/Claude-Code-blue" alt="Claude Code" /></a>
  <img src="https://img.shields.io/badge/Version-5.0-green" alt="Version: 5.0" />
</p>

<p align="center">
  <img src="assets/hero.png" alt="Kronus: phone and laptop connected" width="720" />
</p>

---

## What is Kronus?

Your AI second brain. It remembers your decisions, connects to your tools, and stays with you whether you're on your phone, your laptop, or switching between them mid-thought.

Start a task from your desk. Pick it up on your phone while walking to lunch. Your teammate's Kronus is in the same Telegram group, already caught up. Their context, your context, shared project memory. No sync issues. No re-explaining. Just one smooth experience across devices and people.

Under the hood, it's powered by Claude Code. Full reasoning, full terminal access, full building power. Kronus adds the memory, the connections, the team layer, and a dashboard that puts everything under one roof.

---

## Why Kronus

| | |
|:---|:---|
| **Works everywhere you do** | Phone, laptop, train, couch. Start a task on your terminal, check progress from Telegram, approve a deploy from your phone. One continuous experience. |
| **Your team's Kronuses collaborate** | Your Kronus talks to your teammate's Kronus in the same Telegram group. Shared project memory, individual specializations. Approvals, handoffs, and reviews flow through conversation. No new tools to learn. |
| **Remembers everything** | Decisions, context, todos, project history. All persisted across sessions. Your AI gets smarter the longer you use it. Monday morning starts where Friday left off. |
| **Personalized from day one** | During install, Kronus interviews you. What you build, how you work, who you collaborate with. It generates custom agents, skills, and connections for your workflow. No two setups are the same. |
| **Connects to everything** | Git, Telegram, Gmail, Docs, Sheets, databases, APIs, MCP servers. Information routes through one intelligent layer. Add your own tools and APIs through the dashboard. |
| **Dashboard puts it all under one roof** | Live sessions, logs, permissions, costs, team activity. Non-technical teammates see everything and manage approvals without touching a terminal. |
| **Local-first security by design** | Kronus runs entirely on your machine. Your hardware, your Claude Code plan, your API key. Daemon, memory, dashboard: all local. Nothing leaves your system unless you explicitly connect an external service via MCPs or APIs. Every file access, every API call, every cross-project action requires your approval. Security isn't a policy promise. It's architectural. |
| **Claude Code does the heavy lifting** | Full terminal access. Full reasoning. Agents that research, build, review, and deploy. Claude Code can also customize itself: add new tools, spin up solutions on the fly, evolve its own capabilities. Kronus orchestrates. Claude Code executes. |

---

## One Prompt = Full Workflow

Other AI tools do one edit per prompt. Kronus executes complete pipelines.

<p align="center">
  <img src="assets/workflow.png" alt="One prompt triggers research, generation, rendering, preview, and approval" width="720" />
</p>

This is real. [Krontent](https://github.com/par1kahl/krontent) is a production app built this way: AI-powered carousel generator with Telegram approval workflow and local rendering. One prompt triggers the full pipeline. [kron-demo](https://github.com/par1kahl/kron-demo) extends the same model to video. Same pattern: Telegram, local compute, team collaboration. The Kronus app ecosystem is growing.

<p align="center">
  <img src="assets/krontent-demo.png" alt="Krontent: carousel preview and approval in Telegram" width="600" />
</p>

---

## Quick Start

> **Kronus is currently in private beta.** Access is invite-only. [Request access here](https://kronus.dev/beta) or reach out on [Twitter](https://x.com/par1kahl).

Once you have access:

```bash
git clone https://github.com/par1kahl/kronus.git
cd kronus && ./scripts/install.sh
```

The installer interviews you, generates your personalized setup, and configures everything. Under 10 minutes.

[Full setup guide →](docs/SETUP.md)

---

## Architecture

<p align="center">
  <img src="assets/architecture.png" alt="Three-layer architecture: devices, daemon, Claude Code sessions" width="720" />
</p>

Everything runs locally on your machine with your own Claude Code subscription. No hosted backend, no third-party servers. External connections only happen when you explicitly configure them.

<details>
<summary>ASCII version</summary>

```
┌─────────────────────────────────────────────────────┐
│              Your Devices & Services                 │
│  Phone · Laptop · Gmail · Docs · APIs · Databases   │
└──────┬─────────────┬──────────────┬─────────────────┘
       │             │              │
┌──────▼─────────────▼──────────────▼─────────────────┐
│                  Kronus Daemon                        │
│                                                      │
│  Memory · Router · Scope Guard · Personas            │
│  Agent Swarms · Skills · MCP Servers · Dashboard     │
│                                                      │
└──────┬──────────────────────────────────────────────┘
       │
┌──────▼──────────────────────────────────────────────┐
│               Claude Code Sessions                   │
│  Persistent processes with full reasoning power      │
│  One session per project, resumable across restarts  │
└─────────────────────────────────────────────────────┘
```
</details>

---

## Documentation

- [Setup Guide](docs/SETUP.md) - Installation and personalized onboarding
- [Dashboard](docs/DASHBOARD.md) - Live sessions, costs, permissions, logs
- [Security](docs/SECURITY.md) - Scope guard, access control, audit trails
- [Agents](docs/AGENT_REFERENCE.md) - Agent system and customization
- [Skills](docs/SLASH_COMMANDS.md) - Quick-command workflows
- [Personas](docs/PERSONAS.md) - Per-project AI identity
- [Roadmap](docs/ROADMAP.md) - What's shipped, what's next

---

## License

MIT. Full power of AI in your hands. If Kronus looks interesting, [request beta access](https://kronus.dev/beta) and give it a :star: so others can find it.

---

<p align="center">
  Built by <a href="https://github.com/par1kahl">@par1kahl</a> · <a href="https://x.com/par1kahl">Twitter</a> · <a href="https://kronus.dev">kronus.dev</a>
</p>
