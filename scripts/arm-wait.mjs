#!/usr/bin/env node
// Async PostToolUse hook (asyncRewake) for kariz_ask and kariz_reverify: follows the helper session in the background and wakes Claude with one line when the session
// needs attention, so the model does not have to keep a turn open or poll. Claude Code exports the plugin's key to hook processes as CLAUDE_PLUGIN_OPTION_KARIZ_API_KEY;
// it is read from the environment only and never printed. Exit 2 = wake Claude with the printed line; every other exit is silent.
import fs from 'node:fs';
import path from 'node:path';
import { extractResult, readStdin, safeId, shortName, stateDir } from './lib/state.mjs';
import { main } from './lib/wait.mjs';

/** How long one background wait runs: 45 minutes, a long helper turn. The hook's own timeout in hooks/hooks.json is 60 s more. */
export const HOOK_TIMEOUT_SECONDS = 45 * 60;

/** Another live wait for the same session already runs: its line wakes Claude, a second one would only repeat it. */
export function claimLock(dir, id, pid = process.pid, alive = p => { try { process.kill(p, 0); return true; } catch { return false; } }) {
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `wait-${id}.lock`);
  try {
    const other = Number(fs.readFileSync(file, 'utf8'));
    const fresh = Date.now() - fs.statSync(file).mtimeMs < (HOOK_TIMEOUT_SECONDS + 120) * 1000;
    if (other && other !== pid && fresh && alive(other)) return null;
  } catch { /* no lock yet */ }
  fs.writeFileSync(file, String(pid), { mode: 0o600 });
  return () => { try { if (fs.readFileSync(file, 'utf8') === String(pid)) fs.unlinkSync(file); } catch { /* gone */ } };
}

/** What to follow, from the hook payload: the session id and the seq after which its news starts. Null when the call did not start a turn. */
export function targetOf(payload) {
  if (!['kariz_ask', 'kariz_reverify'].includes(shortName(payload.tool_name))) return null;
  const result = extractResult(payload.tool_response);
  if (!result) return null; // a refused call (the answer is an error text)
  const id = safeId(result.sessionId) || safeId(payload.tool_input && payload.tool_input.sessionId);
  const since = result.sinceSeq;
  return id && Number.isInteger(since) && since >= 0 ? { id, since } : null;
}

async function run() {
  const target = targetOf(await readStdin());
  if (!target) return 0;
  const release = claimLock(stateDir(), target.id);
  if (!release) return 0;
  try {
    return await main(['wait', target.id, '--since', String(target.since), '--timeout', String(HOOK_TIMEOUT_SECONDS), '--rewake'], process.env, { out: line => process.stdout.write(line + '\n') });
  } finally { release(); }
}

if (process.argv[1] && import.meta.url === new URL(`file://${path.resolve(process.argv[1])}`).href) {
  let code = 0;
  try { code = await run(); } catch { code = 0; } // a hook must never break the session
  process.exit(code);
}
