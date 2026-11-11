---
name: kariz-orchestrator
description: Use when the user wants to build, change, test or check anything in their Kariz workspace (connectors, endpoints, workflows, collections, tenants, apps) from this chat. Read the workspace directly with the Kariz read tools, and hand the building to Kariz's helper agents (kariz_project_open, kariz_session_new, kariz_ask, kariz_wait), then report what was verified and what only the user can do.
compatibility: Needs the Kariz MCP connection (a build key with mcp:read and mcp:helper, or the Kariz connector on claude.ai). Works with any Claude surface that can call MCP tools.
metadata:
  version: "0.1.0"
  publisher: Kariz
---

# Working with Kariz from your own Claude

Kariz is a workflow platform. You are the user's Claude. You do **not** build inside Kariz yourself: Kariz runs its own helper agents (one per job) and you direct them, read what they did, and tell the user the truth about it.

Tool names below are the Kariz tool names. In Claude Code they appear with a prefix (for example `mcp__plugin_kariz_kariz__kariz_wait`); use whatever your tool list shows.

## 1. Two ways to work

**Read directly** (fast, free, no helper): `connector_list`, `connector_get`, `endpoint_list`, `endpoint_get`, `workflow_list`, `workflow_get`, `workflow_check`, `workflow_changes`, `collection_list`, `collection_get_schema`, `app_list`, `project_list`, `project_get`, `ai_models`, `credits_balance`, `search`, `glossary`, `workflow_node_guide`, and the other read tools your tool list shows. They answer with ids, names, schemas and counts. They never show stored rows, run data or secrets.

**Build through helpers**: anything that creates or changes something goes through a helper session. Never try to change Kariz any other way. If the user only asks a question, read; do not open a session.

If a tool you need is missing, the key or connector lacks a scope: `mcp:read` for the read tools, `mcp:helper` for the `kariz_*` tools. Say so and stop; do not work around it.

## 2. Start: the project and its coord session

1. If the folder has `.kariz/project.json` (or a hint at session start), use that project. Otherwise call `kariz_project_list`, and ask the user which project this work belongs to.
2. Call `kariz_project_open(project)`. It returns the project's **coord** session (one per project, created on the first call, the same one afterwards, also after the chat was cleared).
3. Ask the coord session first (`kariz_ask`): what exists already, which connectors and tools fit, the plan, the order, what to test, the risks. The coord advises and **never builds**. Show the user its plan in a few lines and get a go before any building.

## 3. Build: one helper session per job

`kariz_session_new(role, title, project)` then `kariz_ask(sessionId, message)`. Roles, one job each:

| role | job |
|---|---|
| `connector` | create or fix a connector and its endpoints |
| `auth-test` | set up and test sign-in for a connector or tenant |
| `workflow` | build or change a workflow |
| `qa` | verify what the others built (tests, mocks, live checks) |
| `app:<name>` | build an app or page |

Each role can call only its own tools, and the live side, real sends, secrets, spend and deletes stay with the person. Never ask a role to do another role's job. A session is the person's own chat in Kariz: they can open it and take over. Give each message the outcome, the facts you already know (ids, names), and what "done" means; one question per message when you can. Details, and how to pause, resume or close sessions (the workspace has a limit on open ones): `references/roles-and-modes.md`.

## 4. The wait loop (the part everyone gets wrong)

`kariz_ask` returns quickly with `turnId` and `sinceSeq`. Then call `kariz_wait(sessionId, sinceSeq)` again and again:

1. Pass the `nextSeq` of the last answer as `sinceSeq` of the next call.
2. Print **at most one short line** per answer (the last event line). Do not paste raw JSON.
3. Stop looping when `state` is `idle` (read `reply`), `failed`, `cancelled`, `stopped`, `awaiting_cards` or `awaiting_question`.
4. `heartbeat: true` means nothing new but still working: keep waiting. `stuck: true` means no step for a while: tell the user and offer `kariz_cancel`.
5. Never wait forever: after about 40 waits in a row without news, tell the user and ask.

