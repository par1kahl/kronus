# Par1kKronus

**A comprehensive multi-agent system for AI engineering, full-stack development, security auditing, and business automation — powered by Claude Code.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Claude Code](https://img.shields.io/badge/Claude-Code-blue)](https://claude.ai/claude-code)
[![Agents: 18](https://img.shields.io/badge/Agents-18-green)](/.claude/agents/)
[![Slash Commands: 8](https://img.shields.io/badge/Commands-8-orange)](/.claude/commands/)
[![Teams: 4](https://img.shields.io/badge/Teams-4-purple)](/.claude/teams/)

---

Par1kKronus is **18 specialized AI agents** that plug into [Claude Code](https://claude.ai/claude-code). Instead of doing everything yourself, you dispatch work to agents that are experts in their domain — RAG architecture, security auditing, test generation, client proposals, and more. The system includes slash commands, agent teams, global install scripts, and CLI automation so agents can be invoked individually, in teams, across projects, or on a schedule.

---

## How to Use It

### Prerequisites

- [Claude Code](https://claude.ai/claude-code) installed and running
- Git

### Install

```bash
git clone https://github.com/par1kahl/claude-kronus.git
cd claude-kronus
```

That's it. Claude Code auto-discovers agents, commands, and rules from the `.claude/` directory. Open Claude Code in this folder and you're ready.

### Invoke Agents Directly

Just tell Claude Code which agent to use:

```
"Invoke ai-engineer to design a RAG system for customer support"
"Invoke security-auditor to scan this codebase for vulnerabilities"
"Invoke test-generator to create tests for src/api/users.ts"
"Invoke planner to plan a payment processing feature with Stripe"
"Invoke proposal-writer to create a proposal for an AI chatbot, $45K budget, 10 weeks"
```

Each agent returns structured JSON with its findings, artifacts, and recommended next steps.

### Use Slash Commands

Type these directly in Claude Code for common workflows:

```
/plan Build a user notification system with email and push
/review
/test src/api/users.ts
/audit
/briefing
/propose AI chatbot project, $50K, 12 weeks
/summarize
/deploy-agents ~/projects/myapp
```

| Command | What it does |
|---------|-------------|
| `/plan` | Breaks down a task into agent-assigned steps with dependencies |
| `/review` | Runs code-reviewer on `git diff`; escalates to security-auditor if auth code changed |
| `/test` | test-generator creates tests, then test-runner executes and triages failures |
| `/audit` | security-auditor + fuzzing-agent pipeline with dependency scanning |
| `/briefing` | Daily briefing via memory-retriever + planner with priorities and blockers |
| `/propose` | memory-retriever gathers context, then proposal-writer drafts a full proposal |
| `/summarize` | project-summarizer compresses recent git activity into a summary |
| `/deploy-agents` | Copies agents, commands, and rules to a target project directory |

### Global Install (Use Agents Everywhere)

To make agents available in **any directory** on your Mac:

```bash
./scripts/install.sh
```

This copies all 18 agents, 8 slash commands, and 4 rule files to `~/.claude/` and sets `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` in your shell. Restart your terminal, then `cd` into any project and invoke agents there.

Preview first: `./scripts/install.sh --dry-run`
Uninstall: `./scripts/install.sh --uninstall`

### Deploy Agents to Another Project

```bash
./scripts/deploy-to-project.sh ~/projects/myapp
```

This creates `.claude/agents/`, `.claude/commands/`, and `.claude/rules/` inside the target project.

### CLI Automation

**Run an agent across multiple projects:**
```bash
./scripts/kronus-run.sh \
  --task "Security audit" \
  --agent security-auditor \
  --dirs ~/projects/app1 ~/projects/app2 \
  --parallel
```

**Launch a pre-configured agent team:**
```bash
./scripts/kronus-team.sh --team engineering --task "Build user auth" --dir ~/myapp
./scripts/kronus-team.sh --team security-review --task "Audit codebase" --dir .
./scripts/kronus-team.sh --list-teams
```

**Execute tasks from a manifest with dependency resolution:**
```bash
./scripts/kronus-batch.sh --manifest examples/manifests/tasks.yaml --parallel
```

**Check system status:**
```bash
./scripts/kronus-status.sh
./scripts/kronus-status.sh --stats
./scripts/kronus-status.sh --watch 5   # live dashboard
```

**Schedule recurring agent jobs:**
```bash
./scripts/kronus-cron.sh --install --manifest examples/manifests/cron.yaml
./scripts/kronus-cron.sh --list
```

### MCP Integration

Edit `.mcp.json` to connect external tools (GitHub, Sentry, Postgres, Playwright). Set your token:

```bash
export GITHUB_TOKEN="your-token-here"
```

See `examples/mcp-configs/` for ready-to-use server configurations.

---

## Agent Roster

### Tier 1: Orchestration

| Agent | Purpose | Tools |
|-------|---------|-------|
| **planner** | Breaks down high-level tasks and dispatches to specialized agents | Read, Write, Task, Glob, Grep |
| **team-lead** | Meta-orchestrator for agent team (swarm) mode | Read, Write, Task, Glob, Grep |

### Tier 2: Memory & Context

| Agent | Purpose | Tools |
|-------|---------|-------|
| **project-summarizer** | Compresses commits, PRs, and meetings into 2-4 sentence summaries | Read, Write, Bash, Glob, Grep |
| **memory-retriever** | Queries past project context with 5 search modes | Read, Glob, Grep |

### Tier 3: Engineering & Development

| Agent | Purpose | Tools |
|-------|---------|-------|
| **ai-engineer** | RAG architecture, prompt engineering, model selection, cost optimization | Read, Write, Glob, Grep |
| **test-generator** | Auto-generates unit/integration tests (Jest, PyTest, Foundry, Go) | Read, Write, Glob, Grep |
| **test-runner** | Executes tests, triages failures with root-cause analysis | Read, Write, **Bash**, Glob, Grep |
| **code-reviewer** | Analyzes PRs for quality, security, performance issues | Read, Write, Glob, Grep, **Bash** |
| **frontend-dev** | React/Next.js/Tailwind development | Read, Write, Glob, Grep |
| **backend-infra** | APIs, databases, Docker, Terraform, auth | Read, Write, Glob, Grep |
| **security-auditor** | SAST, dependency scanning, secret detection, OWASP Top 10 | Read, Write, **Bash**, Glob, Grep |
| **fuzzing-agent** | Fuzz testing and adversarial input generation | Read, Write, Glob, Grep |

### Tier 4: Business & Automation

| Agent | Purpose | Tools |
|-------|---------|-------|
| **proposal-writer** | Technical proposals, SOWs, RFP responses with cost estimates | Read, Write, Glob, Grep |
| **profile-optimizer** | LinkedIn/Upwork profile optimization | Read, Write, Glob, Grep |
| **seo-writer** | SEO-optimized blog posts and content | Read, Write, Glob, Grep |
| **meeting-notes** | Extracts action items and decisions from transcripts | Read, Write, Glob, Grep |
| **ci-commenter** | Analyzes CI results, posts informative PR comments | Read, Write, Glob, Grep |
| **agent-tester** | Tests agents for format compliance, security, and quality | Read, Glob, Grep, Task |

Only 3 agents have Bash access (test-runner, code-reviewer, security-auditor), each with explicit security policies.

---

## Agent Teams

Pre-configured teams for coordinated multi-agent work:

| Team | Agents | Use Case |
|------|--------|----------|
| **engineering** | planner, ai-engineer, code-reviewer, test-generator, test-runner | Feature development and code quality |
| **security-review** | security-auditor, fuzzing-agent, test-generator, code-reviewer | Security audits and vulnerability assessment |
| **full-stack** | planner, frontend-dev, backend-infra, test-generator, security-auditor | End-to-end feature implementation |
| **business** | proposal-writer, profile-optimizer, seo-writer, memory-retriever | Client proposals and marketing |

Teams support three execution strategies:
- **sequential** — agents run one after another
- **parallel** — all agents run simultaneously
- **pipeline** — shared context flows through each agent

---

## Workflow Examples

### Full-Stack Feature Build
```
1. Invoke planner to decompose "Add Stripe payment processing"
2. Planner dispatches:
   → backend-infra: Create Stripe API routes and webhook handler
   → frontend-dev: Build payment form and checkout UI
   → test-generator: Create integration tests for payment flow
   → security-auditor: Audit PCI compliance and token handling
   → code-reviewer: Review the complete implementation
```

### Security Audit Pipeline
```
1. Invoke security-auditor: dependency scan, SAST, secret detection
2. Invoke fuzzing-agent: adversarial inputs for API endpoints
3. Invoke test-generator: regression tests for found vulnerabilities
4. Invoke code-reviewer: verify remediation patches
```

### Client Proposal
```
1. Invoke memory-retriever: find relevant past proposals
2. Invoke proposal-writer: draft proposal with pricing, timeline, ROI
3. Send to client
```

See [docs/WORKFLOWS.md](./docs/WORKFLOWS.md) for 10+ complete workflow examples.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         USER TASK                            │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
         ┌─────────────────────────┐
         │   planner (Tier 1)      │  ← Orchestration
         │   Breaks down tasks     │
         └────────┬────────────────┘
                  │
        ┌─────────┼─────────┐
        │         │         │
        ▼         ▼         ▼
   ┌────────┐ ┌──────┐ ┌─────────┐
   │ Memory │ │ Eng  │ │ Business│
   │ Tier 2 │ │ Tier3│ │ Tier 4  │
   └────────┘ └──────┘ └─────────┘
        │         │         │
        │    ┌────┴────┐    │
        ▼    ▼    ▼    ▼    ▼
   [project  [ai   [test  [proposal
    summary] engi] runner] writer]
```

All agents return structured JSON. The planner orchestrates multi-agent workflows. The team-lead coordinates swarm-mode teams. The memory-retriever provides historical context.

---

## Project Structure

```
claude-kronus/
├── CLAUDE.md                    # Project context for Claude Code
├── .claude/
│   ├── CLAUDE.md               # Internal agent system reference
│   ├── settings.json           # Permissions, hooks, env vars
│   ├── agents/                 # 18 agent definitions
│   ├── commands/               # 8 slash commands
│   ├── rules/                  # 4 coding/security/testing rules
│   └── teams/                  # 4 team configurations
├── .mcp.json                   # MCP server configuration
├── scripts/
│   ├── install.sh              # Global/local installer
│   ├── kronus-run.sh           # Multi-project agent execution
│   ├── kronus-team.sh          # Team launcher
│   ├── kronus-batch.sh         # Manifest-based batch execution
│   ├── kronus-status.sh        # System status dashboard
│   ├── kronus-cron.sh          # Cron job manager
│   ├── deploy-to-project.sh   # Per-project deployer
│   ├── lib/kronus-common.sh   # Shared library
│   └── hooks/                  # Pre/post tool hooks
├── global/                     # Files for ~/.claude/ install
├── examples/                   # MCP configs, team sessions, CLI recipes, manifests
├── templates/                  # Agent and team templates
├── docs/                       # Full documentation
└── data/                       # Project summaries and results
```

---

## Documentation

| Doc | What it covers |
|-----|---------------|
| [Agent Reference](./docs/AGENT_REFERENCE.md) | Detailed docs for all 18 agents |
| [Workflows](./docs/WORKFLOWS.md) | 10+ multi-agent workflow examples |
| [Installation](./docs/INSTALLATION.md) | Local, global, per-project install |
| [Teams](./docs/TEAMS.md) | Agent team setup and strategies |
| [Slash Commands](./docs/SLASH_COMMANDS.md) | All 8 commands with usage |
| [Hooks](./docs/HOOKS.md) | Safety hooks and custom hook writing |
| [MCP Integration](./docs/MCP_INTEGRATION.md) | MCP server setup guide |
| [Contributing](./CONTRIBUTING.md) | Adding agents, commands, hooks |

---

## Adding a New Agent

1. Create `.claude/agents/your-agent.md` using the template:
   ```yaml
   ---
   name: your-agent
   description: When to invoke this agent
   tools: Read, Write, Glob, Grep
   model: sonnet
   memory: local
   maxTurns: 20
   permissionMode: default
   ---
   ```
2. Write the system prompt with 3-5 examples
3. Define structured JSON output format
4. Test in Claude Code

See `templates/agent-template.md` for the full template and [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines.

---

## Stats

- **18 Agents** across 4 tiers
- **8 Slash Commands** for quick workflows
- **4 Agent Teams** with swarm mode
- **10 Automation Scripts** for CLI and cron
- **14,500+ Lines** of agent definitions
- **65+ Examples** across all agents

---

## Security

- **Principle of Least Privilege**: Agents only have tools they need
- **Bash Access Limited**: Only 3/18 agents have Bash, with explicit security policies
- **Pre-Bash Hook**: Blocks destructive commands before execution
- **Post-Write Hook**: Lints files after every write/edit
- **No Secrets in Agents**: All agent files are safe to share publicly

---

## License

MIT License — See [LICENSE](./LICENSE) for details.

---

## Author

**Parik Ahlawat** — [GitHub](https://github.com/par1kahl)

Built with [Claude Code](https://claude.ai/claude-code) by Anthropic.
