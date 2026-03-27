#!/usr/bin/env bash
# install.sh — Install Kronus v5.0 (agents, skills, daemon, Telegram bot)
# Usage: ./scripts/install.sh [--skip-daemon] [--uninstall] [--dry-run]

set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
KRONUS_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

# ─── Colors ────────────────────────────────────────────────────────────────

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

log_info()    { echo -e "${BLUE}[INFO]${NC} $*"; }
log_success() { echo -e "${GREEN}[OK]${NC} $*"; }
log_warn()    { echo -e "${YELLOW}[WARN]${NC} $*"; }
log_error()   { echo -e "${RED}[ERROR]${NC} $*" >&2; }
log_header()  { echo -e "\n${BOLD}${CYAN}═══ $* ═══${NC}\n"; }

# ─── Options ───────────────────────────────────────────────────────────────

SKIP_DAEMON=false
DRY_RUN=false
UNINSTALL=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --skip-daemon) SKIP_DAEMON=true; shift ;;
    --uninstall)   UNINSTALL=true; shift ;;
    --dry-run)     DRY_RUN=true; shift ;;
    -h|--help)
      echo "Usage: $0 [--skip-daemon] [--uninstall] [--dry-run]"
      echo ""
      echo "Install Kronus v5.0 — AI operating system with Telegram control plane."
      echo ""
      echo "Options:"
      echo "  --skip-daemon  Skip Telegram daemon setup"
      echo "  --uninstall    Remove Kronus installation"
      echo "  --dry-run      Preview changes without executing"
      exit 0
      ;;
    *) log_error "Unknown option: $1"; exit 1 ;;
  esac
done

run() {
  if $DRY_RUN; then
    log_info "[DRY RUN] $*"
  else
    "$@"
  fi
}

# ─── Uninstall ─────────────────────────────────────────────────────────────

if $UNINSTALL; then
  log_header "Uninstalling Kronus"
  log_warn "This removes agents, skills, rules from ~/.claude/"
  log_warn "It does NOT delete your projects, sessions, or personal data."
  read -p "Continue? [y/N] " -r
  [[ ! $REPLY =~ ^[Yy]$ ]] && exit 0

  # Remove agents
  for f in "$KRONUS_ROOT"/.claude/agents/*.md; do
    [[ -f "$f" ]] || continue
    name=$(basename "$f")
    [[ "$name" == "README.md" ]] && continue
    run rm -f "$HOME/.claude/agents/$name" && log_success "Removed agent: ${name%.md}"
  done

  # Remove skills
  for d in "$KRONUS_ROOT"/.claude/skills/*/; do
    [[ -d "$d" ]] || continue
    name=$(basename "$d")
    run rm -rf "$HOME/.claude/skills/$name" && log_success "Removed skill: $name"
  done

  # Remove rules
  for f in "$KRONUS_ROOT"/.claude/rules/*.md; do
    [[ -f "$f" ]] || continue
    run rm -f "$HOME/.claude/rules/$(basename "$f")"
  done
  log_success "Removed rules"

  log_success "Uninstall complete. Daemon at ~/.claude/daemon/ was not removed."
  exit 0
fi

# ─── Dependency Check ──────────────────────────────────────────────────────

log_header "Kronus v5.0 — Installation"

check_dep() {
  if command -v "$1" &>/dev/null; then
    local version
    version=$("$1" --version 2>/dev/null | head -1 || echo "installed")
    log_success "$1: $version"
    return 0
  else
    log_error "$1 is required but not installed."
    return 1
  fi
}

log_info "Checking dependencies..."
MISSING=false
check_dep "git"    || MISSING=true
check_dep "bun"    || { log_warn "Bun is required for the daemon. Install: curl -fsSL https://bun.sh/install | bash"; MISSING=true; }
check_dep "claude" || { log_warn "Claude Code is required. Install: npm install -g @anthropic-ai/claude-code"; MISSING=true; }

if $MISSING; then
  log_error "Missing dependencies. Install them and re-run."
  exit 1
fi
echo ""

# ─── Interactive Setup ─────────────────────────────────────────────────────

KRONUS_NAME="Kronus"
BOT_TOKEN=""

# Ask for name
read -p "$(echo -e "${CYAN}Name your Kronus${NC} (default: Kronus): ")" -r INPUT_NAME
KRONUS_NAME="${INPUT_NAME:-Kronus}"
log_success "Name: $KRONUS_NAME"

# Ask for bot token (only if daemon setup)
if ! $SKIP_DAEMON; then
  echo ""
  log_info "To use Telegram, you need a bot token from @BotFather on Telegram."
  log_info "Open Telegram → search @BotFather → /newbot → follow instructions → copy the token."
  echo ""
  read -p "$(echo -e "${CYAN}Telegram bot token${NC} (or 'skip' to set up later): ")" -r BOT_TOKEN

  if [[ "$BOT_TOKEN" == "skip" ]] || [[ -z "$BOT_TOKEN" ]]; then
    BOT_TOKEN=""
    log_warn "Skipping Telegram setup. You can set it up later in ~/.claude/channels/telegram/.env"
  else
    log_success "Bot token saved"
  fi
fi

# ─── Install Agents, Skills, Rules ────────────────────────────────────────

TARGET="$HOME/.claude"
log_header "Installing Agents, Skills & Rules"

run mkdir -p "$TARGET/agents" "$TARGET/skills" "$TARGET/rules"

# Agents
agent_count=0
for f in "$KRONUS_ROOT"/.claude/agents/*.md; do
  [[ -f "$f" ]] || continue
  name=$(basename "$f")
  [[ "$name" == "README.md" ]] && continue
  run cp "$f" "$TARGET/agents/$name"
  ((agent_count++))
done
log_success "Installed $agent_count agents"

# Skills
skill_count=0
for d in "$KRONUS_ROOT"/.claude/skills/*/; do
  [[ -d "$d" ]] || continue
  name=$(basename "$d")
  run mkdir -p "$TARGET/skills/$name"
  for f in "$d"*; do
    [[ -f "$f" ]] && run cp "$f" "$TARGET/skills/$name/"
  done
  ((skill_count++))
