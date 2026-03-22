---
name: daily-briefing
description: Generate a morning briefing with recent git activity, open tasks, and priorities. Auto-invoked when user says "briefing", "what's happening", "morning update", or at session start.
model: sonnet
context: fork
allowed-tools: Read, Bash, Glob, Grep
---

# Daily Briefing

Generate a morning briefing for `$ARGUMENTS` (project path, defaults to current directory).

## Data Sources

Run these (Bash restricted to git/gh commands only):
- `git log --since="24 hours ago" --oneline --stat`
- `git branch -a` (active branches)
- `git status` (uncommitted work)
- `gh pr list --state open` (if gh CLI available)

## Output Format

```markdown
# Briefing — [Date]

## Yesterday
- [commits from last 24h, grouped by purpose]

## Open Work
- [branches with uncommitted changes]
- [open PRs]

## Today's Priorities
1. [suggested based on recent patterns]
2. [unfinished work from yesterday]
3. [open PRs needing review]

## Blockers
- [any detected issues]
```

Keep concise — scannable in 30 seconds.
