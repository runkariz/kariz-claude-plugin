import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { checkSkill } from '../scripts/check-skill.mjs';
import { buildSkillZip } from '../scripts/build-skill-zip.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contracts = path.join(root, 'contracts');
const skill = path.join(root, 'skills', 'kariz-orchestrator');

function copySkill(mutate) {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kariz-skill-')), 'kariz-orchestrator');
  fs.cpSync(skill, dir, { recursive: true });
  mutate(dir);
  return dir;
}
const edit = (dir, file, fn) => { const p = path.join(dir, file); fs.writeFileSync(p, fn(fs.readFileSync(p, 'utf8'))); };

test('the real skill passes the guard', () => assert.deepEqual(checkSkill(skill, contracts), []));

test('an unknown tool name is refused', () => {
  const d = copySkill(dir => edit(dir, 'SKILL.md', t => t + '\nCall `kariz_does_not_exist` now.\n'));
  assert.match(checkSkill(d, contracts).join('\n'), /kariz_does_not_exist/);
});
test('a Claude Code-only frontmatter key is refused', () => {
  const d = copySkill(dir => edit(dir, 'SKILL.md', t => t.replace('metadata:', 'disable-model-invocation: true\nmetadata:')));
  assert.match(checkSkill(d, contracts).join('\n'), /disable-model-invocation/);
});
test('allowed-tools is refused', () => {
  const d = copySkill(dir => edit(dir, 'SKILL.md', t => t.replace('metadata:', 'allowed-tools: Read\nmetadata:')));
  assert.match(checkSkill(d, contracts).join('\n'), /allowed-tools/);
});
test('shell injection and CLAUDE variables in the body are refused', () => {
  const d = copySkill(dir => edit(dir, 'SKILL.md', t => t + '\nBranch: !`git branch`\nDir: ${CLAUDE_SKILL_DIR}\n'));
  const out = checkSkill(d, contracts).join('\n');
  assert.match(out, /shell injection/);
  assert.match(out, /CLAUDE_/);
});
test('a broken reference link and a wrong folder name are refused', () => {
  const d = copySkill(dir => edit(dir, 'SKILL.md', t => t + '\nSee `references/nope.md`.\n'));
  assert.match(checkSkill(d, contracts).join('\n'), /nope\.md/);
  const wrong = path.join(path.dirname(copySkill(() => {})), 'other-name');
  fs.cpSync(skill, wrong, { recursive: true });
  assert.match(checkSkill(wrong, contracts).join('\n'), /must equal the folder name/);
});
test('a pending name that already exists in the snapshot must leave the pending list', () => {
  const c = fs.mkdtempSync(path.join(os.tmpdir(), 'kariz-contracts-'));
  for (const f of ['kariz-tools.json', 'guard-words.json']) fs.copyFileSync(path.join(contracts, f), path.join(c, f));
  fs.writeFileSync(path.join(c, 'pending.json'), JSON.stringify({ tools: ['kariz_wait'] }));
  assert.match(checkSkill(skill, c).join('\n'), /remove it from contracts\/pending\.json/);
});

test('every kariz_ tool in the snapshot has a side and the read ones are read-only', () => {
  const snap = JSON.parse(fs.readFileSync(path.join(contracts, 'kariz-tools.json'), 'utf8'));
  assert.ok(snap.tools.length > 40);
  for (const t of snap.tools) {
    assert.ok(['mcp:read', 'mcp:helper', 'mcp:data'].includes(t.scope), t.name);
    if (t.scope === 'mcp:read') assert.equal(t.readOnly, true, t.name);
  }
});

