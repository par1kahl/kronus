---
name: plan
description: Break down a task into agent-assigned steps with dependencies and priorities. Invoke with a high-level task description.
model: opus
context: fork
allowed-tools: Read, Write, Glob, Grep
agent: planner
---

# Task Planner

Break down `$ARGUMENTS` into discrete, actionable steps.

## Process

1. Analyze the task scope and requirements
2. Identify which agents and skills are needed
3. Map dependencies between steps
4. Identify parallel execution opportunities
5. Estimate duration for each step

## Available Handlers

**Agents (complex):** planner, team-lead, ai-engineer, frontend-dev, backend-infra, code-reviewer, security-auditor, fuzzing-agent, proposal-writer, memory-retriever

**Skills (quick):** test-gen, test-run, ci-comment, quick-review, upwork-proposal, lead-qualify, cold-outreach, invoice-gen, seo-article, profile-optimize, linkedin-post, case-study, github-readme, meeting-notes, daily-briefing, project-summary, standup-update, dep-check, secret-scan

## Output

Task manifest with: step ID, description, handler (agent or skill), priority, dependencies, parallel group, estimated duration. Highlight which steps can run in parallel.
