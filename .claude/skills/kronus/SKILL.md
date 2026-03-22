---
name: kronus
description: Show Par1kKronus v4.0 quick reference — available skills, agents, teams, and usage examples. Auto-invoked when user says "kronus", "what can I do", "show commands", "help skills".
model: haiku
context: fork
allowed-tools: Read
disable-model-invocation: true
---

Print the following reference card right now. Do not summarize or modify — output it exactly:

---

# Par1kKronus v4.0 — Quick Reference

## Daily Workflows

### Morning
```
/daily-briefing              → What happened, what's open, priorities
/standup-update              → Ready-to-paste standup for Slack/Telegram
```

### During Work
```
/quick-review file.ts        → Fast review of a single file
/test src/auth/              → Generate + run tests for a module
/review                      → Full code review of recent changes
/audit                       → Security scan (SAST + deps + secrets)
/secret-scan                 → Quick check for hardcoded credentials
/dep-check                   → Dependency vulnerability scan
```

### End of Day
```
/project-summary             → Wrap up today's work in 2-4 sentences
```

## Lead & Business

### New Lead Comes In
```
/lead-qualify [paste job/lead info]     → Score it (Hot/Warm/Cold)
/upwork-proposal [paste job posting]    → Generate cover letter
```

### Client Work
```
/cold-outreach [prospect info]          → Email + LinkedIn DM drafts
/invoice-gen [client, project, hours]   → Professional invoice
/case-study [project notes]             → Portfolio-ready case study
/meeting-notes [paste transcript]       → Action items + decisions
```

### Complex Proposals
```
"Invoke proposal-writer to draft an SOW for [project]"
```

## Content & Brand

```
/linkedin-post [topic]          → 2 post variants to choose from
/seo-article [topic, keywords]  → Full SEO blog post (1500-2500 words)
/profile-optimize linkedin      → Optimize LinkedIn profile
/github-readme                  → Generate/improve project README
```

## Planning & Orchestration

```
/plan [describe task]           → Break into agent/skill-assigned steps
"Invoke planner to..."         → Complex multi-step planning
"Launch engineering team..."   → Parallel agent swarm
```

## Agents (for complex multi-turn work)

Use these by saying "Invoke [agent] to...":

| Agent | When to Use |
|-------|-------------|
| `ai-engineer` | Design RAG systems, prompt engineering, model selection |
| `frontend-dev` | Build React/Next.js components, pages, forms |
| `backend-infra` | APIs, databases, Docker, Terraform |
| `code-reviewer` | Full PR review across multiple files |
| `security-auditor` | Deep security audit, OWASP compliance |
| `fuzzing-agent` | Generate edge cases for API testing |
| `proposal-writer` | Multi-section proposals, SOWs, RFPs |

## Teams (for parallel swarms)

```
"Launch engineering team to build [feature]"
"Run security team audit on this codebase"
"Spin up business team for [lead pipeline]"
```

| Team | What It Does |
|------|-------------|
| engineering | Design → parallel build → test → review |
| security | Parallel scan (SAST + fuzz + deps + secrets) → review |
| full-stack | Design → parallel frontend+backend → test+security |
| business | Context → parallel content generation → review |

## MCP Servers (external integrations)

Connected: GitHub, Playwright, Brave Search, Context7, Filesystem, Memory, Notion, Slack, Linear

## Tips

- **Simple task?** Use a `/skill` — fast, cheap (haiku/sonnet)
- **Complex task?** "Invoke [agent]" — multi-turn, thorough (sonnet)
- **Multiple tasks?** "Launch [team]" — parallel execution
- **Need docs?** Context7 MCP has up-to-date library docs
- **Cost conscious?** Skills use haiku where possible, agents use sonnet, only planner uses opus

---
