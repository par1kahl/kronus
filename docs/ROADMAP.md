# Par1kKronus Roadmap

## v4.0 — Complete
- 10 agents + 24 skills + 9 MCP servers + 4 teams
- Telegram channel with pairing and allowlist
- Global install with second-brain PARA structure
- Directive skill instructions that execute instead of describe

## v4.1 — Telegram as Full Control Plane

### Multi-Project Routing via Group Chats
**Problem:** All messages go to one bot = one chat. Multiple projects = mess.
**Solution:** One bot, multiple Telegram groups, each mapped to a project.

- Create Telegram groups per project ("Kronus", "ClientX", "Personal")
- Add @kronus_par1k_bot to each group
- Build routing layer: group_id → project directory → Claude session
- Bot detects which group a message came from, routes to correct terminal
- Project mapping stored in `~/.claude/channels/telegram/projects.json`
- Auto-create group when running `kronus init` in a new project

### Telegram-Based Permission Approvals
**Problem:** Claude Code permission prompts only appear on laptop terminal. Can't approve from phone.
**Solution:** Hook that forwards permission requests to Telegram.

- Build `PermissionRequest` hook that intercepts approval prompts
- Send to Telegram: "Claude wants to run: `npm test` — Reply Y or N"
- User replies Y/N from Telegram
- Hook forwards response back to Claude session
- Fallback: if no response in 30s, fall through to terminal prompt
- Pre-approve safe commands globally to minimize prompts

### Reduce Approval Friction (immediate)
- Expand global `permissions.allow` list for common safe commands
- Set `defaultMode: "acceptEdits"` for trusted projects
- Only block truly dangerous operations (rm -rf, force push, sudo)

## v4.2 — Business Automation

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
