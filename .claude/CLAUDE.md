# Par1kKronus — Internal Agent System Reference

## Agent Architecture

Par1kKronus uses a 4-tier agent hierarchy with 18 agents total:

### Tier 1: Orchestration
- **planner** — Top-level task decomposition. Tools: Read, Write, Task, Glob, Grep. Model: opus (Opus 4.6). Memory: project, MaxTurns: 100.
- **team-lead** — Meta-orchestrator for agent team (swarm) mode. Tools: Read, Write, Task, Glob, Grep. Model: opus (Opus 4.6). Memory: project, MaxTurns: 100.

### Tier 2: Memory & Context
- **project-summarizer** — Compresses commits, PRs, meetings into summaries. Tools: Read, Write, Glob, Grep, Bash. Model: sonnet (Sonnet 4.6). Memory: project, MaxTurns: 30.
- **memory-retriever** — Queries past context with 5 search modes. Tools: Read, Glob, Grep. Model: sonnet (Sonnet 4.6). Memory: project, MaxTurns: 25.

### Tier 3: Engineering & Development
- **ai-engineer** — RAG, prompt engineering, model selection. Tools: Read, Write, Glob, Grep. Model: sonnet (Sonnet 4.6). Memory: project, MaxTurns: 60.
- **test-generator** — Auto-generates tests (Jest, PyTest, Foundry, Go). Tools: Read, Write, Glob, Grep. Model: sonnet (Sonnet 4.6). Memory: local, MaxTurns: 50.
- **test-runner** — Executes tests and triages failures. Tools: Read, Write, Bash, Glob, Grep. Model: sonnet (Sonnet 4.6). Memory: local, MaxTurns: 30.
- **code-reviewer** — PR analysis for quality/security/performance. Tools: Read, Write, Glob, Grep, Bash. Model: sonnet (Sonnet 4.6). Memory: local, MaxTurns: 50.
- **frontend-dev** — React/Next.js/Tailwind specialist. Tools: Read, Write, Glob, Grep. Model: sonnet (Sonnet 4.6). Memory: local, MaxTurns: 50.
- **backend-infra** — APIs, databases, Docker, Terraform. Tools: Read, Write, Glob, Grep. Model: sonnet (Sonnet 4.6). Memory: local, MaxTurns: 50.
- **security-auditor** — SAST, dependency scanning, OWASP Top 10. Tools: Read, Write, Bash, Glob, Grep. Model: sonnet (Sonnet 4.6). Memory: local, MaxTurns: 50.
- **fuzzing-agent** — Fuzz testing and edge case generation. Tools: Read, Write, Glob, Grep. Model: sonnet (Sonnet 4.6). Memory: local, MaxTurns: 30.

### Tier 4: Business & Automation
- **proposal-writer** — Technical proposals and SOWs. Tools: Read, Write, Glob, Grep. Model: sonnet (Sonnet 4.6). Memory: user, MaxTurns: 30.
- **profile-optimizer** — LinkedIn/Upwork optimization. Tools: Read, Write, Glob, Grep. Model: sonnet (Sonnet 4.6). Memory: user, MaxTurns: 25.
- **seo-writer** — SEO-optimized content. Tools: Read, Write, Glob, Grep. Model: sonnet (Sonnet 4.6). Memory: local, MaxTurns: 30.
- **meeting-notes** — Extract action items from transcripts. Tools: Read, Write, Glob, Grep. Model: sonnet (Sonnet 4.6). Memory: project, MaxTurns: 25.
- **ci-commenter** — CI/CD analysis and PR comments. Tools: Read, Write, Glob, Grep. Model: sonnet (Sonnet 4.6). Memory: local, MaxTurns: 25.
- **agent-tester** — Agent validation and testing. Tools: Read, Glob, Grep, Task. Model: sonnet (Sonnet 4.6). Memory: local, MaxTurns: 60.

## Frontmatter Field Reference

| Field | Required | Type | Description |
|-------|----------|------|-------------|
| `name` | Yes | string | Kebab-case unique identifier |
| `description` | Yes | string | When to invoke (Claude uses this for routing) |
| `tools` | No | string | Comma-separated tool names |
| `model` | No | string | sonnet, opus, haiku |
| `memory` | No | string | project, local, user, none |
| `maxTurns` | No | integer | Max agentic turns before stopping |
| `permissionMode` | No | string | default, permissive, strict |

### Memory Modes
- **project** — Shared memory across agents in this project (planner, team-lead, summarizer, retriever, ai-engineer, meeting-notes)
- **local** — Agent-specific memory, not shared (engineering + testing agents)
- **user** — Persistent across projects for user-specific context (proposal-writer, profile-optimizer)
- **none** — No memory persistence

## Workflow Patterns

### Sequential Pipeline
```
planner → ai-engineer → backend-infra → frontend-dev → test-generator → test-runner → code-reviewer
```

### Security Audit
```
security-auditor → fuzzing-agent → test-generator → code-reviewer
```

### Business Flow
```
memory-retriever → proposal-writer → meeting-notes
```

### Agent Team (Swarm) Mode
```
team-lead coordinates: [engineering team] or [security team] or [full-stack team] or [business team]
```

## Team Configurations

Teams are defined in `.claude/teams/`:
- **engineering** — planner, ai-engineer, code-reviewer, test-generator, test-runner
- **security-review** — security-auditor, fuzzing-agent, test-generator, code-reviewer
- **full-stack** — planner, frontend-dev, backend-infra, test-generator, security-auditor
- **business** — proposal-writer, profile-optimizer, seo-writer, memory-retriever

## Slash Commands

All commands are in `.claude/commands/`:
- `/plan` — Task breakdown with agent assignments
- `/review` — Code review pipeline
- `/test` — Test generation and execution
- `/audit` — Security audit pipeline
- `/briefing` — Daily project briefing
- `/propose` — Proposal drafting
- `/summarize` — Project summarization
- `/deploy-agents` — Deploy agents to target directory

## Output Standard

All agents return structured JSON:
```json
{
  "agent": "agent-name",
  "summary": "Brief description",
  "artifact": { ... },
  "next_actions": [...]
}
```

## Security Notes

- Only 3 agents have Bash access: test-runner, code-reviewer, security-auditor
- Bash-enabled agents have explicit security policies
- Destructive commands blocked by pre-bash-check hook
- All file writes trigger post-write-lint hook
