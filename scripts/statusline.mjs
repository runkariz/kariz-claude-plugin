#!/usr/bin/env node
// Claude Code status line command: `Kariz: helper busy · <latest event>`. Reads only session_id from stdin: it ignores cost and usage fields, so no spend is ever shown.
import { load, render, readStdin } from './lib/state.mjs';
try {
  const payload = await readStdin();
  const text = render(load(payload.session_id));
  if (text) process.stdout.write(text + '\n');
} catch { /* print nothing */ }
