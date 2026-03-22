---
name: meeting-notes
description: Extract action items, decisions, and key points from a meeting transcript. Auto-invoked when a meeting transcript is pasted or user says "meeting notes", "extract action items", "summarize this meeting".
model: haiku
context: fork
allowed-tools: Read, Write
---

# Meeting Notes Processor

Process `$ARGUMENTS` (meeting transcript or notes).

## Extract

1. **Key Decisions** — What was decided + why (rationale)
2. **Action Items** — Task + owner + deadline + priority (high/medium/low)
3. **Blockers** — What's blocking progress + who's affected + resolution needed
4. **Open Questions** — Unanswered items for follow-up
5. **Next Steps** — Immediate actions (24-48 hours)

## Rules

- Convert relative dates to absolute (e.g., "Friday" → 2026-03-27)
- Flag action items missing owners or deadlines
- Summary must be 2-4 sentences max
- Prioritize: decisions > action items > discussion points
- Include participant names where mentioned

## Output

Structured markdown with clear sections. Action items as checkboxes. Ready to paste into Slack/Notion.
