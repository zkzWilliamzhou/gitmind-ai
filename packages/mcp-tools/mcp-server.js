/**
 * GitMind-AI MCP Server
 * Model Context Protocol server for Git history visualization and mind map generation
 */

const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { CallToolRequestSchema, ListToolsRequestSchema } = require('@modelcontextprotocol/sdk/types.js');
const { MindCore } = require('../mind-core/mind-core');

class GitMindAIMCPServer {
  constructor(options = {}) {
    this.mindCore = new MindCore({ projectPath: options.projectPath || process.cwd() });
    this.server = new Server(
      {
        name: 'gitmind-ai',
        version: '1.0.0'
      },
      {
        capabilities: {
          tools: {}
        }
      }
    );

    this._setupTools();
  }

  _setupTools() {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        // Thought map
        {
          name: 'mind_generate_map',
          description: 'Generate thought map from Git history',
          inputSchema: {
            type: 'object',
            properties: {
              since: { type: 'string', description: 'Start date (YYYY-MM-DD)' },
              until: { type: 'string', description: 'End date (YYYY-MM-DD)' },
              author: { type: 'string', description: 'Filter by author' },
              output: { type: 'string', description: 'Output file path' },
              format: { type: 'string', enum: ['svg', 'json', 'html'], default: 'svg' }
            }
          }
        },
        // Decisions
        {
          name: 'mind_generate_decisions',
          description: 'Generate architecture decision tree',
          inputSchema: {
            type: 'object',
            properties: {
              depth: { type: 'integer', minimum: 1, maximum: 10, default: 3 },
              output: { type: 'string', description: 'Output file path' }
            }
          }
        },
        // Debt radar
        {
          name: 'mind_generate_debt',
          description: 'Generate technical debt radar chart',
          inputSchema: {
            type: 'object',
            properties: {
              output: { type: 'string', description: 'Output file path' }
            }
          }
        },
        // Evolution
        {
          name: 'mind_generate_evolution',
          description: 'Show project evolution timeline',
          inputSchema: {
            type: 'object',
            properties: {
              output: { type: 'string', description: 'Output file path' }
            }
          }
        },
        // Export
        {
          name: 'mind_export',
          description: 'Export mind map data',
          inputSchema: {
            type: 'object',
            properties: {
              format: { type: 'string', enum: ['json', 'csv', 'dot'], default: 'json' },
              output: { type: 'string', description: 'Output file path' }
            }
          }
        }
      ]
    }));

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        await this.mindCore.initialize();

        switch (name) {
          case 'mind_generate_map': {
            const result = await this.mindCore.generateMap({
              since: args.since,
              until: args.until,
              author: args.author,
              output: args.output,
              format: args.format
            });
            return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
          }

          case 'mind_generate_decisions': {
            const result = await this.mindCore.generateDecisions({
              depth: args.depth,
              output: args.output
            });
            return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
          }

          case 'mind_generate_debt': {
            const result = await this.mindCore.generateDebtRadar({
              output: args.output
            });
            return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
          }

          case 'mind_generate_evolution': {
            const result = await this.mindCore.generateEvolution({
              output: args.output
            });
            return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
          }

          case 'mind_export': {
            const result = await this.mindCore.exportData({
              format: args.format,
              output: args.output
            });
            return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
          }

          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return {
          content: [{ type: 'text', text: `Error: ${error.message}` }],
          isError: true
        };
      }
    });
  }

  async start() {
    await this.mindCore.initialize();

    const transport = new StdioServerTransport();
    await this.server.connect(transport);

    console.error('🧠 GitMind-AI MCP Server started');
  }
}

async function startMCPServer(port = 3034, dev = false) {
  const server = new GitMindAIMCPServer({ projectPath: process.cwd() });
  await server.start();
}

module.exports = { GitMindAIMCPServer, startMCPServer };
