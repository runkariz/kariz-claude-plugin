import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('the repository is ready to publish: no placeholders, MIT licence, privacy URL, repository, icon', () => {
  const plugin = JSON.parse(read('.claude-plugin/plugin.json'));
  assert.equal(plugin.license, 'MIT');
  assert.equal(plugin.repository, 'https://github.com/runkariz/kariz-claude-plugin');
  assert.equal(plugin.privacyPolicyUrl, 'https://trykariz.com/privacy');
  assert.match(read('LICENSE'), /^MIT License\n\nCopyright \(c\) 2026 Kariz\n/);
  const market = JSON.parse(read('.claude-plugin/marketplace.json'));
  assert.ok(market.plugins.every(p => p.license === 'MIT'));
  // no placeholder left in any text file
  for (const f of ['README.md', 'SECURITY.md', 'CHANGELOG.md', ...fs.readdirSync(path.join(root, 'docs')).map(n => 'docs/' + n)])
    assert.ok(!/<owner>|TODO|to be added/i.test(read(f)), f);
  assert.match(read('README.md'), /runkariz\/kariz-claude-plugin/);
  assert.match(read('README.md'), /https:\/\/api\.trykariz\.com\/api\/agent\/mcp/);
  assert.match(read('README.md'), /claude_mcp/);
  // the icon is a square PNG of 512 px
  const png = fs.readFileSync(path.join(root, '.claude-plugin', 'icon.png'));
  assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [512, 512]);
  assert.ok(png.length < 2 * 1024 * 1024);
});

test('the security policy names GitHub private vulnerability reporting and carries no email address', () => {
  const s = read('SECURITY.md');
  assert.match(s, /private vulnerability reporting/i);
  assert.match(s, /Report a vulnerability/);
  assert.ok(!/[\w.+-]+@[\w-]+\.[\w.]+/.test(s));
});

test('the setup docs use the real marketplace', () => {
  assert.match(read('docs/setup-claude-code.md'), /claude plugin marketplace add runkariz\/kariz-claude-plugin/);
  assert.match(read('docs/setup-claude-web.md'), /claude_mcp/);
});

test('CI scans for secrets with the free gitleaks CLI: pinned release, checksum verified, full history (the paid action is not used)', () => {
  const ci = read('.github/workflows/ci.yml');
  assert.ok(!/gitleaks\/gitleaks-action/.test(ci));
  assert.match(ci, /GITLEAKS_VERSION: 8\.\d+\.\d+/);
  assert.match(ci, /GITLEAKS_SHA256: [0-9a-f]{64}/);
  assert.match(ci, /sha256sum --check --strict/);
  assert.match(ci, /gitleaks" detect --source \. --redact --no-banner/);
  assert.match(ci, /fetch-depth: 0/);
  assert.match(ci, /plugin validate \. --strict/);
});

test('one version everywhere', () => {
  const version = JSON.parse(read('package.json')).version;
  assert.equal(JSON.parse(read('.claude-plugin/plugin.json')).version, version);
  assert.ok(JSON.parse(read('.claude-plugin/marketplace.json')).plugins.every(p => p.version === version));
  assert.ok(read('skills/kariz-orchestrator/SKILL.md').includes(`\n  version: "${version}"\n`));
  assert.ok(read('scripts/lib/wait.mjs').includes(`version: '${version}'`));
  assert.ok(read('CHANGELOG.md').startsWith(`# Changelog\n\n## ${version}\n`));
});

test('a question about the cost, usage or failures of "my agents" leads to the skill, which checks the working folder, then the workspace, and leaves other frameworks alone', () => {
  const skill = read('skills/kariz-orchestrator/SKILL.md');
  const description = skill.match(/^description: (.*)$/m)[1];
  assert.match(description, /what their agents cost, how much they are used or how often they fail/);
  assert.match(description, /check the working folder, then the workspace/);
  assert.match(description, /Not for agents built with another framework/);
  // the folder comes first: with the workspace first, a project on another framework got a Kariz report
  const section = skill.slice(skill.indexOf('## 10b.'), skill.indexOf('## 11.'));
  assert.match(section, /open the working folder's code FIRST, before any Kariz tool/);
  assert.ok(section.indexOf('another framework') < section.indexOf('`app_list`'));
  assert.match(section, /The code calls Kariz's agents and no other framework's: those are the Kariz agents, go on\./);
  assert.match(section, /The code has both: ask one question before you write code\./);
  for (const text of [read('README.md'), read('CHANGELOG.md')]) assert.doesNotMatch(text, /workspace first/);
  for (const text of [skill, read('skills/kariz-orchestrator/references/own-app-agent.md')])
    assert.ok(text.includes('`kariz_capabilities(topic: "agent_reports")`'));
});
