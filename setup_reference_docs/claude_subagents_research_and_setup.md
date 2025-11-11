# Claude Code — Research & Setup (master `.md` for bootstrapping)

**Filename to save:** `claude-subagents-research-and-setup.md`  
**Purpose:** Master research + bootstrapping document that the Planner (you / top-level Claude agent) will use to create the subagent files, register agents, manage project context, and perform personal/profile updates. Drop this file in the folder where you will run Claude Code. It contains everything the Planner needs: goals from our conversation, prioritized agent list, exact file/folder layout, registration & usage notes, and ready-to-use prompts / templates the Planner should turn into `.claude/agents/*.md` files.

> Save this file at repo root (next to `.claude/` or inside it) and treat it as the authoritative blueprint the Planner will read when generating agent config files and running the initial bootstrap.

---

# 1. Executive summary (what this document is)
This single master research file consolidates:
- Your business, job, and personal goals as known from our interactions (corrected to reflect your Senior AI Engineer / Automations / AI implementations positioning).
- A prioritized list of subagents and exactly how they will be used.
- Installer and registration steps for Claude Code bootstrap.
- File/folder layout and the list of `.md` agent templates the Planner will create.
- Personal-update workflows (how to update LinkedIn/Upwork/Resume using agents).
- CI / test-first patterns and context/memory management rules.
- Practical runbook for the Planner to follow on first run.

The Planner agent should take this file as its single source-of-truth to generate and register the per-agent `.md` files, create scripts, wire CI templates, and produce a `README-claude-setup.md` for humans.

---

# 2. Who you are — condensed profile (use this to personalize agents)

These facts come from your chat history and any profile files you place in `inputs/`. This section reflects your corrected positioning — the Planner must use this version to personalize agent outputs.

- **Parik Ahlawat** — Senior AI Engineer specializing in production AI implementations, automation systems, agent design, RAG pipelines, and prompt engineering. You focus on building end-to-end AI products (models + infra + apps) and delivering automation solutions for businesses and clients.
- **Core strengths:** AI system design, prompt engineering, production RAG and retrieval systems, building agentic workflows and automation pipelines, full-stack implementation (ability to integrate front-end & back-end components), strong emphasis on testing and CI for reliability.  
- **Priorities:**
  - Transition fully into AI-first consulting and engineering work (Upwork, direct clients, and product freelancing).  
  - Make testing first-class: automated test generation, CI triage, and enforced test coverage for production work.  
  - Build and ship agentic tooling (personal assistant / automation platform) that executes reliably across client projects.  
- **Tone & preferences:** deterministic, technical, and production-focused outputs; high priority on pragmatic testable suggestions and clear runbooks.  
- **Public profiles & inputs:** Planner will ingest `inputs/resume.pdf`, `inputs/linkedin_url.txt`, and `inputs/upwork_url.txt` if provided. If not provided, Planner will default to the profile above.

> Planner action: when run, look for files in `inputs/` (`resume.pdf`, `linkedin_url.txt`, `upwork_url.txt`). If present, extract and index them to memory under `profile:parik`.

---

# 3. High-level goals — how agents map to goals
Use these goal-to-agent mappings so the Planner prioritizes which agents to install first.

**Technical goals (top priority)**
- Make testing first-class: auto-generate tests for PRs, run tests, triage failures. → `test_generator`, `test_runner`, `test_coverage_agent`.
- Build robust agentic development flows (RAG, prompt engineering, evaluation). → `ai_engineer`, `code_reviewer`, `fuzzing_security_agent`.
- Maintain bounded context per project and enable multi-project recall. → `project_summarizer`, `memory_retriever`.

**Business & job goals (secondary)**
- Win consulting contracts and Upwork jobs. → `proposal_writer`, `profile_optimizer`, `pitch_generator`.
- Content/SEO for authority and inbound leads. → `seo_writer`, `content_calendar_agent`.
- Organize client work and proposals. → `planner`, `meeting_notes`.

**Personal goals**
- Build a self-execution personal assistant (private, not marketed). → `personal_assistant_agent` (meta orchestration, not user-facing).
- Keep consistent daily routines and documentation. → `habit_tracker_agent` (optional later).

---

# 4. Recommended agent taxonomy & short descriptions (what the Planner must create)
Order here is intentional (first = highest implementation priority). The Planner will produce `.md` files with the exact system prompts and allowed tool list.

