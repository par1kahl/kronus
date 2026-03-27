# Kronus

**Your personal AI operating system — Claude Code with memory, personas, Telegram control plane, and a web dashboard.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Claude Code](https://img.shields.io/badge/Claude-Code-blue)](https://claude.ai/claude-code)
[![Version: 5.0](https://img.shields.io/badge/Version-5.0-green)]()

---

## What is Kronus?

Kronus turns Claude Code into a full AI operating system:

- **Telegram as control plane** — each Telegram group maps to a project. Chat with Claude from your phone
- **Per-project personas** — different personalities per project (professional Dobby, sassy Chotu, etc.)
- **Cross-session memory** — remembers decisions, todos, and context across all sessions
- **Personal assistant DM** — your private Jarvis with morning briefings and cross-project awareness
- **Web dashboard** — monitor sessions, manage personas, track costs, approve security requests
- **Scope guard** — file access outside project directories requires your approval
- **18 agents + 26 skills** — code review, test generation, proposals, content, security audits
- **Open source** — clone it, set up your own bot, run your own Kronus

## Quick Start

```bash
git clone https://github.com/par1k/claude-kronus.git
cd claude-kronus
./scripts/install.sh
```

The installer will:
1. Check dependencies (git, bun, claude)
2. Ask you to name your Kronus
3. Ask for a Telegram bot token (optional — get one from [@BotFather](https://t.me/BotFather))
4. Install agents, skills, rules to `~/.claude/`
5. Set up the daemon and build the dashboard
6. Print next steps

### Docker

```bash
cp config/.env.example .env     # Add your bot token
docker-compose up -d            # Dashboard at http://localhost:8420
```

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Telegram Groups                       │
│  [Project A]  [Project B]  [Chotu]  [Personal DM]      │
└───────┬──────────┬──────────┬──────────┬────────────────┘
        │          │          │          │
┌───────▼──────────▼──────────▼──────────▼────────────────┐
│                   Kronus Daemon                          │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────┐  │
│  │ Router   │ │ Sessions │ │ Scope    │ │ Memory    │  │
│  │          │ │ Manager  │ │ Guard    │ │ System    │  │
│  └──────────┘ └──────────┘ └──────────┘ └───────────┘  │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────┐  │
│  │ Personas │ │ Briefing │ │ Journal  │ │ Usage     │  │
│  │          │ │ Scheduler│ │          │ │ Tracker   │  │
│  └──────────┘ └──────────┘ └──────────┘ └───────────┘  │
└───────┬─────────────────────────────────────────────────┘
        │
┌───────▼─────────────────────────────────────────────────┐
│              Claude Code Sessions                        │
│  claude -p --input-format stream-json --resume <id>     │
│  One persistent process per project                      │
└─────────────────────────────────────────────────────────┘
```

## Features

### Telegram Control Plane
- One group per project — `/setup /path/to/project`
- Persistent sessions — conversations survive daemon restarts
- Collaborator mode — multiple people in a group, `/c` prefix for Claude
- Photo/document uploads from phone
- Interactive approval buttons (permissions, scope guard)
- Inline delivery of generated images and files

### Per-Project Personas
- `/persona set Dobby` — interactive setup (style, language, responsibilities)
- Different personality per group (professional, casual, sassy)
- Auto-detected from existing `CLAUDE.md` files
- Privacy isolation — personas don't leak between groups

### Cross-Session Memory
- Decisions, todos, people context extracted from every session
- Injected into system prompts for continuity
- Searchable: `/memory search <query>` in personal DM

### Personal Assistant (DM)
- DM the bot — it's your private Kronus
- `/briefing` — morning summary across all projects
- `/projects` — status of all projects
- `/todos` — pending items across all sessions
- `/journal` — browse auto-saved conversation history
- `/approve` — pending scope guard approvals

### Web Dashboard (localhost:8420)
| Page | What |
|------|------|
| Overview | Status, sessions, today's cost, pending approvals |
| Sessions | Session table, live viewer (SSE real-time feed) |
| Projects | Config editor (mode, tools) |
| Personas | Create/edit/preview personas per project |
| Security | Approve/deny scope requests, history, allowlists |
| Costs | Per-project token usage, daily chart |
| Logs | Filtered daemon logs |

### Scope Guard
- Files outside project directory require admin approval
- Approval via Telegram DM or dashboard
- Per-project allowlists for trusted paths
- Only active in daemon mode — terminal sessions unaffected

### Agents (18)

| Agent | Domain | What it does |
|-------|--------|-------------|
| `planner` | Orchestration | Task decomposition, parallel dispatch |
| `team-lead` | Orchestration | Agent swarm coordination |
| `ai-engineer` | Engineering | RAG, prompts, model selection |
| `frontend-dev` | Engineering | React/Next.js/Tailwind |
| `backend-infra` | Engineering | APIs, databases, Docker |
| `code-reviewer` | Engineering | PR analysis, quality review |
| `security-auditor` | Security | SAST, OWASP, dependency scanning |
| `fuzzing-agent` | Security | Edge case generation |
| `proposal-writer` | Business | Proposals, SOWs |
| `memory-retriever` | Context | Query past project summaries |
| + 8 more | Various | Test generation, CI comments, SEO, profiles |

### Skills (26)

Quick workflows invoked naturally: "write tests for auth.ts", "generate a standup", "review this file".

**Dev:** test-gen, test-run, ci-comment, quick-review
**Business:** upwork-proposal, lead-qualify, cold-outreach, invoice-gen
**Content:** seo-article, linkedin-post, case-study, github-readme, profile-optimize
**Productivity:** daily-briefing, standup-update, project-summary, meeting-notes
**Security:** dep-check, secret-scan, audit

## Telegram Commands

### In Groups
| Command | What |
|---------|------|
| `/setup <path>` | Connect group to project |
| `/c <message>` | Talk to Claude (collab mode) |
| `/persona set <name>` | Set project personality |
| `/mode plan\|accept` | Switch permission mode |
| `/new` | Fresh session |
| `/sessions` | List sessions |
| `/status` | Session info |
| `/menu` | Button menu |

### In DM (Admin)
| Command | What |
|---------|------|
| `/projects` | All projects with status |
| `/briefing` | Morning briefing |
| `/todos` | Pending items |
| `/journal` | Browse conversation history |
| `/approve` | Scope approvals |
| `/help` | Full command list |

## Configuration

| File | Purpose |
|------|---------|
| `~/.claude/channels/telegram/.env` | Bot token |
| `~/.claude/channels/telegram/projects.json` | Group → project mappings |
| `~/.claude/channels/telegram/access.json` | Who can message the bot |
| `~/.claude/settings.json` | Hooks, permissions |
| `<project>/.claude/rules/persona.md` | Per-project persona |
| `<project>/.claude/scope-allowlist.json` | Allowed paths |

## Documentation

- [Setup Guide](docs/SETUP.md) — Detailed installation and configuration
- [Personas](docs/PERSONAS.md) — Creating and customizing personas
- [Security](docs/SECURITY.md) — Scope guard, access control, permissions
- [Dashboard](docs/DASHBOARD.md) — Dashboard features and API reference
- [Agents](docs/AGENT_REFERENCE.md) — All 18 agents with usage examples
- [Skills](docs/SLASH_COMMANDS.md) — All 26 skills with triggers
- [Roadmap](docs/ROADMAP.md) — What's done, what's next

## License

MIT
