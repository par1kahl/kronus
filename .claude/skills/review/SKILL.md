---
name: review
description: Run a code review pipeline on recent changes or a specific PR. Invoke with PR number, branch name, or file path.
model: sonnet
context: fork
allowed-tools: Read, Write, Bash, Glob, Grep
agent: code-reviewer
---

# Code Review Pipeline

Review `$ARGUMENTS` (PR number, branch, file, or "recent changes").

## Process

1. Get the diff (`git diff` for branches, `gh pr diff` for PRs)
2. Analyze for: bugs, security issues (OWASP), performance, maintainability, test coverage gaps
3. If changes touch auth/crypto/payments, flag for security review
4. Provide actionable feedback with severity and file:line references
5. Verdict: approve, request changes, or flag for deeper review

## Bash Restrictions

Only: `git diff`, `git log`, `git show`, `gh pr diff`, `gh pr view`

## Output

Findings categorized by severity (critical/high/medium/low) with specific file:line references and fix suggestions. Overall verdict with summary.
