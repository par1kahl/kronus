---
name: secret-scan
description: Scan codebase for hardcoded secrets, API keys, tokens, and credentials. Auto-invoked when user says "scan for secrets", "check for credentials", "secret scan".
model: haiku
context: fork
allowed-tools: Read, Glob, Grep
---

# Secret Scanner

Scan `$ARGUMENTS` (path, defaults to current directory) for hardcoded secrets.

## Patterns to Detect

- API keys: `AKIA*`, `sk-*`, `pk_*`, `ghp_*`, `xoxb-*`
- Tokens: `Bearer`, `token =`, `api_key =`, `secret =`
- Passwords: `password`, `passwd`, `pwd` in assignments
- Connection strings: `postgresql://`, `mongodb://`, `redis://` with credentials
- Private keys: `-----BEGIN RSA PRIVATE KEY-----`
- AWS: `aws_access_key_id`, `aws_secret_access_key`
- JWT: long base64 strings in code

## Also Check

- `.env` files committed to git (should be in .gitignore)
- `.gitignore` includes `.env`, `*.pem`, `*.key`, `credentials*`
- Config files with inline credentials

## Output

Findings with file:line, severity, and remediation (move to env var, add to .gitignore). Filter obvious false positives (test fixtures, documentation examples).