1. **planner.md** — top-level orchestrator: accepts high-level instructions, emits JSON task lists, dispatches tasks to subagents, enforces context rules.  
2. **project_summarizer.md** — compress commit/PR/meeting content into canonical 2–4 sentence snapshots and small pointers. (Stored in vector DB or JSON file.)  
3. **memory_retriever.md** — vector DB interface; returns top-k compressed summaries by project namespace.  
4. **ai_engineer.md** — architecture, RAG design, model selection, evaluation plans, experiment templates, prompt engineering.  
5. **test_generator.md** — given diffs/files, emit unit & integration tests (Jest/PyTest/Foundry) with setup/fixtures.  
6. **test_runner.md** — execute tests (CI/local), parse failures, produce root-cause hints and suggested fixes.  
7. **code_reviewer.md** — PR diff analysis: complexity, performance, security flags, suggested improvements.  
8. **frontend_dev.md** — React/Next/Tailwind patches, accessibility recommendations, Playwright test suggestions.  
9. **backend_infra.md** — API contract changes, DB migration snippets, Terraform snippets, rollback plan.  
10. **security_auditor.md** — SAST, dependency checks, urgent remediation steps.  
11. **fuzzing_agent.md** — quick fuzz input generation for critical API surfaces.  
12. **proposal_writer.md** — technical proposals, SOW, milestones, pricing tiers (fixed & hourly), short Upwork cover pitches.  
13. **profile_optimizer.md** — tune LinkedIn/Upwork/Fiverr headline, summary, portfolio bullets; produce A/B variants.  
14. **seo_writer.md** — keyword research, content outlines, blog drafts tailored to your authority topics.  
15. **meeting_notes.md** — transcript → action items → update project summary.  
16. **ci_commenter.md** — CI output marshaler: takes structured JSON from agents, posts PR comments, fail/pass CI steps.

**Planner requirement:** create each `.md` agent file with explicit `system` text, `tools` list (which the Planner will register with Claude Code), `output format` constraints (require `summary`, `artifact`, `next_actions`), and default low-temperature settings for deterministic outputs.

---

# 5. File & folder layout (what the Planner should create)
Place these files/folders under your project root. The Planner must create and populate them.

```
/ (project root)
  claude-subagents-research-and-setup.md  <-- this master file
  .claude/
    agents/               <-- the Planner will write one .md per agent here
      planner.md
      project_summarizer.md
      memory_retriever.md
      ai_engineer.md
      test_generator.md
      test_runner.md
      code_reviewer.md
      frontend_dev.md
      backend_infra.md
      security_auditor.md
      fuzzing_agent.md
      proposal_writer.md
      profile_optimizer.md
      seo_writer.md
      meeting_notes.md
      ci_commenter.md
  inputs/
    resume.pdf (optional)
    linkedin_url.txt (optional)
    upwork_url.txt (optional)
  scripts/
    install_claude_code.sh
    persist_summary.sh
    ci_commenter.py
  ci/
    claude_pr_job.yml
  docs/
    README-claude-setup.md
```

---

# 6. Registration & bootstrap runbook (Planner should execute this once)
This is the exact sequence the Planner will follow when you run Claude Code for the first time in this folder.

1. **Validate environment**  
   - Confirm Claude Code CLI / runtime is installed and authenticated. If not, print the official Anthropic instructions link (Planner fetches it from a local copy in `docs/` or asks the human to follow Anthropic docs).  
   - Ensure Node or Python (3.10+) is present.

2. **Create `.claude/agents/` files**  
   - Planner writes the 16 agent `.md` files from Section 4 into `.claude/agents/`. Each must include: `system:` block, `tools:` block (allowed tools), `output_format:` specs, and `examples:` (1–2 short examples).

3. **Create `inputs/` placeholders**  
   - Copy/paste or instruct user to drop `resume.pdf`, `linkedin_url.txt`, and `upwork_url.txt` into `inputs/`. The Planner should read and index them.

4. **Vector DB & memory** (optional initial step)  
   - If `PGVECTOR_URL` or `PINECONE_KEY` are present in env, Planner bootstraps memory schema (`projects`, `summaries`, `profile:<parik>`). If not, Planner creates `data/project-summaries/` JSON files as a fallback.

5. **Create scripts**  
   - `scripts/install_claude_code.sh`: environment checks + one-liners to register agents (if CLI supports file-based registration), or instructions for manual registration.
   - `scripts/persist_summary.sh`: helper to write a summary to `data/project-summaries/<project>.json`.

6. **CI integration**  
   - Create `ci/claude_pr_job.yml` with jobs:
     - `test_generator` on PR to produce suggested tests (attach as artifact or comment).
     - `test_runner` to run tests; if failures, fail job and post `ci_commenter` JSON comment with triage.
   - Provide `ci_commenter.py` to transform agent JSON into GitHub PR comments.

7. **Dry run**  
   - Planner runs a dry-run with a canned instruction (e.g., “Generate test plan for `src/auth/*.js`”) to assert agents respond in the right JSON schema. Save outputs to `logs/bootstrap-dryrun.json`.

8. **Finish**  
   - Produce `docs/README-claude-setup.md` with human-readable run instructions and how-to update profile/resume inputs.

---

