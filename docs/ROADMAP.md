# Par1kKronus Roadmap

## v4.0 — Complete
- 10 agents + 24 skills + 9 MCP servers + 4 teams
- Telegram channel with pairing and allowlist
- Global install with second-brain PARA structure
- Directive skill instructions that execute instead of describe

## v4.1 — Telegram as Full Control Plane ✅

### Multi-Project Routing via Group Chats ✅
- Node.js/Bun daemon (`daemon/`) manages per-project Claude Code sessions
- Telegram groups mapped to project directories via `~/.claude/channels/telegram/projects.json`
- `kronus-init.sh` registers projects with `--group <id>`
- `kronus-daemon.sh` manages daemon lifecycle (start/stop/status/logs)
- Session continuity via `claude -p --resume $session_id --output-format stream-json`

### Interactive Prompts via Telegram ✅
- Claude's AskUserQuestion prompts forwarded to Telegram as inline keyboard buttons
- MCQ questions rendered with A/B/C/D buttons
- Yes/No questions rendered with two buttons
- Free-text questions sent as regular messages
- 2-minute timeout with automatic fallback
- Replaced PTY parsing approach with headless stream-json (more reliable)

### Reduce Approval Friction ✅
- Expanded `permissions.allow` with 30+ safe command patterns
- Per-project permission profiles in `projects.json` (allowedTools, permissionMode)
- `pre-bash-check.sh` hook blocks dangerous operations as defense in depth
- Default permissionMode is `"default"` — opt into `"acceptEdits"` per project

## v4.2 — Frictionless Setup + Business Automation

### Bot Commands for Session Control ✅ (implemented in v4.1)
- `/mode`, `/new`, `/stop`, `/resume`, `/sessions`, `/status`, `/trust`, `/help`
- Photo and document upload support
- Implemented in `daemon/src/telegram-router.ts`

### Merge v4 → main
- Verify stability after Telegram testing
- Merge v4 branch into main
- Tag v4.1.0 release

## v4.2 — Onboarding, Session Intelligence & Collaborator Mode ✅

### Easy Project Onboarding from Existing Terminal Sessions ✅
- `/setup` command in a new Telegram group
- Daemon scans running `claude` processes on the system, shows their cwds
- User picks which terminal session to connect: `/setup 1` (by index) or `/setup /path/to/project`
- Auto-registers the group in access.json + projects.json in one step
- `/setup` creator auto-becomes group admin
- If sessions exist on disk, grabs the most recent session_id for `--resume`

### Full Session Management from Telegram ✅
- `/sessions` shows daemon sessions + terminal processes + recent disk sessions
- `/resume <session_id>` attaches to ANY Claude session (terminal or daemon)
- `/switch <session_id>` changes which session this group talks to without starting fresh
- `/history` shows past session IDs for this group (stored in session-history.json)
- Session IDs displayed as short 8-char IDs for easy copy-paste
- Disk session discovery: reads `~/.claude/projects/<mangled-path>/` for `.jsonl` files

### Collaborator Mode (Multi-User Groups) ✅
- Auto-activates when group has >2 members (user + bot + others)
- In collaborator mode: only `/c <message>` forwarded to Claude
- Regular messages are human-to-human chat (bot ignores them)
- `/c` with a reply → sends the replied message + additional text to Claude
- Bot shows typing indicator while Claude is working
- `/collab list/add/remove` for access control
- `/collab on/off/auto` for explicit mode control
- New collaborator approval flow via inline keyboard buttons
- Global `allowFrom` users are always admins across all groups

### UX Improvements ✅
- `/menu` — interactive command menu with emoji inline buttons
- `/setup` pins a quick-start intro message to the group
- Markdown formatting for responses (with plain text fallback)
- Session persistence across daemon restarts
- Transcripts saved to disk for review
- Auto-commit + push after each session

### Daemon Separation ✅ (stability fix)
- Daemon moved to separate repo: `github.com/par1kahl/kronus-daemon`
- Installed at `~/.claude/daemon/` — isolated from project code
- Prevents self-modification: Claude sessions can't edit daemon source
- See `docs/v4.1-youtube-content.md` for the full story

### New Files
- `daemon/src/session-discovery.ts` — Disk/terminal session scanning, session history
- `daemon/src/collaborator.ts` — Collaborator mode logic, approval flow, member count caching

## v4.3 — Persistent Sessions & Streaming

### Persistent Claude Sessions (stream-json input)
**Problem:** Current model spawns a new `claude -p` per message, exits, resumes via `--resume`. Each invocation has 2-3s startup overhead and loses mid-turn interactivity.
**Solution:** Use `--input-format stream-json --output-format stream-json` to keep one Claude process alive per group. Feed messages via stdin, read responses from stdout. True persistent sessions like the terminal.
- One long-running Claude process per group (not fire-and-forget)
- Write `{"type":"user","message":"..."}` to stdin for each user message
- Read stream-json responses continuously
- No `--resume` needed — session state lives in the running process
- Falls back to current model if process dies

