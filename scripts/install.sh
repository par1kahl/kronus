#!/usr/bin/env bash
# install.sh — Install Par1kKronus agents globally or locally
# Usage: ./scripts/install.sh [--local] [--uninstall] [--dry-run]

set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
source "${SCRIPT_DIR}/lib/kronus-common.sh"

# ─── Defaults ────────────────────────────────────────────────────────────────

MODE="global"
DRY_RUN=false
UNINSTALL=false

# ─── Parse Arguments ─────────────────────────────────────────────────────────

usage() {
  cat <<EOF
Usage: $(basename "$0") [OPTIONS]

Install Par1kKronus agents and configuration.

Options:
  --local       Install to current project directory only
  --global      Install to ~/.claude/ for system-wide use (default)
  --uninstall   Remove installed agents and configs
  --dry-run     Preview what would be installed without making changes
  -h, --help    Show this help message

Examples:
  $(basename "$0")                  # Global install
  $(basename "$0") --local          # Local install
  $(basename "$0") --dry-run        # Preview changes
  $(basename "$0") --uninstall      # Remove installation
EOF
  exit 0
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --local)    MODE="local"; shift ;;
    --global)   MODE="global"; shift ;;
    --uninstall) UNINSTALL=true; shift ;;
    --dry-run)  DRY_RUN=true; shift ;;
    -h|--help)  usage ;;
    *)          log_error "Unknown option: $1"; usage ;;
  esac
done

# ─── Dry Run Wrapper ─────────────────────────────────────────────────────────

run() {
  if $DRY_RUN; then
    log_info "[DRY RUN] $*"
  else
    "$@"
  fi
}

# ─── Uninstall ───────────────────────────────────────────────────────────────

do_uninstall() {
  log_header "Uninstalling Par1kKronus"

  if [[ "$MODE" == "global" ]]; then
    for agent in "${AGENTS[@]}"; do
      local agent_file="${GLOBAL_AGENTS_DIR}/${agent}.md"
      if [[ -f "$agent_file" ]]; then
        run rm "$agent_file"
        log_success "Removed: $agent_file"
      fi
    done

    # Remove commands
    if [[ -d "$GLOBAL_COMMANDS_DIR" ]]; then
      for cmd_file in "${KRONUS_COMMANDS_DIR}"/*.md; do
        local basename
        basename=$(basename "$cmd_file")
        run rm -f "${GLOBAL_COMMANDS_DIR}/${basename}"
      done
      log_success "Removed global commands"
    fi

    # Remove rules
    if [[ -d "$GLOBAL_RULES_DIR" ]]; then
      for rule_file in "${KRONUS_RULES_DIR}"/*.md; do
        local basename
        basename=$(basename "$rule_file")
        run rm -f "${GLOBAL_RULES_DIR}/${basename}"
      done
      log_success "Removed global rules"
    fi

    # Remove global CLAUDE.md
    run rm -f "${GLOBAL_CLAUDE_DIR}/CLAUDE.md"
    log_success "Removed global CLAUDE.md"
  fi

  log_success "Uninstall complete"
}

if $UNINSTALL; then
  do_uninstall
  exit 0
fi

# ─── Install ─────────────────────────────────────────────────────────────────

do_install() {
  local target_dir

  if [[ "$MODE" == "global" ]]; then
    target_dir="$GLOBAL_CLAUDE_DIR"
    log_header "Installing Par1kKronus globally to ${target_dir}"
  else
    target_dir="${PWD}/.claude"
    log_header "Installing Par1kKronus locally to ${target_dir}"
  fi

  # Create directories
  run mkdir -p "${target_dir}/agents"
  run mkdir -p "${target_dir}/commands"
  run mkdir -p "${target_dir}/rules"

  # Backup existing configs
  if [[ -f "${target_dir}/CLAUDE.md" ]]; then
    backup_file "${target_dir}/CLAUDE.md"
  fi

  # Copy agents
  log_info "Installing ${#AGENTS[@]} agents..."
  for agent in "${AGENTS[@]}"; do
    local src="${KRONUS_AGENTS_DIR}/${agent}.md"
    local dst="${target_dir}/agents/${agent}.md"
    if [[ -f "$src" ]]; then
      if [[ -f "$dst" ]]; then
        backup_file "$dst"
      fi
      run cp "$src" "$dst"
      log_success "  ${agent}"
    else
      log_warn "  ${agent} — source not found"
    fi
  done

  # Copy commands
  log_info "Installing slash commands..."
  for cmd_file in "${KRONUS_COMMANDS_DIR}"/*.md; do
    if [[ -f "$cmd_file" ]]; then
      local basename
      basename=$(basename "$cmd_file")
      run cp "$cmd_file" "${target_dir}/commands/${basename}"
      log_success "  /${basename%.md}"
    fi
  done

  # Copy rules
  log_info "Installing rules..."
  for rule_file in "${KRONUS_RULES_DIR}"/*.md; do
    if [[ -f "$rule_file" ]]; then
      local basename
      basename=$(basename "$rule_file")
      run cp "$rule_file" "${target_dir}/rules/${basename}"
      log_success "  ${basename}"
    fi
  done

  # Copy CLAUDE.md
  if [[ "$MODE" == "global" ]]; then
    local global_claude="${KRONUS_ROOT}/global/CLAUDE.md"
    if [[ -f "$global_claude" ]]; then
      run cp "$global_claude" "${target_dir}/CLAUDE.md"
      log_success "Installed global CLAUDE.md"
    fi
  else
    run cp "${KRONUS_ROOT}/.claude/CLAUDE.md" "${target_dir}/CLAUDE.md"
    log_success "Installed project CLAUDE.md"
  fi

  # Set environment variable in shell RC
  if [[ "$MODE" == "global" ]]; then
    local shell_rc
    if [[ -n "${ZSH_VERSION:-}" ]] || [[ "$SHELL" == */zsh ]]; then
      shell_rc="${HOME}/.zshrc"
    else
      shell_rc="${HOME}/.bashrc"
    fi

    local env_line='export CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1'
    if [[ -f "$shell_rc" ]] && ! grep -q "CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS" "$shell_rc"; then
      if ! $DRY_RUN; then
        echo "" >> "$shell_rc"
        echo "# Par1kKronus agent teams" >> "$shell_rc"
        echo "$env_line" >> "$shell_rc"
      fi
      log_success "Added CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1 to ${shell_rc}"
    fi
  fi

  log_header "Installation Complete"
  log_info "Installed: ${#AGENTS[@]} agents, $(ls "${KRONUS_COMMANDS_DIR}"/*.md 2>/dev/null | wc -l | tr -d ' ') commands, $(ls "${KRONUS_RULES_DIR}"/*.md 2>/dev/null | wc -l | tr -d ' ') rules"

  if [[ "$MODE" == "global" ]]; then
    log_info "Agents are now available in any directory via Claude Code"
    log_info "Run 'source ${shell_rc:-~/.zshrc}' or restart your terminal"
  fi
}

do_install
