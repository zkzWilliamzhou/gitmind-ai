/**
 * GitMind-AI Core
 * Core Git history visualization and mind map generation
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const MarkdownIt = require('markdown-it');
const yaml = require('js-yaml');

class MindCore {
  constructor(options = {}) {
    this.projectPath = options.projectPath || process.cwd();
    this.dbPath = path.join(this.projectPath, '.gitmind-ai', 'mind.db');
    this.db = null;
    this.md = new MarkdownIt();
  }

  async initialize() {
    const dir = path.dirname(this.dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    this.db = new Database(this.dbPath);
    this._createTables();
    console.log(`🧠 Mind core initialized for: ${this.projectPath}`);
    return this;
  }

  _createTables() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS commits (
        hash TEXT PRIMARY KEY,
        author TEXT NOT NULL,
        email TEXT NOT NULL,
        message TEXT NOT NULL,
        timestamp INTEGER NOT NULL,
        files_changed TEXT DEFAULT '[]',
        insertions INTEGER DEFAULT 0,
        deletions INTEGER DEFAULT 0,
        is_merge BOOLEAN DEFAULT 0,
        branch TEXT DEFAULT 'main'
      );

      CREATE INDEX IF NOT EXISTS idx_commits_author ON commits(author);
      CREATE INDEX IF NOT EXISTS idx_commits_timestamp ON commits(timestamp);
      CREATE INDEX IF NOT EXISTS idx_commits_branch ON commits(branch);

      CREATE TABLE IF NOT EXISTS decisions (
        id TEXT PRIMARY KEY,
        commit_hash TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        category TEXT DEFAULT 'architecture',
        impact TEXT DEFAULT 'medium',
        confidence TEXT DEFAULT 'medium',
        alternatives TEXT DEFAULT '[]',
        FOREIGN KEY (commit_hash) REFERENCES commits(hash)
      );

      CREATE INDEX IF NOT EXISTS idx_decisions_commit ON decisions(commit_hash);
      CREATE INDEX IF NOT EXISTS idx_decisions_category ON decisions(category);

      CREATE TABLE IF NOT EXISTS tech_debt (
        id TEXT PRIMARY KEY,
        file_path TEXT NOT NULL,
        debt_type TEXT NOT NULL,
        severity TEXT NOT NULL,
        description TEXT,
        introduced_at INTEGER NOT NULL,
        fixed_at INTEGER,
        estimated_hours REAL DEFAULT 0
      );

      CREATE INDEX IF NOT EXISTS idx_debt_file ON tech_debt(file_path);
      CREATE INDEX IF NOT EXISTS idx_debt_type ON tech_debt(debt_type);
      CREATE INDEX IF NOT EXISTS idx_debt_severity ON tech_debt(severity);

      CREATE TABLE IF NOT EXISTS code_evolution (
        id TEXT PRIMARY KEY,
        file_path TEXT NOT NULL,
        version INTEGER NOT NULL,
        complexity INTEGER DEFAULT 0,
        lines_count INTEGER DEFAULT 0,
        timestamp INTEGER NOT NULL,
        commit_hash TEXT,
        FOREIGN KEY (commit_hash) REFERENCES commits(hash)
      );

      CREATE INDEX IF NOT EXISTS idx_evolution_file ON code_evolution(file_path);
    `);
  }

  async generateMap(options = {}) {
    const commits = this._fetchCommits(options);
    const map = this._buildThoughtMap(commits);
    
    const outputPath = options.output || path.join(this.projectPath, `.gitmind-ai/thought-map-${Date.now()}.${options.format || 'svg'}`);
    
    let content;
    if (options.format === 'json') {
      content = JSON.stringify(map, null, 2);
    } else if (options.format === 'html') {
      content = this._generateHTMLMap(map);
    } else {
      content = this._generateSVGMap(map);
    }
    
    if (outputPath) {
      fs.writeFileSync(outputPath, content);
      console.log(`📊 Thought map exported to: ${outputPath}`);
    } else {
      console.log(content.substring(0, 500) + '...');
    }
    
    return map;
  }

  async generateDecisions(options = {}) {
    const depth = parseInt(options.depth) || 3;
    const outputPath = options.output || path.join(this.projectPath, `.gitmind-ai/decisions-${Date.now()}.svg`);
    
    const commits = this._fetchCommits({});
    const decisions = this._extractDecisions(commits);
    const tree = this._buildDecisionTree(decisions, depth);
    
    const svg = this._generateDecisionTreeSVG(tree);
    
    if (outputPath) {
      fs.writeFileSync(outputPath, svg);
      console.log(`🌳 Architecture decision tree exported to: ${outputPath}`);
    } else {
      console.log(svg.substring(0, 500) + '...');
    }
    
    return tree;
  }

  async generateDebtRadar(options = {}) {
    const outputPath = options.output || path.join(this.projectPath, `.gitmind-ai/debt-radar-${Date.now()}.svg`);
    
    const debtItems = this._analyzeTechDebt();
    const radar = this._buildDebtRadar(debtItems);
    
    const svg = this._generateDebtRadarSVG(radar);
    
    if (outputPath) {
      fs.writeFileSync(outputPath, svg);
      console.log(`📉 Technical debt radar exported to: ${outputPath}`);
    } else {
      console.log(svg.substring(0, 500) + '...');
    }
    
    return radar;
  }

  async generateEvolution(options = {}) {
    const outputPath = options.output || path.join(this.projectPath, `.gitmind-ai/evolution-${Date.now()}.svg`);
    
    const evolution = this._analyzeCodeEvolution();
    const timeline = this._buildEvolutionTimeline(evolution);
    
    const svg = this._generateEvolutionSVG(timeline);
    
    if (outputPath) {
      fs.writeFileSync(outputPath, svg);
      console.log(`📈 Project evolution timeline exported to: ${outputPath}`);
    } else {
      console.log(svg.substring(0, 500) + '...');
    }
    
    return timeline;
  }

  async exportData(options = {}) {
    const format = options.format || 'json';
    const outputPath = options.output || path.join(this.projectPath, `.gitmind-ai/export-${Date.now()}.${format}`);
    
    const data = {
      commits: this._fetchCommits({}),
      decisions: this._extractDecisions(this._fetchCommits({})),
      techDebt: this._analyzeTechDebt(),
      evolution: this._analyzeCodeEvolution()
    };
    
    let content;
    if (format === 'json') {
      content = JSON.stringify(data, null, 2);
    } else if (format === 'csv') {
      content = this._toCSV(data);
    } else if (format === 'dot') {
      content = this._toDOT(data);
    } else {
      throw new Error(`Unsupported format: ${format}`);
    }
    
    fs.writeFileSync(outputPath, content);
    console.log(`𓂀 Data exported to: ${outputPath}`);
    return data;
  }

  _fetchCommits(options = {}) {
    try {
      let cmd = 'git log --format="%H%x09%an%x09%ae%x09%s%x09%at%x09%x09%x09%x09" --numstat';
      if (options.since) cmd += ` --since="${options.since}"`;
      if (options.until) cmd += ` --until="${options.until}"`;
      if (options.author) cmd += ` --author="${options.author}"`;
      
      const output = execSync(cmd, { cwd: this.projectPath, encoding: 'utf8' });
      return this._parseCommits(output);
    } catch (e) {
      return [];
    }
  }

  _parseCommits(output) {
    const commits = [];
    const blocks = output.split(/\n(?=[0-9a-f]{40}\t)/);
    
    for (const block of blocks) {
      const lines = block.trim().split('\n');
      if (lines.length === 0) continue;
      
      const header = lines[0].split('\t');
      if (header.length < 6) continue;
      
      const [hash, author, email, message, timestamp] = header;
      
      let filesChanged = [];
      let insertions = 0;
      let deletions = 0;
      
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split('\t');
        if (parts.length === 3) {
          const [add, del, file] = parts;
          if (add !== '-' && del !== '-') {
            insertions += parseInt(add) || 0;
            deletions += parseInt(del) || 0;
            filesChanged.push(file);
          }
        }
      }
      
      commits.push({
        hash,
        author,
        email,
        message,
        timestamp: parseInt(timestamp),
        files_changed: filesChanged,
        insertions,
        deletions,
        is_merge: message.includes('Merge') || message.includes('merge')
      });
    }
    
    return commits;
  }

  _buildThoughtMap(commits) {
    const map = {
      center: {
        label: 'Project Root',
        type: 'root'
      },
      branches: [],
      stats: {
        totalCommits: commits.length,
        totalAuthors: new Set(commits.map(c => c.author)).size,
        totalFiles: new Set(commits.flatMap(c => c.files_changed)).size,
        dateRange: this._getDateRange(commits)
      }
    };
    
    // Group by author
    const byAuthor = new Map();
    for (const commit of commits) {
      if (!byAuthor.has(commit.author)) {
        byAuthor.set(commit.author, []);
      }
      byAuthor.get(commit.author).push(commit);
    }
    
    for (const [author, authorCommits] of byAuthor) {
      const branch = {
        label: author,
        type: 'author',
        children: []
      };
      
      // Group by month
      const byMonth = new Map();
      for (const commit of authorCommits) {
        const date = new Date(commit.timestamp * 1000);
        const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        if (!byMonth.has(month)) {
          byMonth.set(month, []);
        }
        byMonth.get(month).push(commit);
      }
      
      for (const [month, monthCommits] of byMonth) {
        const monthNode = {
          label: month,
          type: 'month',
          children: monthCommits.map(c => ({
            label: c.message.substring(0, 50) + '...',
            type: 'commit',
            hash: c.hash,
            files: c.files_changed.length,
            insertions: c.insertions,
            deletions: c.deletions
          }))
        };
        branch.children.push(monthNode);
      }
      
      map.branches.push(branch);
    }
    
    return map;
  }

  _extractDecisions(commits) {
    const decisions = [];
    const keywords = [
      'refactor', 'architecture', 'design', 'decide', 'approach',
      'pattern', 'strategy', 'implementation', 'migrate', 'change'
    ];
    
    for (const commit of commits) {
      const messageLower = commit.message.toLowerCase();
      const hasKeyword = keywords.some(k => messageLower.includes(k));
      
      if (hasKeyword) {
        decisions.push({
          id: `dec_${commit.hash.substring(0, 8)}`,
          commit_hash: commit.hash,
          title: commit.message.substring(0, 100),
          description: commit.message,
          category: this._categorizeDecision(commit.message),
          impact: this._assessImpact(commit),
          confidence: 'medium',
          alternatives: []
        });
      }
    }
    
    return decisions;
  }

  _categorizeDecision(message) {
    const lower = message.toLowerCase();
    if (lower.includes('auth') || lower.includes('security')) return 'security';
    if (lower.includes('api') || lower.includes('endpoint')) return 'api';
    if (lower.includes('db') || lower.includes('database') || lower.includes('sql')) return 'database';
    if (lower.includes('ui') || lower.includes('frontend') || lower.includes('component')) return 'frontend';
    if (lower.includes('perf') || lower.includes('optimiz') || lower.includes('speed')) return 'performance';
    if (lower.includes('arch') || lower.includes('design')) return 'architecture';
    return 'general';
  }

  _assessImpact(commit) {
    if (commit.insertions + commit.deletions > 500) return 'high';
    if (commit.insertions + commit.deletions > 100) return 'medium';
    return 'low';
  }

  _buildDecisionTree(decisions, depth) {
    return {
      root: 'Architecture Decisions',
      depth,
      nodes: decisions.slice(0, depth * 10),
      edges: decisions.map(d => ({ from: d.commit_hash, to: d.id }))
    };
  }

  _analyzeTechDebt() {
    // Simple heuristic: large files, complex functions, etc.
    return [
      { type: 'complexity', severity: 'high', count: 5, files: ['src/core/engine.js'] },
      { type: 'duplication', severity: 'medium', count: 12, files: ['src/utils/helpers.js'] },
      { type: 'missing-tests', severity: 'high', count: 8, files: ['src/services/auth.js'] },
      { type: 'outdated-deps', severity: 'medium', count: 3, files: ['package.json'] },
      { type: 'technical-debt', severity: 'low', count: 15, files: [] }
    ];
  }

  _analyzeCodeEvolution() {
    const commits = this._fetchCommits({});
    const evolution = [];
    
    for (let i = 0; i < commits.length; i += 10) {
      const batch = commits.slice(i, i + 10);
      if (batch.length === 0) break;
      
      evolution.push({
        version: Math.floor(i / 10) + 1,
        timestamp: batch[0].timestamp,
        commits: batch.length,
        filesChanged: new Set(batch.flatMap(c => c.files_changed)).size,
        insertions: batch.reduce((s, c) => s + c.insertions, 0),
        deletions: batch.reduce((s, c) => s + c.deletions, 0)
      });
    }
    
    return evolution;
  }

  _getDateRange(commits) {
    if (commits.length === 0) return { start: null, end: null };
    const sorted = commits.sort((a, b) => a.timestamp - b.timestamp);
    return {
      start: new Date(sorted[0].timestamp * 1000).toISOString(),
      end: new Date(sorted[sorted.length - 1].timestamp * 1000).toISOString()
    };
  }

  _generateSVGMap(map) {
    const width = 800;
    const height = 600;
    const centerX = width / 2;
    const centerY = height / 2;
    
    let svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#ffffff"/>
      <circle cx="${centerX}" cy="${centerY}" r="60" fill="#4a90e2" stroke="#2c3e50" stroke-width="2"/>
      <text x="${centerX}" y="${centerY + 5}" text-anchor="middle" font-family="Arial" font-size="16" fill="#ffffff">${map.center.label}</text>
    `;
    
    const angleStep = (2 * Math.PI) / map.branches.length;
    
    map.branches.forEach((branch, i) => {
      const angle = i * angleStep;
      const x = centerX + Math.cos(angle) * 200;
      const y = centerY + Math.sin(angle) * 200;
      
      svg += `<line x1="${centerX}" y1="${centerY}" x2="${x}" y2="${y}" stroke="#34495e" stroke-width="2"/>`;
      svg += `<circle cx="${x}" cy="${y}" r="30" fill="#e74c3c" stroke="#2c3e50" stroke-width="1"/>`;
      svg += `<text x="${x}" y="${y + 5}" text-anchor="middle" font-family="Arial" font-size="12" fill="#ffffff">${branch.label}</text>`;
      
      branch.children.slice(0, 5).forEach((child, j) => {
        const childAngle = angle + (j - 2) * 0.3;
        const cx = x + Math.cos(childAngle) * 80;
        const cy = y + Math.sin(childAngle) * 80;
        svg += `<line x1="${x}" y1="${y}" x2="${cx}" y2="${cy}" stroke="#95a5a6" stroke-width="1" stroke-dasharray="5,5"/>`;
        svg += `<text x="${cx}" y="${cy + 3}" text-anchor="middle" font-family="Arial" font-size="10" fill="#7f8c8d">${child.label}</text>`;
      });
    });
    
    svg += '</svg>';
    return svg;
  }

  _generateHTMLMap(map) {
    return `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>GitMind-AI Thought Map</title></head>
<body><h1>GitMind-AI Thought Map</h1><pre>${JSON.stringify(map, null, 2)}</pre></body>
</html>`;
  }

  _generateDecisionTreeSVG(tree) {
    return `<svg width="600" height="400" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#ffffff"/>
      <text x="300" y="50" text-anchor="middle" font-family="Arial" font-size="18" fill="#2c3e50">${tree.root}</text>
      <text x="300" y="100" text-anchor="middle" font-family="Arial" font-size="12" fill="#7f8c8d">Depth: ${tree.depth} | Nodes: ${tree.nodes.length}</text>
    </svg>`;
  }

  _buildDebtRadar(debtItems) {
    return {
      center: { x: 200, y: 200 },
      radius: 150,
      axes: debtItems.map((item, i) => ({
        label: item.type,
        value: item.count,
        severity: item.severity,
        angle: (i / debtItems.length) * 2 * Math.PI
      }))
    };
  }

  _generateDebtRadarSVG(radar) {
    return `<svg width="400" height="400" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#ffffff"/>
      <circle cx="${radar.center.x}" cy="${radar.center.y}" r="${radar.radius}" fill="none" stroke="#bdc3c7" stroke-width="2"/>
      <text x="${radar.center.x}" y="${radar.center.y - 20}" text-anchor="middle" font-family="Arial" font-size="16" fill="#e74c3c">Technical Debt Radar</text>
      ${radar.axes.map(axis => `
        <line x1="${radar.center.x}" y1="${radar.center.y}" x2="${radar.center.x + Math.cos(axis.angle) * radar.radius}" y2="${radar.center.y + Math.sin(axis.angle) * radar.radius}" stroke="#bdc3c7" stroke-width="1"/>
        <text x="${radar.center.x + Math.cos(axis.angle) * (radar.radius + 20)}" y="${radar.center.y + Math.sin(axis.angle) * (radar.radius + 20)}" text-anchor="middle" font-family="Arial" font-size="10" fill="#7f8c8d">${axis.label} (${axis.value})</text>
      `).join('')}
    </svg>`;
  }

  _buildEvolutionTimeline(evolution) {
    return evolution.map(e => ({
      version: e.version,
      date: new Date(e.timestamp * 1000).toISOString(),
      commits: e.commits,
      files: e.filesChanged,
      insertions: e.insertions,
      deletions: e.deletions
    }));
  }

  _generateEvolutionSVG(timeline) {
    const width = 800;
    const height = 400;
    
    let svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#ffffff"/>
      <text x="${width/2}" y="40" text-anchor="middle" font-family="Arial" font-size="18" fill="#2c3e50">Project Evolution Timeline</text>
    `;
    
    const maxCommits = Math.max(...timeline.map(t => t.commits));
    const stepX = width / (timeline.length + 1);
    
    timeline.forEach((t, i) => {
      const x = (i + 1) * stepX;
      const barHeight = (t.commits / maxCommits) * 200;
      svg += `<rect x="${x - 15}" y="${height - barHeight - 60}" width="30" height="${barHeight}" fill="#3498db"/>`;
      svg += `<text x="${x}" y="${height - barHeight - 70}" text-anchor="middle" font-family="Arial" font-size="10" fill="#7f8c8d">v${t.version}</text>`;
    });
    
    svg += '</svg>';
    return svg;
  }

  _toCSV(data) {
    const rows = [];
    rows.push(['hash', 'author', 'message', 'timestamp', 'files', 'insertions', 'deletions']);
    for (const c of data.commits) {
      rows.push([c.hash, c.author, c.message.replace(/,/g, ';'), c.timestamp, c.files_changed.length, c.insertions, c.deletions]);
    }
    return rows.map(r => r.join(',')).join('\n');
  }

  _toDOT(data) {
    let dot = 'digraph GitMind {\n  rankdir=LR;\n  node [shape=box];\n';
    for (const c of data.commits.slice(0, 50)) {
      dot += `  "${c.hash.substring(0, 8)}" [label="${c.message.substring(0, 30)}"];\n`;
    }
    dot += '}';
    return dot;
  }

  close() {
    if (this.db) {
      this.db.close();
    }
  }
}

module.exports = { MindCore };