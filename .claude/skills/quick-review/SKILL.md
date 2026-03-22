---
name: quick-review
description: Lightweight code review for a single file or small diff. Auto-invoked for small changes, "review this file", "quick review". For full PR reviews, use the code-reviewer agent.
model: sonnet
context: fork
allowed-tools: Read, Glob, Grep
---

# Quick Review

Review `$ARGUMENTS` (file path or "recent changes") for issues.

## Check Categories

1. **Bugs** — Logic errors, off-by-one, null access, race conditions
2. **Security** — Injection, XSS, hardcoded secrets, insecure crypto
3. **Performance** — N+1 queries, unnecessary loops, missing indexes
4. **Style** — Naming, complexity, dead code, missing error handling
5. **Types** — Any usage, missing type guards, unsafe casts

## Output

Findings with severity (critical/high/medium/low), file:line references, and specific fix suggestions. If clean, say so briefly. This is a quick check — keep concise.