# 7. Output schema — required format for every agent (strict)
Every agent must return valid JSON (or JSON-like YAML block) with the following keys. The Planner must enforce/validate this in the agent registration.

```json
{
  "agent": "<agent_name>",
  "summary": "<one-paragraph human-readable summary>",
  "artifact": {
    "type": "<diff|file|tests|commands|report|json>",
    "content": "<string or structured object>"
  },
  "next_actions": [
    "<action 1>",
    "<action 2>"
  ],
  "meta": {
    "confidence": "<low|medium|high>",
    "runtime_ms": 0
  }
}
```

- `artifact.content` should be minimal (diffs or file contents). If large, provide a gist/file path rather than inlining.
- Tools like CI and `ci_commenter` expect this schema to automatically comment on PRs.

---

# 8. Personal/profile updates & flows (how Planner will handle them)
Planner will create a `profile-update` workflow comprised of three steps:

1. **Ingest** — read `inputs/resume.pdf`, `inputs/linkedin_url.txt`, `inputs/upwork_url.txt` (if present). Extract bullets, titles, roles, and notable projects. Store compressed summary into `memory` under `profile:parik`.
2. **Optimize** — call `profile_optimizer` with `profile:parik` memory. Produce:
   - 3 headline variants (short, medium, long).
   - 3 LinkedIn summary variants.
   - 5 portfolio bullets (project -> skill -> impact).
   - 3 Upwork cover templates tailored to common job categories (RAG, prompt engineering, agent design).
3. **Draft & Apply** — `proposal_writer` and `seo_writer` produce proposed content (proposals, blog templates). Planner saves drafts into `docs/` and optionally prepares a `post-ready` folder.

> Planner must never automatically publish to LinkedIn/Upwork — it will prepare drafts and provide human-visible output for review.

---

# 9. Testing-first and CI patterns (how Planner enforces them)
- **On every PR**:
  - `planner` runs `test_generator` on changed files and attaches suggested tests as a PR artifact.
  - `test_runner` executes tests; if failures occur, `ci_commenter` posts triage JSON; the PR is marked failed.
  - `code_reviewer` posts a review summary with readiness score (1–10).
- **PR merge gating**:
  - Require `test_runner` pass and at least one `code_reviewer` approval (tooling/enforced in repo settings).
- **Automation**:
  - Planner can optionally auto-apply small fixes (formatting, lint) via `git-apply` if tests remain green.

---

# 10. Security, access & scoping rules (Planner must enforce)
- **Tool scoping**: assign which agents can execute which tools:
  - `test_runner` — allowed to run shell/test commands (read/exec).
  - `security_auditor` — allowed to read deps and run SCA tools.
  - `ai_engineer` — allowed to query vector DB and read code, **not** allowed to execute shell by default.
  - `profile_optimizer`, `proposal_writer` — no shell access; only read `inputs/` and memory.
- **Secrets**: no agent may print secret values. Planner must ensure environment variables (DB keys, tokens) are provided to the runtime but not in agent outputs.
- **Audit logging**: the Planner logs all agent outputs (short summary + artifact path) to `logs/agent-activity.log`.

---

# 11. Example agent prompt (Planner should write files like this)
**`ai_engineer.md` (example content for the Planner to save directly):**

```md
# AI Engineer
system:
You are the AI Engineer subagent for Parik Ahlawat. You focus on productionizing agent systems: RAG pipelines, prompt engineering, model selection, evaluation metrics, and experiment design. Use the memory_retriever tool for long-term context. Do not run shell commands.

output_format:
Return JSON with keys: agent, summary, artifact, next_actions, meta (see master schema).

constraints:
- Use deterministic settings (low temperature) for reproducible outputs.
- Keep code snippets small and focused.
- If you need more project context, call project_summarizer rather than asking for full repo.
```

Planner will produce similar `.md` for all agents with tool lists and 1–2 examples.

---

# 12. What I (the Planner) must ask for next (none required immediately)
I will not ask for clarification — instead I will look for files in `inputs/` and act. However, to run the first full bootstrap and tailor outputs to your exact resume/profile, place the following into `inputs/` if you want tailored results right away:

- `inputs/resume.pdf` or `inputs/resume.md`  
- `inputs/linkedin_url.txt` (single-line file with your LinkedIn public URL)  
- `inputs/upwork_url.txt` (if present)  

If these are not present, the Planner will still create the agent files with generic templates derived from the profile above.

---

# 13. First-run plan the Planner will execute automatically
(Planner workflow on first invocation — this should be codified into `scripts/install_claude_code.sh`)

