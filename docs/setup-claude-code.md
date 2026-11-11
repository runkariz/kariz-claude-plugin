# Claude Code (terminal, desktop app, IDE)

1. Create a build key with `mcp:read` and `mcp:helper` ([key-scopes.md](key-scopes.md)).
2. Add this repository as a plugin marketplace and install the plugin:
   ```
   claude plugin marketplace add runkariz/kariz-claude-plugin
   claude plugin install kariz@kariz
   ```
   (Inside a session, the same with `/plugin marketplace add ...` and `/plugin install kariz@kariz`. On Claude Code 2.1.275 or later one step does both: `/plugin install kariz --marketplace runkariz/kariz-claude-plugin`.)
3. When the plugin is enabled, Claude Code asks for **Kariz build key**. Paste the key there. It is stored in your system's secure storage, not in a file.
4. Check the connection: run `/mcp`; `kariz` should be connected. Ask Claude: "List my Kariz connectors."
5. Work as usual: "Build a workflow that ..." The `kariz-orchestrator` skill makes Claude read directly and use Kariz's helpers for the building.

## Another environment (staging)
Set `KARIZ_MCP_URL` in your environment before starting Claude Code. The default is the production URL.

## Project folder
Put the project id in `.kariz/project.json` (ids only, safe to commit):
```json
{ "projectId": "<project id from Kariz>", "key": "<optional project key>" }
```
At session start Claude then knows which Kariz project the folder belongs to.

## Status line (optional)
The plugin cannot switch on a status line itself. To show `Kariz: helper busy · <latest event>`, add this to `~/.claude/settings.json` (the plugin keeps the script at this path, updated on each session start; on Windows use the full path `C:\Users\<you>\.claude\kariz\statusline.mjs`):
```json
{ "statusLine": { "type": "command", "command": "node \"$HOME/.claude/kariz/statusline.mjs\"", "refreshInterval": 5 } }
```
If you run Claude Code with a separate config folder (`CLAUDE_CONFIG_DIR`), the script and the state live inside that folder: use `$CLAUDE_CONFIG_DIR/kariz/statusline.mjs` in the snippet. It shows names and states only, never cost. If you already have a status line, call this script from yours.

## Without the plugin
Add the server by hand (the key is then in your Claude config; the plugin route is safer):
```
claude mcp add --transport http kariz https://api.trykariz.com/api/agent/mcp --header "Authorization: Bearer <key>"
```
and copy `skills/kariz-orchestrator` to `~/.claude/skills/`.
