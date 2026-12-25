# Changelog

## 0.2.1
- **Costs and usage of your agents.** Ask what your agents cost, how much they are used or how often they fail, and Claude checks your working folder, then your Kariz workspace, instead of guessing which agents you mean. For your own backend it writes the report code from Kariz's own guide (`kariz_capabilities`, topic `agent_reports`). If your code builds agents with another framework, Claude helps with those and leaves Kariz out of it.

## 0.2.0
- **A helper's news wakes Claude by itself.** After `kariz_ask` the plugin starts the wait for you; the wake-up line says who sent it, what happened and the exact next call. It is the plugin's own message, not a hook error. `node scripts/kariz.mjs wait <sessionId>` and `events <sessionId>` are there for scripts and the Monitor tool.
- **Newcomer mode.** If you know nothing about Kariz, Claude asks at most three questions in your words, explains a Kariz word once, gives one plan, and lists every step only you can do as a numbered checklist with its link.
- **Claude asks Kariz first.** `kariz_capabilities` tells Claude what Kariz can and cannot do before it asks you. A missing project or app is created with `kariz_project_create` / `kariz_app_create`: a card in Kariz, nothing exists until you approve it.
- **Every page Claude names is a link** taken from what a tool returned (card, need, session or page), never a description of a screen.
- **Human-only cards stay yours.** The card's own `claudeMayAnswer` flag decides, never its kind; Claude gives you the link and does not answer for you.
- **New tool:** `kariz_needs_dismiss` closes an obsolete "needs you" item; decisions stay yours.
- **Own app:** a new reference for developers whose own app has no MCP server, on setting up a Kariz agent on it (read tools marked read-only, the app's real argument names, a booking, payment or cancellation tool needs a yes).
- The tool list is regenerated from the current Kariz release.

Update with `/plugin update kariz`. The build key is asked for once and kept in your system's secure storage (option `kariz_api_key`, scopes `mcp:read` and `mcp:helper`). Nothing else to configure.

## 0.1.0
- First version: the plugin (MCP connection with a sensitive `userConfig` key, hooks, optional status line), the `kariz-orchestrator` skill with references, the skill guard and ZIP build, and setup docs for Claude Code, Claude on the web and Claude Code on the web.
- MIT licence, privacy policy URL, repository and homepage in the manifests, icon, and security reporting through GitHub private vulnerability reporting.
