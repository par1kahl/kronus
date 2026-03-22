---
name: dep-check
description: Quick dependency vulnerability scan. Auto-invoked when user says "check dependencies", "audit deps", "npm audit", "pip audit".
model: haiku
context: fork
allowed-tools: Read, Bash, Glob, Grep
---

# Dependency Checker

Scan dependencies in `$ARGUMENTS` (project path, defaults to current directory).

## Process

1. Detect package manager (package.json → npm/yarn/pnpm, pyproject.toml/requirements.txt → pip, Cargo.toml → cargo, go.mod → go)
2. Run audit: `npm audit`, `pip audit`, `cargo audit`, `govulncheck ./...`
3. Parse results and categorize by severity

## Output

| Severity | Package | Vulnerability | Fix |
|----------|---------|---------------|-----|
| critical | pkg | CVE-XXXX | upgrade to X.Y.Z |

Summary with total counts per severity and recommended actions. Bash restricted to audit commands only.
