# Technical Solution — Par1kKronus Claude Code System

**Filename to save:** `technical_solution.md`

**Purpose:** This is the machine-precise technical plan Claude Code will use to execute all steps and phases from the `master_plan.md`. It describes how each agent, script, and file interacts, and defines the exact order of development, testing, and production execution. It’s both a guide for developers and a reference for Claude Code’s Planner agent.

---

## 1. System Overview
The Par1kKronus Claude Code setup is a modular, terminal-driven, AI-assisted development and business automation environment. It consists of:

1. **The Planner (core brain)** — the top-level orchestrator managing tasks, delegating work to subagents, and maintaining project state.
2. **Subagents** — modular, domain-focused Claude agents, each responsible for a specific area (e.g., AI engineering, frontend, business growth).
3. **Skills** — higher-level groupings of subagents that combine their expertise for multi-step workflows (e.g., the “AI Engineer” skill uses `ai_engineer`, `test_generator`, `test_runner`, and `code_reviewer`).
4. **State & Memory Layer** — YAML/JSON-based session, project, and global summaries that persist between sessions.
5. **Scripts & Automation** — CLI utilities (`install_claude_code.sh`, `save_session.sh`, etc.) to simplify bootstrapping and maintenance.
6. **Open Source Documentation Layer** — structured markdown files for each phase, enabling contributors to replicate or extend the system.

---

## 2. Core Design Philosophy
- **Determinism First:** all engineering subagents run with low temperature (0.0–0.2) for reproducibility.
- **Human Oversight:** all business or outreach outputs are drafts for human review, never auto-published.
- **Modularity:** each agent is self-contained, testable, and replaceable.
- **Transparency:** every action produces a visible file (artifact) in version control.
- **Continuity:** projects are resumable thanks to a unified state model.

---

## 3. Agent Hierarchy & Function Map

| Tier | Agent Name | Role | Tools Allowed | Output Type |
|------|-------------|------|----------------|--------------|
| 1️⃣ | planner | Orchestrates all subagents and manages session state | memory_retriever, file_write | JSON summary, commands |
| 2️⃣ | project_summarizer | Compresses commits & PRs into short summaries | git_read, memory_write | JSON summary |
| 2️⃣ | memory_retriever | Retrieves relevant past context for subagents | vector_query | JSON context bundle |
| 3️⃣ | ai_engineer | Designs RAG pipelines, model selection, evaluation | file_read, vector_query | Code snippets, architecture notes |
| 3️⃣ | test_generator | Auto-creates unit/integration tests | file_read, file_write | Test files |
| 3️⃣ | test_runner | Executes tests and parses failures | shell_exec | JSON report |
| 3️⃣ | code_reviewer | Analyzes diffs for quality & performance | git_read | Review report |
| 3️⃣ | frontend_dev | Builds React/Next/Tailwind components | file_read, file_write | Code diffs |
| 3️⃣ | backend_infra | Handles API, DB, IaC | file_read, file_write | Infrastructure config |
| 3️⃣ | security_auditor | Runs dependency checks & SAST | shell_exec | Security report |
| 3️⃣ | fuzzing_agent | Creates fuzz inputs for APIs | file_read, file_write | Test inputs |
| 4️⃣ | proposal_writer | Creates technical proposals, SOWs, Upwork pitches | memory_query | Markdown documents |
| 4️⃣ | profile_optimizer | Updates LinkedIn/Upwork profiles | memory_query | Text drafts |
| 4️⃣ | seo_writer | Generates keyword & content outlines | memory_query | Blog drafts |
| 4️⃣ | automation_agent | Integrates workflows via n8n | shell_exec | n8n JSON nodes |
| 4️⃣ | meeting_notes | Summarizes transcripts into tasks | memory_write | Notes JSON |
| 4️⃣ | ci_commenter | Posts CI output summaries | git_api | Markdown comments |

---

## 4. State & Memory Architecture

**Files & Purpose:**
```
~/.claude_session/session_state.yaml          # short-term context
par1k_claudekronus/data/global_summary.yaml    # global snapshot
Projects/<namespace>/.claude/memory/project_state.json   # per-project memory
Projects/<namespace>/logs/*.md                 # daily logs
```

**Update cycle:**
- Planner updates `session_state.yaml` on every command.  
- `project_summarizer` writes summaries per commit.  
- `save_session.sh` merges daily summaries → `project_state.json` → `global_summary.yaml`.  
- `planner` reads all states on startup to produce the **Daily Briefing**.

---

## 5. Execution Phases (Claude Code execution plan)

### **Phase 0: Setup and Validation**
- Validate Claude Code CLI installation and authentication.
- Create repo structure from `master_plan.md`.
- Confirm existence of `inputs/` and `.claude/` directories.

### **Phase 1: Agent Generation and Registration**
- Planner reads the agent list from `master_plan.md`.
- Generates `.claude/agents/<agent>.md` files using prebuilt templates.
- Registers agents via Claude Code CLI or local registry.
- Verifies file syntax and output schema compliance (JSON check).

