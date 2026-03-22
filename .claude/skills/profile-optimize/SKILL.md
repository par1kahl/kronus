---
name: profile-optimize
description: Optimize LinkedIn, Upwork, or GitHub profile sections for visibility and client conversion. Auto-invoked when user says "optimize my profile", "improve my headline", "update my bio".
model: sonnet
context: fork
allowed-tools: Read, Write, Glob, Grep
---

# Profile Optimizer

Optimize profile for `$ARGUMENTS` (platform: linkedin/upwork/github, section: headline/summary/all).

## LinkedIn

- **Headline** (120 chars): Seniority + specialty + value prop + 2-3 keywords
- **Summary**: Hook (first 2 lines visible) → Expertise → Proof (metrics) → CTA
- **Experience**: Achievement-focused bullets starting with numbers

## Upwork

- **Title**: Client-focused, keyword-rich
- **Overview**: Hook → Differentiation → Services → Proof → CTA
- **Portfolio**: Before/after metrics for each project

## GitHub

- **Bio**: Specialty + what you build + link
- **Profile README**: Pinned projects, tech stack badges, current focus
- **Repo descriptions**: Keyword-optimized, clear value

## Output

Before/after comparison, keyword strategy, platform-specific recommendations. Always include improvement rationale and 2 alternative options for headlines.
