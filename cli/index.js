#!/usr/bin/env node
/**
 * GitMind-AI - Visualize Git History as Thought Maps
 * Main CLI Entry Point
 */

const { Command } = require('commander');
const { startMCPServer } = require('../packages/mcp-tools/mcp-server');
const { MindCore } = require('../packages/mind-core/mind-core');

const program = new Command();

program
  .name('gitmind-ai')
  .description('Git Mind AI - Visualize Git History as Thought Maps and Architecture Decision Trees')
  .version('1.0.0');

program
  .command('server')
  .description('Start MCP mind map server')
  .option('-p, --port <port>', 'Port to run server on', '3034')
  .option('--dev', 'Development mode')
  .action(async (options) => {
    console.log('🧠 Starting GitMind-AI MCP Server...');
    await startMCPServer(parseInt(options.port), options.dev);
  });

program
  .command('map')
  .description('Generate thought map from Git history')
  .option('--since <date>', 'Start date (YYYY-MM-DD)')
  .option('--until <date>', 'End date (YYYY-MM-DD)')
  .option('--author <author>', 'Filter by author')
  .option('--output <file>', 'Output file path')
  .option('--format <format>', 'Output format: svg, json, html', 'svg')
  .action(async (options) => {
    const mind = new MindCore({ projectPath: process.cwd() });
    await mind.initialize();
    await mind.generateMap(options);
  });

program
  .command('decisions')
  .description('Generate architecture decision tree')
  .option('--depth <depth>', 'Decision tree depth', '3')
  .option('--output <file>', 'Output file path')
  .action(async (options) => {
    const mind = new MindCore({ projectPath: process.cwd() });
    await mind.initialize();
    await mind.generateDecisions(options);
  });

program
  .command('debt')
  .description('Generate technical debt radar chart')
  .option('--output <file>', 'Output file path')
  .action(async (options) => {
    const mind = new MindCore({ projectPath: process.cwd() });
    await mind.initialize();
    await mind.generateDebtRadar(options);
  });

program
  .command('evolve')
  .description('Show project evolution timeline')
  .option('--output <file>', 'Output file path')
  .action(async (options) => {
    const mind = new MindCore({ projectPath: process.cwd() });
    await mind.initialize();
    await mind.generateEvolution(options);
  });

program
  .command('export')
  .description('Export mind map data')
  .option('--format <format>', 'Export format: json, csv, dot', 'json')
  .option('--output <file>', 'Output file path')
  .action(async (options) => {
    const mind = new MindCore({ projectPath: process.cwd() });
    await mind.initialize();
    await mind.exportData(options);
  });

program.parse(process.argv);

if (!process.argv.slice(2).length) {
  console.log('🧠 Starting GitMind-AI MCP Server on default port 3034...');
  startMCPServer(3034, false);
}