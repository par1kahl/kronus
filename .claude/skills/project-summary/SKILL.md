---
name: project-summary
description: Compress recent git activity into a concise summary. Auto-invoked when user says "summarize", "what happened", "project status", "wrap up".
model: haiku
context: fork
allowed-tools: Read, Bash, Glob, Grep
---

# Project Summarizer

Summarize recent activity for `$ARGUMENTS` (time range like "today", "this week", or project path).

## Process

1. Run `git log` for the specified time range with `--stat`
2. Compress into 2-4 sentences covering: what changed, why, impact level
3. List key files changed
4. Extract TODOs from recent commit messages

## Output

2-4 sentence summary + key changes list + action items. Focus on WHAT and WHY, not HOW. Bash restricted to git commands only.
