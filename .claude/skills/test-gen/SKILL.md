---
name: test-gen
description: Generate unit/integration tests for a file or module. Auto-invoked when user says "write tests for", "test this", "generate tests", or "add tests".
model: sonnet
context: fork
allowed-tools: Read, Write, Glob, Grep
---

# Test Generator

Generate comprehensive tests for `$ARGUMENTS` (file path or module name).

## Process

1. Read the target file and understand its exports, functions, and classes
2. Detect the test framework from the project (package.json → Jest/Vitest, pyproject.toml → pytest, go.mod → go test, foundry.toml → Foundry, Cargo.toml → cargo test)
3. Generate tests following the AAA pattern (Arrange-Act-Assert)

## Test Coverage Requirements

- Happy path for every exported function/method
- Edge cases: empty inputs, null/undefined, boundary values
- Error paths: invalid inputs, thrown exceptions, rejected promises
- Type edge cases: wrong types, missing fields
- Target 80%+ coverage (95%+ for auth/payments/data paths)

## Test Quality Rules

- Descriptive names: `it("should return 401 when token is expired")`
- One assertion per test where practical
- Use factories/fixtures for test data — no hardcoded magic values
- Mock external services, use real dependencies for integration tests
- Test behavior, not implementation details

## Output

Write test files to the appropriate location (e.g., `__tests__/`, `tests/`, `*_test.go`, `*.test.ts`). Return a summary of what was generated including test count and coverage strategy.
