# Cards and NEEDS YOU

A **card** is a request in the Kariz session that needs a yes/no (for example "save this endpoint", "run this test"). `kariz_cards(sessionId)` lists the open ones.

- `claudeMayAnswer: true`: you may call `kariz_card_answer(cardId, decision)` with `approve` or `reject`, but only when what the user told you covers it. The answer is recorded as given by your Claude, not by the person.
- `claudeMayAnswer: false` (error code `card_human_only`): the person answers it in Kariz. Tell them the title, the session, and why it is theirs. Cards of this kind: sign-ins and connecting accounts, publish or release, secrets and passwords, deleting data, spending (for example the paid-run card `streamRun` of a connector import: tell the user the quoted cost and that approving it starts a paid extraction), real sends, who may sign in.

A **NEEDS YOU** item is a step only a person can do. `kariz_needs(project)` lists them with `kind`, `title`, `why`, `blocks` (what stays verified only on mock until then), `steps` and `where` (the page and field in Kariz). Tell the user one item at a time, in your own words. What to say by kind:
- `secret`: they create the secret in Kariz at `where` (never in this chat, and you never see the value).
- `connection`: they connect the connector (sign in) in Kariz; Kariz sees it when it is made.
- `oauth_app`: they register an app at the provider with the exact redirect URI and scopes in `steps`, then connect it.
- `approve_publish`: they approve the publish in Kariz. You cannot.
- `real_send`: they approve or do the real send in Kariz. You cannot.
- `other`: read `steps` to them.

Kariz closes secrets, connections and publishes by itself when it sees them, and then re-runs the mock checks live. After the user says they did a step, call `kariz_needs` (or `kariz_wait`) and show what closed. Use `kariz_needs_complete(needId)` only for a step Kariz cannot see; a publish or a real send is never ticked off this way (`need_human_only`). `kariz_reverify(sessionId or needId)` asks for the live re-run again, and returns a turn that `kariz_wait` follows.

**Assumptions**: when a helper had to choose, it recorded what it chose, why, the alternative and how to change it. `kariz_assumptions(sessionId)` lists them; include them in the final report. To change one, tell the session with `kariz_ask`.
