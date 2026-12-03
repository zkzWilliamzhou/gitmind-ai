# GitMind-AI - Visualize Git History as Thought Maps

> **Install note (2026-12-03):** the unscoped name on the public registry belongs to a different project. This repository is not published there. Source version is 1.0.0. Use the GitHub install command below until the scoped package `@zkzwilliamzhou/gitmind-ai` is released.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Convert Git commit history into visual thought maps, helping teams understand project evolution, architecture decisions, and technical debt.

## 🚀 Core Capabilities

- **Commit Graph**: Commit history mind map, organized by author and month
- **Decision Tree**: Architecture decision tree, tracking key technical decisions
- **Debt Radar**: Technical debt radar chart, visualizing and managing technical debt
- **Evolution Timeline**: Project evolution timeline, showing code growth trajectory

## 📦 Installation

```bash
npm install -g github:zkzWilliamzhou/gitmind-ai
```

## 🔧 Usage Examples

```bash
# Generate thought map
gitmind-ai map --format svg --output thought-map.svg

# Generate architecture decision tree
gitmind-ai decisions --depth 3 --output decisions.svg

# Generate technical debt radar chart
gitmind-ai debt --output debt-radar.svg

# Generate evolution timeline
gitmind-ai evolve --output evolution.svg

# Export data
gitmind-ai export --format json --output export.json
```

## 📋 CLI Commands

| Command | Description |
|---------|-------------|
| `server` | Start MCP mind map server |
| `map` | Generate thought map from Git history |
| `decisions` | Generate architecture decision tree |
| `debt` | Generate technical debt radar chart |
| `evolve` | Show project evolution timeline |
| `export` | Export mind map data |

## 🔌 MCP Integration

Add to your Cursor/Claude Code/Windsurf MCP configuration:

```json
{
  "mcpServers": {
    "gitmind-ai": {
      "command": "npx",
      "args": ["-y", "gitmind-ai"],
      "env": {}
    }
  }
}
```

## 🛡️ Security

- No hardcoded secrets or API keys
- Uses stdio transport for MCP (no external HTTP endpoints)
- MIT License (permissive)
- Read-only Git operations (no destructive commands)

## 📜 License

MIT License

## 🗺️ Roadmap

- [ ] Interactive web-based thought map viewer
- [ ] Real-time Git history monitoring
- [ ] Architecture decision tracking with ADR integration
- [ ] Technical debt remediation suggestions
- [ ] Team collaboration and sharing
- [ ] Export to popular diagramming tools (Mermaid, PlantUML, Draw.io)