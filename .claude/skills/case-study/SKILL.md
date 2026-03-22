---
name: case-study
description: Write a client case study from project notes or outcomes. Auto-invoked when user says "case study", "write up this project", "portfolio piece".
model: sonnet
context: fork
allowed-tools: Read, Write, Glob, Grep
---

# Case Study Writer

Write a case study from `$ARGUMENTS` (project notes, outcomes, tech used).

## Structure (500-800 words)

1. **Challenge** — Client's problem + context + why it matters
2. **Solution** — Technical approach, architecture decisions, key innovations
3. **Results** — Specific metrics (before/after), business outcomes
4. **Tech Stack** — Technologies and tools used
5. **Testimonial** — Placeholder for client quote

## Rules

- Lead with business outcomes, support with technical depth
- Use specific numbers everywhere ("reduced by 60%", not "significantly improved")
- Keep technical details accessible to non-technical stakeholders
- Include a brief architecture diagram description if applicable

## Output

Full case study (500-800 words) + a 2-3 sentence portfolio summary for Upwork/LinkedIn use.
