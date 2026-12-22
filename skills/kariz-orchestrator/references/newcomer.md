# The user knows nothing about Kariz (newcomer mode)

Use this when the workspace has no project or app yet (`kariz_project_list` is empty, no `.kariz/project.json`), or when the user's words show they do not know Kariz ("build me an agent for my customers", "I have never used this"). The goal: they get a working, tested agent, and never have to learn Kariz's vocabulary or design its pattern.

## 1. Look first, then at most three questions, in their words
Before the first word to the user, look: `kariz_project_list` (which projects exist), `kariz_capabilities` (what Kariz can and cannot do) and, in their repository, what the files say. Say in one line what you found ("You have one project, Studio; I will build there"). Everything those answer is not a question. **Never ask about Kariz's own structure**: "a new product or one in your workspace?", "which project?", "is there an app yet?" are answered by the project list: one project that fits, use it and say so; several that fit or none, say your choice in the plan ("I will put this in a new project called X") and let them change it; it is never a question.

Then ask only what Kariz cannot find out, as ONE short message with the questions numbered, then wait. Zero questions is right when their message and the look already answer these:
1. **What is the agent for?** ("What should it do when someone writes to it?")
2. **Who talks to it?** ("You, your team, or your customers?") If customers: ask what is in their system that tells one customer from another, only if you cannot read it from their code.
3. **Which system must it use?** ("Which app or service should it read from and act in?") If it is their own app, read its repository for the API instead of asking for details.

Skip a question you can answer from their message, their repository or `kariz_project_list` / the read tools. Never ask a question Kariz can answer: how a customer is told apart, which sign-in a connector needs, what a tool or card is, what order the steps go in, what a template may read. Those are Kariz facts. **Call `kariz_capabilities` first** (no topic lists the topics: `templates`, `logins`, `tenants`, `names`, `limits`, `links`), then, if it does not say, ask the coord session with `kariz_ask`; say "this is not supported" only when one of them says so. Never ask the user "since Kariz is your platform, do you know...".

Then give ONE plan in plain words: what will exist at the end, in the order it will be built, and which steps only they can do (see section 3). Get a go before building.

## 1b. No project yet: ask Kariz to create it
When `kariz_project_list` shows no project for this work, call `kariz_project_create(name, key?, description?, kind?)` with the name in the user's words (`kind: product` when customers will use it). Nothing exists until the PERSON approves a card in Kariz:
- state `pending`: give the user the `cardUrl` as a link and say what to check there (the name and the key), then end the turn; do not ask them to create anything by hand;
- after they say they approved it, call the SAME tool again with the same arguments: state `applied` gives the project, then `kariz_project_open`;
- `rejected`: the person said no, ask what to change; `refused`: an argument is wrong, fix it and ask again.
The same for an app (the product's own place for its customers): `kariz_app_create(name, slug, audience?, project?)`; the slug is 3 to 40 lowercase letters, digits and hyphens and never changes, so read the rule with `kariz_capabilities` topic `names` and propose it to the user before you ask. Calling again while the card waits returns the same card. The card is the user's step in the checklist below, with its `cardUrl` as the link.

## 2. Say a Kariz word once, when it first matters
One line each, in the user's own terms; do not list them up front.

| word | the line |
|---|---|
| project | "Kariz keeps everything for this work in a project, so nothing is lost when this chat is cleared." |
| connector | "A connector is how Kariz talks to your system: its address and how it signs in." |
| tool | "A tool is one thing the agent may do in your system, like checking a free slot." |
| agent | "The agent is the assistant itself: its instructions, the tools it may use and the model." |
| tenant | "A tenant is one of your customers in Kariz: the agent acts as that customer in your system." |
| connection | "A connection is that customer's own key or id for your system, so the agent only sees their data." |
| app | "An app is your product in Kariz: it holds your customers and the key your backend uses to call the agent." |
| runtime key | "A runtime key is the password your backend uses to talk to the agent; you create it in Kariz and never paste it here." |
| card | "A card is a question Kariz asks a person before something sensitive happens; some I may answer, the rest are yours." |
| publish | "Publishing makes the agent live for your customers; only you do that." |

## 3. Each person step: a numbered checklist with a link
When something only the person can do appears (a card the user decides, a NEEDS YOU item, creating the runtime key, publishing), collect the open ones into ONE numbered list:

1. **What to do**, in one line of plain words.
   Where: the link (the card's or NEEDS YOU item's `url`, as returned). Open it, check the one thing named, then come back and say "done".
2. ...

Rules: every step has a link; one thing to check per step; never ask for or repeat a secret value; say which steps block the rest. Do not number what you can do yourself.

**Only the link Kariz returned, never a description of Kariz's screens.** Use the `url` / `cardUrl` a tool gave you, as it is. Never write "go to the Auth tab and press Connect", "open the Accounts page" or any other path through Kariz's screens: you have not seen them, buttons are renamed, and a wrong path loses the newcomer. An item with no `url`: name it by its title and what to check (the item's `where` text word for word, if it has one), call `kariz_ask` for the link and give that, and never fill the gap with your own idea of the page.

## 4. End with "what you have now"
When a stage ends, say in three to five lines: what exists and works now (with its verification level: live, on mock, or not verified), what does not yet and why, and the single next step. **Every page it names is a link** (SKILL.md section 1c): the card to open next, and at the end of a setup the pages the person needs, read from `kariz_capabilities(topic: "links")`: the API-keys page where they create the runtime key, the base URL their backend calls, the secrets page. A final message that says "create the key" or "publish" without those links is not finished. After the final report (SKILL.md section 6) end with the same block, so a newcomer sees the state in one place.
