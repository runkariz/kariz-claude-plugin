#!/usr/bin/env node
// PostToolUse hook for the Kariz helper tools: remembers the helper's state for the status line. Never fails the tool call, never prints.
import fs from 'node:fs';
import { apply, load, save, readStdin, extractResult } from './lib/state.mjs';

/** Debug aid (off unless KARIZ_TRACK_DEBUG_FILE is set): the SHAPE of a hook payload, never its values. */
export function shapeOf(payload) {
  const r = payload.tool_response;
  const kind = Array.isArray(r) ? 'array' : r === null ? 'null' : typeof r;
  const out = { tool_name: payload.tool_name, payload_keys: Object.keys(payload).sort(), tool_response_type: kind };
  if (r && typeof r === 'object' && !Array.isArray(r)) out.tool_response_keys = Object.keys(r).sort();
  if (r && typeof r === 'object' && Array.isArray(r.content)) out.content = r.content.map(c => ({ type: c && c.type, text_length: c && typeof c.text === 'string' ? c.text.length : undefined }));
  if (Array.isArray(r)) out.array = r.map(b => ({ kind: Array.isArray(b) ? 'array' : b === null ? 'null' : typeof b, keys: b && typeof b === 'object' && !Array.isArray(b) ? Object.keys(b).sort() : undefined, type: b && typeof b.type === 'string' ? b.type : undefined, text_length: b && typeof b.text === 'string' ? b.text.length : undefined }));
  if (typeof r === 'string') out.string_length = r.length;
  const parsed = extractResult(r);
  out.parsed_as_object = parsed !== null;
  if (parsed) out.parsed_keys = Object.keys(parsed).sort();
  return out;
}
try {
  const payload = await readStdin();
  const sessionId = payload.session_id;
  if (process.env.KARIZ_TRACK_DEBUG_FILE) fs.appendFileSync(process.env.KARIZ_TRACK_DEBUG_FILE, JSON.stringify(shapeOf(payload)) + '\n', { mode: 0o600 });
  const next = apply(load(sessionId), payload.tool_name, payload.tool_input, payload.tool_response);
  save(sessionId, next);
} catch { /* a hook must never break the session */ }
process.exit(0);
