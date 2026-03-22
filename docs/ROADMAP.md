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

### Easy Project Registration
- `/setup` command in any Telegram group auto-maps to a project
- User starts a Claude session in a new project dir, types `/setup` in a group → daemon detects cwd and maps it
- Auto-detect project path from running Claude sessions
- Remove need for manual `kronus-init` and `/telegram:access group add`
- One-step: create group → send `/setup` → done

### Telegram Bot Commands for Session Control
- `/mode plan` / `/mode accept` / `/mode default` — switch permission mode mid-conversation
- `/resume <session_id>` — attach daemon to an existing terminal session
- `/sessions` — list all active terminal sessions (scan for running claude processes)
- `/new` — start a fresh session (discard current --resume chain)
- `/stop` — stop the current session for this group

### File & Screenshot Support
- Handle Telegram photo/document uploads in the daemon
- Download files via grammy, save to project directory
- Pass file paths to Claude: "I uploaded screenshot.png, analyze it"
- Support drag-and-drop of code files, logs, error screenshots

### Telegram Permission Grants
- When Claude hits a permission wall in headless mode, detect the error
- Forward to Telegram: "Claude needs permission to run: `npm install` — /allow or /deny"
- `/allow` grants one-time permission, re-runs the command
- `/trust <tool>` adds to the project's allowedTools permanently

### Daemon Skill Support
- Ensure /slash skills work properly in headless mode
- Forward skill triggers (e.g., "standup", "review") correctly
- Test all 19 skills via Telegram
- Handle multi-turn skill chains (e.g., /test = test-gen → test-run)

### Terminal ↔ Telegram Session Bridging
- `claude --resume` in terminal shares session with Telegram group
- Daemon detects running Claude processes and their cwds
- `/attach` in Telegram group links to the running terminal session
- Bidirectional: terminal output appears in Telegram, Telegram messages feed terminal

### Merge v4 → main
- Verify stability after Telegram testing
- Merge v4 branch into main
- Tag v4.1.0 release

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

## Future Ideas (Unscheduled)
- Brave Search API integration (when free tier available)
- GitHub token with fine-grained scopes for PR automation
- Notion MCP for knowledge base management
- Client-packaged ZIP plugins (ship skills to clients)
- Cron-based scheduled briefings via Telegram
- Multi-user support (add team members to Telegram groups)
