/**
 * GitMind-AI Test Suite
 * Comprehensive tests for mind core, commit fetching, thought map, decisions, debt, evolution, export
 */

const { MindCore } = require('../packages/mind-core/mind-core');
const path = require('path');
const fs = require('fs');
const os = require('os');

async function runTests() {
  console.log('🧪 Running GitMind-AI Tests...\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ ${message}`);
      passed++;
    } else {
      console.log(`  ❌ ${message}`);
      failed++;
    }
  }

  // Create a temp project directory for testing (not a git repo)
  const testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gitmind-test-'));
  console.log(`  📁 Test directory: ${testDir}`);

  try {
    // Test 1: Mind Core Initialization
    console.log('\n📦 Test Suite: Mind Core');
    const mind = new MindCore({ projectPath: testDir });
    await mind.initialize();
    assert(mind.db !== null, 'Mind core initializes with database');

    // Test 2: Fetch Commits (empty repo returns empty array)
    const commits = mind._fetchCommits({});
    assert(Array.isArray(commits), 'Fetch commits returns array');

    // Test 3: Build Thought Map
    const map = mind._buildThoughtMap([]);
    assert(map.center.label === 'Project Root', 'Thought map has root center');
    assert(Array.isArray(map.branches), 'Thought map has branches array');

    // Test 4: Extract Decisions
    const decisions = mind._extractDecisions([]);
    assert(Array.isArray(decisions), 'Extract decisions returns array');

    // Test 5: Build Decision Tree
    const tree = mind._buildDecisionTree(decisions, 3);
    assert(tree.root === 'Architecture Decisions', 'Decision tree has root');
    assert(tree.depth === 3, 'Decision tree has correct depth');

    // Test 6: Analyze Tech Debt
    const debt = mind._analyzeTechDebt();
    assert(Array.isArray(debt), 'Tech debt analysis returns array');
    assert(debt.length > 0, 'Tech debt has items');

    // Test 7: Analyze Code Evolution
    const evolution = mind._analyzeCodeEvolution();
    assert(Array.isArray(evolution), 'Code evolution returns array');

    // Test 8: Generate SVG Map (empty)
    const svgMap = mind._generateSVGMap(map);
    assert(svgMap.startsWith('<svg'), 'SVG map starts with svg tag');
    assert(svgMap.includes('Project Root'), 'SVG map contains root label');

    // Test 9: Generate Decision Tree SVG
    const svgTree = mind._generateDecisionTreeSVG(tree);
    assert(svgTree.startsWith('<svg'), 'Decision tree SVG starts with svg tag');

    // Test 10: Generate Debt Radar SVG
    const radar = mind._buildDebtRadar(debt);
    const svgRadar = mind._generateDebtRadarSVG(radar);
    assert(svgRadar.startsWith('<svg'), 'Debt radar SVG starts with svg tag');

    // Test 11: Generate Evolution SVG
    const timeline = mind._buildEvolutionTimeline(evolution);
    const svgEvolution = mind._generateEvolutionSVG(timeline);
    assert(svgEvolution.startsWith('<svg'), 'Evolution SVG starts with svg tag');

    // Test 12: Export Data
    const data = {
      commits: [],
      decisions: [],
      techDebt: debt,
      evolution: evolution
    };
    const csv = mind._toCSV(data);
    assert(typeof csv === 'string', 'CSV export returns string');

    const dot = mind._toDOT(data);
    assert(typeof dot === 'string', 'DOT export returns string');

    console.log('\n📊 Test Results:', { passed, failed });

    if (failed > 0) {
      process.exit(1);
    } else {
      console.log('🎉 All tests passed!');
    }
  } catch (e) {
    console.error('❌ Test suite error:', e.message);
    process.exit(1);
  } finally {
    // Cleanup
    mind.close();
    fs.rmSync(testDir, { recursive: true, force: true });
  }
}

runTests().catch(console.error);
