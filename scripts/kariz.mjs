#!/usr/bin/env node
// `kariz wait` / `kariz events`: follow a Kariz helper session (the code is in scripts/lib/wait.mjs).
// Run it as: node <plugin folder>/scripts/kariz.mjs wait <sessionId> --since <seq>   (the key in KARIZ_API_KEY). The plugin's own background hook (scripts/arm-wait.mjs) uses the same code.
// It is a script, not a bin/ command, so the plugin stays installable on every surface.
import { main } from './lib/wait.mjs';

const code = await main(process.argv.slice(2), process.env, { out: line => process.stdout.write(line + '\n') });
process.exitCode = code;