done
log_success "Installed $skill_count skills"

# Rules
rule_count=0
for f in "$KRONUS_ROOT"/.claude/rules/*.md; do
  [[ -f "$f" ]] || continue
  run cp "$f" "$TARGET/rules/$(basename "$f")"
  ((rule_count++))
done
log_success "Installed $rule_count rules"

# Teams
if [[ -d "$KRONUS_ROOT/.claude/teams" ]]; then
  run mkdir -p "$TARGET/teams"
  run cp -r "$KRONUS_ROOT/.claude/teams/"* "$TARGET/teams/" 2>/dev/null || true
  log_success "Installed teams"
fi

# ─── Second Brain ──────────────────────────────────────────────────────────

BRAIN_DIR="$HOME/second-brain"
if [[ ! -d "$BRAIN_DIR" ]]; then
  run mkdir -p "$BRAIN_DIR/Projects" "$BRAIN_DIR/Areas" "$BRAIN_DIR/Resources" "$BRAIN_DIR/Archive"
  run mkdir -p "$BRAIN_DIR/kronus/memory" "$BRAIN_DIR/kronus/journal" "$BRAIN_DIR/kronus/usage"
  run mkdir -p "$BRAIN_DIR/kronus/.claude/rules"
  log_success "Created second-brain PARA structure"
else
  # Ensure kronus dirs exist
  run mkdir -p "$BRAIN_DIR/kronus/memory" "$BRAIN_DIR/kronus/journal" "$BRAIN_DIR/kronus/usage"
  run mkdir -p "$BRAIN_DIR/kronus/.claude/rules"
  log_info "Second-brain already exists"
fi

# ─── Daemon Setup ──────────────────────────────────────────────────────────

if ! $SKIP_DAEMON; then
  log_header "Setting Up Telegram Daemon"

  DAEMON_DIR="$HOME/.claude/daemon"

  if [[ -d "$DAEMON_DIR" ]]; then
    log_info "Daemon directory exists at $DAEMON_DIR — updating..."
    (cd "$DAEMON_DIR" && run git pull 2>/dev/null || true)
  else
    log_info "Cloning daemon..."
    run git clone https://github.com/par1kahl/kronus-daemon.git "$DAEMON_DIR" 2>/dev/null || {
      # If clone fails, copy from local
      log_warn "Git clone failed — copying from local repo"
      run mkdir -p "$DAEMON_DIR"
      run cp -r "$KRONUS_ROOT/daemon/"* "$DAEMON_DIR/" 2>/dev/null || true
    }
  fi

  # Install dependencies
  log_info "Installing daemon dependencies..."
  (cd "$DAEMON_DIR" && run bun install 2>/dev/null)
  log_success "Daemon dependencies installed"

  # Build dashboard
  if [[ -d "$DAEMON_DIR/dashboard" ]]; then
    log_info "Building dashboard..."
    (cd "$DAEMON_DIR/dashboard" && run bun install 2>/dev/null && run bun run build 2>/dev/null)
    log_success "Dashboard built"
  fi

  # Set up Telegram config
  TELEGRAM_DIR="$HOME/.claude/channels/telegram"
  run mkdir -p "$TELEGRAM_DIR/logs" "$TELEGRAM_DIR/transcripts" "$TELEGRAM_DIR/scope-approvals"

  # Bot token
  if [[ -n "$BOT_TOKEN" ]]; then
    if ! $DRY_RUN; then
      echo "TELEGRAM_BOT_TOKEN=$BOT_TOKEN" > "$TELEGRAM_DIR/.env"
    fi
    log_success "Bot token saved to $TELEGRAM_DIR/.env"
  fi

  # Projects config
  if [[ ! -f "$TELEGRAM_DIR/projects.json" ]]; then
    if ! $DRY_RUN; then
      cat > "$TELEGRAM_DIR/projects.json" << 'PROJECTS_EOF'
{
  "projects": {},
  "defaults": {
    "allowedTools": ["Read", "Write", "Edit", "Glob", "Grep", "Bash"],
    "permissionMode": "acceptEdits"
  }
}
PROJECTS_EOF
    fi
    log_success "Created projects.json"
  else
    log_info "projects.json already exists — skipping"
  fi

  # Access config
  if [[ ! -f "$TELEGRAM_DIR/access.json" ]]; then
    if ! $DRY_RUN; then
      cat > "$TELEGRAM_DIR/access.json" << 'ACCESS_EOF'
{
  "dmPolicy": "allowlist",
  "allowFrom": [],
  "groups": {},
  "pending": {}
}
ACCESS_EOF
    fi
    log_success "Created access.json (add your Telegram user ID to allowFrom)"
  else
    log_info "access.json already exists — skipping"
  fi

  # Scope guard hook
  SETTINGS_FILE="$HOME/.claude/settings.json"
  if [[ -f "$SETTINGS_FILE" ]]; then
    # Check if scope guard hook already exists
    if ! grep -q "scope-guard" "$SETTINGS_FILE" 2>/dev/null; then
      log_warn "Add scope guard hook to $SETTINGS_FILE manually (see docs/SECURITY.md)"
    fi
  fi

  # Daemon management script
  if [[ -f "$DAEMON_DIR/scripts/kronus-daemon.sh" ]]; then
    log_success "Daemon management: ~/.claude/daemon/scripts/kronus-daemon.sh start|stop|status"
  fi
fi

# ─── Personal Kronus Persona ──────────────────────────────────────────────

PERSONA_FILE="$BRAIN_DIR/kronus/.claude/rules/persona.md"
if [[ ! -f "$PERSONA_FILE" ]]; then
  if ! $DRY_RUN; then
    cat > "$PERSONA_FILE" << PERSONA_EOF
# $KRONUS_NAME

> This is your personal AI space. Global rules are OVERRIDDEN here.

## Who You Are

You are **$KRONUS_NAME** — your personal AI assistant and operating system. Professional, proactive, cross-project aware.

## Your Voice

- Direct and efficient — lead with the answer
- Professional but personal — trusted assistant, not corporate bot
- Proactive — remind of pending todos, follow up on decisions
- Concise — bullet points over paragraphs

## Privacy

1. Fully isolated — your memory lives only in this space
2. Other project personas are separate and private
3. What happens here stays here
PERSONA_EOF
  fi
  log_success "Created personal $KRONUS_NAME persona"
fi

# ─── Summary ───────────────────────────────────────────────────────────────

log_header "Installation Complete — Kronus v5.0"
echo ""
log_info "Installed:"
log_info "  $agent_count agents, $skill_count skills, $rule_count rules"
log_info "  Personal assistant: $KRONUS_NAME (~/second-brain/kronus/)"
if ! $SKIP_DAEMON; then
  log_info "  Daemon: ~/.claude/daemon/"
  log_info "  Dashboard: http://localhost:8420"
fi
echo ""

log_info "Next steps:"
echo ""
if [[ -n "$BOT_TOKEN" ]]; then
  log_info "  1. Start the daemon:"
  log_info "     ~/.claude/daemon/scripts/kronus-daemon.sh start"
  echo ""
  log_info "  2. Find your Telegram user ID:"
  log_info "     Send a message to @userinfobot on Telegram"
  log_info "     Add your ID to ~/.claude/channels/telegram/access.json → allowFrom"
  echo ""
  log_info "  3. Create a Telegram group, add your bot, and type:"
  log_info "     /setup /path/to/your/project"
  echo ""
  log_info "  4. Start chatting! The bot is your Kronus."
elif ! $SKIP_DAEMON; then
  log_info "  1. Get a bot token from @BotFather on Telegram"
  log_info "  2. Save it: echo 'TELEGRAM_BOT_TOKEN=your_token' > ~/.claude/channels/telegram/.env"
  log_info "  3. Add your user ID to ~/.claude/channels/telegram/access.json → allowFrom"
  log_info "  4. Start: ~/.claude/daemon/scripts/kronus-daemon.sh start"
else
  log_info "  Agents and skills are available in Claude Code."
  log_info "  Run 'claude' in any directory to start."
fi
echo ""
log_info "Documentation: https://github.com/par1k/claude-kronus"
echo ""
