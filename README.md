# Par1kKronus

**18 production-ready Claude Code subagents for AI engineering, full-stack development, security auditing, and business automation — with slash commands, agent teams (swarm mode), global install, and CLI automation.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Claude Code](https://img.shields.io/badge/Claude-Code-blue)](https://claude.ai/claude-code)
[![Agents: 18](https://img.shields.io/badge/Agents-18-green)](/.claude/agents/)
[![Slash Commands: 8](https://img.shields.io/badge/Commands-8-orange)](/.claude/commands/)
[![Teams: 4](https://img.shields.io/badge/Teams-4-purple)](/.claude/teams/)

---

## How Claude Code Subagents Work

Claude Code has a built-in subagent system. When you place markdown files with YAML frontmatter in `.claude/agents/`, Claude Code automatically discovers them and can invoke them as specialized workers. Each subagent runs in its own context window with its own system prompt, tools, and model — isolated from the main conversation.

**What makes subagents different from just prompting Claude:**
- Each agent has a **dedicated system prompt** (500-2000 lines) defining its expertise, constraints, output format, and examples
- Agents have **scoped tool permissions** — most only get Read/Write/Glob/Grep; only 3 get Bash access, with explicit security policies
- Agents run in **isolated context** — they don't see the full conversation, just the task they're given
- Agents can **invoke other agents** via the Task tool, enabling multi-agent workflows
- Agents have **memory modes** (project, local, user) that persist context across invocations
- Agents return **structured JSON** that other agents or scripts can consume

**The subagent file format:**
```yaml
---
name: agent-name                    # kebab-case identifier
description: When to invoke this    # Claude uses this to decide routing
tools: Read, Write, Glob, Grep     # what the agent can do
model: sonnet                       # sonnet, opus, or haiku
memory: local                       # project, local, user, or none
maxTurns: 20                        # max agentic turns before stopping
permissionMode: default             # default, permissive, or strict
---

System prompt goes here...
```

Claude Code reads the `description` field to decide when to invoke an agent. The more specific your description, the better Claude routes tasks. The system prompt below the frontmatter defines everything the agent knows and does.

### Using Subagents Effectively

**Direct invocation** — tell Claude Code exactly which agent to use:
```
"Invoke ai-engineer to design a RAG system for customer support"
"Invoke security-auditor to scan this codebase for vulnerabilities"
"Invoke test-generator to create tests for src/api/users.ts"
```

**Let the planner orchestrate** — for complex tasks, the planner decomposes and dispatches:
```
"Invoke planner to build a payment processing feature with Stripe"
```
The planner breaks this into subtasks and assigns them to backend-infra, frontend-dev, test-generator, security-auditor, and code-reviewer — in dependency order.

**Chain agents manually** — pipe one agent's output into the next:
```
1. "Invoke test-generator to create tests for the auth module"
2. "Invoke test-runner to execute the tests that were just generated"
3. "Invoke code-reviewer to review the test results and suggest improvements"
```

**Tips for effective invocation:**
- Be specific about what you want: "Invoke ai-engineer to design a RAG system for 10K documents with < 2s latency and $500/month budget" beats "Invoke ai-engineer to help with AI"
- Reference files directly: "Invoke test-generator to create tests for `src/api/users/route.ts`"
- Include constraints: "Invoke proposal-writer to create a proposal, budget $45K, timeline 10 weeks"
- The agent's `description` field determines routing — you can also just describe the task and Claude will pick the right agent

---

## Agent Teams & Swarm Mode

Claude Code supports an experimental "agent teams" feature where multiple agents collaborate on a task simultaneously, sharing context through a task list and mailbox. Par1kKronus ships with a **team-lead** agent and 4 pre-configured teams.

### Setup

**Step 1: Enable agent teams**

This is already configured in `.claude/settings.json`:
```json
{
  "env": {
    "CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS": "1"
  }
}
```

If you installed globally, the install script also adds this to your shell RC:
```bash
export CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1
```

**Step 2: Use teams**

There are three ways to use agent teams:

#### Option A: Use the team-lead agent in Claude Code

The team-lead is a meta-orchestrator that knows all 18 agents and can assemble any team:

```
"Invoke team-lead to coordinate the engineering team for building a user authentication system"
"Invoke team-lead to run the security-review team on this codebase"
"Invoke team-lead to assemble a custom team of backend-infra and test-generator to build and test an API"
```

The team-lead will:
1. Select the right agents for the task
2. Create a shared task list with dependencies
3. Choose an execution strategy (sequential, parallel, or pipeline)
4. Assign tasks to each agent with clear acceptance criteria
5. Merge outputs into a unified report

#### Option B: Use the kronus-team.sh script

Run teams from the command line:

```bash
# Use a pre-configured team
./scripts/kronus-team.sh --team engineering --task "Build user auth" --dir ~/myapp

# Choose execution strategy
./scripts/kronus-team.sh --team security-review --task "Audit codebase" --strategy pipeline --dir .

# Create an ad-hoc team
./scripts/kronus-team.sh --agents security-auditor,test-runner,code-reviewer --task "Quick security check"

# List available teams
./scripts/kronus-team.sh --list-teams
```

#### Option C: Use slash commands that chain agents

Several slash commands already orchestrate multi-agent workflows:
```
/audit         → security-auditor + fuzzing-agent
/test          → test-generator + test-runner
/review        → code-reviewer + security-auditor (if auth code changed)
/briefing      → memory-retriever + planner
/propose       → memory-retriever + proposal-writer
```

### Pre-Configured Teams

| Team | Agents | Best For |
|------|--------|----------|
| **engineering** | planner, ai-engineer, code-reviewer, test-generator, test-runner | Feature development, architecture decisions, code quality |
| **security-review** | security-auditor, fuzzing-agent, test-generator, code-reviewer | Vulnerability assessment, security audits, penetration testing |
| **full-stack** | planner, frontend-dev, backend-infra, test-generator, security-auditor | End-to-end feature builds (API + UI + tests + security) |
| **business** | proposal-writer, profile-optimizer, seo-writer, memory-retriever | Client proposals, marketing content, profile optimization |

### Execution Strategies

| Strategy | How it works | When to use |
|----------|-------------|-------------|
| **sequential** | Agent 1 finishes → Agent 2 starts → Agent 3 starts | When each agent needs the previous agent's output |
| **parallel** | All agents run simultaneously | When tasks are independent |
| **pipeline** | Shared context file flows through agents in order | When agents build on each other's work incrementally |

### Custom Teams

Create your own team by adding a YAML file to `.claude/teams/`:

```yaml
name: my-team
description: What this team does
agents:
  - agent-name-1
  - agent-name-2
  - agent-name-3
lead: agent-name-1
strategy: sequential
use_cases:
  - "When to use this team"
```

---

## Install

### Local (Just Clone and Use)

```bash
git clone https://github.com/par1kahl/claude-kronus.git
cd claude-kronus
```

Open Claude Code in this directory. Agents, commands, and rules are auto-discovered from `.claude/`.

### Global (Agents Available Everywhere)

```bash
./scripts/install.sh
```

This copies all 18 agents, 8 commands, and 4 rules to `~/.claude/` and enables agent teams in your shell. Restart your terminal, then agents work in any directory.

```bash
./scripts/install.sh --dry-run     # preview without changes
./scripts/install.sh --uninstall   # remove global install
```

### Deploy to Another Project

```bash
./scripts/deploy-to-project.sh ~/projects/myapp
```

Copies agents, commands, rules, and CLAUDE.md into the target project's `.claude/` directory.

---

## Slash Commands

Type these in Claude Code:

| Command | What it does |
|---------|-------------|
| `/plan` | Breaks down a task into agent-assigned steps with dependencies |
| `/review` | Runs code-reviewer on `git diff`; escalates to security-auditor if auth code changed |
| `/test` | test-generator creates tests → test-runner executes and triages failures |
| `/audit` | security-auditor + fuzzing-agent pipeline with dependency scanning |
| `/briefing` | Daily briefing via memory-retriever + planner |
| `/propose` | memory-retriever gathers context → proposal-writer drafts proposal |
| `/summarize` | project-summarizer compresses recent git activity |
| `/deploy-agents` | Copies agents to target directory via shell script |

```
/plan Build a user notification system with email and push
/review
/test src/api/users.ts
/audit
/propose AI chatbot project, $50K, 12 weeks
```

---

## CLI Automation

### Run an agent across multiple projects
```bash
./scripts/kronus-run.sh \
  --task "Security audit" \
  --agent security-auditor \
  --dirs ~/projects/app1 ~/projects/app2 \
  --parallel --jobs 4
```

### Batch tasks from a manifest
```bash
./scripts/kronus-batch.sh --manifest examples/manifests/tasks.yaml --parallel
```

The manifest defines tasks with agents, directories, and dependency chains. The script resolves dependencies via topological sort and checkpoints progress for resume.

### System status
```bash
./scripts/kronus-status.sh           # current status
./scripts/kronus-status.sh --stats   # agent roster and usage stats
./scripts/kronus-status.sh --watch 5 # live dashboard, refresh every 5s
```

### Scheduled cron jobs
```bash
./scripts/kronus-cron.sh --install --manifest examples/manifests/cron.yaml
./scripts/kronus-cron.sh --list
./scripts/kronus-cron.sh --uninstall
```

Example cron manifest runs daily summaries, weekly security scans, nightly tests, and Friday briefings.

### MCP Integration

Edit `.mcp.json` to connect external tools. Example configs in `examples/mcp-configs/`:

```bash
export GITHUB_TOKEN="your-token"
# Now agents can access GitHub PRs, issues, etc. via MCP
```

Available configs: GitHub, Sentry, PostgreSQL, Playwright.

---

## Agent Roster

### Tier 1: Orchestration

| Agent | Purpose |
|-------|---------|
| **planner** | Breaks down tasks, assigns to agents, manages dependencies |
| **team-lead** | Coordinates agent teams in swarm mode |

### Tier 2: Memory & Context

| Agent | Purpose |
|-------|---------|
| **project-summarizer** | Compresses commits, PRs, meetings into summaries |
| **memory-retriever** | Queries past project context (5 search modes) |

### Tier 3: Engineering

| Agent | Purpose |
|-------|---------|
| **ai-engineer** | RAG architecture, prompt engineering, model selection |
| **test-generator** | Auto-generates tests (Jest, PyTest, Foundry, Go) |
| **test-runner** | Executes tests, triages failures (Bash enabled) |
| **code-reviewer** | PR analysis for quality/security/performance (Bash enabled) |
| **frontend-dev** | React/Next.js/Tailwind development |
| **backend-infra** | APIs, databases, Docker, Terraform, auth |
| **security-auditor** | SAST, dependency scanning, OWASP Top 10 (Bash enabled) |
| **fuzzing-agent** | Fuzz testing and adversarial input generation |

### Tier 4: Business & Automation

| Agent | Purpose |
|-------|---------|
| **proposal-writer** | Technical proposals, SOWs, RFP responses |
| **profile-optimizer** | LinkedIn/Upwork profile optimization |
| **seo-writer** | SEO-optimized content and blog posts |
| **meeting-notes** | Extracts action items from transcripts |
| **ci-commenter** | CI/CD result analysis, PR comments |
| **agent-tester** | Agent validation, format compliance, testing |

Only 3/18 agents have Bash access, each with documented security policies restricting them to read-only operations (test commands, git log, npm audit).

---

## Workflow Examples

### Full-Stack Feature Build
```
planner → backend-infra → frontend-dev → test-generator → test-runner → security-auditor → code-reviewer
```

### Security Audit Pipeline
```
security-auditor → fuzzing-agent → test-generator (regression tests) → code-reviewer (verify fixes)
```

### Client Proposal
```
memory-retriever (past context) → proposal-writer (draft) → review and send
```

### Daily Workflow
```
/briefing → work on priorities → /test → /review → /summarize
```

See [docs/WORKFLOWS.md](./docs/WORKFLOWS.md) for 10+ detailed workflow examples.

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                     USER TASK                        │
└────────────────────┬────────────────────────────────┘
                     │
          ┌──────────┴──────────┐
          │                     │
          ▼                     ▼
   ┌─────────────┐     ┌──────────────┐
   │   planner   │     │  team-lead   │
   │  (single)   │     │   (swarm)    │
   └──────┬──────┘     └──────┬───────┘
          │                    │
    ┌─────┼─────┐      ┌──────┼──────┐
    ▼     ▼     ▼      ▼      ▼      ▼
 Memory  Eng  Biz   [team of agents working
 Tier 2  T3   T4    together with shared
                     task list & mailbox]
```

- **Single-agent mode**: planner decomposes → dispatches to agents one at a time
- **Swarm mode**: team-lead coordinates multiple agents working simultaneously
- **All agents**: return structured JSON, can be chained, support memory persistence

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

| Doc | Covers |
|-----|--------|
| [Agent Reference](./docs/AGENT_REFERENCE.md) | All 18 agents with invocation examples |
| [Workflows](./docs/WORKFLOWS.md) | 10+ multi-agent workflow patterns |
| [Installation](./docs/INSTALLATION.md) | Local, global, per-project install |
| [Teams](./docs/TEAMS.md) | Agent team setup, strategies, custom teams |
| [Slash Commands](./docs/SLASH_COMMANDS.md) | All 8 commands with usage |
| [Hooks](./docs/HOOKS.md) | Safety hooks, custom hook writing |
| [MCP Integration](./docs/MCP_INTEGRATION.md) | MCP server setup |
| [Contributing](./CONTRIBUTING.md) | Adding agents, commands, hooks |

---

## Security

- **Least Privilege**: Agents only get the tools they need
- **Bash Restricted**: 3/18 agents have Bash — limited to read-only operations
- **Pre-Bash Hook**: Blocks `rm -rf`, `sudo`, `git push --force`, `DROP TABLE`, etc.
- **Post-Write Hook**: Lints files after every Write/Edit
- **No Secrets**: Agent files contain no credentials and are safe to share

---

## License

MIT — See [LICENSE](./LICENSE).

---

**Parik Ahlawat** — [GitHub](https://github.com/par1kahl)

Built with [Claude Code](https://claude.ai/claude-code).
