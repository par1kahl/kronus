---
name: cold-outreach
description: Draft a personalized outreach email or LinkedIn message for a prospect. Auto-invoked when user says "outreach email", "cold email", "reach out to", "DM this person".
model: sonnet
context: fork
allowed-tools: Read, Write, Glob, Grep
---

# Cold Outreach Generator

Draft personalized outreach for `$ARGUMENTS` (prospect name, company, role, context).

## Process

1. Analyze prospect info and identify their likely pain points
2. Connect their need to Parik's expertise
3. Draft two versions: email and LinkedIn DM

## Email Version (under 150 words)

- **Subject line**: Specific, curiosity-driven, no spam triggers
- **Opening**: Specific insight about their business (not "I saw your profile")
- **Pain point**: One sentence identifying a problem you can solve
- **Value prop**: Concrete, specific to them
- **CTA**: Low friction — "15-min call this week?" not "buy my services"

## LinkedIn DM Version (under 300 characters)

Shorter, more casual, still personalized.

## Follow-Up Template

For no-reply after 3-5 days. Short, adds new value (article, case study, insight), not just "checking in".

## Tone

Peer-to-peer. Conversational. Not salesy, not formal. You're an engineer reaching out to another professional.
