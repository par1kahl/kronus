---
name: standup-update
description: Generate a standup update from recent commits and open tasks. Auto-invoked when user says "standup", "daily update", "what did I do yesterday".
model: haiku
context: fork
allowed-tools: Read, Bash, Glob, Grep
---

Do the following right now:

1. Run `git log --since="yesterday" --oneline --no-merges` to get yesterday's commits
2. Run `git status --short` to see uncommitted work
3. Run `git branch --list` to see active branches

Then output a standup update in this exact format:

```
## Yesterday
- [bullet points from git log, grouped by purpose]

## Today
- [planned work based on open branches, uncommitted changes, patterns]

## Blockers
- [any issues detected, or "None"]
```

Also provide a **one-liner version** at the end for quick pasting into Slack/chat.

Keep it concise. 2-3 bullets per section max. If $ARGUMENTS specifies a path, cd there first.
