#!/usr/bin/env node
// The skill guard. Usage: node scripts/check-skill.mjs [skillDir] [--contracts dir]
// Fails (exit 1) when the skill could not be uploaded to claude.ai, uses a Claude Code-only construct, mentions a tool that is not in the Kariz tool snapshot, or has a broken link.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from './lib/frontmatter.mjs';

const ALLOWED_KEYS = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools']);
const FORBIDDEN = [
  [/(^|[^\\])!`/, 'shell injection !`command` is Claude Code only'],
  [/^```!/m, 'fenced shell injection is Claude Code only'],
  [/\$ARGUMENTS/, '$ARGUMENTS is Claude Code only'],
  [/\$\{CLAUDE_[A-Z_]+\}/, '${CLAUDE_*} variables are Claude Code only'],
  [/\$\{user_config\./, '${user_config.*} is plugin only'],
];
export const MAX_SKILL_BYTES = 200 * 1024;

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}

export function checkSkill(skillDir, contractsDir) {
  const errors = [];
  const err = m => errors.push(m);
  const skillFile = path.join(skillDir, 'SKILL.md');
  if (!fs.existsSync(skillFile)) return ['SKILL.md is missing'];
  const { error, data, body } = parseFrontmatter(fs.readFileSync(skillFile, 'utf8'));
  if (error) return [error];

  for (const k of Object.keys(data)) if (!ALLOWED_KEYS.has(k)) err(`frontmatter key "${k}" is not allowed (claude.ai rejects unknown fields)`);
  const folder = path.basename(path.resolve(skillDir));
  if (typeof data.name !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(data.name) || data.name.length > 64) err('name must be 1-64 chars, a-z 0-9 and single hyphens');
  else if (data.name !== folder) err(`name "${data.name}" must equal the folder name "${folder}"`);
  if (typeof data.description !== 'string' || !data.description.length || data.description.length > 1024) err('description must be 1-1024 characters');
  if (data.compatibility !== undefined && (typeof data.compatibility !== 'string' || data.compatibility.length > 500)) err('compatibility must be at most 500 characters');
  if (data.metadata !== undefined && (typeof data.metadata !== 'object' || Object.values(data.metadata).some(v => typeof v !== 'string'))) err('metadata must be a map of strings');
  if ('allowed-tools' in data) err('allowed-tools is not used: tool names differ per surface');

  const files = walk(skillDir);
  const total = files.reduce((n, f) => n + fs.statSync(f).size, 0);
  if (total > MAX_SKILL_BYTES) err(`skill folder is ${total} bytes, over the ${MAX_SKILL_BYTES} limit`);
  const mdFiles = files.filter(f => f.endsWith('.md'));
  if (files.some(f => !f.endsWith('.md'))) err('the skill folder holds only .md files');

  // tool names
  const snapshot = JSON.parse(fs.readFileSync(path.join(contractsDir, 'kariz-tools.json'), 'utf8'));
  const known = new Set(snapshot.tools.map(t => t.name));
  const pending = new Set(JSON.parse(fs.readFileSync(path.join(contractsDir, 'pending.json'), 'utf8')).tools);
  const words = new Set(JSON.parse(fs.readFileSync(path.join(contractsDir, 'guard-words.json'), 'utf8')).words);
  for (const p of pending) if (known.has(p)) err(`"${p}" is in kariz-tools.json now: remove it from contracts/pending.json`);
  for (const f of mdFiles) {
    const rel = path.relative(skillDir, f);
    const text = fs.readFileSync(f, 'utf8');
    const content = f === skillFile ? body : text;
    for (const [re, why] of FORBIDDEN) if (re.test(content)) err(`${rel}: ${why}`);
    for (const m of text.matchAll(/`([a-z][a-z0-9_]*_[a-z0-9_]*)(?:\([^`]*\))?`/g)) {
      const name = m[1].replace(/^mcp__.+__(?=[a-z])/, '');
      if (!known.has(name) && !pending.has(name) && !words.has(name)) err(`${rel}: \`${name}\` is not a Kariz tool (kariz-tools.json), not pending, and not a guard word`);
    }
    for (const m of text.matchAll(/`?(references\/[A-Za-z0-9._-]+\.md)`?/g)) {
      if (!fs.existsSync(path.join(skillDir, m[1]))) err(`${rel}: link to ${m[1]} does not resolve`);
    }
  }
  return errors;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const args = process.argv.slice(2);
  const ci = args.indexOf('--contracts');
  const contracts = ci >= 0 ? args.splice(ci, 2)[1] : path.join(root, 'contracts');
  const skillDir = args[0] || path.join(root, 'skills', 'kariz-orchestrator');
  const errors = checkSkill(skillDir, contracts);
  if (errors.length) { console.error(errors.map(e => 'FAIL ' + e).join('\n')); process.exit(1); }
  console.log('skill ok: ' + skillDir);
}
