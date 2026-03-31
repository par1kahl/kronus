# Setup Guide

## Prerequisites

- **git** — any recent version
- **Bun** — [Install Bun](https://bun.sh/docs/installation) (`curl -fsSL https://bun.sh/install | bash`)
- **Claude Code** — `npm install -g @anthropic-ai/claude-code` (requires Anthropic account)
- **Telegram account** — for the bot control plane

## Installation

### Option 1: install.sh (Recommended)

```bash
git clone https://github.com/par1k/claude-kronus.git
cd claude-kronus
./scripts/install.sh
```

The wizard will guide you through:
1. Naming your Kronus
2. Telegram bot token (from [@BotFather](https://t.me/BotFather))
3. Installing agents, skills, rules
4. Setting up the daemon

### Option 2: Docker

```bash
git clone https://github.com/par1k/claude-kronus.git
cd claude-kronus
cp config/.env.example .env    # Edit with your bot token
docker-compose up -d
```

### Option 3: Manual

```bash
# 1. Install agents and skills
cp -r .claude/agents/* ~/.claude/agents/
cp -r .claude/skills/* ~/.claude/skills/
cp -r .claude/rules/* ~/.claude/rules/

# 2. Set up daemon
git clone https://github.com/par1kahl/kronus-daemon.git ~/.claude/daemon
cd ~/.claude/daemon && bun install
cd dashboard && bun install && bun run build

# 3. Configure Telegram
mkdir -p ~/.claude/channels/telegram/logs
cp config/.env.example ~/.claude/channels/telegram/.env  # Add bot token
cp config/projects.example.json ~/.claude/channels/telegram/projects.json
cp config/access.example.json ~/.claude/channels/telegram/access.json
```

## Post-Install Configuration

### 1. Find Your Telegram User ID

Send a message to [@userinfobot](https://t.me/userinfobot) on Telegram. It will reply with your user ID.

### 2. Add Yourself as Admin

Edit `~/.claude/channels/telegram/access.json`:
```json
{
  "allowFrom": ["YOUR_USER_ID_HERE"]
}
```

### 3. Start the Daemon

```bash
~/.claude/daemon/scripts/kronus-daemon.sh start
```

### 4. Connect Your First Project

1. Create a Telegram group
2. Add your bot to the group
3. Send: `/setup /path/to/your/project`

### 5. Start Chatting

Send a message in the group — Claude works on your project.

## Dashboard

Open `http://localhost:8420` to see the web dashboard.

## MCP Servers (Optional)

Set environment variables for external integrations:

```bash
export GITHUB_TOKEN="your-github-token"
export BRAVE_API_KEY="your-brave-api-key"
export NOTION_TOKEN="your-notion-token"
```

## Daemon Management

```bash
~/.claude/daemon/scripts/kronus-daemon.sh start    # Start daemon
~/.claude/daemon/scripts/kronus-daemon.sh stop     # Stop daemon
~/.claude/daemon/scripts/kronus-daemon.sh status   # Check status
~/.claude/daemon/scripts/kronus-daemon.sh restart  # Restart
~/.claude/daemon/scripts/kronus-daemon.sh logs     # View logs
```

## Uninstall

```bash
./scripts/install.sh --uninstall
```

This removes agents, skills, and rules from `~/.claude/`. It does NOT delete your projects, sessions, or personal data.
