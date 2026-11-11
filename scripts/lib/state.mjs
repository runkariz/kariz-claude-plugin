// Shared by the PostToolUse hook (track.mjs) and the status line (statusline.mjs).
// State lives in ~/.claude/kariz-state/<claude session id>.json: short event lines and counts only. NEVER spend, keys, ids of data, or tool arguments beyond the helper session id.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const STALE_MS = 10 * 60 * 1000;
const MAX_LINE = 80;

/** Claude Code's config folder: CLAUDE_CONFIG_DIR when the user runs a separate profile, else ~/.claude. */
export function claudeDir() {
  return process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
}

export function stateDir() {
  return process.env.KARIZ_STATE_DIR || path.join(claudeDir(), 'kariz-state');
}

export function safeId(id) {
  return typeof id === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(id) ? id : null;
}

function clean(text, max = MAX_LINE) {
  if (typeof text !== 'string') return '';
  const t = text.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
  return t.length > max ? t.slice(0, max - 1) + '…' : t;
}

/**
 * The MCP result of a tool call in whatever shape the hook payload has. Seen for real (Claude Code 2.1.322, plugin MCP server): `tool_response` is an ARRAY of content blocks
 * ([{type:'text', text:'<json>'}]). Also accepted: a JSON string, {content:[...]}, {text}, or the result object itself.
 */
export function extractResult(response) {
  let v = response;
  if (Array.isArray(v)) v = joinText(v) ?? (v.length === 1 && v[0] && typeof v[0] === 'object' ? v[0] : null);
  else if (v && typeof v === 'object' && Array.isArray(v.content)) v = joinText(v.content);
  else if (v && typeof v === 'object' && typeof v.text === 'string') v = v.text;
  if (typeof v === 'string') {
    try { v = JSON.parse(v); } catch { return null; }
  }
  return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
}

/** The text of content blocks joined, or null when none of them has any. */
function joinText(blocks) {
  const parts = blocks.map(b => (typeof b === 'string' ? b : b && typeof b.text === 'string' ? b.text : null)).filter(t => t !== null);
  return parts.length ? parts.join('') : null;
}

/** tool_name `mcp__plugin_kariz_kariz__kariz_wait` -> `kariz_wait` */
export function shortName(toolName) {
  if (typeof toolName !== 'string') return '';
  const i = toolName.lastIndexOf('__');
  return i >= 0 ? toolName.slice(i + 2) : toolName;
}

export function emptyState() { return { sessions: {} }; }

/** Pure: returns the new state after one helper tool call. */
export function apply(state, toolName, input, response, now = Date.now()) {
  const name = shortName(toolName);
  const result = extractResult(response);
  const s = state && state.sessions ? state : emptyState();
  const inId = safeId(input && input.sessionId);
  const outId = safeId(result && (result.sessionId || (result.session && result.session.sessionId) || (result.session && result.session.id)));
  const id = inId || outId;
  if (!id) return s;
  const cur = s.sessions[id] || { role: '', state: 'idle', line: '', openNeeds: 0, at: now };
  const next = { ...cur, at: now };
  const role = input && typeof input.role === 'string' ? clean(input.role, 24) : '';
  if (name === 'kariz_session_new') { next.role = role || (result && clean(result.role, 24)) || next.role; next.state = 'idle'; }
  else if (name === 'kariz_ask') { next.state = 'busy'; next.line = 'started'; }
  else if (name === 'kariz_cancel') { next.state = 'idle'; next.line = 'cancelled'; }
  else if (name === 'kariz_wait' && result) {
    const known = ['busy', 'awaiting_cards', 'awaiting_question', 'idle', 'failed', 'cancelled', 'stopped'];
    if (known.includes(result.state)) next.state = result.state;
    const events = Array.isArray(result.events) ? result.events : [];
    const last = events.length ? events[events.length - 1] : null;
    if (last && typeof last.line === 'string') next.line = clean(last.line);
    if (Number.isInteger(result.openNeeds)) next.openNeeds = Math.max(0, Math.min(result.openNeeds, 999));
    if (result.stuck === true) next.line = 'possibly stuck';
  } else if (name === 'kariz_needs' && result && Array.isArray(result.needs)) {
    next.openNeeds = result.needs.filter(n => n && n.status === 'open').length;
  } else return s;
  return { sessions: { ...s.sessions, [id]: next } };
}

/** Pure: the status line text for a state, or '' when there is nothing fresh to show. */
export function render(state, now = Date.now()) {
  const fresh = Object.values((state && state.sessions) || {}).filter(x => x && now - x.at < STALE_MS);
  if (!fresh.length) return '';
  fresh.sort((a, b) => b.at - a.at);
  const busy = fresh.filter(x => x.state === 'busy');
  const top = fresh[0];
  const needs = fresh.reduce((n, x) => n + (x.openNeeds || 0), 0);
  const who = x => (x.role ? x.role + ' helper' : 'helper');
  let text;
  if (busy.length > 1) text = `Kariz: ${busy.length} helpers busy` + (busy[0].line ? ` · ${busy[0].line}` : '');
  else if (busy.length === 1) text = `Kariz: ${who(busy[0])} busy` + (busy[0].line ? ` · ${busy[0].line}` : '');
  else if (top.state === 'awaiting_cards') text = `Kariz: ${who(top)} waits for a card`;
  else if (top.state === 'awaiting_question') text = `Kariz: ${who(top)} asked you a question`;
  else if (top.state === 'stopped') text = `Kariz: ${who(top)} stopped`;
  else if (top.state === 'failed') text = `Kariz: ${who(top)} failed`;
  else text = `Kariz: ${who(top)} idle`;
  if (needs > 0 && busy.length === 0) text = `Kariz: needs you (${needs})` + (top.state === 'idle' ? '' : ' · ' + text.replace(/^Kariz: /, ''));
  else if (needs > 0) text += ` · needs you (${needs})`;
  return text;
}

export function load(sessionId) {
  const id = safeId(sessionId);
  if (!id) return emptyState();
  try { return JSON.parse(fs.readFileSync(path.join(stateDir(), id + '.json'), 'utf8')); } catch { return emptyState(); }
}

export function save(sessionId, state) {
  const id = safeId(sessionId);
  if (!id) return;
  fs.mkdirSync(stateDir(), { recursive: true });
  fs.writeFileSync(path.join(stateDir(), id + '.json'), JSON.stringify(state));
  // drop state files older than a day
  try {
    for (const f of fs.readdirSync(stateDir())) {
      const p = path.join(stateDir(), f);
      if (Date.now() - fs.statSync(p).mtimeMs > 24 * 3600 * 1000) fs.unlinkSync(p);
    }
  } catch { /* best effort */ }
}

export async function readStdin() {
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { return {}; }
}