### **Phase 2: Bootstrap Run (Dry-run)**
- Execute Planner command:
  ```bash
  claude-code run planner "Run dry bootstrap test"
  ```
- Create 3 sample tasks (technical, testing, and business domains).
- Save sample outputs to `logs/bootstrap-dryrun.json`.

### **Phase 3: CI & Test Automation**
- Generate `ci/claude_pr_job.yml` workflow.
- Configure PR trigger: `test_generator` → `test_runner` → `ci_commenter`.
- Planner ensures all test artifacts follow naming convention.

### **Phase 4: Project Namespace Setup**
- Bootstrap the first project:
  ```bash
  claude-code run planner "Create new project namespace personalassistant"
  ```
- Create `.claude/memory/project_state.json` and `README.md`.
- Confirm context isolation between multiple namespaces.

### **Phase 5: Vector Memory Integration**
- If `PGVECTOR_URL` or `PINECONE_KEY` present, Planner creates tables/indices.
- If absent, fallback to file-based retrieval (`data/project-summaries/*.json`).

### **Phase 6: Business Agent Expansion**
- Enable `proposal_writer`, `profile_optimizer`, and `seo_writer`.
- Connect `automation_agent` to n8n workflows.
- Create `Projects/Outreach/` for all proposals and outreach tasks.

### **Phase 7: Continuity and Session Management**
- Run daily `save_session.sh` automatically via cron or n8n scheduler.
- On startup, Planner reads all state files and prints **Daily Briefing**.

### **Phase 8: Publish & Collaborate**
- Generate `docs/README-claude-setup.md` and `CONTRIBUTING.md`.
- Create GitHub repository and commit initial snapshot.
- Add issue templates for community agents and improvements.

---

## 6. Data & File Naming Conventions
| File Type | Naming Pattern | Example |
|------------|----------------|----------|
| Artifact | `<namespace>__T<id>__<short-slug>.<ext>` | `personalassistant__T045__auth-tests.patch` |
| Log | `<YYYY-MM-DD>.md` | `2025-11-06.md` |
| Project State | `project_state.json` | `Projects/PersonalAssistant/.claude/memory/project_state.json` |
| Global Summary | `global_summary.yaml` | `data/global_summary.yaml` |
| Session | `session_state.yaml` | `~/.claude_session/session_state.yaml` |

---

## 7. CLI Command Summary (for end users)
| Command | Description |
|----------|-------------|
| `claude-daily` | Restores session and prints daily briefing. |
| `claude-off` | Summarizes all active projects and commits progress. |
| `claude-tasklist` | Lists open tasks sorted by priority. |
| `claude-progress` | Summarizes week progress and open deliverables. |
| `./scripts/install_claude_code.sh` | Creates `.claude/agents/` files and registers agents. |
| `./scripts/save_session.sh` | Saves summaries, commits, and updates memory. |

---

## 8. Security & Permissions Model
- Only `test_runner` and `security_auditor` may execute shell commands.  
- Only `automation_agent` interacts with external workflows (e.g., n8n).  
- All other agents operate in read/write mode on local files.  
- Environment variables (DB/API keys) must never appear in logs or outputs.  
- Planner masks all sensitive tokens from summaries.

---

## 9. Development Rules for Contributors
1. Keep each agent focused and short (one area of expertise per file).  
2. Maintain deterministic outputs for all technical agents.  
3. Use `low temperature` (<0.3) except for creative content agents.  
4. Always log JSON outputs to `logs/agent-activity.log`.  
5. Include a 2-line example usage in every agent `.md` header.

---

## 10. Testing & Validation Procedure
- Run the bootstrap dry-run weekly to ensure schema compliance.  
- Validate all `.claude/agents/*.md` files contain: `system`, `output_format`, and `examples`.  
- Use automated CI job to check:  
  - JSON syntax validity  
  - Missing agent configs  
  - Stale or broken project_state.json files  
- Planner produces a `validation_report.json` for weekly review.

---

## 11. Expansion Roadmap
- **Phase 9** — Add `data_engineer_agent` and `mlops_agent` for deeper AI dev tasks.  
- **Phase 10** — Build an optional lightweight web dashboard to view Daily Briefings visually.  
- **Phase 11** — Integrate personal routines and wellness tracking (Habit Tracker Agent).  
- **Phase 12** — Public documentation site for open-source release (using MkDocs or Docusaurus).

---

## 12. Final Notes
- `technical_solution.md` + `master_plan.md` + `Par1kKronus_explained.md` form the **core trilogy** of your repo.  
- Claude Code (Planner) will use `technical_solution.md` as its guide for executing the build, verifying schema compliance, and running each phase.  
- For open-source readers, this file doubles as a full technical specification.

---

**Next step:** Once this file is saved, we can run the Planner in Claude Code with the command:
```bash
claude-code run planner "Execute technical_solution.md from Phase 0 to Phase 2"
```
This will validate your setup, generate your agents, and prepare the environment for further development.

