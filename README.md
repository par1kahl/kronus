<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/kronus-logo.svg" />
    <source media="(prefers-color-scheme: light)" srcset="assets/kronus-logo.svg" />
    <img src="assets/kronus-logo.svg" alt="Kronus" width="80" />
  </picture>
</p>

<h1 align="center">Kronus</h1>

<p align="center"><strong>Your AI that builds, remembers, and works across everything.</strong></p>
<p align="center"><em>You describe what you need. Claude builds it. Kronus remembers it.</em></p>

<p align="center">
  <a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/Version-5.5-green" alt="Version: 5.5" />
  <img src="https://img.shields.io/badge/Private%20Beta-Invites%20Going%20Out-orange" alt="Private Beta: Invites Going Out" />
</p>

---

## What is Kronus?

An AI that works for you. Not a chatbot. Not a copilot. A full AI system that builds tools, organizes your work, and remembers everything — across your phone, your laptop, and your team.

A lawyer gets a contract review system. A researcher gets a paper organizer with citation tracking. A teacher gets an auto-grading tool. A consultant gets a proposal generator that learns from past projects. You describe what you need. The AI builds it.

You don't need to know how to code. You don't need to understand AI. You just describe the outcome you want, and Kronus makes it happen. It asks before doing anything irreversible. You stay in control.

Start a task from your desk. Pick it up on your phone while walking to a meeting. Your colleague's Kronus is in the same group chat, already caught up. Shared context, no re-explaining, one smooth experience across devices and people.

---

## What It Does

### Brain — It remembers everything

Your decisions, your preferences, your documents, your work patterns. Kronus builds a personal knowledge graph that grows smarter over time.

- Notes, documents, and research — organized the way your profession thinks
- Decisions from every conversation — automatically extracted and searchable
- Cross-project memory — context from one project available in another
- Morning briefings — what changed overnight, what needs your attention

### Connections — Talk to it from anywhere

Your phone, your laptop, your team chat. Start a conversation in one place, continue it in another.

- Telegram — send messages, photos, documents from your phone
- Terminal — full power for technical work
- Team groups — multiple people, one shared AI assistant
- External tools — connect to GitHub, Slack, Notion, Linear, and more

### Tools — A team of AI specialists

Behind the scenes, Kronus has specialists for different types of work. You don't need to know they exist — just describe what you need and the right one handles it.

- Research and analysis
- Writing and content creation
- Data organization and visualization
- Security and compliance review
- Project planning and coordination
- Cost-optimized — uses the most efficient AI for each task

### Shield — You stay in control

Nothing happens without your approval. Everything runs on your machine. Your data stays yours.

- Every action can be reviewed before execution
- Sensitive operations always require your OK
- Everything logged — full audit trail of what was done and why
- Local-first — your machine, your data, your API key

### Dashboard — See everything at a glance

A visual control center that shows what Kronus knows, what it's doing, and what it costs.

- Knowledge graph — see how your notes and memories connect
- Active conversations — what's running, what's waiting
- Usage tracking — how much AI you're using and where
- Project overview — status across all your work

---

## Real Results

This isn't a demo. These are production systems built by describing what was needed:

- **[Krontent](https://github.com/par1kahl/krontent)** — AI content factory. 6 content types, 72 components, 13 platform formats. 221 passing tests. Built by saying "build me a content creation pipeline."
- **[kron-demo](https://github.com/par1kahl/kron-demo)** — AI demo video platform. Record your screen, AI builds a polished demo. 18 components, 9 layouts. Built by saying "turn screen recordings into professional demos."

The same power works for any profession. "Build me a case management system." "Create a student progress tracker." "Make a client intake form that remembers past interactions." You describe it. Kronus builds it.

---

## Get Started

> **Private beta launching. Invites going out now.** [Request access at kronus.tech](https://kronus.tech) or reach out on [Twitter](https://x.com/par1kahl).

Once you have access:

```bash
git clone https://github.com/par1kahl/kronus.git
cd kronus && ./scripts/install.sh
```

The setup takes about 10 minutes. It asks you a few questions — your name, what you do, how you like to work — then configures everything for your profession. No technical knowledge needed.

[Full setup guide](docs/SETUP.md)

---

## How It Works

Everything runs on your machine. No cloud servers, no third-party data processing. Kronus coordinates AI sessions that have full reasoning and building capability.

```
┌─────────────────────────────────────────────────────┐
│                  You & Your Devices                  │
│       Phone  ·  Laptop  ·  Team Chat  ·  Email      │
└──────┬─────────────┬──────────────┬─────────────────┘
       │             │              │
┌──────▼─────────────▼──────────────▼─────────────────┐
│                     Kronus                            │
│                                                      │
│  Memory  ·  Knowledge Graph  ·  AI Specialists       │
│  Dashboard  ·  Security  ·  Team Coordination        │
│                                                      │
└──────┬──────────────────────────────────────────────┘
       │
┌──────▼──────────────────────────────────────────────┐
│                    AI Engine                          │
│     Full reasoning · Building · Analysis · Writing   │
│     One session per project · Resumes across restarts│
└─────────────────────────────────────────────────────┘
```

---

## Ecosystem

Kronus is growing. Apps built on the platform:

- **Kronus Brain** — Personal knowledge graph. 456 tests. Every note, decision, and memory connected and searchable.
- **Kronus Hub** — App marketplace. Share and discover tools built by others. Stripe billing. WebSocket relay for cross-device connections.
- **[Krontent](https://github.com/par1kahl/krontent)** — AI content factory for social media.
- **[kron-demo](https://github.com/par1kahl/kron-demo)** — AI demo video builder.

---

## Roadmap

| Version | What | Status |
|---------|------|--------|
| v5.0 | Open source, setup wizard, Docker deployment | Shipped |
| v5.3 | App marketplace, team connections, billing | Built |
| v5.4 | Knowledge graph, visual brain, note connections | Built |
| v5.5 | Cross-project memory, profession setup, security hardening | Built |
| v6.1 | Voice mode, scheduled tasks, notification digests | Planned |
| v6.2 | Screen control, natural language dashboard | Planned |
| v6.3 | Profession templates, shared memory, tool ecosystem | Planned |

---

## Documentation

- [Setup Guide](docs/SETUP.md) — Installation and personalized onboarding
- [Dashboard](docs/DASHBOARD.md) — Sessions, knowledge graph, usage tracking
- [Security](docs/SECURITY.md) — How your data stays safe
- [API Reference](docs/API-REFERENCE.md) — For developers building on Kronus
- [Developer Guide](docs/DEVELOPER-GUIDE.md) — Build and share tools

---

## License

MIT. Your AI, your way. If Kronus looks interesting, [request beta access](https://kronus.tech) and give it a :star: so others can find it.

---

<p align="center">
  Built by <a href="https://github.com/par1kahl">@par1kahl</a> · <a href="https://x.com/par1kahl">Twitter</a> · <a href="https://kronus.tech">kronus.tech</a>
</p>
