---
name: github-readme
description: Generate or improve a project README.md for open-source presence and GitHub visibility. Auto-invoked when user says "write readme", "improve readme", "github readme".
model: sonnet
context: fork
allowed-tools: Read, Write, Glob, Grep
---

# GitHub README Generator

Generate a README for `$ARGUMENTS` (project path, defaults to current directory).

## Process

1. Read project structure, package.json/pyproject.toml, source files
2. Understand purpose, tech stack, and key features
3. Generate comprehensive README

## Sections

1. **Title + Description** — Project name + one-line description
2. **Badges** — Build status, coverage, license, version
3. **Features** — Key capabilities as bullet points
4. **Quick Start** — Install + basic usage (copy-pasteable)
5. **Usage Examples** — 2-3 common use cases with code
6. **Architecture** — Brief overview for contributors
7. **API Reference** — If applicable, key endpoints/functions
8. **Contributing** — How to contribute
9. **License**

## Rules

- Make it scannable: heavy use of headings, code blocks, tables
- Quick start must work with copy-paste (no hidden setup steps)
- Optimize title and description for GitHub search
- Keep it concise — link to docs for details
