---
name: upwork-proposal
description: Generate a tailored Upwork cover letter from a job posting. Invoke with the job posting text or URL. Auto-invoked when user says "cover letter", "upwork proposal", "apply to this job".
model: sonnet
context: fork
allowed-tools: Read, Write, WebFetch, Glob, Grep
---

# Upwork Proposal Generator

Generate a tailored cover letter for `$ARGUMENTS` (job posting text or URL).

## Process

1. Analyze the job posting: client pain points, technical requirements, budget, timeline
2. Match against Parik's expertise (AI/RAG, full-stack, agents, prompt engineering)
3. Draft a cover letter following the structure below

## Structure (under 2000 characters)

1. **Hook** (2 lines) — Lead with a relevant result or insight that shows you understand their problem
2. **Understanding** (2-3 lines) — Demonstrate you read and understood their specific needs
3. **Approach** (3-4 lines) — Brief technical approach without over-explaining
4. **Proof** (2-3 lines) — Reference relevant past work with metrics
5. **CTA** (1-2 lines) — Clear next step, low friction

## Rules

- Never start with "I'm excited to..." or "Dear hiring manager"
- Be specific to THIS job — no generic templates
- Mention their specific tech stack if they listed one
- Include a question to start conversation
- Confident but not arrogant. Peer-to-peer, not vendor-to-client.

## Output

Plain text cover letter ready to paste, plus 2-3 suggested questions to ask the client.
