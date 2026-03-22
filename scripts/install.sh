#!/usr/bin/env bash
# install.sh — Install Par1kKronus v4.0 agents, skills, and configuration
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

Install Par1kKronus v4.0 agents, skills, and configuration.

Options:
  --local       Install to current project directory only
  --global      Install to ~/.claude/ for system-wide use (default)
  --uninstall   Remove installed agents, skills, and configs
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
  log_header "Uninstalling Par1kKronus v4.0"

  if [[ "$MODE" == "global" ]]; then
    # Remove agents
    for agent in "${AGENTS[@]}"; do
      local agent_file="${GLOBAL_AGENTS_DIR}/${agent}.md"
      if [[ -f "$agent_file" ]]; then
        run rm "$agent_file"
        log_success "Removed agent: $agent"
      fi
    done

    # Remove skills
    if [[ -d "${GLOBAL_CLAUDE_DIR}/skills" ]]; then
      for skill_dir in "${KRONUS_ROOT}/.claude/skills"/*/; do
        local skill_name
        skill_name=$(basename "$skill_dir")
        if [[ -d "${GLOBAL_CLAUDE_DIR}/skills/${skill_name}" ]]; then
          run rm -rf "${GLOBAL_CLAUDE_DIR}/skills/${skill_name}"
          log_success "Removed skill: $skill_name"
        fi
      done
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
    log_header "Installing Par1kKronus v4.0 globally to ${target_dir}"
  else
    target_dir="${PWD}/.claude"
    log_header "Installing Par1kKronus v4.0 locally to ${target_dir}"
  fi

  # Create directories
  run mkdir -p "${target_dir}/agents"
  run mkdir -p "${target_dir}/skills"
  run mkdir -p "${target_dir}/rules"

  # Backup existing configs
  if [[ -f "${target_dir}/CLAUDE.md" ]]; then
    backup_file "${target_dir}/CLAUDE.md"
  fi

  # ── Install Agents ──────────────────────────────────────────────────────
  local agent_count=0
  log_info "Installing agents..."
  for agent_file in "${KRONUS_AGENTS_DIR}"/*.md; do
    if [[ -f "$agent_file" ]]; then
      local basename
      basename=$(basename "$agent_file")
      if [[ "$basename" == "README.md" ]]; then continue; fi
      if [[ -f "${target_dir}/agents/${basename}" ]]; then
        backup_file "${target_dir}/agents/${basename}"
      fi
      run cp "$agent_file" "${target_dir}/agents/${basename}"
      log_success "  ${basename%.md}"
      ((agent_count++))
    fi
  done

  # ── Install Skills ─────────────────────────────────────────────────────
  local skill_count=0
  log_info "Installing skills..."
  for skill_dir in "${KRONUS_ROOT}/.claude/skills"/*/; do
    if [[ -d "$skill_dir" ]]; then
      local skill_name
      skill_name=$(basename "$skill_dir")
      run mkdir -p "${target_dir}/skills/${skill_name}"
      # Copy all files in the skill directory
      for skill_file in "$skill_dir"*; do
        if [[ -f "$skill_file" ]]; then
          run cp "$skill_file" "${target_dir}/skills/${skill_name}/"
        fi
      done
      log_success "  /${skill_name}"
      ((skill_count++))
    fi
  done

  # ── Install Rules ──────────────────────────────────────────────────────
  local rule_count=0
  log_info "Installing rules..."
  for rule_file in "${KRONUS_RULES_DIR}"/*.md; do
    if [[ -f "$rule_file" ]]; then
      local basename
      basename=$(basename "$rule_file")
      run cp "$rule_file" "${target_dir}/rules/${basename}"
      log_success "  ${basename}"
      ((rule_count++))
    fi
  done

  # ── Install CLAUDE.md ──────────────────────────────────────────────────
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

  # ── Install MCP Config ─────────────────────────────────────────────────
  if [[ "$MODE" == "global" ]]; then
    local mcp_src="${KRONUS_ROOT}/.claude/mcp.json"
    local mcp_dst="${target_dir}/mcp.json"
    if [[ -f "$mcp_src" ]]; then
      if [[ -f "$mcp_dst" ]]; then
        backup_file "$mcp_dst"
      fi
      run cp "$mcp_src" "$mcp_dst"
      log_success "Installed MCP server configuration (9 servers)"
    fi
  fi

  # ── Create Second Brain ────────────────────────────────────────────────
  if [[ "$MODE" == "global" ]]; then
    local brain_dir="${HOME}/second-brain"
    if [[ ! -d "$brain_dir" ]]; then
      run mkdir -p "${brain_dir}/Projects"
      run mkdir -p "${brain_dir}/Areas/AI-Engineering"
      run mkdir -p "${brain_dir}/Areas/Full-Stack"
      run mkdir -p "${brain_dir}/Areas/Security"
      run mkdir -p "${brain_dir}/Areas/Business"
      run mkdir -p "${brain_dir}/Resources/Templates"
      run mkdir -p "${brain_dir}/Resources/Code-Snippets"
      run mkdir -p "${brain_dir}/Resources/API-Docs"
      run mkdir -p "${brain_dir}/Archive"
      log_success "Created second-brain PARA structure at ${brain_dir}"
    else
      log_info "Second-brain already exists at ${brain_dir}"
    fi
  fi

  # ── Set Environment Variable ───────────────────────────────────────────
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
        echo "# Par1kKronus v4.0 agent teams" >> "$shell_rc"
        echo "$env_line" >> "$shell_rc"
      fi
      log_success "Added CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1 to ${shell_rc}"
    fi
  fi

  # ── Summary ────────────────────────────────────────────────────────────
  log_header "Installation Complete — Par1kKronus v4.0"
  log_info "Installed: ${agent_count} agents, ${skill_count} skills, ${rule_count} rules"
  log_info "MCP servers: github, playwright, brave-search, context7, filesystem, memory, notion, slack, linear"

  if [[ "$MODE" == "global" ]]; then
    log_info ""
    log_info "Agents and skills are now available in any directory via Claude Code"
    log_info "Run 'source ${shell_rc:-~/.zshrc}' or restart your terminal"
    log_info ""
    log_info "Next steps:"
    log_info "  1. Set env vars: GITHUB_TOKEN, BRAVE_API_KEY, NOTION_TOKEN"
    log_info "  2. Set up Telegram channel: /plugin install telegram@claude-plugins-official"
    log_info "  3. Try: /daily-briefing, /upwork-proposal, /audit"
  fi
}

do_install
