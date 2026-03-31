# v5.5 Onboarding Overhaul — Status

## Completed

### Phase 1: Positioning & Branding
- [x] README rewritten — "Your AI that builds, remembers, and works across everything"
- [x] install.sh — non-technical welcome text and labels
- [x] Telegram /help — plain English with tips
- [x] Daemon version strings — v5.5, no "Control Plane"
- [x] Phavella references removed (verified clean)

### Phase 2: Interview & Setup Rewrite
- [x] 5-question conversational interview in install.sh
- [x] 8 profession templates (developer, researcher, lawyer, consultant, business, writer, student, default)
- [x] Profession-specific folder structures and starter notes with wikilinks
- [x] Conditional Telegram setup (only if user wants phone access)
- [x] First-run brain scan with plain language output
- [x] BRAIN_ROOTS auto-configured in ~/.kronus/.env
- [x] Personalized AI profile based on profession

### Phase 3: Brain Setup for Non-Technical Users
- [x] Profession folders mapped to PARA types (Cases→project, Papers→resource, etc.)
- [x] 13 MCP tool descriptions rewritten in plain English
- [x] Graph UI labels: "Active Work" / "Topics" / "Reference" / "My Notes" / "AI Memories"
- [x] Detail panel: "Category" not "Type", "Location" not "Path"

### Phase 4: Telegram Welcome Flow
- [x] /start command — personalized welcome with profession-agnostic suggestions
- [x] /brain command — quick access to knowledge graph
- [x] my_chat_member handler — welcome when bot joins a group
- [x] /menu updated with non-technical labels
- [x] /setup pinned intro rewritten

### Phase 5: Dashboard First-Run Experience
- [x] Brain page empty state — 3-step getting started guide
- [x] Non-technical labels: "Your Notes" / "AI Memories" / "Unconnected"
- [x] Overview page: "Active" / "Conversations" / "AI Usage" / "Messages"
- [x] "App Marketplace" not "Hub Server"

### Phase 6: Config Modernization
- [x] .env.example — KRONUS_PROFESSION, BRAIN_ROOTS, BRAIN_DB, BRAIN_UI_PORT
- [x] docker-compose.yml — knowledge graph port, brain volumes, plain comments
- [x] kronus-init.sh — friendlier language and descriptions

### Phase 7: Documentation Overhaul
- [x] SETUP.md rewritten — simple quickstart + advanced sections
- [x] Profession guides: researcher, lawyer, consultant, writer, student

### Phase 8: Validation
- [ ] Existing user test (kronus-par1k) — re-run on Parik's setup
- [ ] New user test (kronus) — clean install as lawyer, researcher, student
- [ ] Language audit — every user-facing string checked
