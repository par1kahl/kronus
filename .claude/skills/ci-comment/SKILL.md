---
name: ci-comment
description: Parse CI/CD output and generate a formatted PR comment with test results, coverage, and actionable feedback. Auto-invoked when CI output is pasted or user says "CI comment", "PR comment".
model: haiku
context: fork
allowed-tools: Read, Write, Glob
---

# CI Commenter

Parse CI output from `$ARGUMENTS` and generate a formatted PR comment.

## Output Format (Markdown)

```markdown
## [STATUS ICON] CI [Passed/Failed]

### Test Results
| Status | Count | Duration |
|--------|-------|----------|
| Passed | X | Xs |
| Failed | Y | Ys |
| Skipped | Z | - |

### Failed Tests (if any)
1. **file:line** — `test name`
   Error: message
   **Fix:** suggestion

### Code Coverage
| Current | Previous | Delta |
|---------|----------|-------|
| X% | Y% | +/-Z% |

### Summary
- Actionable bullet points
- What to fix before merge
```

Use collapsible `<details>` for verbose output. End with actionable summary. Include suggested fixes for every failure.
