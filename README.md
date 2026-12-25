# Kariz for Claude

Build and check your [Kariz](https://trykariz.com) connectors, workflows, collections and apps from your own Claude. Claude reads your workspace directly through Kariz's read tools and hands the building to Kariz's helper agents (a coordinator, and one helper per job: connector, auth-test, workflow, qa, app), follows their progress, answers the cards it is allowed to, and finishes with a short report: what is done and how it was verified, what only you can do, and what was assumed.

This repository holds:

| Part | What it is |
|---|---|
| `.claude-plugin/` + `.mcp.json` + `hooks/` | the **Claude Code plugin** (MCP connection, hooks, optional status line) |
| `skills/kariz-orchestrator/` | the **skill** that teaches Claude how to work with Kariz. It is portable: the same folder is the ZIP you upload to claude.ai |
| `contracts/` | the list of Kariz tools the skill may mention (copied from Kariz Core; a guard checks the skill against it) |
| `docs/` | setup for each Claude surface |

## Set up

Claude Code, one step: `/plugin install kariz --marketplace runkariz/kariz-claude-plugin`.

1. In Kariz, create a **build key** (API keys, side "build") with the scopes `mcp:read` and `mcp:helper`. See [docs/key-scopes.md](docs/key-scopes.md).
2. Pick your surface:
   - **Claude Code** (terminal, desktop, IDE): [docs/setup-claude-code.md](docs/setup-claude-code.md)
   - **Claude on the web or desktop (chat)**: [docs/setup-claude-web.md](docs/setup-claude-web.md)
   - **Claude Code on the web**: [docs/setup-claude-code-web.md](docs/setup-claude-code-web.md)

## What's new in 0.2.1

- **Costs and usage of your agents.** Ask what your agents cost or how often they fail: Claude checks your working folder, then your Kariz workspace, and can write the report code for your own backend.

## What's new in 0.2.0

- **A finished helper wakes Claude without polling.** The plugin starts the wait by itself after `kariz_ask`, and the wake-up line says who sent it, what happened and the exact next call (it is the plugin's own message, not a hook error).
- **Newcomer mode.** When you know nothing about Kariz, Claude asks at most three questions in your words, explains a Kariz word once, and lists every step only you can do as a numbered checklist with its link.
- **`kariz_capabilities`.** Claude asks Kariz what it can and cannot do before asking you; a missing project or app is created through `kariz_project_create` / `kariz_app_create`: a card in Kariz, nothing exists until you approve it.

**Install or update:** `/plugin install kariz --marketplace runkariz/kariz-claude-plugin` the first time, `/plugin update kariz` afterwards. Claude Code asks for the build key (option `kariz_api_key`) once and keeps it in your system's secure storage, never in a file; to change it, run `/plugin` and edit the plugin's options. Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## Connection details

- MCP server: `https://api.trykariz.com/api/agent/mcp` (override with the environment variable `KARIZ_MCP_URL`, for example for a local Core).
- Build key: created in Kariz (API keys), scopes `mcp:read` and `mcp:helper` (and `mcp:data` for admins), see [docs/key-scopes.md](docs/key-scopes.md).
- Claude on the web or desktop (connector): sign in with OAuth and enter the client id `claude_mcp` (secret empty), see [docs/setup-claude-web.md](docs/setup-claude-web.md).

## What it never does

- It never stores your key in a file: Claude Code keeps it in your system's secure storage (the plugin asks for it once). The background wait that wakes Claude when a helper has news reads it from the environment of its own hook process, never from a file or a command line. `node scripts/kariz.mjs wait|events <sessionId>` run in a shell or by the Monitor tool needs the key in `KARIZ_API_KEY` (Claude Code does not pass the stored key to those).
- It never publishes to live, sends to real people, reads or writes secrets, or deletes data for you. Those steps come back to you as a "needs you" list.
- It shows no spend in progress lines. Helper work is billed in Kariz credits, not to your Claude plan; ask for usage when you want to see it.
- Anything Claude reads from Kariz is sent to Anthropic as part of your chat.
- The plugin writes two small things on your machine: short progress state in `~/.claude/kariz-state/` and a copy of the status line script in `~/.claude/kariz/` (inside `CLAUDE_CONFIG_DIR` instead, when you run a separate profile). It never edits your Claude settings.

## Development

```
node --test test/*.test.mjs       # unit and guard tests
node scripts/check-skill.mjs      # the skill guard
node scripts/build-skill-zip.mjs  # dist/kariz-orchestrator-<version>.zip
claude plugin validate . --strict
```

Try it without installing: `claude --plugin-dir . --settings <chmod-600 file>` where the file holds `{"pluginConfigs":{"kariz@inline":{"options":{"kariz_api_key":"<build key>"}}}}` (the id of a `--plugin-dir` plugin is `kariz@inline`; nothing is saved), with `KARIZ_MCP_URL` pointing at a local Core if you want one. `KARIZ_TRACK_DEBUG_FILE=<path>` makes the hook log the shape of each payload (never values).

`contracts/kariz-tools.json` is generated by a test in Kariz Core and copied here; `contracts/pending.json` lists tools the skill mentions before they exist in the snapshot. See [CHANGELOG.md](CHANGELOG.md) and [SECURITY.md](SECURITY.md).

## License

MIT, see [LICENSE](LICENSE). Privacy: https://trykariz.com/privacy
