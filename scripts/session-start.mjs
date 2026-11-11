#!/usr/bin/env node
// SessionStart hook: if the project folder has .kariz/project.json (ids only), tell Claude which Kariz project it belongs to.
// The file comes from a repository, so every value is checked against a strict pattern before it reaches the prompt.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readStdin, claudeDir } from './lib/state.mjs';

export function readProject(startDir) {
  let dir = path.resolve(startDir);
  for (let i = 0; i < 6; i++) {
    const file = path.join(dir, '.kariz', 'project.json');
    if (fs.existsSync(file)) {
      try {
        const j = JSON.parse(fs.readFileSync(file, 'utf8'));
        const ok = v => typeof v === 'string' && /^[A-Za-z0-9._-]{1,64}$/.test(v) ? v : null;
        const projectId = ok(j.projectId), key = ok(j.key);
        return projectId || key ? { projectId, key } : null;
      } catch { return null; }
    }
    const up = path.dirname(dir);
    if (up === dir) break;
    dir = up;
  }
  return null;
}

/** Copies the status line script to a stable path (<Claude config folder>/kariz/, normally ~/.claude/kariz/) so the user's statusLine setting never has to point into the plugin cache. Only that folder is written; settings are never touched. */
export function installStatusline(configDir = process.env.KARIZ_HOME_DIR ? path.join(process.env.KARIZ_HOME_DIR, '.claude') : claudeDir()) {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const target = path.join(configDir, 'kariz');
  const files = [['statusline.mjs', 'statusline.mjs'], [path.join('lib', 'state.mjs'), path.join('lib', 'state.mjs')]];
  for (const [from, to] of files) {
    const src = fs.readFileSync(path.join(here, from));
    const dest = path.join(target, to);
    let same = false;
    try { same = fs.readFileSync(dest).equals(src); } catch { /* not there yet */ }
    if (!same) { fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, src); }
  }
  return path.join(target, 'statusline.mjs');
}

if (process.argv[1] && process.argv[1].endsWith('session-start.mjs')) {
  try { installStatusline(); } catch { /* optional */ }
  try {
    const payload = await readStdin();
    const p = readProject(payload.cwd || process.cwd());
    if (p) {
      const ref = p.key || p.projectId;
      process.stdout.write(`Kariz project "${ref}" (from .kariz/project.json). Before building with Kariz, call kariz_project_open with project "${ref}".\n`);
    }
  } catch { /* print nothing */ }
}
