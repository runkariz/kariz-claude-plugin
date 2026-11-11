# The Kariz build key and its scopes

Create it in Kariz (API keys), side **build**, in the workspace you want Claude to work in. A key works in its own workspace only. It starts with `kzk_`; Kariz shows it once.

| Scope | What it lets Claude do |
|---|---|
| `mcp:read` | Look at the workspace: connectors, endpoints, workflows, collection structures, apps, projects, the AI model list, the credit balance. Nothing it cannot undo; no stored rows, run data or secrets. Needed for everything. |
| `mcp:helper` | Ask Kariz's helper agents to build for you: open the project's coordinator, start helper sessions, follow them, answer the cards the role may answer, read the "needs you" list. The agent's work uses your workspace's Kariz credits and every change is recorded. It never publishes to live. |
| `mcp:data` (when offered) | Read rows and run data. These leave Kariz through Claude to Anthropic. A workspace admin creates this key. |

Use a separate key per machine or person so you can revoke one. A runtime key (`workflows:run`, ...) does not work here.
