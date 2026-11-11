# Roles and modes

## Roles
- **coord**: the project's advisor. Opened by `kariz_project_open`. It plans and answers "what exists / what fits / what are the risks". It never builds; do not ask it to.
- **connector**: builds connectors and endpoints from the user's API facts (base URL, auth type, sample calls). Ask it to run a connector check when it is done.
- **auth-test**: sets up sign-in and tests it. Sign-ins that need the person (OAuth consent, entering credentials) come back as cards or NEEDS YOU items.
- **workflow**: builds or changes a workflow and its tests.
- **qa**: verifies. Ask it to run the workflow's tests and a mock run, and to say what was checked live and what only on mock.
- **app:<name>**: builds the named app.

Open one session per job and keep it for follow-ups on the same job (`kariz_session_list`, `kariz_session_resume`). Free the slot of a session you no longer need with `kariz_session_pause` or `kariz_session_close`; the workspace has a limit on open helper sessions.

## Modes
Set with `kariz_session_new(mode)`; the default is `autopilot`.
- `autopilot`: Kariz approves the cards the role may approve and takes safe defaults for questions, recording each as an assumption. Never automatically: publish to live, real sends to real people, entering or reading secrets, deleting data, live tenants' data. Those become NEEDS YOU items. Hard stops end the run with `state: stopped`.
- `ask`: cards wait for you (only the ones marked `claudeMayAnswer`) or the user.
- `strict`: you may not answer cards at all.

Sending a new `kariz_ask` to a stopped session clears the stop.
