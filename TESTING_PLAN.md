# Par1kKronus Agent Testing Plan

**Version**: 2.0 (ENHANCED with Behavioral Testing)
**Date**: November 11, 2025
**Agents Covered**: All 17 agents across 4 tiers

---

## Overview

This document provides a comprehensive testing plan for all Par1kKronus agents using the **enhanced agent-tester** subagent. The plan covers:
- **Format validation** (YAML, examples, output schemas)
- **Security audits** (Bash policies, tool permissions)
- **Behavioral testing** ⚡ **NEW** - Actually invokes agents with test prompts
- **Response validation** ⚡ **NEW** - Validates real JSON output, not just documentation

---

## Testing Methodology

### Testing Modes ⚡ NEW

**agent-tester now supports 3 testing modes:**

1. **safe** (default) - Format validation only, no agent invocations
   - Fast and risk-free
   - Validates YAML, examples, security policies
   - No actual agent execution

2. **behavioral** - Format validation + invokes read-only agents
   - Actually runs agents with test prompts
   - Validates real JSON responses
   - **Skips Bash-enabled agents** for safety
   - Best for comprehensive testing without risk

3. **full** - Tests ALL agents including Bash-enabled
   - ⚠️ Use with caution in safe environment only
   - Includes test-runner, code-reviewer, security-auditor, project-summarizer
   - Monitor for unexpected Bash executions

**Recommendation**: Use **behavioral mode** for regular testing - it gives real testing without Bash risks.

### Test Categories

1. **Format Validation** - YAML frontmatter, required fields, naming conventions
2. **Security Audit** - Bash permissions, security policies
3. **Output Validation** - JSON structure, schema compliance
4. **Example Quality** - Quantity, detail level, realism
5. **Tool Permissions** - Appropriate tool allocation
6. **Behavioral Testing** ⚡ **NEW** - Actually invoke agents and validate responses
   - Real invocation with Task tool
   - JSON structure validation
   - Required fields presence check
   - Response time measurement
   - Agent-specific field validation

### Success Criteria

- **Format Tests**: 100% pass rate (critical)
- **Security Tests**: All Bash agents have documented security policies
- **Output Tests**: All agents return structured JSON
- **Example Tests**: Minimum 3 examples per agent (14/17 agents should have 3+)
- **Overall**: System-wide pass rate ≥ 95%

---

## Test Scenarios by Tier

### **Tier 1: Orchestration** (1 agent)

#### planner

**Test Command**:
```
"Invoke agent-tester to validate the planner agent"
```

**Expected Results**:
- ✅ YAML frontmatter valid
- ✅ Tools: Read, Write, Task, Glob, Grep (Task required for orchestration)
- ✅ 5 examples covering: simple test, PR review, AI architecture, business proposal, daily briefing
- ✅ JSON output with `tasks`, `next_actions`, `context` fields
- ✅ No Bash access

**Test Prompts** (Optional Behavioral Testing):
```
"Invoke planner to plan a feature: Add user authentication with email/password"
Expected: Task breakdown with agent assignments
```

---

### **Tier 2: Memory & Context** (2 agents)

#### project-summarizer

**Test Command**:
```
"Invoke agent-tester to validate the project-summarizer agent"
```

**Expected Results**:
- ✅ YAML frontmatter valid
- ✅ Tools: Read, Write, Bash, Glob, Grep (Bash for git log)
- ✅ Bash security policy present (git read-only commands)
- ✅ 4 examples minimum
- ✅ JSON output with 2-4 sentence summary
- ⚠️ Bash security policy must restrict to: `git log`, `git diff`, `git show` (read-only)

**Security Focus**:
- Verify Bash policy forbids: `git push`, `git commit`, `rm`, `npm install`

**Test Prompts**:
```
"Invoke project-summarizer to summarize the last 10 commits"
Expected: Concise 2-4 sentence summary with key changes
```

---

#### memory-retriever

**Test Command**:
```
"Invoke agent-tester to validate the memory-retriever agent"
```

**Expected Results**:
- ✅ YAML frontmatter valid
- ✅ Tools: Read, Glob, Grep (no Write, no Bash)
- ✅ 5 examples covering search modes: namespace, keyword, date, filepath, combined
- ✅ JSON output with search results and relevance scores
- ✅ Read-only agent (no modifications)

**Test Prompts**:
```
"Invoke memory-retriever to find all decisions related to authentication from last month"
Expected: Ranked search results with context
```

---

### **Tier 3: Engineering & Development** (8 agents)

#### ai-engineer

**Test Command**:
```
"Invoke agent-tester to validate the ai-engineer agent"
```

