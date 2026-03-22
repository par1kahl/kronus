#!/usr/bin/env bash
# kronus-init.sh — Initialize a project for Telegram routing
# Usage: kronus-init --group <group_id> [--name <name>] [--mode <permissionMode>]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib/kronus-common.sh
source "${SCRIPT_DIR}/lib/kronus-common.sh"

PROJECTS_FILE="${HOME}/.claude/channels/telegram/projects.json"
ACCESS_FILE="${HOME}/.claude/channels/telegram/access.json"

usage() {
  cat <<EOF
Usage: kronus-init --group <group_id> [options]

Options:
  --group <id>    Telegram group ID (required, e.g., -1001234567890)
  --name <name>   Project name (default: directory basename)
  --mode <mode>   Permission mode: default, acceptEdits, plan, bypassPermissions
                  (default: acceptEdits)
  --path <path>   Project path (default: current directory)

How to find your group ID:
  1. Add @raw_data_bot to your Telegram group
  2. Send any message in the group
  3. The bot will reply with the chat ID (negative number starting with -100)
  4. Remove @raw_data_bot after getting the ID

Examples:
  kronus-init --group -1001234567890
  kronus-init --group -1001234567890 --name "my-project" --mode acceptEdits

EOF
  exit 1
}

# Parse arguments
GROUP_ID=""
PROJECT_NAME=""
PERMISSION_MODE="acceptEdits"
PROJECT_PATH="$(pwd)"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --group)
      GROUP_ID="$2"
      shift 2
      ;;
    --name)
      PROJECT_NAME="$2"
      shift 2
      ;;
    --mode)
      PERMISSION_MODE="$2"
      shift 2
      ;;
    --path)
      PROJECT_PATH="$2"
      shift 2
      ;;
    -h|--help)
      usage
      ;;
    *)
      log_error "Unknown option: $1"
      usage
      ;;
  esac
done

# Validate
if [[ -z "$GROUP_ID" ]]; then
  log_error "Group ID is required. Use --group <id>"
  echo ""
  usage
fi

# Default name to directory basename
if [[ -z "$PROJECT_NAME" ]]; then
  PROJECT_NAME="$(basename "$PROJECT_PATH")"
fi

# Validate permission mode
case "$PERMISSION_MODE" in
  default|acceptEdits|plan|bypassPermissions) ;;
  *)
    log_error "Invalid permission mode: ${PERMISSION_MODE}"
    log_info "Valid modes: default, acceptEdits, plan, bypassPermissions"
    exit 1
    ;;
esac

# Validate project path exists
if [[ ! -d "$PROJECT_PATH" ]]; then
  log_error "Project path does not exist: ${PROJECT_PATH}"
  exit 1
fi

# Ensure directory structure
mkdir -p "$(dirname "$PROJECTS_FILE")"

log_header "Initializing Project: ${PROJECT_NAME}"

# Load or create projects.json
if [[ -f "$PROJECTS_FILE" ]]; then
  PROJECTS="$(cat "$PROJECTS_FILE")"
else
  PROJECTS='{"projects":{},"defaults":{"allowedTools":["Read","Glob","Grep"],"permissionMode":"default"}}'
fi

# Add project mapping
TIMESTAMP="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

if command -v jq &>/dev/null; then
  PROJECTS="$(echo "$PROJECTS" | jq \
    --arg gid "$GROUP_ID" \
    --arg name "$PROJECT_NAME" \
    --arg path "$PROJECT_PATH" \
    --arg mode "$PERMISSION_MODE" \
    --arg ts "$TIMESTAMP" \
    '.projects[$gid] = {
      name: $name,
      path: $path,
      allowedTools: ["Read", "Write", "Edit", "Glob", "Grep", "Bash"],
      permissionMode: $mode,
      addedAt: $ts
    }')"
else
  PROJECTS="$(python3 -c "
import json, sys
data = json.loads('''$PROJECTS''')
data['projects']['$GROUP_ID'] = {
    'name': '$PROJECT_NAME',
    'path': '$PROJECT_PATH',
    'allowedTools': ['Read', 'Write', 'Edit', 'Glob', 'Grep', 'Bash'],
    'permissionMode': '$PERMISSION_MODE',
    'addedAt': '$TIMESTAMP'
}
print(json.dumps(data, indent=2))
")"
fi

# Write atomically
echo "$PROJECTS" > "${PROJECTS_FILE}.tmp"
mv "${PROJECTS_FILE}.tmp" "$PROJECTS_FILE"

log_success "Project mapped:"
log_info "  Name: ${PROJECT_NAME}"
log_info "  Path: ${PROJECT_PATH}"
log_info "  Group: ${GROUP_ID}"
log_info "  Mode: ${PERMISSION_MODE}"
log_info "  Tools: Read, Write, Edit, Glob, Grep, Bash"

# Check if group is in access.json
if [[ -f "$ACCESS_FILE" ]]; then
  HAS_GROUP="false"
  if command -v jq &>/dev/null; then
    HAS_GROUP="$(jq --arg gid "$GROUP_ID" '.groups | has($gid)' "$ACCESS_FILE" 2>/dev/null || echo "false")"
  else
    HAS_GROUP="$(python3 -c "
import json
with open('$ACCESS_FILE') as f:
    data = json.load(f)
print('true' if '$GROUP_ID' in data.get('groups', {}) else 'false')
" 2>/dev/null || echo "false")"
  fi

  if [[ "$HAS_GROUP" != "true" ]]; then
    echo ""
    log_warn "Group ${GROUP_ID} is not registered in access.json."
    log_info "Add it with: /telegram:access group add ${GROUP_ID}"
    log_info "This allows the bot to receive messages from the group."
  fi
fi

echo ""
log_info "Next steps:"
log_info "  1. Add the bot to your Telegram group (if not already)"
log_info "  2. Register the group: /telegram:access group add ${GROUP_ID}"
log_info "  3. Start the daemon: ./scripts/kronus-daemon.sh start"
