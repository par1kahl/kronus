# Par1kKronus

**Claude Code Operating System — 10 agents + 19 skills + 9 MCP servers + swarm mode + Telegram daemon for AI engineering, full-stack development, lead generation, and business automation.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Claude Code](https://img.shields.io/badge/Claude-Code-blue)](https://claude.ai/claude-code)
[![Agents: 10](https://img.shields.io/badge/Agents-10-green)](/.claude/agents/)
[![Skills: 19](https://img.shields.io/badge/Skills-19-orange)](/.claude/skills/)
[![MCP Servers: 9](https://img.shields.io/badge/MCP_Servers-9-purple)](/.claude/mcp.json)
[![Teams: 4](https://img.shields.io/badge/Teams-4-red)](/.claude/teams/)

---

## Architecture

Par1kKronus v4.2 is a hybrid system:

- **Agents** (10) — Complex multi-turn work: architecture design, full PR reviews, security audits, proposal writing
- **Skills** (19) — Quick single-command workflows: test gen, cover letters, LinkedIn posts, standup updates
- **MCP Servers** (9) — External integrations: GitHub, Playwright, Slack, Notion, Linear, Brave Search, Context7
- **Teams** (4) — Agent swarm configurations for parallel execution
- **Telegram Daemon** — Multi-project routing, session management, collaborator mode ([separate repo](https://github.com/par1kahl/kronus-daemon))
- **Hooks** — Automated safety guards and notifications

### Telegram Control Plane

The daemon ([kronus-daemon](https://github.com/par1kahl/kronus-daemon)) turns Telegram into a full control plane for Claude Code:

- **One group per project** — each Telegram group maps to a project directory
- **Session continuity** — conversations persist via `claude -p --resume`
- **Bot commands** — `/mode`, `/new`, `/stop`, `/resume`, `/sessions`, `/status`, `/trust`
- **File uploads** — send photos/documents from phone, Claude analyzes them
- **Collaborator mode** — `/c` prefix for Claude in multi-user groups
- **Auto-commit** — changes committed and pushed after each session
- **Transcripts** — full session history saved to disk for review

The daemon lives in its own repo to prevent Claude sessions from modifying the daemon's own source code. See [Why a Separate Repo?](docs/v4.1-youtube-content.md#the-self-modification-problem-why-the-daemon-needs-its-own-repo)

### Why Agents + Skills?

| | Agent | Skill |
|--|-------|-------|
| **Complexity** | Multi-turn, multi-file reasoning | Single-pass, template-driven |
| **Context** | Own context window, isolated | Fork from main conversation |
| **Model** | Typically sonnet/opus | haiku for simple, sonnet for medium |
| **When** | Architecture, reviews, implementation | Tests, scans, content, formatting |
| **Cost** | Higher (more turns) | Lower (single pass) |

## Quick Start

```bash
# Clone
git clone https://github.com/par1k/claude-kronus.git
cd claude-kronus

# Install globally (agents + skills available everywhere)
./scripts/install.sh

# Or install to a specific project
./scripts/install.sh --local
```

### Post-Install

Set environment variables for MCP servers:
```bash
export GITHUB_TOKEN="your-github-token"
export BRAVE_API_KEY="your-brave-api-key"
export NOTION_TOKEN="your-notion-token"
```

## Usage

### Skills (quick workflows)
```
/upwork-proposal [paste job posting]    # Generate cover letter
/lead-qualify [paste lead info]         # Score a lead
/linkedin-post [topic]                  # Write LinkedIn post
/test src/auth/login.ts                 # Generate + run tests
/audit                                  # Full security audit
/daily-briefing                         # Morning status update
/standup-update                         # Generate standup
```

### Agents (complex work)
```
"Invoke ai-engineer to design a RAG system for this project"
"Use code-reviewer to review PR #42"
"Invoke proposal-writer to draft an SOW for this client"
```

### Teams (parallel swarms)
```
"Launch engineering team to build this feature"
"Run security team audit on this codebase"
"Spin up business team for lead pipeline"
```

## Agents (10)

| Agent | Model | Domain | Key Capability |
|-------|-------|--------|----------------|
| `planner` | opus | Orchestration | Task decomposition, parallel dispatch |
| `team-lead` | opus | Orchestration | Swarm coordination, fan-out/fan-in |
| `ai-engineer` | sonnet | Engineering | RAG, prompts, model selection |
| `frontend-dev` | sonnet | Engineering | React/Next.js/Tailwind |
| `backend-infra` | sonnet | Engineering | APIs, databases, Docker, Terraform |
| `code-reviewer` | sonnet | Engineering | PR analysis, quality/security |
| `security-auditor` | sonnet | Security | SAST, OWASP, dependency scanning |
| `fuzzing-agent` | sonnet | Security | Edge case generation |
| `proposal-writer` | sonnet | Business | Proposals, SOWs, RFP responses |
| `memory-retriever` | sonnet | Context | Query past project summaries |

## Skills (19)

### Development
| Skill | Model | Purpose |
|-------|-------|---------|
| `/test-gen` | sonnet | Generate tests (Jest, PyTest, Go, Foundry) |
| `/test-run` | sonnet | Execute tests, triage failures |
| `/ci-comment` | haiku | PR comment from CI output |
| `/quick-review` | sonnet | Lightweight file review |

### Lead Generation & Business
| Skill | Model | Purpose |
|-------|-------|---------|
| `/upwork-proposal` | sonnet | Tailored Upwork cover letter |
| `/lead-qualify` | haiku | Score lead on budget/fit/timeline |
| `/cold-outreach` | sonnet | Personalized outreach email/DM |
| `/invoice-gen` | haiku | Professional invoice generation |

### Content & Brand
| Skill | Model | Purpose |
|-------|-------|---------|
| `/seo-article` | sonnet | SEO-optimized blog post |
| `/profile-optimize` | sonnet | LinkedIn/Upwork/GitHub profile |
| `/linkedin-post` | sonnet | Thought leadership post |
| `/case-study` | sonnet | Client case study |
| `/github-readme` | sonnet | Project README |

### Productivity
| Skill | Model | Purpose |
|-------|-------|---------|
| `/meeting-notes` | haiku | Action items from transcript |
| `/daily-briefing` | sonnet | Morning briefing with git activity |
| `/project-summary` | haiku | Compress recent activity |
| `/standup-update` | haiku | Standup from commits |

### Security
| Skill | Model | Purpose |
|-------|-------|---------|
| `/dep-check` | haiku | Dependency vulnerability scan |
| `/secret-scan` | haiku | Hardcoded secret detection |

## MCP Servers (9)

| Server | Package | Purpose |
|--------|---------|---------|
| GitHub | `@modelcontextprotocol/server-github` | PRs, issues, repos |
| Playwright | `@playwright/mcp` | Browser automation |
| Brave Search | `@brave/brave-search-mcp-server` | Web search |
| Context7 | `@upstash/context7-mcp` | Library docs |
| Filesystem | `@modelcontextprotocol/server-filesystem` | Second brain |
| Memory | `@modelcontextprotocol/server-memory` | Knowledge graph |
| Notion | `@notionhq/notion-mcp-server` | Project docs |
| Slack | Remote: `mcp.slack.com` | Team comms |
| Linear | Remote: `mcp.linear.app` | Issue tracking |

## Teams (Swarm Mode)

| Team | Members | Strategy | Use Case |
|------|---------|----------|----------|
| `engineering` | planner, ai-engineer, code-reviewer, frontend-dev, backend-infra + test skills | pipeline | Feature development |
| `security` | security-auditor, fuzzing-agent, code-reviewer + scan skills | fan-out/fan-in | Security audits |
| `full-stack` | planner, frontend-dev, backend-infra, security-auditor + test skills | pipeline | End-to-end builds |
| `business` | proposal-writer, memory-retriever + lead/content skills | fan-out/fan-in | Lead pipeline |

## Execution Patterns

### Parallel Scan (Security Team)
```
security-auditor ─┐
fuzzing-agent ─────┤  parallel
dep-check ─────────┤
secret-scan ───────┘
        ↓
code-reviewer (review all findings)
```

### Pipeline (Engineering Team)
```
planner → ai-engineer → [frontend-dev + backend-infra] → [test-gen + test-run] → code-reviewer
                              (parallel)                    (parallel)
```

### Content Blitz (Business Team)
```
memory-retriever (context)
        ↓
seo-article ────┐
linkedin-post ──┤  parallel
case-study ─────┘
        ↓
profile-optimize (update with new content)
```

## File Structure

```
.claude/
├── agents/           # 10 agent definitions
├── skills/           # 19 skill definitions (SKILL.md)
├── rules/            # 7 rule files
├── teams/            # 4 team configurations
├── mcp.json          # MCP server config
├── settings.json     # Hooks, permissions, env
└── CLAUDE.md         # Internal architecture reference

scripts/
├── install.sh        # Global/local installer
├── deploy-to-project.sh
├── hooks/            # Pre-bash, post-lint, etc.
└── lib/              # Shared library

global/
└── CLAUDE.md         # Global install reference
```

## Telegram Channel (Optional)

Manage work from your phone:

```bash
# Install plugin
/plugin install telegram@claude-plugins-official

# Configure
/telegram:configure <BOT_TOKEN>

# Start with channel
claude --channels plugin:telegram@claude-plugins-official
```

## Version History

- **v4.0** — Hybrid agents + skills, 9 MCP servers, swarm mode, Telegram channels, second brain
- **v3.0** — 18 subagents, Opus 4.6 + Sonnet 4.6, 1M context
- **v2.0** — Slash commands, agent teams, global install
- **v1.0** — Initial release, 17 agents

## License

MIT