### Bash Permission Forwarding via Telegram
**Problem:** In fire-and-forget mode (`claude -p`), bash commands either auto-approve or get blocked. No way to see what Claude wants to run and approve/deny from Telegram. Some commands get stuck waiting for terminal approval that never comes.
**Solution:** With persistent sessions, intercept permission prompts from Claude's stdout and forward to Telegram as inline buttons (Approve/Deny). User taps, daemon writes response to stdin, Claude continues.
- Show the exact command: "Claude wants to run: `npx create-next-app@latest . --typescript`"
- Approve / Deny / Approve All (for session) buttons
- Timeout falls back to deny (safe default)
- Track which commands were approved per session for audit

### Self-Contained Responses (workaround until persistent sessions)
- Current: prepend `[TELEGRAM MODE]` instruction to every message
- Problem: Claude references "above" content that user never saw (intermediate output)
- v4.3 fix: persistent sessions eliminate this — user sees everything in real-time

### Stream Responses to Telegram in Real-Time ⚠️ (CLI limitation)
**Problem:** Long responses leave user staring at "typing..." for 30-60s.
**Finding:** Claude CLI's stream-json sends full content blocks, not token-level deltas. `--include-partial-messages` doesn't produce incremental streaming with `--input-format stream-json`. Real-time text streaming not possible with current CLI.
**Workaround:** Typing indicator + tool use status updates (📖 Reading, ✏️ Editing, 🔧 Running) give visibility into what Claude is doing. User sees activity, not blank screen.
**Future:** If Claude CLI adds token-level streaming to `--input-format stream-json`, enable partial text edits in Telegram.

### Google Drive Integration for Document Sharing
**Problem:** Claude creates docs/proposals/reports locally. Hard to share from phone — files are on the Mac, not accessible to teammates.
**Solution:** Sync documents to Google Drive with sharing controls.
- Google Drive folder: `kronus/` mirrors local paths (e.g., `desktop/par1k/xyz` → `kronus/par1k/xyz`)
- Only docs/reports/proposals synced — NOT code files (those are on git)
- Manual trigger: "save this to drive" or "share this with email@example.com"
- Per-file sharing: "share proposal.md with john@email.com" → edit access to that file only, not the whole folder
- Collaborators in Telegram groups = known people, so edit access by default
- Uses Google Drive API or Google Workspace MCP server
- Commands: `/share <file> <email>`, `/drive save <file>`, `/drive list`

## v4.4 — Daemon Dashboard UI

### Web Dashboard for Daemon Monitoring
- Local web UI (localhost) showing real-time daemon state
- Live view of active sessions: which groups, which projects, running/idle
- Session logs: see what Claude is doing per project (tool calls, responses)
- Token usage tracking per project/session (cost visibility)
- projects.json editor — add/remove/configure projects from the UI
- access.json editor — manage who can message the bot
- Daemon controls: start/stop/restart, view logs
- Tech: lightweight (Hono/Elysia + HTMX or simple React), served by the daemon process itself

## v4.5 — Business Automation & Integrations

### Proposal Context System
- Store past proposals, client preferences, project templates in second-brain
- `/upwork-proposal` pulls from past successful proposals for similar jobs
- Learn and adapt to user's writing style over time
- Template library for different project types (RAG, full-stack, consulting)

### Google Calendar Sync
- Todos and deadlines from meeting-notes auto-added to Google Calendar
- Daily briefing pulls from calendar for today's schedule
- Invoice due dates added to calendar
- Requires Google Calendar MCP server (community: @alanxchen/google-workspace-mcp)

### Lead Pipeline
- `/lead-qualify` scores flow into a tracking system (Linear or Notion)
- Follow-up reminders via Telegram ("You qualified lead X 3 days ago — follow up?")
- Win/loss tracking for proposal success rate

## v4.6 — Claude Code as a Service

### Remote/Server Deployment
- Run the daemon + Claude Code on a remote server (VPS/cloud)
- No local Mac required — Telegram talks to a server running Claude
- Persistent sessions that survive laptop sleep/shutdown
- SSH key management for git operations on the server
- Project syncing: git clone on server, push results back
- Auth: Telegram access control is the auth layer
- Cost: track API usage per project for client billing
- Multi-user: multiple people can use the same server instance
- Deploy via Docker or systemd service

## Future Ideas (Unscheduled)
- Brave Search API integration (when free tier available)
- GitHub token with fine-grained scopes for PR automation
- Notion MCP for knowledge base management
- Client-packaged ZIP plugins (ship skills to clients)
- Cron-based scheduled briefings via Telegram
