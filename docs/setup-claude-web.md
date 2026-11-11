# Claude on the web, desktop and mobile (chat)

Claude chat has no shell and no plugins. You add Kariz as a **custom connector** and upload the skill as a ZIP.

## Connector
1. In Claude: Customize > Connectors > + Add > **Add custom connector**. Name: `Kariz`. URL: `https://api.trykariz.com/api/agent/mcp`. Continue.
2. Authentication: sign in. For the OAuth client choose **Use your own OAuth client** and enter the client id `claude_mcp`; leave the secret empty. (Kariz does not register clients automatically; this one-time step is needed.)
3. Claude opens the Kariz sign-in, then a screen asking you to allow Claude to look at your workspace (read only) and to ask Kariz's agent to build for you. Allow both.
4. Team or Enterprise: an owner adds the connector once in Organization settings > Connectors; each member then clicks Connect and signs in to Kariz.

Tools that read rows or run data are not available through this sign-in.

## Skill
1. Download `kariz-orchestrator-<version>.zip` from the latest release of this repository.
2. Claude: Customize > Skills > upload the ZIP. Skills need **code execution and file creation** switched on (on Team or Enterprise an owner switches Skills on in Organization settings).
3. Start a chat: "Using Kariz, build ...". The skill is what makes Claude use the helpers and report properly; the connector is what gives it the tools.

## Disconnect
Remove the connector in Claude, or revoke the access under Grants in your Kariz account.