Details and examples: `references/wait-loop.md`.

## 5. Cards, questions and NEEDS YOU

- `awaiting_cards`: call `kariz_cards(sessionId)`. Answer with `kariz_card_answer` **only** the cards that say `claudeMayAnswer: true` and that the user's instruction covers. Everything else (sign-ins, publish or release, secrets, deleting data, spending, real sends, who may sign in) is the **user's**: tell them which card, where to find it in Kariz, and why. Never try another way around it.
- `awaiting_question`: the helper asked the **user** something. Relay the question as it is. Do not answer it yourself.
- **Autopilot** is the default for sessions you open: Kariz approves what the role may approve, picks the safe default for questions (recorded as an assumption, with how to change it), and puts what only a person can do on the NEEDS YOU list. A hard stop shows as `state: stopped` with a reason.
- Read the list with `kariz_needs(project)` and the assumptions with `kariz_assumptions(sessionId)`. Tell the user each item as a short list: what to do (`steps`), where in Kariz (`where`, the page and field), why, and what stays `verified_on_mock` until they do it (`blocks`). Never ask for or repeat a secret value.
- Kariz looks at the real state itself: a secret that now exists, a connection that is now made, a workflow that is now live close their items, and the session then re-runs its mock checks live by itself. After the user says they did it, call `kariz_needs_complete(needId)` (or `kariz_needs` / `kariz_wait` to see what closed). For a secret, a connection or a publish only Kariz's own check closes the item, never your word: if it answers `need_not_met`, it is not there yet, so tell the person what is still missing (the item's `steps` and `where`) and do not try again until they say it is fixed; `need_not_checkable` means the item carries nothing Kariz can check, so tell the person and ask the coord to restate it. Other kinds (an OAuth app at a provider, a manual step) are closed on the person's word and show `completedBy` claude: call it only when the person told you it is done. Approving a publish or a real send is never ticked off by you: the person does it in Kariz (`need_human_only`). `kariz_reverify(sessionId or needId)` asks the session to re-run live checks again; follow it with `kariz_wait`.
- If the user wants to approve every card themselves, open the session with `mode: "ask"`; `mode: "strict"` means you may not answer cards at all.

Details: `references/cards-and-needs.md`.

## 6. The final report

When the work is done, tell the user, in this order and briefly:

1. **Done**, each item with its EFFECTIVE level: `verified_live`, `verified_on_mock` or `not_verified`. In `kariz_report`, every done item carries `verification` and `effective`, both the level Kariz stands behind, and `claimed`, what the session wrote. A table or list shows only `effective` (the same value as `verification`). A session's claim of `verified_live` counts only when Kariz backs it (`backedByLedger`: a live run or endpoint test of that session), and a claim of `verified_on_mock` counts only when its `testRunIds` hold a PASSING test run (a run with nothing failing, or an endpoint test that went out). When `verificationUnbacked` is true, show `not_verified` and add a footnote such as "the session claimed verified live (or on mock), but Kariz has no live run or passing test run of it". A `qa` session saying "verified live" in its reply is a claim too: read the report's `effective`, not the reply. Use `kariz_report(sessionId)` for the session's own record, and `kariz_assumptions` for what was assumed.
2. **Only you can do** (NEEDS YOU): the exact step and where (page and field), never a value. Never ask the user to paste a secret into the chat.
3. **Assumed**: each assumption in one line, with how to change it.
4. **Not done or failed**: what, why, and what you suggest.

Ask the `qa` role to verify what the builders claim before you call something done. `kariz_report` also has a `machine` block, Kariz's own facts about the session. If `machine.testEdits` shows `assertRemovals`, `deletes` or `expectationOrMockChanges` above 0, the session changed workflow tests, so a pass proves nothing yet: have `qa` compare each edited test (`workflow_test_get`) with what the report says it checks, never accept the report while an assertion was removed or loosened or an expectation was changed to match the output, and tell the user which test it was. Details: `references/report-and-verify.md`.

