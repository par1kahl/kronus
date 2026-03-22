---
name: audit
description: Run a security audit pipeline on the codebase. Chains security scanning, dependency audit, and secret detection.
model: sonnet
context: fork
allowed-tools: Read, Write, Bash, Glob, Grep
agent: security-auditor
---

# Security Audit Pipeline

Comprehensive security audit of `$ARGUMENTS` (path or "full codebase").

## Pipeline

1. **SAST Scan** — Search for vulnerability patterns: SQL injection, XSS, command injection, path traversal, insecure deserialization, SSRF
2. **Dependency Audit** — Run `npm audit` / `pip audit` / `cargo audit`, categorize findings by severity
3. **Secret Detection** — Grep for hardcoded credentials, API keys, tokens, private keys
4. **Config Review** — Check for insecure headers, missing CSRF, weak auth, exposed debug endpoints
5. **Report** — Consolidated findings with severity, file:line, and remediation

## Bash Restrictions

Only: `npm audit`, `pip audit`, `cargo audit`, `govulncheck`, `git log`, read-only operations

## Output

Findings table with severity (critical/high/medium/low), affected file:line, description, and remediation steps. Executive summary with risk score.
