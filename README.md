# Par1kKronus 🤖

**A comprehensive multi-agent system for AI engineering, full-stack development, security auditing, and business automation—powered by Claude Code.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Claude Code](https://img.shields.io/badge/Claude-Code-blue)](https://claude.ai/claude-code)
[![Agents: 17](https://img.shields.io/badge/Agents-17-green)](/.claude/agents/)

---

## 🎯 What is Par1kKronus?

Par1kKronus is a production-ready collection of **17 specialized AI agents** built for [Claude Code](https://claude.ai/claude-code), designed to handle everything from AI architecture and testing to proposals and security audits.

Instead of doing everything yourself, dispatch work to specialized agents:
- **Need to design a RAG system?** → `ai-engineer`
- **Generate tests automatically?** → `test-generator`
- **Security audit your codebase?** → `security-auditor`
- **Write a client proposal?** → `proposal-writer`
- **Optimize your LinkedIn profile?** → `profile-optimizer`

Each agent is an expert in its domain with comprehensive examples, best practices, and structured outputs.

---

## ✨ Key Features

- **17 Production-Ready Agents** across 4 tiers (orchestration, memory, engineering, business)
- **Full-Stack Coverage**: Frontend (React/Next.js), Backend (APIs/DBs), Infrastructure (Docker/Terraform)
- **AI Engineering**: RAG systems, prompt optimization, LLM cost reduction
- **Security First**: SAST, dependency scanning, secret detection, OWASP Top 10
- **Testing Automation**: Test generation, execution, fuzzing, property-based testing, **behavioral agent testing**
- **Business Tools**: Proposals, profile optimization, SEO content, meeting notes
- **Official Format**: Uses Claude Code's native subagent format (YAML frontmatter + Markdown)

---

## 🚀 Quick Start

### Prerequisites

- [Claude Code](https://claude.ai/claude-code) installed and running
- Git (for cloning the repository)

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/YOUR_USERNAME/par1k_claudekronus.git
   cd par1k_claudekronus
   ```

2. **Copy agents to Claude Code**:
   ```bash
   # The agents are already in .claude/agents/ - Claude Code will auto-discover them
   # Verify agents are present:
   ls -la .claude/agents/
   ```

3. **Start using agents**:
   Open Claude Code in this directory and start dispatching tasks!
   ```
   "Invoke ai-engineer to design a RAG system for my documentation"
   ```

That's it! Claude Code automatically discovers agents in `.claude/agents/`.

---

## 📚 Agent Overview

### **Tier 1: Orchestration**

| Agent | Purpose | Tools |
|-------|---------|-------|
| **planner** | Top-level orchestrator that breaks down high-level tasks and dispatches to specialized agents | Read, Write, Task, Glob, Grep |

### **Tier 2: Memory & Context**

| Agent | Purpose | Tools |
|-------|---------|-------|
| **project-summarizer** | Compresses commits, PRs, and meetings into 2-4 sentence summaries | Read, Write, Bash, Glob, Grep |
| **memory-retriever** | Queries past project context with 5 search modes (namespace, keyword, date, filepath, combined) | Read, Glob, Grep |

### **Tier 3: Engineering & Development**

| Agent | Purpose | Tools |
|-------|---------|-------|
| **ai-engineer** | RAG architecture, prompt engineering, model selection, cost optimization | Read, Write, Glob, Grep |
| **test-generator** | Auto-generates unit/integration tests for Jest, PyTest, Foundry, Go | Read, Write, Glob, Grep |
| **test-runner** | Executes tests and triages failures with root-cause analysis | Read, Write, **Bash**, Glob, Grep |
| **code-reviewer** | Analyzes PRs for quality, security, performance issues | Read, Write, Glob, Grep, **Bash** |
| **frontend-dev** | React/Next.js/Tailwind development with forms, state management, routing | Read, Write, Glob, Grep |
| **backend-infra** | APIs (REST/GraphQL), databases (Postgres/Mongo), Docker, Terraform, auth | Read, Write, Glob, Grep |
| **security-auditor** | SAST, dependency scanning, secret detection, OWASP Top 10 coverage | Read, Write, **Bash**, Glob, Grep |
| **fuzzing-agent** | Generates fuzz test inputs for APIs, functions, forms to find edge cases | Read, Write, Glob, Grep |

### **Tier 4: Business & Automation**

| Agent | Purpose | Tools |
|-------|---------|-------|
| **proposal-writer** | Technical proposals, SOWs, RFP responses with cost estimates | Read, Write, Glob, Grep |
| **profile-optimizer** | LinkedIn/Upwork profile optimization for maximum visibility | Read, Write, Glob, Grep |
| **seo-writer** | SEO-optimized blog posts and content with keyword research | Read, Write, Glob, Grep |
| **meeting-notes** | Extracts action items, decisions, blockers from meeting transcripts | Read, Write, Glob, Grep |
| **ci-commenter** | Analyzes CI results and posts informative PR comments | Read, Write, Glob, Grep |
| **agent-tester** | Tests and validates agents for format compliance, security, and quality. **Enhanced with behavioral testing!** | Read, Glob, Grep, Task |

**🔒 Security Note**: Only 3 agents have Bash access (test-runner, code-reviewer, security-auditor) with documented security policies.

---

## 💡 Usage Examples

### Example 1: Design a RAG System

```
"Invoke ai-engineer to design a RAG system for customer support chatbot.
Requirements: 10K documents, < 2s response time, $500/month budget"
```

**ai-engineer** will provide:
- Vector database recommendations (Pinecone, Weaviate, Qdrant)
- Chunk size optimization (500 tokens, 50 overlap)
- Embedding model selection (OpenAI vs Cohere)
- Cost breakdown and performance estimates
- Complete architecture diagram

### Example 2: Generate and Run Tests

```
"Invoke test-generator to create tests for app/api/users/route.ts"
```

Then:
```
"Invoke test-runner to execute the generated tests"
```

**Result**: Comprehensive test suite with failure triage and suggested fixes.

### Example 3: Security Audit

```
"Invoke security-auditor to scan my codebase for vulnerabilities"
```

**security-auditor** will:
- Run dependency scanning (npm audit)
- Detect SQL injection, XSS, secrets
- Analyze authentication security
- Check security headers
- Provide remediation steps with OWASP/CWE references

### Example 4: Write a Client Proposal

```
"Invoke proposal-writer to create a proposal for AI chatbot project.
Client: E-commerce company with 5K monthly support tickets.
Budget: $45K, Timeline: 10 weeks"
```

**Result**: Complete proposal with executive summary, technical approach, milestones, pricing, and ROI analysis.

### Example 5: Full Development Workflow

```
1. "Invoke planner to plan a feature: Add payment processing with Stripe"
2. Planner dispatches:
   - backend-infra: Create Stripe integration API
   - frontend-dev: Build payment form UI
   - test-generator: Create integration tests
   - security-auditor: Audit payment flow
   - code-reviewer: Review implementation
```

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         USER TASK                            │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
         ┌─────────────────────────┐
         │   planner (Tier 1)      │  ← Orchestration
         │   Breaks down tasks     │
         └────────┬────────────────┘
                  │
        ┌─────────┼─────────┐
        │         │         │
        ▼         ▼         ▼
   ┌────────┐ ┌──────┐ ┌─────────┐
   │ Memory │ │ Eng  │ │ Business│
   │ Tier 2 │ │ Tier3│ │ Tier 4  │
   └────────┘ └──────┘ └─────────┘
        │         │         │
        │    ┌────┴────┐    │
        ▼    ▼    ▼    ▼    ▼
   [project  [ai   [test  [proposal
    summary] engi] runner] writer]
```

**Agent Communication**:
- Agents return structured JSON outputs
- `planner` orchestrates multi-agent workflows
- `memory-retriever` provides historical context
- Agents can invoke other agents via Task tool

**State Management** (planned):
- Session state: `~/.claude_session/session_state.yaml`
- Project state: `templates/project_state.json`
- Global summaries: `data/global_summary.yaml`

---

## 🛠️ Development

### Adding a New Agent

1. Create agent file: `.claude/agents/your-agent.md`
2. Use YAML frontmatter format:
   ```yaml
   ---
   name: your-agent
   description: When to invoke this agent
   tools: Read, Write, Glob, Grep
   model: sonnet
   ---

   System prompt defining agent's role and capabilities...
   ```
3. Include 3-5 detailed examples
4. Define structured JSON output format
5. Test with Claude Code

See [CONTRIBUTING.md](./CONTRIBUTING.md) for detailed guidelines.

### Project Structure

```
par1k_claudekronus/
├── .claude/
│   └── agents/              # 16 agent definitions
│       ├── planner.md
│       ├── ai-engineer.md
│       ├── test-generator.md
│       └── ...
├── data/
│   └── build_progress.yaml  # Build tracking
├── logs/
│   ├── build/              # Phase summaries
│   └── validation/         # Validation reports
├── setup_reference_docs/   # Original planning docs
├── README.md               # This file
└── CONTRIBUTING.md         # Development guide
```

---

## 📖 Documentation

- **[Agent Reference Guide](./docs/AGENT_REFERENCE.md)**: Detailed documentation for each agent
- **[Example Workflows](./docs/WORKFLOWS.md)**: Common multi-agent workflows
- **[Contributing Guide](./CONTRIBUTING.md)**: How to add/modify agents
- **[Build Plan](./setup_reference_docs/par1k_kronus_build_plan.md)**: Original implementation plan

---

## 🎯 Use Cases

### For AI Engineers
- Design RAG systems with cost optimization
- Optimize prompts and reduce LLM costs
- Evaluate model performance
- Build AI agent architectures

### For Full-Stack Developers
- Generate boilerplate components (React, API routes)
- Create Docker/Terraform infrastructure
- Implement authentication flows
- Set up databases and caching

### For Security Teams
- Run SAST and dependency scanning
- Detect secrets and credentials
- Audit authentication systems
- Check security headers and OWASP compliance

### For Freelancers/Consultants
- Write winning proposals quickly
- Optimize LinkedIn/Upwork profiles
- Create SEO-optimized content
- Extract meeting action items

---

## 🔒 Security

- **Principle of Least Privilege**: Agents only have necessary tools
- **Bash Access Limited**: Only 3/16 agents have Bash, with documented policies
- **Read-Only by Default**: Most agents are Read/Write/Glob/Grep only
- **Security Policies**: test-runner, code-reviewer, security-auditor have explicit security constraints
- **No Secrets in Agents**: All agents are safe to share publicly

See security policies in individual agent files.

---

## 🤝 Contributing

We welcome contributions! Whether you want to:
- Add new agents
- Improve existing agents
- Fix bugs
- Add examples
- Improve documentation

Please see [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines.

---

## 📊 Stats

- **17 Agents** across 4 tiers
- **14,436 Lines** of agent definitions
- **577 KB** total size
- **62+ Examples** across all agents
- **100% YAML Format** compliance
- **OWASP Top 10** coverage (security-auditor)

---

## 🎓 Learn More

- [Claude Code Documentation](https://docs.claude.com/claude-code)
- [Claude Code Subagents Guide](https://docs.claude.com/claude-code/subagents)
- [RAG Best Practices](https://www.anthropic.com/research)
- [Prompt Engineering Guide](https://www.anthropic.com/prompt-engineering)

---

## 📝 License

MIT License - See [LICENSE](./LICENSE) for details.

---

## 🙏 Acknowledgments

Built with [Claude Code](https://claude.ai/claude-code) by Anthropic.

Special thanks to:
- Anthropic for Claude and Claude Code
- The AI engineering community for RAG and prompt engineering insights

---

## 📬 Contact

- **Author**: Parik Ahlawat
- **GitHub**: [YOUR_GITHUB_USERNAME]
- **Twitter**: [YOUR_TWITTER]
- **Email**: [YOUR_EMAIL]

---

## ⭐ Star This Repo!

If you find Par1kKronus useful, please ⭐ star this repository and share it with others!

---

**Made with ❤️ and Claude Code**
