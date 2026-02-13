# Installation Guide

## Prerequisites

- [Claude Code](https://claude.ai/claude-code) installed and running
- Git
- Bash 4+ (macOS: `brew install bash` if needed)
- Optional: `jq` for JSON processing, `python3` for YAML parsing

## Installation Methods

### 1. Local (Project-Level)

Clone and use directly — agents are auto-discovered:

```bash
git clone https://github.com/par1k/claude-kronus.git
cd claude-kronus
# Done! Open Claude Code in this directory.
```

### 2. Global (System-Wide)

Install agents to `~/.claude/` so they're available in any directory:

```bash
git clone https://github.com/par1k/claude-kronus.git
cd claude-kronus
./scripts/install.sh
```

This copies:
- 18 agents to `~/.claude/agents/`
- 8 slash commands to `~/.claude/commands/`
- 4 rule files to `~/.claude/rules/`
- Global CLAUDE.md to `~/.claude/CLAUDE.md`
- Sets `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` in your shell RC

### 3. Per-Project Deploy

Copy agents to any existing project:

```bash
./scripts/deploy-to-project.sh ~/projects/myapp
```

### Dry Run

Preview what will be installed without making changes:

```bash
./scripts/install.sh --dry-run
```

## Uninstalling

Remove global installation:

```bash
./scripts/install.sh --uninstall
```

## Verification

After installation, verify agents are available:

```bash
# Check agent files exist
ls ~/.claude/agents/*.md | wc -l  # Should show 18

# Test in Claude Code
cd /tmp && claude -p "List available agents"
```

## Updating

Pull latest changes and re-install:

```bash
cd claude-kronus
git pull
./scripts/install.sh  # Re-installs with backup of existing files
```

## Project-Level Override

If a project has its own `.claude/agents/` directory, project-level agents take priority over global agents with the same name. This allows project-specific customization while keeping global defaults.