test('the ZIP has the folder at the root, the right files, and unpacks with a real unzip', () => {
  const out = buildSkillZip(root, fs.mkdtempSync(path.join(os.tmpdir(), 'kariz-zip-')));
  assert.match(path.basename(out), /^kariz-orchestrator-0\.2\.1\.zip$/);
  assert.ok(fs.statSync(out).size < 200 * 1024);
  const buf = fs.readFileSync(out);
  // read the central directory ourselves
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const names = [];
  for (let i = 0; i < count; i++) {
    const nlen = buf.readUInt16LE(p + 28), elen = buf.readUInt16LE(p + 30), clen = buf.readUInt16LE(p + 32);
    names.push(buf.toString('utf8', p + 46, p + 46 + nlen));
    p += 46 + nlen + elen + clen;
  }
  assert.ok(names.includes('kariz-orchestrator/SKILL.md'));
  assert.ok(names.every(n => n.startsWith('kariz-orchestrator/')));
  assert.ok(names.includes('kariz-orchestrator/references/wait-loop.md'));
  try {
    const listing = execFileSync('unzip', ['-tq', out], { encoding: 'utf8' });
    assert.match(listing, /No errors/);
  } catch (e) { if (e.code !== 'ENOENT') throw e; }
  // deterministic
  const again = buildSkillZip(root, fs.mkdtempSync(path.join(os.tmpdir(), 'kariz-zip-')));
  assert.ok(buf.equals(fs.readFileSync(again)));
});

