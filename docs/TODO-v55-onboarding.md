# TODO: Interview & Onboarding Overhaul for v5.5

## Context
With v5.5 cross-project knowledge, multi-root brain, and the full v5.3 platform + v5.4 knowledge graph, the new user setup interview needs a complete overhaul to reflect current features, branding, and user types.

## Key Changes Needed

### 1. Brain Setup (NEW for v5.5)
- Ask if user wants personal brain (`~/second-brain/`) — create directory if yes
- Ask if user wants project memory indexing (`~/.claude/projects/`) — auto-detected
- Configure `BRAIN_ROOTS` env var if custom paths
- Explain the two-brain concept: personal notes vs Claude session memories
- Show brain health after first scan

### 2. User Type Detection (UPDATE)
- Solo developer → personal brain + project memories
- Team/agency → personal brain + project memories + hub connection
- Enterprise → all above + custom roots + compliance settings
- Student/learner → simplified setup, personal brain only

### 3. Feature Discovery Flow (UPDATE)
- v5.3: Hub, Connect, marketplace, relay — ask if self-hosted or cloud
- v5.4: Knowledge graph, brain-mcp — auto-enable, show graph preview
- v5.5: Cross-project search, source filters — explain personal vs project
- Telegram daemon — optional, ask if user wants mobile control plane
- MCP servers — which external tools to connect (GitHub, Slack, Linear, etc.)

### 4. Branding Updates (UPDATE)
- Remove any remaining Phavella references
- Kronus branding throughout: kronus.tech domain
- Dashboard at :8420, Brain at :4242
- Update welcome messages, ASCII art, help text

### 5. Interview Questions to Add/Update
- "Do you take notes? Where?" → configure brain root
- "Do you use Claude Code across multiple projects?" → enable project memory indexing
- "Do you want your AI to remember context across projects?" → explain cross-project knowledge
- "Solo or team?" → hub setup path
- "Which tools do you use daily?" → MCP server selection

### 6. Setup Script Changes (`scripts/`)
- `kronus-init.sh` → add brain root setup, BRAIN_ROOTS config
- `setup.sh` or first-run wizard → brain scan + health check
- Docker Compose → volume mounts for brain roots
- `.env.example` → add BRAIN_ROOTS, BRAIN_DB, BRAIN_UI_PORT

### 7. Dashboard First-Run Experience
- Brain page: show "Getting Started" if 0 notes indexed
- Suggest creating first note via `brain_create`
- Show project memory count even if personal brain is empty
- Link to documentation

### 8. Files to Update
- `scripts/kronus-init.sh` — brain root setup
- `templates/` — onboarding templates if they exist
- `global/` — global install scripts
- `daemon/src/` — welcome message in Telegram
- `README.md` — updated quickstart with brain setup
- `.claude/settings.json` — brain-mcp server config
- `docker-compose.yml` — brain volume mounts
- `config/.env.example` — new env vars

## Testing Strategy
- **kronus-par1k**: Test on existing setup (has 8 personal notes + 90 project memories)
- **kronus**: Test with fresh user onboarding (clean install, no existing data)

## Priority
HIGH — this blocks the public beta release. New users need a smooth first-run experience that showcases the knowledge graph and cross-project features.
