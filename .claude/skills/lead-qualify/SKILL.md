---
name: lead-qualify
description: Score and qualify an inbound lead based on budget, timeline, technical fit, and engagement signals. Auto-invoked when user says "qualify this lead", "score this lead", "is this worth pursuing".
model: haiku
context: fork
allowed-tools: Read, Write
---

# Lead Qualifier

Score and qualify `$ARGUMENTS` (job posting, email, message, or lead description).

## Scoring Criteria (1-10 each)

| Criteria | Weight | What to assess |
|----------|--------|----------------|
| Technical fit | 30% | AI/RAG/full-stack alignment, tech stack match |
| Budget | 25% | Realistic budget for scope, hourly rate fit |
| Client quality | 20% | Clear communication, realistic expectations, hire history |
| Timeline | 15% | Feasible delivery window, not rushed |
| Growth potential | 10% | Repeat work, referrals, portfolio-worthy |

## Verdict

- **Hot** (8+): Apply immediately, high priority
- **Warm** (6-7.9): Worth pursuing, standard priority
- **Cold** (below 6): Skip or low-effort response

## Output

Score breakdown, overall verdict, recommended response approach, key questions to ask, estimated effort, and any red flags.
