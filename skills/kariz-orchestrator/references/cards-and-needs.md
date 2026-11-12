# Cards and NEEDS YOU

A **card** is a request in the Kariz session that needs a yes/no (for example "save this endpoint", "run this test"). `kariz_cards(sessionId)` lists the open ones.

- `claudeMayAnswer: true`: you may call `kariz_card_answer(cardId, decision)` with `approve` or `reject`, but only when what the user told you covers it. The answer is recorded as given by your Claude, not by the person.
- `claudeMayAnswer: false` (error code `card_human_only`): the person answers it in Kariz. Tell them the title, the session, and why it is theirs. Cards of this kind: sign-ins and connecting accounts, publish or release, secrets and passwords, deleting data, spending (for example the paid-run card `streamRun` of a connector import: tell the user the quoted cost and that approving it starts a paid extraction), real sends, who may sign in.

A **NEEDS YOU** item is a step only a person can do. `kariz_needs(project)` lists them with `kind`, `title`, `why`, `blocks` (what stays verified only on mock until then), `steps` and `where` (the page and field in Kariz). Tell the user one item at a time, in your own words. What to say by kind:
- `secret`: they create the secret in Kariz at `where` (never in this chat, and you never see the value).
- `connection`: they connect the connector (sign in) in Kariz; Kariz sees it when it is made. A connection need that names no tenant is about the user's OWN connection (the same one the tests and runs use), so ask them to connect their own account; a need that names a tenant email is that tenant's.
- `oauth_app`: they register an app at the provider with the exact redirect URI and scopes in `steps`, then connect it.
- `approve_publish`: they approve the publish in Kariz. You cannot.
- `real_send`: they approve or do the real send in Kariz. You cannot.
- `other`: read `steps` to them.

Kariz closes secrets, connections and publishes by itself when it sees them, and then re-runs the mock checks live. After the user says they did a step, call `kariz_needs_complete(needId)` or `kariz_needs` / `kariz_wait` and show what closed. For a secret, a connection or a publish only Kariz's own check closes the item: `need_not_met` means it is not there yet (tell the person what is still missing, from the item's `steps` and `where`), `need_not_checkable` means the item carries nothing to check (tell the person and ask the coord to restate it). Other kinds (an OAuth app at a provider, a manual step) close on the person's word and show `completedBy` claude, so call it for those only when the person told you it is done. A publish approval or a real send is never ticked off this way (`need_human_only`). `kariz_reverify(sessionId or needId)` asks for the live re-run again, and returns a turn that `kariz_wait` follows. An item that is obsolete (its card was answered another way, the plan changed, a key or secret is not needed any more) is closed with `kariz_needs_dismiss(needId)` once the person has said so; never dismiss an item that is still open work. An approve-publish or real-send item is a decision and stays the person's (`need_human_only`: they decide or dismiss it in Kariz).

**Assumptions**: when a helper had to choose, it recorded what it chose, why, the alternative and how to change it. Each has a `source`: `autopilot` (the session took the choice instead of asking) or `question` (a question was held back and Kariz took its safe default). `kariz_assumptions(sessionId)` lists them; include them in the final report. To change one, tell the session with `kariz_ask`.