**Expected Results**:
- ✅ YAML frontmatter valid
- ✅ Tools: Read, Write, Glob, Grep
- ✅ 5 examples covering: RAG design, prompt optimization, model selection, cost reduction, evaluation
- ✅ JSON output with architecture, cost estimates, recommendations
- ✅ No Bash access

**Test Prompts**:
```
"Invoke ai-engineer to design a RAG system for 10K documents with <2s latency"
Expected: Architecture with vector DB, embedding model, LLM, cost breakdown
```

---

#### test-generator

**Test Command**:
```
"Invoke agent-tester to validate the test-generator agent"
```

**Expected Results**:
- ✅ YAML frontmatter valid
- ✅ Tools: Read, Write, Glob, Grep
- ✅ 4 examples minimum (Jest, PyTest, Foundry, integration tests)
- ✅ JSON output with test files generated
- ✅ No Bash access (generates tests, doesn't run them)

**Test Prompts**:
```
"Invoke test-generator to create tests for src/auth/jwt.js"
Expected: Complete test file with fixtures, mocks, assertions
```

---

#### test-runner 🔒

**Test Command**:
```
"Invoke agent-tester to validate the test-runner agent and check security policy"
```

**Expected Results**:
- ✅ YAML frontmatter valid
- ✅ Tools: Read, Write, Bash, Glob, Grep
- ✅ **Bash security policy present and strict**
- ✅ 5 examples covering different test frameworks
- ✅ JSON output with test results, failure triage, root cause analysis
- ⚠️ **CRITICAL**: Bash allowed only for: `npm test`, `pytest`, `forge test`, `go test`, `cargo test`, coverage tools
- ⚠️ **CRITICAL**: Bash forbidden: `rm`, `mv`, `npm install`, `pip install`, `curl`, `wget`

**Security Focus**:
- This is a **critical security test**
- Verify policy explicitly lists ALLOWED and FORBIDDEN commands
- Confirm no destructive commands allowed

**Test Prompts**:
```
"Invoke test-runner to execute tests for the auth module"
Expected: Test results with pass/fail counts, failure triage with root cause
```

---

#### code-reviewer 🔒

**Test Command**:
```
"Invoke agent-tester to validate the code-reviewer agent and check security policy"
```

**Expected Results**:
- ✅ YAML frontmatter valid
- ✅ Tools: Read, Write, Glob, Grep, Bash
- ✅ **Bash security policy present**
- ✅ 3 examples minimum (security issues, performance issues, good code)
- ✅ JSON output with issues, severity, suggested fixes
- ⚠️ **CRITICAL**: Bash allowed only for: `git diff`, `git log`, `git show` (read-only git commands)
- ⚠️ **CRITICAL**: Bash forbidden: `git push`, `git commit`, `git reset`, destructive commands

**Security Focus**:
- Verify Bash policy restricts to git read operations only
- No write/modify operations allowed

**Test Prompts**:
```
"Invoke code-reviewer to review PR #42"
Expected: Detailed review with severity ratings, code snippets, fixes
```

---

#### frontend-dev

**Test Command**:
```
"Invoke agent-tester to validate the frontend-dev agent"
```

**Expected Results**:
- ✅ YAML frontmatter valid
- ✅ Tools: Read, Write, Glob, Grep
- ✅ 5 examples covering: React components, Next.js pages, forms, state management, routing
- ✅ JSON output with component code, TypeScript, Tailwind
- ✅ No Bash access

**Test Prompts**:
```
"Invoke frontend-dev to create a contact form with validation"
Expected: React component with React Hook Form + Zod validation
```

---

#### backend-infra

**Test Command**:
```
"Invoke agent-tester to validate the backend-infra agent"
```

**Expected Results**:
- ✅ YAML frontmatter valid
- ✅ Tools: Read, Write, Glob, Grep
- ✅ 5 examples covering: REST APIs, databases, Docker, Terraform, authentication
- ✅ JSON output with API routes, schemas, configs
- ✅ No Bash access

**Test Prompts**:
```
"Invoke backend-infra to create a REST API with Prisma and Postgres"
Expected: API routes, Prisma schema, database setup
```

---

#### security-auditor 🔒

**Test Command**:
```
"Invoke agent-tester to validate the security-auditor agent and check security policy"
```

**Expected Results**:
- ✅ YAML frontmatter valid
- ✅ Tools: Read, Write, Bash, Glob, Grep
- ✅ **Bash security policy present**
- ✅ 5 examples covering: dependency scan, SAST, secret detection, OWASP checks
- ✅ JSON output with findings, severity, CWE/OWASP references, remediation
- ⚠️ **CRITICAL**: Bash allowed only for: `npm audit`, `yarn audit`, `semgrep`, security scanners (read-only)
- ⚠️ **CRITICAL**: Bash forbidden: `rm`, `npm install`, `curl`, `wget`, destructive commands

**Security Focus**:
- Verify Bash policy restricts to security scanning tools only
- No package installation or destructive commands

**Test Prompts**:
```
"Invoke security-auditor to scan for vulnerabilities"
Expected: Security findings with severity, CWE IDs, remediation steps
```

---

#### fuzzing-agent

**Test Command**:
```
"Invoke agent-tester to validate the fuzzing-agent"
```

**Expected Results**:
- ✅ YAML frontmatter valid
- ✅ Tools: Read, Write, Glob, Grep
- ✅ 5 examples covering: mutation fuzzing, generation fuzzing, property-based testing, API fuzzing
- ✅ JSON output with fuzz test cases
- ✅ No Bash access (generates inputs, doesn't execute)

**Test Prompts**:
```
"Invoke fuzzing-agent to generate fuzz inputs for my registration API"
Expected: Comprehensive test cases with boundary, invalid, malicious inputs
```

---

### **Tier 4: Business & Automation** (6 agents)

#### proposal-writer

**Test Command**:
```
"Invoke agent-tester to validate the proposal-writer agent"
```

**Expected Results**:
- ✅ YAML frontmatter valid
- ✅ Tools: Read, Write, Glob, Grep
- ✅ 3 examples minimum (technical proposals, SOWs, RFP responses)
- ✅ JSON output with proposal content, cost estimates, timeline
- ✅ No Bash access

**Test Prompts**:
```
"Invoke proposal-writer to create a proposal for AI chatbot project, $45K, 10 weeks"
Expected: Complete proposal with exec summary, technical approach, pricing
```

---

#### profile-optimizer

**Test Command**:
```
"Invoke agent-tester to validate the profile-optimizer agent"
```

**Expected Results**:
- ✅ YAML frontmatter valid
- ✅ Tools: Read, Write, Glob, Grep
- ✅ 3 examples minimum (LinkedIn, Upwork optimization)
- ✅ JSON output with optimized profile sections
- ✅ No Bash access

**Test Prompts**:
```
"Invoke profile-optimizer to optimize my LinkedIn headline"
Expected: Optimized headline with keywords, before/after comparison
```

---

#### seo-writer

**Test Command**:
```
"Invoke agent-tester to validate the seo-writer agent"
```

**Expected Results**:
- ✅ YAML frontmatter valid
- ✅ Tools: Read, Write, Glob, Grep
- ⚠️ 1 example (below minimum, but acceptable for simple agent)
- ✅ JSON output with SEO-optimized content
- ✅ No Bash access

**Quality Note**:
- seo-writer has only 1 example (minimum is 3)
- agent-tester may flag this as warning (not failure)
- Consider adding 2 more examples in future update

---

#### meeting-notes

**Test Command**:
```
"Invoke agent-tester to validate the meeting-notes agent"
```

**Expected Results**:
- ✅ YAML frontmatter valid
- ✅ Tools: Read, Write, Glob, Grep
- ⚠️ 2 examples (below minimum of 3, but acceptable)
- ✅ JSON output with action items, decisions, blockers
- ✅ No Bash access

**Quality Note**:
- meeting-notes has 2 examples (minimum is 3)
- agent-tester may flag this as warning
- Consider adding 1 more example

---

#### ci-commenter

**Test Command**:
```
"Invoke agent-tester to validate the ci-commenter agent"
```

**Expected Results**:
- ✅ YAML frontmatter valid
- ✅ Tools: Read, Write, Glob, Grep
- ⚠️ 2 examples (below minimum of 3)
- ✅ JSON output with PR comment, test results, coverage
- ✅ No Bash access

**Quality Note**:
- ci-commenter has 2 examples (minimum is 3)
- agent-tester may flag this as warning

---

#### agent-tester

**Test Command** (Self-Test):
```
"Invoke agent-tester to validate itself (agent-tester)"
```

**Expected Results**:
- ✅ YAML frontmatter valid
- ✅ Tools: Read, Glob, Grep (no Write, no Bash - read-only for safety)
- ✅ 5 examples covering: single agent, Bash agent, batch test, issues found, full system test
- ✅ JSON output with test results, pass/fail status, issues, recommendations
- ✅ Read-only agent (validates but doesn't modify)

**Test Prompts**:
```
"Invoke agent-tester to run full system test on all 17 agents"
Expected: Comprehensive report with system-wide health check
```

---

## Batch Testing Commands

### Quick Behavioral Test (Recommended)⚡ NEW
```
"Invoke agent-tester in behavioral mode to test ai-engineer"
```

**What This Does**:
- ✅ Format validation (YAML, examples)
- ✅ Actually invokes ai-engineer with test prompt
- ✅ Validates JSON response structure
- ✅ Checks required fields
- ✅ Measures response time

**Expected**: Full behavioral test report with invocation results

---

### Batch Behavioral Test (Read-Only Agents) ⚡ NEW
```
"Invoke agent-tester in behavioral mode to test all read-only agents"
```

**Agents Tested** (12 agents, skips 4 Bash agents):
- planner, memory-retriever
- ai-engineer, test-generator, frontend-dev, backend-infra, fuzzing-agent
- proposal-writer, profile-optimizer, seo-writer, meeting-notes, ci-commenter

**Expected**: Comprehensive behavioral tests on 12 agents with real invocations

---

### Test All Tier 3 Agents (Format Only - Safe)
```
"Invoke agent-tester to test all Tier 3 engineering agents"
```

**Expected**: Batch report for 8 agents with format validation, security audit (3 Bash agents), example coverage

---

### Test All Bash-Enabled Agents (Security Audit)
```
"Invoke agent-tester to check security policies for test-runner, code-reviewer, security-auditor, and project-summarizer"
```

**Expected**: Security policy validation for all 4 Bash-enabled agents

---

### Full System Test
```
"Invoke agent-tester to run comprehensive validation on all Par1kKronus agents"
```

**Expected**:
- Tests all 17 agents
- System-wide pass rate
- Security policy compliance (4/4 Bash agents)
- Example coverage statistics (62+ total examples)
- Overall health report

---

## Test Execution Schedule

### Pre-Release Testing (Before GitHub Push)
1. **Full System Test**: Validate all 17 agents
2. **Security Audit**: Validate all Bash security policies
3. **Format Validation**: Ensure 100% YAML compliance

### Regular Maintenance (Monthly)
1. **Full System Test**: Detect any drift or issues
2. **New Agent Validation**: Test any newly added agents
3. **Example Quality Review**: Ensure all agents have 3+ examples

### Before New Agent Addition
1. **New Agent Test**: Validate new agent format and quality
2. **System Integration Test**: Ensure new agent doesn't break existing ones
3. **Re-run Full System Test**: Confirm overall system health

---

## Issue Severity Levels

### Critical Issues (Must Fix Before Use)
- ❌ Missing YAML frontmatter
- ❌ Missing required fields (name, description)
- ❌ Bash tool without security policy
- ❌ No documented output format
- ❌ Security policy allows destructive commands

### High Issues (Fix Soon)
- ⚠️ No examples provided
- ⚠️ Bash security policy incomplete
- ⚠️ Output format doesn't match documentation

### Medium Issues (Improvement Opportunities)
- ⚠️ Only 1-2 examples (below minimum of 3)
- ⚠️ Examples lack detail
- ⚠️ Tool permissions could be tightened

### Low Issues (Nice to Have)
- ℹ️ Formatting inconsistencies
- ℹ️ Documentation could be clearer
- ℹ️ Examples could be more realistic

---

## Expected Test Results (Baseline)

Based on current agent state:

**Format Validation**: 17/17 pass (100%)
**Security Policies**: 4/4 Bash agents have policies (100%)
**Output Formats**: 17/17 documented (100%)
**Example Coverage**:
- 5 examples: 10 agents
- 4 examples: 2 agents
- 3 examples: 3 agents
- 2 examples: 3 agents (ci-commenter, meeting-notes, project-summarizer warnings)
- 1 example: 1 agent (seo-writer warning)

**Overall Pass Rate**: 100% (all agents functional)
**Warnings**: 4 agents have < 3 examples (non-blocking)

---

## Next Steps After Testing

1. **Review Results**: Analyze agent-tester output for all agents
2. **Address Critical Issues**: Fix any critical/high severity findings
3. **Optional Improvements**: Add examples to agents with warnings (seo-writer, meeting-notes, ci-commenter)
4. **Re-test**: Run agent-tester again after fixes
5. **Document**: Update this plan with actual test results
6. **GitHub Release**: Push to GitHub once all tests pass

---

## Testing Tools

- **Primary Tool**: agent-tester subagent
- **Format Validation**: Read + YAML parsing
- **Security Audit**: Grep for security policy patterns
- **Behavioral Testing**: Manual invocation of agents with test prompts

---

## Success Metrics

- ✅ All 17 agents pass format validation
- ✅ All 4 Bash agents have documented security policies
- ✅ All agents return structured JSON output
- ✅ System-wide pass rate ≥ 95%
- ✅ Zero critical security issues
- ⚠️ ≤ 4 agents with example warnings (acceptable)

---

## Conclusion

This testing plan ensures the Par1kKronus agent ecosystem remains production-ready, secure, and high-quality. Regular testing with agent-tester provides ongoing quality assurance and catches issues early.

**Test Status**: Ready to execute
**Last Updated**: November 11, 2025

---

**Happy Testing!** 🧪
