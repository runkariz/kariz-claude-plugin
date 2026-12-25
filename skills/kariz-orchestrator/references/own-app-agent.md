# An agent backed by the developer's OWN app

Use this when the user says "I want a Kariz agent for my app / backend", "how do I set this up", or "how do I give the agent my own tools", and their app has no MCP server yet. It is the whole picture; the Kariz side is done by helpers, the app side is done by YOU in the user's repository (you can read and edit their code; Kariz cannot).

**Honesty.** Do not invent a package name, a tool name, a route or a flag. Say what you are unsure of (library versions, method names) and check it against the version the user installs. Do not say something works until a test result in this chat shows it. Never ask the user to paste a key or a secret into the chat, never print one, never write one into a file that is committed.

## Who does what
| Who | What |
|---|---|
| You (in the user's repo) | Build the MCP servers in their app, test them with curl, show how the app will call the agent |
| A Kariz helper (connector role, then workflow role) | Import the server by URL, test a tool, build the agent (AI node, vision model if photos, the app's tools as steps, prompt), check it and run mock tests |
| Only a person | Register or change an MCP server URL, enter connection secrets (sign-in cards), approve cards, publish the agent, set its slug, create the runtime key and tenants |
Say this split to the user at the start, then go step by step. REST endpoints in a Kariz connector are an alternative when the app already has an API with docs; MCP is the better fit when the agent should call the app's own business operations (check a slot, book, reserve stock) as named tools with typed arguments.

## 1. Build the MCP servers in the app (you)
Say the transport value at once: `streamable-http` (the value Kariz registers a server with; sse and auto exist). The app serves MCP over HTTP at one path (for example /mcp).
Default: ONE MCP server for the whole app, with ALL its tools (for example the bookings and the stock tools together behind one MapMcp("/mcp")): it is imported once by URL and the setup stays helper-led. Keep each tool small and focused. The model sees each tool's NAME, DESCRIPTION and ARGUMENT NAMES and descriptions, so write them for a model. Return a plain result for an expected refusal (sold out, unknown slot) instead of throwing: the agent can then tell the customer.

.NET first (the official C# SDK, NuGet `ModelContextProtocol.AspNetCore`; Kariz's own server uses version 2.2.0; check names against the installed version):
```csharp
builder.Services.AddSingleton<BookingService>();                 // the app's existing service
builder.Services.AddMcpServer()
    .WithHttpTransport(o => o.Stateless = true)                  // streamable HTTP
    .WithTools<BookingTools>();
var app = builder.Build();
app.MapMcp("/mcp");                                              // the path Kariz will call

[McpServerToolType]
public class BookingTools(BookingService bookings)
{
    [McpServerTool(Name = "check_slots", ReadOnly = true), Description("Free appointment slots for a date and a service.")]
    public IReadOnlyList<Slot> CheckSlots([Description("yyyy-MM-dd")] string date, [Description("cut, colour or nails")] string service)
        => bookings.FreeSlots(date, service);
}
```
**Mark the read tools read-only** (the MCP annotation readOnlyHint: `ReadOnly = true` in .NET). Without it Kariz imports every tool as a WRITING tool, so each test call and live test run needs an approval card. Leave it off on tools that book, cancel or reserve (and set `Destructive = true` on one that deletes).

Node: the `@modelcontextprotocol/sdk` package (McpServer with StreamableHTTPServerTransport). Python: the `mcp` package (FastMCP, streamable-http transport). Check current names in their docs.

**Test without Kariz first** with curl: POST initialize, then tools/list, then one tools/call per tool, with `Content-Type: application/json` and `Accept: application/json, text/event-stream`. Fix the tool list and the error answers before Kariz comes in.

**Shape the tools from the app's REAL API, never from a guess.** When the app already has an API, read it before you suggest a tool: its OpenAPI/Swagger file (`/swagger/v1/swagger.json`, `/openapi.json`) or, when there is none, its route and controller files in the repository. Each tool is then one operation of THAT API: the name from the operation, the argument names and types from its parameters and body (the same names: a parameter called `sku` stays `sku`, it does not become `product`), the result from its response. If neither the spec nor the code is readable, ask the user for the file or the route list; do not invent signatures and do not present a guess as the app's shape. Say what you took from where ("from `GET /bookings/slots`: date, serviceId").

## 2. The URL must be reachable BY KARIZ
**The MCP URL is the app's MCP endpoint, never a guessed port and never the REST port.** An app often serves REST on one port and MCP on another (or on a path of the same port, `/mcp`). Take the URL from the app itself: the `MapMcp("/mcp")` line and the address the app listens on (`launchSettings.json`, `ASPNETCORE_URLS`, the start command, the compose file), or ask the user for the exact URL. In an example write a visible placeholder (`https://<your-host>/mcp`), not a port you saw on the REST side. The first check is a plain `initialize` POST to that exact URL; if it does not answer as MCP, the URL is wrong before anything else is.
Kariz calls the server from its own side, not from the user's browser. In production: a public https URL; Kariz refuses private, loopback and link-local addresses. On a local Kariz dev stack, localhost is the Kariz pod itself: use the host's bridge address (172.22.0.1 on that stack) and make the app listen on 0.0.0.0. If the first Kariz test fails with a connection or blocked-host error, check this first.

## 3. Authentication, and "which customer"
A real app protects the server with an API key header. The user creates the key in their app. In Kariz it lives in a connection of the connector; the user enters the secret in Kariz (a sign-in card), never in this chat. The server's header and URL use templates, never the secret.

**What a template can read** (a header or the URL of an MCP server):
- `{{auth.apikey.<field>}}`: the secret and the id of the customer whose connection runs (the helper reads the real paths with `connector_auth_profiles`), for example `Authorization: Bearer {{auth.apikey.<field>}}`;
- `{{app_env.vars.<name>}}`: the customer's non-secret settings;
- `{{app_env.servers.<key>}}`: the connector's servers;
- `{{mcp_vars.<name>}}`: values the workflow STEP that calls the server passes (the same for every customer);
- `{{env_vars.<name>}}`: the WORKFLOW's own configuration (not the customer's).
Nothing else: there is no `{{tenant.id}}`. Do not put a per-customer value in `mcp_vars` or `env_vars` and expect it to differ per customer.

**Which customer the agent acts as.** A customer is a tenant, and what differs per customer (their key, their id in your system) is the TENANT'S CONNECTION to the connector, not a server variable. The app's backend writes it once per customer with the runtime key (scope tenants:manage): `PUT /partner/v1/apps/{appId}/me/connections/{connector}` with the header `X-Kariz-Tenant: <the app's own id for the customer>` and a body `{"values": {...}, "credentials": {...}}`: the secrets and ids go in `credentials` and are read as `{{auth.apikey.<field>}}`, the non-secret settings go in `values` and are read as `{{app_env.vars.<name>}}` (`environmentKey` and `method` are optional; `GET` on the same route lists the login methods and the values the connector asks for). The same agent then calls your app as each customer. A customer without a connection is refused and nothing is sent to your server. Nothing stored is ever answered back. One shared key for all customers is written the same way, into each customer's connection by the backend: the owner's own connection is not inherited by an MCP server (do not rely on inheritsAuth for it).

**Not supported (say so plainly, do not guess a way round):** OAuth sign-in or dynamic client registration towards an outside MCP server (use a key header); a `{{tenant.id}}` template. A reply format is set with the AI step's `responseExpectedJsonSchema` (Kariz asks the model once more, then fails the step); check the agent's AI step before saying so.

## 4. Register the server in Kariz (a connector helper)
A connector holds the MCP servers; the agent only uses their tools. Open a connector session (`kariz_session_new`) and ask it to import the server by URL: it quotes the import, raises an approval card ($0 for an MCP server) that the person approves (`stream_quote`, `stream_run_authorize`, `stream_start`, then the import with its diff of servers and tools, which the person confirms), refreshes the server and test-calls one tool. Do not promise that a second server "joins the same connector" by import. An MCP import joins an existing connector only when it is the same vendor's REST connector that has no MCP server yet; any other MCP server becomes a NEW connector. Only if the developer really has two servers: either two connectors, or one connector where the person adds the second server in the MCP tab and the helper refreshes and applies it; ask which they want, and do not start the second run while the first import card is open. Alternatively the person registers the URL in the connector's MCP tab and the helper refreshes it. An import into a connector that has no environments stores the server's URL as the literal address the package names (the dry run warns), and is refused when the package names none: then the URL must be written as an absolute https address. A URL that still reads {{app_env.servers.mcp}}/mcp on a connector without environments fails the refresh (app env unresolved): write the literal address. Editing the server list: a matched server entry that does not send `tools` keeps its stored tools, and `"tools": []` removes them; a new server has no tools until it is refreshed and applied. Read the result back with `connector_get` and check that the tools are exactly the ones you built. After a change in the app's tools, a refresh shows the drift; the person confirms it.

## 5. Build the agent (a workflow helper)
Tell the helper the audience, tone and rules (short answers; never invent a slot or a stock level; say so when a tool fails), and which tools to attach. If customers send photos, ask for a model that can read images (`ai_models` shows which; the Kariz API also has GET /api/agents/models, and ?agent=<slug> for the ones an agent allows) and a prompt that describes only what is in the photo. It builds an agent with one AI node and the app's tools as steps, checks it and runs mock tests. Never put test scaffolding into the live prompt: if a test run does not deliver the message the way the real caller will, do not edit the agent's prompt to read the input another way; tell the person and fix the test, not the agent (an edit of the draft also makes every open approval card stale). It does not publish; you tell the user what is verified on mock and what is not.

**A tool that books, pays or cancels for a customer needs a yes before it runs.** Choose, and tell the user which: (a) an explicit confirm turn in the prompt (the agent repeats what it will do, "Book 09:00 on Tuesday for Sara?", and calls the tool only after the customer's yes), or (b) the AI node's `approval` (`writes`, with `approval.approvers` listed) when a person of the business must approve each call. A one-line "book the first one" is not a confirmation unless the user decided it should be; never leave the default (`never`) in place without saying so.

## 6. Person-only steps (say them plainly)
Publishing the agent (a live change), setting its slug, registering or changing an MCP server URL, entering connection secrets, approving cards, and creating the runtime key (scope agents:chat, plus tenants:manage for tenants). Name each, say where, and wait; never do or fake one. Creating the tenants and writing each customer's connection (section 3) is the app's backend, with that runtime key: you write that code, the person only creates the key and keeps it in the app's secret store.

## 7. How the user's app calls the finished agent (you can write this code)
With the runtime key (kept in the app's secret store, never in the repository): `POST /partner/v1/apps/{appId}/agents/{agent}/messages` (`{agent}` is the agent's id or its slug), header `Authorization: Bearer <runtime key>`. There is no "attach the agent to the app" step: any PUBLISHED agent of the app's workspace can be called this way, so once the agent is published the call works. A customer is a tenant: the header `X-Kariz-Tenant: <the app's own id for the customer>` (never a body field). Body: `message`, `wait` (seconds; if not ready, poll the run).
- Memory off (`"memory": "off"`): a stateless call, nothing stored, no conversation id (the agent must allow it). Or memory on with a `conversationKey` (the app's own id; the same key is the same conversation) and `metadata` (a small flat object, no secrets).
- `images`: `[{base64, name}]` or `[{url}]` (a vision model is needed).
- Live text: `Accept: text/event-stream`. Events: turn.started, tool.started / tool.completed (names only, never arguments), message.delta (live text chunks; when a message.reset arrives for a round, drop that round's chunks), message (the whole answer), usage, turn.completed. Reconnect with `Last-Event-ID`.
- Webhooks: register `POST .../agents/{slug}/webhooks {name, url}` (a public https URL: a private, loopback or internal address is refused at create): the secret is shown once. Each delivery carries `X-Kariz-Signature: sha256=<hex HMAC-SHA256 of timestamp + "." + body, key = the secret>`, `X-Kariz-Timestamp` (reject old ones) and `X-Kariz-Delivery` (drop repeats). An agent webhook fires for EVERY run of the agent unless a call names another of the agent's registered hooks with `callbackUrl` (a registered URL). A duplicate webhook is judged by its URL, not its name. A failed delivery is retried after 5 s, 30 s, 2 min, 10 min and 30 min, then it is a dead letter (the deliveries list shows every failed try as a `retrying` row until the batch ends delivered or dead). Deliveries never carry message.delta or tool arguments.
`api_manifest` gives the real routes and sample calls of the user's app: use it rather than guessing.

**What does the agent cost, how often does it fail?** The app's backend reads it with the same runtime key (scope agents:chat). Call `kariz_capabilities(topic: "agent_reports")` first: it has the routes, the fields and a complete server-side example. You write that code in the user's repository; you cannot read the numbers yourself. `api_manifest` lists the workspace's agents under every app, but a report counts only the runs started through the app in its address: use the id and the key of the app the user's backend calls the agents with, never say an agent belongs to an app, and say that runs started elsewhere (in Kariz itself, through another app) are not in it. If the topic is unknown, this Kariz does not have the reports yet: say so.
