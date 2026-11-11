# Cards and NEEDS YOU

A **card** is a request in the Kariz session that needs a yes/no (for example "save this endpoint", "run this test"). `kariz_cards(sessionId)` lists the open ones.

- `claudeMayAnswer: true`: you may call `kariz_card_answer(cardId, decision)` with `approve` or `reject`, but only when what the user told you covers it. The answer is recorded as given by your Claude, not by the person.
- `claudeMayAnswer: false` (error code `card_human_only`): the person answers it in Kariz. Tell them the title, the session, and why it is theirs. Cards of this kind: sign-ins and connecting accounts, publish or release, secrets and passwords, deleting data, spending, real sends, who may sign in.

A **NEEDS YOU** item is a step only a person can do: "create secret X for workflow W" (page and field, never the value), "connect connector Y as tenant Z", "register an OAuth app at the provider with this redirect URI and these scopes", "approve the publish". `kariz_needs(project)` lists them with the steps. Tell the user the steps in your own words, one item at a time.

When the user says they did it: `kariz_needs_complete(needId)`. Kariz checks secrets, connections and publishes itself too, and when an item is done it re-runs the mock-only checks live. Approving a publish or a real send is never ticked off by you: the person does it in Kariz.

**Assumptions**: when a helper had to choose, it recorded what it chose, why, the alternative and how to change it. `kariz_assumptions(sessionId)` lists them; include them in the final report.