1. Create `.claude/agents/` and write all 16 agent `.md` files using templates in this doc.  
2. Create `inputs/`, `data/project-summaries/`, `scripts/`, `ci/` folders and files.  
3. If `inputs/resume.pdf` exists, extract key bullets and store compressed profile summary to memory.  
4. Run a bootstrap dry-run (sample instruction: “Generate tests for `src/auth/*`”) to validate schema compliance. Save outputs to `logs/bootstrap-dryrun.json`.  
5. Report bootstrap success and next human steps (review `docs/README-claude-setup.md`, edit agent prompts if desired, add API keys for vector DB).

---

# 14. Templates the Planner will write (quick list, with filenames)
The Planner will create these exact files (content should be taken from Sections 4 & 11 and expanded into full `.md` prompts):

- `.claude/agents/planner.md`  
- `.claude/agents/project_summarizer.md`  
- `.claude/agents/memory_retriever.md`  
- `.claude/agents/ai_engineer.md`  
- `.claude/agents/test_generator.md`  
- `.claude/agents/test_runner.md`  
- `.claude/agents/code_reviewer.md`  
- `.claude/agents/frontend_dev.md`  
- `.claude/agents/backend_infra.md`  
- `.claude/agents/security_auditor.md`  
- `.claude/agents/fuzzing_agent.md`  
- `.claude/agents/proposal_writer.md`  
- `.claude/agents/profile_optimizer.md`  
- `.claude/agents/seo_writer.md`  
- `.claude/agents/meeting_notes.md`  
- `.claude/agents/ci_commenter.md`

---

# 15. Example `README-claude-setup.md` content (Planner will create)
Place this in `docs/README-claude-setup.md` for humans:

> Quick start:
> 1. Install Claude Code per Anthropic docs and authenticate.
> 2. Ensure Python 3.10+ or Node installed.
> 3. Place any resume / profile links into `inputs/`.
> 4. Run `scripts/install_claude_code.sh` to create agent files and bootstrap.
> 5. Review `.claude/agents/*.md` and adapt any agent system prompts to your preferred tone.
> 6. Run `claude-code bootstrap` (or follow the CLI instructions) to register agents.

---

# 16. Cost, token, and operational constraints (Planner must enforce)
- Use low-temperature for deterministic tasks (tests, code, proposals).  
- Cache project summaries in `data/project-summaries/` and only re-run summarizer on new commits.  
- Consolidate multiple small agent calls into fewer batched calls where possible to reduce token usage.  
- Log all outputs and send a weekly digest of agent usage, costs, and notable failures to `logs/weekly-cost-summary.md`.

---

# 17. Final planner responsibilities (your role as the main planner)
When you run Claude Code in this folder, you are the primary orchestrator. Your responsibilities as Planner (automatable but initially manual) are:

- Bootstrapping the agent files (Planner writes the files from this doc).  
- Ensuring `inputs/` contains your resume/profile links if you want tailored profile outputs.  
- Passing the correct environment variables for vector DB / CI tokens to the runtime (do not store secrets in repo).  
- Reviewing agent outputs and providing corrective prompt edits where agents misfire.  
- Approving any auto-applied code patches (small formatting/lint fixes can be auto-applied if tests pass).

---

# 18. Immediate next steps (what the Planner will do now)
- Create `.claude/agents/` and write the 16 agent `.md` files with the prompts and schema described above.  
- Create `scripts/install_claude_code.sh`, `scripts/persist_summary.sh`, and `ci/claude_pr_job.yml` skeleton.  
- Do a dry-run (sample instruction) and save outputs to `logs/bootstrap-dryrun.json`.  
- Report results and provide the created `.md` files to you as separate files (or instruct how to register them).

---

# 19. Notes & caveats (final)
- This file is intentionally prescriptive: the Planner should treat it as a machine-readable blueprint and produce agent `.md` files that strictly enforce the JSON output schema.  
- The Planner will not publish anything on LinkedIn/Upwork automatically — drafts only.  
- For best results, supply `inputs/resume.pdf` and `inputs/linkedin_url.txt` before first-run.

---

# 20. Footer — quick checklist for you to drop into `inputs/` (copy/paste)
```
[ ] inputs/resume.pdf OR inputs/resume.md
[ ] inputs/linkedin_url.txt  (single-line with your LinkedIn public URL)
[ ] inputs/upwork_url.txt    (optional)
[ ] PGVECTOR_URL or PINECONE_KEY in env if you want vector memory
[ ] GitHub token in CI secrets for PR commenting
```

Save this file as `claude-subagents-research-and-setup.md`.  
When you are ready, I (the Planner) will: generate the 16 agent `.md` files, scripts, CI skeleton, and run a dry bootstrap using the sample instruction described in Section 13 — then present the generated files for you to copy into `.claude/agents/` and run.

If you want me to proceed **right now** and emit all 16 `.md` agent files + `scripts/install_claude_code.sh` + `ci/claude_pr_job.yml` + `scripts/persist_summary.sh`, I will generate them in the next message as separate copy-paste blocks.