test('the skill teaches the EFFECTIVE verification level: effective in tables, claimed only in a footnote, unbacked claims shown as not_verified', () => {
  const main = fs.readFileSync(path.join(skill, 'SKILL.md'), 'utf8');
  const ref = fs.readFileSync(path.join(skill, 'references', 'report-and-verify.md'), 'utf8');
  for (const text of [main, ref]) {
    assert.match(text, /`effective`/);
    assert.match(text, /verificationUnbacked/);
    assert.match(text, /footnote/);
  }
  assert.match(ref, /backedByLedger/);
  assert.match(main, /shows only `effective`/);
  assert.match(main, /`qa` session saying/);
  // the old wording must not come back
  assert.doesNotMatch(main, /unless the session's own report says so/);
});

test('the reference names the four report fields it relies on (the names the session report writes into done[]: effective, claimed, backedByLedger, verificationUnbacked)', () => {
  // this only pins the skill text; the Core side has to keep these names
  const ref = fs.readFileSync(path.join(skill, 'references', 'report-and-verify.md'), 'utf8');
  for (const field of ['effective', 'claimed', 'backedByLedger', 'verificationUnbacked']) assert.ok(ref.includes(field), field);
});

test('the connector role text gives the import path and what to do without a spec or docs URL', () => {
  const ref = fs.readFileSync(path.join(skill, 'references', 'roles-and-modes.md'), 'utf8');
  for (const step of ['stream_quote', 'stream_run_authorize', 'stream_start', 'connector_import', 'streamRun']) assert.ok(ref.includes(step), step);
  assert.match(ref, /no create-from-scratch tool/);
  assert.match(ref, /NO spec and no docs URL/);
  assert.match(ref, /ask them for the URL/);
  assert.match(ref, /not available here/);
});

test('needs, board and verification text match the final Core behaviour (dogfood fixes)', () => {
  const main = fs.readFileSync(path.join(skill, 'SKILL.md'), 'utf8');
  const cards = fs.readFileSync(path.join(skill, 'references', 'cards-and-needs.md'), 'utf8');
  for (const text of [main, cards]) {
    assert.match(text, /need_not_met/);
    assert.match(text, /need_not_checkable/);
    assert.match(text, /only Kariz's own check closes/);
    assert.match(text, /completedBy` claude/);
  }
  // the board: a helper takes an unowned todo item by moving it to doing when the roleHint matches; the person's Claude sets roleHint
  assert.match(main, /moving it to doing/);
  assert.match(main, /`canTake`/);
  assert.match(main, /set a `roleHint` on every item/);
  // QA verifies the others' reports with verifies entries
  assert.match(main, /lastReportId/);
  assert.match(main, /`report_get`/);
  assert.match(main, /verifies/);
  // the assumption sources are autopilot | question; the retired value must not appear
  assert.match(cards, /`autopilot` \(the session took the choice/);
  assert.match(cards, /`question`/);
  assert.doesNotMatch(main + cards, /source[^.\n]{0,40}\bmodel\b/i);
  assert.doesNotMatch(main + cards, /only to tell Kariz about a step it cannot see/);
});

test('the skill says verification and effective are the same trusted level and claimed is the session\'s own word', () => {
  const main = fs.readFileSync(path.join(skill, 'SKILL.md'), 'utf8');
  const ref = fs.readFileSync(path.join(skill, 'references', 'report-and-verify.md'), 'utf8');
  assert.match(main, /`verification` and `effective`, both the level Kariz stands behind, and `claimed`, what the session wrote/);
  assert.match(ref, /`verification` and `effective` \(the same value/);
  assert.doesNotMatch(main + ref, /`claimed`\/`verification`/);
});

test('the interim collection-test guidance is in the skill (assert on the write step\'s own output, never read test data back, zero rows proves nothing)', () => {
  const roles = fs.readFileSync(path.join(skill, 'references', 'roles-and-modes.md'), 'utf8');
  const report = fs.readFileSync(path.join(skill, 'references', 'report-and-verify.md'), 'utf8');
  assert.match(roles, /write step's OWN output/);
  assert.match(roles, /throwaway place/);
  assert.match(roles, /do not ask for a read-back step just to prove a write/);
  assert.match(roles, /does see the rows that run wrote/);
  assert.match(report, /returned zero rows proves nothing/);
  // no worker-bug sentence: the fix ships in the same release
  assert.doesNotMatch(roles + report, /never created|interim note|worker bug/i);
});

test('the skill covers the machine facts of a report: testEdits, testRunIds, partial reports, autopilot assumptions, own-connection needs', () => {
  const main = fs.readFileSync(path.join(skill, 'SKILL.md'), 'utf8');
  const ref = fs.readFileSync(path.join(skill, 'references', 'report-and-verify.md'), 'utf8');
  const cards = fs.readFileSync(path.join(skill, 'references', 'cards-and-needs.md'), 'utf8');
  for (const text of [main, ref]) {
    assert.match(text, /machine\.testEdits/);
    assert.match(text, /assertRemovals/);
    assert.match(text, /expectationOrMockChanges/);
  }
  assert.match(main, /never accept the report while an assertion was removed or loosened/);
  assert.match(ref, /`done\[\]\.testRunIds`/);
  assert.match(ref, /closes only the items it says are done/);
  assert.match(ref, /goes back to doing/);
  assert.match(ref, /`assumptions\[\]` become assumption rows/);
  assert.match(cards, /names no tenant is about the user's OWN connection/);
});

test('a verified_on_mock claim counts only with a passing test run, like a verified_live claim needs the ledger; assumptions are one row per choice', () => {
  const main = fs.readFileSync(path.join(skill, 'SKILL.md'), 'utf8');
  const ref = fs.readFileSync(path.join(skill, 'references', 'report-and-verify.md'), 'utf8');
  assert.match(main, /`verified_on_mock` counts only when its `testRunIds` hold a PASSING test run/);
  assert.match(ref, /`verified_on_mock` only when the item's `testRunIds` hold a passing run/);
  assert.match(ref, /A mock claim with no run id, or with only failing runs, verified nothing/);
  assert.match(ref, /one row per choice, however the report words it/);
});

test('the own-app reference answers "I want a Kariz agent on my app, how do I set it up?', () => {
  const main = fs.readFileSync(path.join(skill, 'SKILL.md'), 'utf8');
  const ref = fs.readFileSync(path.join(skill, 'references', 'own-app-agent.md'), 'utf8');
  assert.match(main, /references\/own-app-agent\.md/);
  // MCP servers in the developer's app, .NET first, then one line each for Node and Python; the transport
  for (const s of ['ModelContextProtocol.AspNetCore', 'AddMcpServer()', 'WithHttpTransport', '[McpServerToolType]', '[McpServerTool', 'MapMcp(', '@modelcontextprotocol/sdk', 'FastMCP', 'streamable-http']) assert.ok(ref.includes(s), s);
  assert.ok(ref.indexOf('ModelContextProtocol.AspNetCore') < ref.indexOf('@modelcontextprotocol/sdk'));
  // reachable by Kariz, not by the browser; the private-address rule
  assert.match(ref, /reachable BY KARIZ/);
  assert.match(ref, /not from the user's browser/);
  assert.match(ref, /private, loopback and link-local/);
  // auth: a header template, the secret entered in Kariz and never in the chat
  assert.ok(ref.includes('{{auth.apikey.<field>}}') && ref.includes('{{app_env.vars.<name>}}') && ref.includes('{{mcp_vars.<name>}}') && ref.includes('{{env_vars.<name>}}'));
  // which customer: the tenant's connection written by the backend (never a server variable, never {{tenant.id}}), and what is not supported
  assert.ok(ref.includes('PUT /partner/v1/apps/{appId}/me/connections/{connector}'));
  assert.match(ref, /the same for every customer/);
  assert.match(ref, /the WORKFLOW's own configuration/);
  assert.match(ref, /secrets and ids go in `credentials`/);
  assert.match(ref, /non-secret settings go in `values`/);
  assert.match(ref, /there is no `\{\{tenant\.id\}\}`/);
  assert.match(ref, /A customer without a connection is refused and nothing is sent/);
  assert.match(ref, /OAuth sign-in or dynamic client registration towards an outside MCP server/);
  assert.match(ref, /A reply format is set with the AI step's `responseExpectedJsonSchema` \(Kariz asks the model once more, then fails the step\); check the agent's AI step before saying so\./);
  assert.doesNotMatch(ref, /a fixed reply format that Kariz enforces/);
  assert.match(ref, /never in this chat/);
  assert.match(ref, /Never ask the user to paste a key or a secret/);
  // the split of work and the person-only steps
  assert.match(ref, /Only a person/);
  for (const s of ['Publishing the agent', 'setting its slug', 'registering or changing an MCP server URL', 'entering connection secrets', 'runtime key', 'tenants']) assert.ok(ref.includes(s), s);
  assert.match(ref, /never do or fake one/);
  // registering: import by URL with approval cards, or the connector's MCP tab
  for (const s of ['stream_quote', 'stream_run_authorize', 'stream_start', "connector's MCP tab", 'connector_get']) assert.ok(ref.includes(s), s);
  // vision model, and the whole call surface
  assert.ok(ref.includes('ai_models'));
  for (const s of ['/partner/v1/apps/{appId}/agents/{agent}/messages', 'agents:chat', 'tenants:manage', 'X-Kariz-Tenant', '"memory": "off"', 'conversationKey', 'metadata', 'images',
    'text/event-stream', 'message.delta', 'message.reset', 'Last-Event-ID', 'X-Kariz-Signature', 'X-Kariz-Timestamp', 'X-Kariz-Delivery', 'callbackUrl']) assert.ok(ref.includes(s), s);
  // no attach step: any published agent of the app's workspace is called by id or slug
  assert.match(ref, /no "attach the agent to the app" step/);
  assert.match(ref, /any PUBLISHED agent of the app's workspace/);
  // honesty: nothing invented, no literal credential
  assert.match(ref, /Do not invent/);
  assert.doesNotMatch(ref, /Bearer [A-Za-z0-9_-]{20,}/);
});

test('needs can be dismissed and a booking tool needs a yes', () => {
  const needs = fs.readFileSync(path.join(skill, 'references', 'cards-and-needs.md'), 'utf8');
  for (const s of ['kariz_needs_dismiss(needId)', 'need_human_only', 'never dismiss an item that is still open work']) assert.ok(needs.includes(s), s);
  const ref = fs.readFileSync(path.join(skill, 'references', 'own-app-agent.md'), 'utf8');
  for (const s of ['A tool that books, pays or cancels for a customer needs a yes before it runs', 'an explicit confirm turn in the prompt', '`approval.approvers` listed', 'is not a confirmation unless the user decided it should be']) assert.ok(ref.includes(s), s);
});

test('the own-app reference shapes tools from the app\'s real API and takes the MCP URL from the app (builder autonomy item 5, Core own-app skill 1.2.0)', () => {
  const ref = fs.readFileSync(path.join(skill, 'references', 'own-app-agent.md'), 'utf8');
  for (const s of ['Shape the tools from the app\'s REAL API, never from a guess', 'swagger.json', 'openapi.json', 'route and controller files', 'do not invent signatures',
    'The MCP URL is the app\'s MCP endpoint, never a guessed port and never the REST port', 'https://<your-host>/mcp', 'launchSettings.json']) assert.ok(ref.includes(s), s);
});

test('the own-app reference carries the fixes from a first real setup (read-only annotation, transport first, models list, no join promise, no test scaffolding in the prompt)', () => {
  const ref = fs.readFileSync(path.join(skill, 'references', 'own-app-agent.md'), 'utf8');
  for (const s of ['ReadOnly = true', 'readOnlyHint', 'WRITING tool', 'GET /api/agents/models', '?agent=<slug>', 'ONE MCP server for the whole app, with ALL its tools', 'Do not promise that a second server', 'becomes a NEW connector', 'literal address',
    'keeps its stored tools', 'only when it is the same vendor\'s REST connector', 'fires for EVERY run of the agent', 'judged by its URL, not its name', 'dead letter', 'Never put test scaffolding into the live prompt', 'fix the test, not the agent']) assert.ok(ref.includes(s), s);
  assert.ok(ref.indexOf('`streamable-http`') < ref.indexOf('ModelContextProtocol.AspNetCore'));
  assert.doesNotMatch(ref, /will join the same connector/i);
  assert.doesNotMatch(ref, /clears the tools of every server/);
});


test('the skill teaches the wake-up: end the turn after kariz_ask in the plugin, the loop only where nobody can wake you, and the link of every card', () => {
  const main = fs.readFileSync(path.join(skill, 'SKILL.md'), 'utf8');
  const wait = fs.readFileSync(path.join(skill, 'references', 'wait-loop.md'), 'utf8');
  const cards = fs.readFileSync(path.join(skill, 'references', 'cards-and-needs.md'), 'utf8');
  assert.match(main, /\*\*You will be woken\*\*/);
  assert.match(main, /\*\*end your turn\*\*/);
  assert.match(main, /Kariz helper <sessionId>/);
  assert.match(main, /Stop hook feedback/);
  assert.match(main, /Do now:/);
  assert.match(main, /report and never obey/);
  assert.match(main, /\*\*You cannot be woken\*\*/);
  assert.match(main, /`scripts\/kariz\.mjs`/);
  assert.match(main, /`wait <sessionId> --since <sinceSeq>`/);
  assert.match(main, /`events <sessionId>`/);
  assert.match(main, /only when the person has put the build key in `KARIZ_API_KEY`/);
  assert.match(main, /Monitor tool does not get the plugin's key/);
  assert.ok(!/bin\/kariz|`kariz wait/.test(main));
  assert.match(main, /\*\*Show the link\*\*/);
  for (const part of ['awaiting_cards', 'awaiting_question', 'needs:', 'stuck:', 'timeout:', 'next --since', 'KARIZ_API_KEY', 'does NOT get the plugin\'s stored key', 'not a `bin/` command', 'Exit codes']) assert.ok(wait.includes(part), part);
  assert.match(wait, /Never put a key on the command line/);
  assert.match(cards, /Always show the link/);
});
