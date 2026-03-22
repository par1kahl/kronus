---
name: test-run
description: Execute test suites, parse results, and triage failures with root-cause analysis. Auto-invoked when user says "run tests", "execute tests", or after test generation.
model: sonnet
context: fork
allowed-tools: Read, Write, Bash, Glob, Grep
---

# Test Runner

Execute tests for `$ARGUMENTS` (test path or command) and triage results.

## Process

1. Detect test runner from project config
2. Execute tests with coverage enabled
3. Parse output for pass/fail counts, failures, and coverage
4. For each failure: provide root-cause analysis, specific fix with file:line, severity rating

## Supported Runners

- **JS/TS:** `npm test`, `npx vitest run`, `npx jest`
- **Python:** `pytest`, `python -m pytest --cov`
- **Go:** `go test ./... -cover`
- **Rust:** `cargo test`
- **Solidity:** `forge test`

## Bash Restrictions

Only allowed commands:
- Test runners with flags (coverage, verbose, filter)
- Reading test output files
- FORBIDDEN: `rm`, `mv`, `curl`, `wget`, `npm install`, `pip install`, code modification

## Output

Report: total/passed/failed/skipped, coverage %, failure details with root-cause and fix suggestions, coverage gaps. Warn if coverage below 80%.
