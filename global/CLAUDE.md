# Par1kKronus — Global Agent System

This Mac has Par1kKronus agents installed globally. These agents are available in any directory via Claude Code.

## Available Agents (18)

| Agent | Purpose |
|-------|---------|
| planner | Task orchestration and dispatch |
| team-lead | Agent team (swarm) orchestrator |
| project-summarizer | Compress project updates |
| memory-retriever | Query past project context |
| ai-engineer | RAG, prompt engineering, model selection |
| test-generator | Auto-generate tests |
| test-runner | Execute tests, triage failures |
| code-reviewer | PR analysis, quality review |
| frontend-dev | React/Next.js/Tailwind development |
| backend-infra | APIs, databases, Docker, Terraform |
| security-auditor | SAST, dependency scanning, OWASP |
| fuzzing-agent | Fuzz testing, edge cases |
| proposal-writer | Technical proposals and SOWs |
| profile-optimizer | LinkedIn/Upwork optimization |
| seo-writer | SEO-optimized content |
| meeting-notes | Extract action items |
| ci-commenter | CI/CD analysis, PR comments |
| agent-tester | Agent validation and testing |

## How to Invoke

From any directory:
```
"Invoke ai-engineer to design a RAG system for this project"
"Invoke test-generator to create tests for src/api/users.ts"
"Invoke security-auditor to scan this codebase"
```

## Slash Commands

| Command | Description |
|---------|-------------|
| `/plan` | Break down a task into agent-assigned steps |
| `/review` | Code review pipeline |
| `/test` | Generate and run tests |
| `/audit` | Security audit pipeline |
| `/briefing` | Daily project briefing |
| `/propose` | Draft a client proposal |
| `/summarize` | Summarize recent activity |
| `/deploy-agents` | Deploy agents to a project |

## Project-Level Override

If a project has its own `.claude/agents/` directory, those agents take priority over global agents with the same name. This allows project-specific customization.

## Source

Installed from Par1kKronus: https://github.com/par1k/claude-kronus
Version: 3.0 — Opus 4.6 planning + Sonnet 4.6 coding, 1M context