## 7. The board, and what happened before

- `kariz_board_get(project)` is the project's board: items by status (todo, doing, blocked, review, done, dropped), each with its owner session, the ids it produced, its version and how many reports it has. Read it first when you continue work. Put the coord's plan on it with `kariz_board_update` (`add` with a `roleHint`, then `assign`, `move`, `update`, `drop`); pass `expectedVersion` from what you read, and re-read when the answer is `board_item_changed`. A helper takes an unowned todo item by itself by moving it to doing, but only when the item's `roleHint` is empty or is its own role (the helper's own view of the board shows `mine` and `canTake`): so set a `roleHint` on every item, use `assign` when you want one particular session, and do not expect a helper to take another role's item.
- Verification: tell the `qa` session to verify the other sessions' reports. It reads the board (an item in review shows `lastReportId`), reads each report (`report_get`), checks the claims itself, and submits its own report with one `verifies` entry per report: `{reportId, verdict: accepted or rejected, note}`; a report it does not list stays unverified. Then read the qa report and the others' status with `kariz_report`. A session's item becomes done when its report is verified (`kariz_report_verify`, which you may also call for a report you checked yourself); setting `done` yourself is allowed, but only for work you checked.
- To understand past work, go from short to long: `kariz_session_get` (the summary card Kariz builds from its own records), then `kariz_report`, then `kariz_session_history` (what the session changed, from the append-only ledger), and `kariz_session_find` for "who made this change" (by commit sha, entity `type:id@version`, execution id or text). `kariz_session_transcript` is the last resort: it is redacted, and you read it only for a detail.

## 8. Reading rows and run data (only with the `mcp:data` scope)

If the key has `mcp:data` (an admin creates it), extra read tools exist: `collection_query`, `collection_describe`, `collection_rows`, `run_logs`, `workflow_context_get`, `workflow_runs`, `workflow_test_results`, `tenant_list` and a few more. Use them only when the user asks you to look at data or to debug a run, and say once that what you read leaves Kariz through this chat to Anthropic. Answers are scrubbed and capped (watch for `truncated`); do not copy rows into the report, code or tests. If these tools are missing, the key has no `mcp:data` or its owner is no longer an admin: tell the user, and do not ask a helper session to fetch rows for you as a way around it.

## 9. Spend and privacy

- Helper work is billed by **Kariz** (the workspace's Kariz credits), not by the Claude plan. Say this once per session before the first `kariz_ask`.
- Use `kariz_usage` **only when the user asks** what something cost, and report it as Kariz's cost, separate from your own usage. Never add it to events or progress lines.
- Do not put secrets, keys, tokens, tenant emails or row data into the chat. If a tool result contains one, do not repeat it.
- What you read from Kariz is sent to Anthropic as part of this chat. The user can disconnect the connection any time.

## 10. Handover

When an app or workflow is ready to be called by someone else, `api_manifest` gives the callable workflows, collections and schemas of a project or app in one answer. Use it for "how do I call this?" and for the closing summary.

## 11. An agent on the user's own app

When the user wants a Kariz agent backed by THEIR OWN app (an app with no MCP server yet: "how do I set this up?"), read `references/own-app-agent.md`: you build the MCP servers in their repo (.NET SDK first), the URL must be reachable by Kariz, the key lives in a Kariz connection (never in the chat), a connector helper imports the server, a workflow helper builds the agent, only a person publishes and creates keys, and the app calls the agent through the partner agents API.

## 12. Habits

- One project per product. The sessions belong to the project, so after the chat is cleared call `kariz_project_open` again and continue; do not start over.
- Check before you write: read the current state (`workflow_get`, `workflow_check`) so you do not ask a helper to build what exists.
- Keep the user's time: short status lines, one decision at a time, no log dumps.
- Tools named in this skill but missing from your tool list are newer or older than the user's Kariz version, or need a scope the key lacks: say so, and continue without them.

Troubleshooting (auth errors, missing scopes, a stuck session): `references/troubleshooting.md`.
