# Roles and modes

## Roles
- **coord**: the project's advisor. Opened by `kariz_project_open`. It plans and answers "what exists / what fits / what are the risks". It never builds; do not ask it to.
- **connector**: imports and designs connectors and endpoints from the user's API facts (base URL, auth type, sample calls), with endpoint tests on mocks.
- **auth-test**: connect links and auth checks. It never designs. Sign-ins that need the person (OAuth consent, entering credentials) come back as cards or NEEDS YOU items.
- **workflow**: builds and test-runs workflows.
- **qa**: reads, runs tests and verifies what the others built. It fixes nothing: send the findings back to the builder role.
- **app:<name>**: one micro-app of the workspace, its tools only.

Open one session per job and keep it for follow-ups on the same job (`kariz_session_list`, `kariz_session_resume`). Free the slot of a session you no longer need with `kariz_session_pause` or `kariz_session_close`; the workspace has a limit on open helper sessions.

## Modes
Set with `kariz_session_new(mode)`; the default is `autopilot`.
- `autopilot`: Kariz approves the cards the role may approve and takes safe defaults for questions, recording each as an assumption. Never automatically: publish to live, real sends to real people, entering or reading secrets, deleting data, live tenants' data. Those become NEEDS YOU items. Hard stops end the run with `state: stopped`.
- `ask`: cards wait for you (only the ones marked `claudeMayAnswer`) or the user.
- `strict`: you may not answer cards at all.

Sending a new `kariz_ask` to a stopped session clears the stop.
