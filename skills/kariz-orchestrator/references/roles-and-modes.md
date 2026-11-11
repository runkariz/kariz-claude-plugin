# Roles and modes

## Roles
- **coord**: the project's advisor. Opened by `kariz_project_open`. It plans and answers "what exists / what fits / what are the risks". It never builds; do not ask it to.
- **connector**: imports and designs connectors and endpoints from the user's API facts (base URL, auth type, sample calls), with endpoint tests on mocks. It can only create a connector by IMPORTING one; there is no create-from-scratch tool yet. So give it a spec or a documentation URL (OpenAPI, Postman, a docs site). The path it follows is `stream_quote` (what the extraction would cost), then a card the PERSON approves (the paid-run card, `streamRun`: human only, you cannot answer it), then `stream_run_authorize`, `stream_start` (follow it with `stream_status` / `stream_wait`), and `connector_import`. With NO spec and no docs URL there is nothing to import: tell the user that and ask them for the URL; do not ask the helper to invent a connector. If a connector helper says a tool is "not available here", do not take it at face value: ask which step of that path failed, and read the session (`kariz_session_get`) before telling the user it cannot be done.
- **auth-test**: connect links and auth checks. It never designs. Sign-ins that need the person (OAuth consent, entering credentials) come back as cards or NEEDS YOU items.
- **workflow**: builds and test-runs workflows. When a workflow writes to a collection and you ask for tests, tell the helper how those tests see data (interim note, until Kariz says the worker fix has shipped): a test run writes collection data to a throwaway place that Kariz deletes after the run, so (1) the data cannot be read back afterwards, neither with the data tools nor in the UI: it is not there; (2) the test asserts on the write step's OWN output (for example `upserted_count`, `written`, `skipped`) and that the step succeeded; (3) a collection read step later in the same run is meant to see the rows, but today it returns 0 rows when the collection table was never created (no real or dev run yet), and works once the collection exists. So do not ask for a read-back step just to prove a write; if one is wanted, make sure the collection already exists first.
- **qa**: reads, runs tests and verifies what the others built. It fixes nothing: send the findings back to the builder role.
- **app:<name>**: one micro-app of the workspace, its tools only.

Open one session per job and keep it for follow-ups on the same job (`kariz_session_list`, `kariz_session_resume`). Free the slot of a session you no longer need with `kariz_session_pause` or `kariz_session_close`; the workspace has a limit on open helper sessions.

## Modes
Set with `kariz_session_new(mode)`; the default is `autopilot`.
- `autopilot`: Kariz approves the cards the role may approve and takes safe defaults for questions, recording each as an assumption. Never automatically: publish to live, real sends to real people, entering or reading secrets, deleting data, live tenants' data. Those become NEEDS YOU items. Hard stops end the run with `state: stopped`.
- `ask`: cards wait for you (only the ones marked `claudeMayAnswer`) or the user.
- `strict`: you may not answer cards at all.

Sending a new `kariz_ask` to a stopped session clears the stop.
