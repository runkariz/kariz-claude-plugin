# Claude Code on the web (cloud sessions)

Plugins are **not** installed in cloud sessions. Two ways:

## A. Use your claude.ai connector (recommended)
Add the connector as in [setup-claude-web.md](setup-claude-web.md). Cloud sessions can use the connectors from your claude.ai account, and connector traffic does not need the network allowlist. Put the skill in the repository (step B2) or upload it to claude.ai.

## B. Put the setup in the repository
1. Copy `cloud/.mcp.json` to the repository root as `.mcp.json` (committed; it contains no key, only `${KARIZ_API_KEY}`).
2. Copy the skill: `skills/kariz-orchestrator` to `.claude/skills/kariz-orchestrator` in the repository.
3. In the cloud environment settings add the environment variable `KARIZ_API_KEY` (a build key, mcp:read + mcp:helper) and, if the network access level is Limited, add `api.trykariz.com` to the allowed domains.
4. If the header arrives empty in your environment (variable expansion in MCP headers is not documented for cloud sessions), use method A.

Never commit a key. Use a key made for this repository so you can revoke it alone.
