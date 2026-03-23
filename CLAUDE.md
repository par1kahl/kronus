# Par1kKronus v4.1 — Claude Code Operating System

## Overview

Par1kKronus is a hybrid agent + skill system for AI engineering, full-stack development, security auditing, lead generation, and business automation. It runs globally on macOS via Claude Code.

**Architecture:** 10 agents (complex multi-turn) + 19 skills (quick workflows) + 9 MCP servers + 4 teams + hooks + Telegram daemon.

## Telegram Daemon (v4.1)

Node.js/Bun daemon that turns Telegram into a full control plane:

- **Multi-project routing:** Telegram groups mapped to project directories via `projects.json`
- **Headless sessions:** `claude -p --output-format stream-json --resume` for structured I/O
- **Interactive prompts:** AskUserQuestion MCQs forwarded as Telegram inline keyboard buttons
- **Per-project permissions:** Each project defines its own `allowedTools` and `permissionMode`
- **CLI management:** `kronus-daemon.sh start|stop|status|restart|logs`
- **Project init:** `kronus-init.sh --group <id> --name <name>`

### Key Paths
- Daemon repo: `~/.claude/daemon/` (separate repo: github.com/par1kahl/kronus-daemon)
- Daemon CLI: `~/.claude/daemon/scripts/kronus-daemon.sh`
- Projects config: `~/.claude/channels/telegram/projects.json`
- Daemon PID: `~/.claude/channels/telegram/daemon.pid`
- Daemon logs: `~/.claude/channels/telegram/logs/daemon.log`
- Transcripts: `~/.claude/channels/telegram/transcripts/<groupId>/`

**Note:** Daemon code is in a separate repo to prevent Telegram Claude sessions from modifying the daemon's own source code.

## Agents (10 — complex multi-turn work)

| Agent | Tier | Model | Domain |
|-------|------|-------|--------|
| planner | 1 | opus | Task orchestration, dispatch, parallel planning |
| team-lead | 1 | opus | Agent swarm coordination |
| ai-engineer | 3 | sonnet | RAG, prompt engineering, model selection |
| frontend-dev | 3 | sonnet | React/Next.js/Tailwind |
| backend-infra | 3 | sonnet | APIs, databases, Docker, Terraform |
| code-reviewer | 3 | sonnet | PR analysis, quality/security review |
| security-auditor | 3 | sonnet | SAST, dependency scanning, OWASP |
| fuzzing-agent | 3 | sonnet | Fuzz testing, edge case generation |
| proposal-writer | 4 | sonnet | Proposals, SOWs, RFP responses |
| memory-retriever | 2 | sonnet | Query past project context |

## Skills (19 — quick workflows)

| Skill | Model | Domain | Trigger |
|-------|-------|--------|---------|
| /test-gen | sonnet | Dev | "write tests for" |
| /test-run | sonnet | Dev | "run tests" |
| /ci-comment | haiku | Dev | CI output pasted |
| /quick-review | sonnet | Dev | "review this file" |
| /upwork-proposal | sonnet | Business | "cover letter", job posting |
| /lead-qualify | haiku | Business | "qualify this lead" |
| /cold-outreach | sonnet | Business | "outreach email" |
| /invoice-gen | haiku | Business | "generate invoice" |
| /seo-article | sonnet | Content | "write article" |
| /profile-optimize | sonnet | Content | "optimize my profile" |
| /linkedin-post | sonnet | Content | "LinkedIn post" |
| /case-study | sonnet | Content | "case study" |
| /github-readme | sonnet | Content | "write readme" |
| /meeting-notes | haiku | Productivity | transcript pasted |
| /daily-briefing | sonnet | Productivity | "briefing" |
| /project-summary | haiku | Productivity | "summarize" |
| /standup-update | haiku | Productivity | "standup" |
| /dep-check | haiku | Security | "check dependencies" |
| /secret-scan | haiku | Security | "scan for secrets" |

## Composite Skills (replace old commands)

| Skill | Chains | Purpose |
|-------|--------|---------|
| /plan | planner agent | Task breakdown with agent/skill assignments |
| /review | code-reviewer + security-auditor | Code review pipeline |
| /test | test-gen → test-run | Generate + execute tests |
| /audit | security-auditor + dep-check + secret-scan | Security audit pipeline |

## MCP Servers (9)

| Server | Type | Purpose |
|--------|------|---------|
| GitHub | stdio | PRs, issues, repo search |
| Playwright | stdio | Browser automation, scraping |
| Brave Search | stdio | Web search for research |
| Context7 | stdio | Up-to-date library docs |
| Filesystem | stdio | Second brain access |
| Memory | stdio | Persistent knowledge graph |
| Notion | stdio | Knowledge base, project docs |
| Slack | http | Client communication |
| Linear | http | Issue tracking |

## Teams (4 — agent swarm configs)

| Team | Members | Strategy |
|------|---------|----------|
| engineering | planner, ai-engineer, code-reviewer, frontend-dev, backend-infra + test skills | pipeline |
| security | security-auditor, fuzzing-agent, code-reviewer + scan skills | fan-out/fan-in |
| full-stack | planner, frontend-dev, backend-infra, security-auditor + test skills | pipeline |
| business | proposal-writer, memory-retriever + lead/content skills | fan-out/fan-in |

## Routing Rules

- **Simple extraction/formatting** → Skill (haiku)
- **Implementation/analysis** → Skill (sonnet) or Agent (sonnet)
- **Multi-file exploration/architecture** → Agent (sonnet)
- **Orchestration/planning** → Agent (opus)
- **External system interaction** → MCP server
- **Multiple independent tasks** → Parallel execution
- **Large cross-cutting work** → Team swarm

## Key Paths

- Agents: `.claude/agents/`
- Skills: `.claude/skills/`
- Rules: `.claude/rules/`
- Teams: `.claude/teams/`
- MCP: `.claude/mcp.json`
- Settings: `.claude/settings.json`
- Scripts: `scripts/`
- Daemon: `daemon/`
- Docs: `docs/`
