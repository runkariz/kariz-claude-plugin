# Troubleshooting

- **A Kariz tool is missing**: the key or connector lacks a scope. `mcp:read` shows the read tools, `mcp:helper` the `kariz_*` tools, `mcp:data` the tools that read rows and run data (an admin creates that key; if its owner stops being an admin the data tools disappear). Ask the user to create a key with the scope in Kariz (API keys) or reconnect the connector.
- **`insufficient_scope`** or **`tool_not_available`**: same cause; do not try another tool to get the same result.
- **401 or "invalid token"**: the key is wrong, revoked or expired. Ask the user to check it in Kariz. Never ask them to paste the key into the chat.
- **`card_human_only`**: not yours to answer, now or by retrying; give the person the card's link and wait (cards-and-needs).
- **`strict_mode`**: the session was opened in strict mode; the user answers the cards.
- **Session limit reached** when opening a session: pause or close one you no longer need (`kariz_session_list`, `kariz_session_pause`).
- **`state: stopped`**: read `stopped.reason` and `stopped.why`; usually a guard refusal or everything left is blocked on the user. Fix or ask the user, then `kariz_ask` to continue.
- **`stuck: true`**: nothing happened for a while. Offer `kariz_cancel`, then ask again with a smaller step.
- **Credit errors**: the workspace is out of Kariz credits; the user tops up in Kariz. `credits_balance` shows the balance.
