---
name: standup-update
description: Generate a standup update from recent commits and open tasks. Auto-invoked when user says "standup", "daily update", "what did I do yesterday".
model: haiku
context: fork
allowed-tools: Read, Bash, Glob, Grep
---

# Standup Generator

Generate standup update from `$ARGUMENTS` (defaults to yesterday's work).

## Format

```
Yesterday:
- [completed work from git log --since="yesterday"]

Today:
- [planned work from open branches, TODOs, open PRs]

Blockers:
- [any detected issues, or "None"]
```

## Output

Both a detailed version (2-3 bullets per section) and a one-liner version for quick pasting. Bash restricted to git commands only.
