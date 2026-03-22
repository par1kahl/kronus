---
name: test
description: Generate and run tests for a specified target. Chains test generation and execution. Invoke with a file path or module name.
model: sonnet
context: fork
allowed-tools: Read, Write, Bash, Glob, Grep
---

# Test Pipeline

Full test pipeline for `$ARGUMENTS` (file path or module).

## Steps

1. **Analyze** — Read target code, understand exports and functions
2. **Generate** — Write comprehensive tests (unit + integration). AAA pattern, descriptive names, edge cases, error paths
3. **Execute** — Run the generated tests with coverage
4. **Triage** — For failures: root-cause analysis, specific fixes with file:line, severity rating
5. **Report** — Coverage summary, gap analysis

## Target

80%+ coverage. 95%+ for auth/payments/data paths.

## Bash Restrictions

Only test runners: `npm test`, `npx vitest`, `pytest`, `go test`, `cargo test`, `forge test`. No installs, no code modification via bash.
