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

## v4.3 — Persistent Sessions & Permission Forwarding ✅

### Persistent Claude Sessions ✅
- One long-running Claude process per group via `--input-format stream-json`
- Messages sent via stdin NDJSON, responses read continuously
- Auto-restart on process death, falls back gracefully
- Session state lives in running process — no `--resume` needed within session

### Permission Forwarding ✅
- Detects `permission_denials` in result events
- Shows Approve / Always Allow / Deny buttons in Telegram
- Deduplicated, bash-only (non-bash tools auto-allowed)
- "Always Allow" persists to projects.json

### Formatting & UX Fixes ✅
- Fixed double HTML conversion (persistent-session → router)
- Fixed nested bold tags in headings
- Added table conversion for Telegram
- `[TELEGRAM MODE]` prefix for self-contained responses
- `registerProject` defaults: Bash + acceptEdits for all new projects

### Streaming ⚠️ (CLI limitation)
- Claude CLI sends full content blocks, not token-level deltas
- Real-time text streaming not possible with current `--input-format stream-json`
- Workaround: typing indicator + tool use status updates (📖 ✏️ 🔧 🔍 🤖)

### Google Drive Module (built, needs GCP setup to test)
- `google-drive.ts` — service account auth, upload, share
- `/drive <file>` and `/share <file> <email>` commands ready
- Mirrors local paths to Kronus/ folder in Drive

## v4.4 — Google Drive + Dashboard UI

### Google Drive Setup & Testing
- Set up GCP service account, enable Drive API
- Create Kronus/ folder, share with service account
- Test `/drive` and `/share` commands end-to-end
- Auto-upload docs/proposals when requested from Telegram

### Daemon Dashboard UI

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

## v4.6 — Open Source Onboarding (Share Kronus)

### Self-Setup for Anyone
**Problem:** Kronus is hardcoded for Par1k's setup — paths, bot token, project structure. A friend or team member can't clone the repo and get their own Kronus running.
**Solution:** A guided onboarding flow that sets up Kronus from scratch for any user.

#### One-Command Install
```bash
git clone https://github.com/par1kahl/claude-kronus.git
cd claude-kronus && ./scripts/install.sh
```
- Interactive setup wizard: bot token, name, first project
- Auto-creates `~/.claude/` structure, daemon, configs
- No hardcoded paths or user-specific assumptions

#### Onboarding Flow
1. **Bot setup:** Paste Telegram bot token → saved to `.env`
2. **Name your Kronus:** Choose a name (default: "Kronus") — used in messages
3. **First project:** Select a directory or create one
4. **First group:** Instructions to create Telegram group + add bot
5. **Test:** Send a message → verify it works

#### Repo Structure for Distribution
- Separate user config from system code (no user data in git)
- `config.example.json` templates for projects, access, MCP
- `.env.example` for tokens
- All paths relative or configurable
- README with step-by-step setup guide
- Docker option for zero-dependency install

#### What Stays Personal (not in repo)
- Bot token (`.env`)
- `access.json` (who can message)
- `projects.json` (which projects mapped)
- `session-history.json`
- `transcripts/`
- `google-drive-key.json`

#### What Ships in Repo
- All skills (19+), agents (10), rules, teams
- Daemon source code (kronus-daemon repo)
- Scripts (install, daemon management)
- MCP config templates
- Documentation

## v5.0 — Claude Code as a Service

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
- Cron-based scheduled briefings via Telegram
