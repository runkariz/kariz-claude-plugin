#!/usr/bin/env node
// PostToolUse hook for the Kariz helper tools: remembers the helper's state for the status line. Never fails the tool call, never prints.
import { apply, load, save, readStdin } from './lib/state.mjs';
try {
  const payload = await readStdin();
  const sessionId = payload.session_id;
  const next = apply(load(sessionId), payload.tool_name, payload.tool_input, payload.tool_response);
  save(sessionId, next);
} catch { /* a hook must never break the session */ }
process.exit(0);
