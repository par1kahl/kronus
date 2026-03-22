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

## v4.2 — Onboarding, Session Intelligence & Collaborator Mode

### Easy Project Onboarding from Existing Terminal Sessions
**Problem:** User already has Claude sessions running in terminal for various projects. Creating Telegram groups and mapping them manually is friction.
**Solution:**
- `/setup` command in a new Telegram group
- Daemon scans running `claude` processes on the system, shows their cwds
- User picks which terminal session to connect: `/setup 1` (by index) or `/setup /path/to/project`
- Auto-registers the group in access.json + projects.json in one step
- If a Claude session is running in that dir, grab its session_id for `--resume`

### Full Session Management from Telegram
**Problem:** Can't list terminal sessions, switch between them, or start specific sessions from Telegram.
**Solution:**
- `/sessions` shows both daemon sessions AND terminal `claude` processes (with PIDs, cwds, session IDs)
- `/resume <session_id>` attaches to ANY Claude session (terminal or daemon)
- `/switch <session_id>` changes which session this group talks to without starting fresh
- `/history` shows past session IDs for this group (stored in a sessions log file)
- Session IDs displayed as short 8-char IDs for easy copy-paste
- Terminal sessions: daemon reads `~/.claude/projects/*/sessions/` to find session IDs by project path

### Collaborator Mode (Multi-User Groups)
**Problem:** Want to add a friend/colleague to a Telegram group for joint work. Currently, all messages go to Claude.
**Solution:**
- When group has >2 members (user + bot), switch to **collaborator mode** automatically
- In collaborator mode: only messages starting with `/c` are forwarded to Claude
- Regular messages are human-to-human chat (bot ignores them)
- `/c analyze the auth module` → forwarded to Claude, response posted in group
- `/c` with a reply → sends the replied message + any additional text to Claude
- Bot shows a typing indicator while Claude is working
- Collaborators can also use bot commands: `/mode`, `/status`, `/sessions`
- Access control: group's `allowFrom` in access.json controls who can talk to Claude
- New collaborator sends any /c message → bot prompts group admin to approve
- `/collab add <user_id>` / `/collab remove <user_id>` for manual management
- `/collab list` shows who has Claude access in this group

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

## v4.3 — Voice & Media

### Voice Message Transcription
- Transcribe Telegram voice messages using Whisper API or similar
- Process transcribed text as normal commands/notes
- Send meeting recordings → get action items back

### Image/Screenshot Processing
- Send screenshots of error messages → Claude analyzes
- Send design mockups → frontend-dev agent implements
- Already partially works (Claude can read images)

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

## v4.5 — Claude Code as a Service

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
