# Changelog

## 0.1.0 (unreleased)
- New reference `own-app-agent.md` (section 11 of the skill): a developer whose own app has no MCP server asks how to set up a Kariz agent on it. Build the MCP servers in their repo (.NET SDK first), URL reachable by Kariz, key kept in a Kariz connection, import by a connector helper, the agent built by a workflow helper, person-only steps, and how the app calls the agent (memory off, conversation key, metadata, images, SSE with message.reset, webhook HMAC). Mirrors the Core skill kariz-own-app-agent.
- Ready to publish: MIT licence, privacy policy URL, repository and homepage in the manifests, the Kariz icon (`.claude-plugin/icon.png`, 512x512, rendered from the logo of kariz-react `public/assets/KarizLogo.svg`), security reporting through GitHub private vulnerability reporting, install lines for `runkariz/kariz-claude-plugin`.
- First draft: plugin (MCP connection with a sensitive `userConfig` key, hooks, optional status line), the `kariz-orchestrator` skill with references, the skill guard and ZIP build, setup docs for Claude Code, Claude web and Claude Code on the web.
