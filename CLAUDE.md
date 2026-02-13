# Par1kKronus - Claude Code Agent System

## Overview

Par1kKronus is an 18-agent multi-tier system for AI engineering, full-stack development, security auditing, and business automation. Agents are in `.claude/agents/` and auto-discovered by Claude Code.

## Agent Roster

| Agent | Tier | Role |
|-------|------|------|
| planner | 1 | Task orchestration and dispatch |
| team-lead | 1 | Agent team (swarm) orchestrator |
| project-summarizer | 2 | Compress project updates into summaries |
| memory-retriever | 2 | Query past project context |
| ai-engineer | 3 | RAG, prompt engineering, model selection |
| test-generator | 3 | Auto-generate unit/integration tests |
| test-runner | 3 | Execute tests, triage failures |
| code-reviewer | 3 | PR analysis, quality/security review |
| frontend-dev | 3 | React/Next.js/Tailwind development |
| backend-infra | 3 | APIs, databases, Docker, Terraform |
| security-auditor | 3 | SAST, dependency scanning, OWASP |
| fuzzing-agent | 3 | Fuzz testing and edge case generation |
| proposal-writer | 4 | Technical proposals and SOWs |
| profile-optimizer | 4 | LinkedIn/Upwork profile optimization |
| seo-writer | 4 | SEO-optimized content creation |
| meeting-notes | 4 | Extract action items from transcripts |
| ci-commenter | 4 | CI/CD result analysis and PR comments |
| agent-tester | 4 | Agent validation and testing |

## Slash Commands

| Command | Description |
|---------|-------------|
| `/plan` | Break down a task into agent-assigned steps |
| `/review` | Run code review on recent changes |
| `/test` | Generate and run tests |
| `/audit` | Security audit pipeline |
| `/briefing` | Daily project briefing |
| `/propose` | Draft a client proposal |
| `/summarize` | Summarize recent git activity |
| `/deploy-agents` | Copy agents to target directory |

## Coding Standards

- TypeScript/Python with strict typing
- All agents return structured JSON output
- 80%+ test coverage target
- Never hardcode secrets; use environment variables
- See `.claude/rules/` for detailed rules

## Key Paths

- Agents: `.claude/agents/`
- Commands: `.claude/commands/`
- Rules: `.claude/rules/`
- Teams: `.claude/teams/`
- Scripts: `scripts/`
- Docs: `docs/`
