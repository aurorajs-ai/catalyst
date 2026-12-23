# user-manual-assistant Specification

## Purpose
Lets the end user ask a question in natural language and get an answer built only from the manual,
with citations, through any AI provider the installation chooses, under an on/off switch and a
monthly cap.

## Requirements

### Requirement: The assistant answers only from manual sections chosen by id

The assistant operation SHALL accept the question, a list of manual section ids and, optionally, the
snapshot of the form the user has open and the context of the screen the user has open, and SHALL NOT
accept free text as context. The backend SHALL resolve each id to its text from its own copy of the
compiled manual, drop any id whose screen permission the user does not hold, and send to the provider
only the question, the resolved sections, the snapshot when one was sent, the screen context when one
was sent, and the prior turns of the conversation window defined by the requirement «The assistant
remembers a fixed window of the conversation». The snapshot SHALL be a structured field defined by the
form-assistance capability, and the screen context a structured field defined by the
tools-assistant-screen-context capability, never free text.

#### Scenario: Free text as context is rejected

- **WHEN** a client sends the assistant a context field with free text
- **THEN** the request fails validation and no provider is called

#### Scenario: A section of a forbidden screen is not sent

- **WHEN** a user sends the id of a section whose screen permission they do not hold
- **THEN** that section's text is not sent to the provider

#### Scenario: The snapshot of the open form is sent with the question

- **WHEN** a user sends a question together with the snapshot of the form they have open
- **THEN** the provider receives the question, the allowed sections and that snapshot

#### Scenario: The screen context is sent with the question

- **WHEN** a user sends a question together with the context of the screen they have open
- **THEN** the provider receives the question, the allowed sections and that screen context

#### Scenario: The request carries no snapshot

- **WHEN** a user sends a question without a snapshot and without a screen context
- **THEN** the provider receives only the question, the allowed sections and the prior turns

### Requirement: Every answer cites the sections it used

The answer SHALL carry the ids of the manual sections it is based on, and the assistant chat SHALL
link each cited id to its section in the help sheet. An answer drawn only from the screen context SHALL
cite no section. When neither the sections nor the screen context answer the question, the assistant
SHALL say so instead of answering from outside them.

#### Scenario: The answer links its sources

- **WHEN** the assistant answers a question from the manual
- **THEN** the response includes at least one cited section id
- **AND** the chat shows a link to each cited section

#### Scenario: An answer from the screen context alone

- **WHEN** the assistant answers which line of the open invoice has a warning, from the screen context
- **THEN** the response may cite no section and the answer is not declared as not found

#### Scenario: A question the manual does not answer

- **WHEN** none of the sent sections and no screen context answers the question
- **THEN** the assistant says the manual does not cover it and cites no section

### Requirement: The provider sits behind a neutral port chosen per installation

The model SHALL be reached through a neutral port: the question, the sections and the allowed guided
actions in; the answer, its declared coverage (`ANSWERED`, `PARTIAL` or `NOT_FOUND`), the cited
section ids, the chosen actions and the token usage of the call (input and output tokens) out. A
coverage outside those three values SHALL be treated as a provider error. The port SHALL run the
assistant agent, and the active version of that agent SHALL choose the provider, the model and the
system prompt. There SHALL be one adapter per provider, and the installation SHALL list the
available ones at its composition point in `@config/`. No provider type SHALL appear in the handler,
the transport or the frontend (HR-PORTS-001, HR-ACL-002). The answer schema and the answer
validation SHALL be neutral and shared by every adapter, so an adapter only maps them to its
provider's request format.

#### Scenario: Changing the provider changes no consumer

- **WHEN** a person activates a version of the assistant agent with another available provider
- **THEN** the next question uses that provider and no code changes

#### Scenario: Every adapter passes the same contract suite

- **WHEN** an adapter is added
- **THEN** it runs the shared contract suite of real questions with their expected cited sections
- **AND** its scores are recorded beside those of the other adapters

#### Scenario: The contract suite calls the port

- **WHEN** the contract suite runs
- **THEN** it calls the neutral port bound for the suite, never a provider SDK directly, so the same
  suite runs against any adapter

#### Scenario: Adapters share the prompt and the answer contract

- **WHEN** two adapters receive the same question, sections and actions from the same version
  content
- **THEN** both send the same system prompt and validate the answer with the same schema

#### Scenario: The contract suite separates the failure layers

- **WHEN** the contract suite runs against an adapter
- **THEN** it reports, apart from each other: out-of-scope questions not declared `NOT_FOUND`,
  in-scope questions not declared `ANSWERED`, questions whose expected section was not among the
  sent candidates, and the accuracy and input tokens per candidate count compared

#### Scenario: Every call reports its token usage

- **WHEN** an adapter completes a call, whether the answer uses the sections or declines the
  question
- **THEN** it returns the input and output tokens the provider reported for that call

### Requirement: Business concepts are in scope, business data is not

The assistant SHALL answer questions about how the application works and about the business
concepts the manual explains. It SHALL NOT read, search or report the application's business data,
and it SHALL NOT receive any record of the database as context: its only context is the question,
the allowed manual sections, the allowed guided-action declarations, the snapshot of the form the
user has open and the context of the screen the user has open. The snapshot holds what the user has
typed in that form, with the exclusions of the form-assistance capability: it never carries the value
of a `password` or `encrypted` field, nor of a field that declares `hasAssistant: false`. The screen
context holds only what that screen shows, as the screen publishes it; the assistant SHALL report data
of the open record only from it.

#### Scenario: A question about data is declined

- **WHEN** a user asks how many invoices were rejected last week
- **THEN** the assistant says it cannot query data and, when the manual explains where to find it,
  cites that section

#### Scenario: The open form is context, stored records are not

- **WHEN** a user asks a question while a creation form is open
- **THEN** the context sent to the provider includes the snapshot of that form and no record read from
  the database

#### Scenario: The open screen is context, other records are not

- **GIVEN** the invoice review screen of one invoice is open
- **WHEN** the user asks about another invoice
- **THEN** the assistant says it cannot query data and answers nothing about that other invoice

#### Scenario: Excluded values are not part of the context

- **GIVEN** an open form with a `password` field the user has filled
- **WHEN** the user sends a question
- **THEN** the context sent to the provider does not contain that password

### Requirement: The assistant exists only where the `tools` bounded context is installed

The assistant (operation, quota, provider adapters and chat) SHALL belong to the `tools` bounded
context. The scaffold manual module SHALL offer the assistant only a read of manual sections and
their guided-action declarations by id, filtered by the principal's permissions. An application
without `tools` SHALL have no assistant operation and no chat; the scaffold SHALL NOT bind a default
or disabled assistant in its place.

#### Scenario: A scaffold without tools

- **WHEN** an application is created without the `tools` bounded context
- **THEN** its GraphQL schema has no assistant operation and its layout shows no chat launcher

### Requirement: The assistant operation requires its permission and its quota

The assistant operation SHALL refuse, without calling the provider, a principal without
`tools.assistant.ask` and a principal whose quota is exhausted, as
`tools-assistant-usage-policies` states. It SHALL record the token usage of every call it makes.

#### Scenario: Usage is recorded after the call

- **WHEN** the assistant answers a question
- **THEN** the tokens the port reported are recorded for the token's account and month

#### Scenario: A question longer than the configured limit

- **WHEN** the question is longer than the maximum length held in key-value
- **THEN** it is refused with a translated message, before the quota is checked and without calling
  the provider, so no usage is recorded and no turn is stored
- **AND** a `null` maximum means no limit

### Requirement: The assistant follows the links of the sections it reads, one hop

The manual compiler SHALL resolve each `/manual/...` link of a section to a section id (anchored
link) or a chapter id (no anchor), and SHALL fail on a link whose target does not exist in a
bounded context that has chapters in that language; a link to a bounded context with no chapter in
that language (an optional package the project did not install) SHALL be left out of the links. The
assistant SHALL add, for each section it reads, the targets of its links: the linked section for an
anchored link, every section of a `general.*` chapter, and only the introduction section of another
screen's chapter. Added sections SHALL pass the same permission filter, SHALL appear once, and SHALL
not be expanded again. Each section sent to the model SHALL carry its screen title, its route and
the id of the section whose link added it.

#### Scenario: A common action of a concrete screen

- **WHEN** the user asks «¿Cómo doy de alta una clave-valor?» and the search finds the key-value
  section that links to the common forms chapter
- **THEN** the model receives the key-value section and every section of the common forms chapter
- **AND** each common section carries the id of the key-value section as the section that linked it,
  and the key-value section carries its screen title and route

#### Scenario: A field or action of one screen

- **WHEN** the question is about a field or an action that only one screen chapter explains
- **THEN** the model receives that screen's section with its screen title and route

#### Scenario: A process across screens

- **WHEN** the search finds the section that explains a process and links with anchors to sections
  of other screens
- **THEN** the model receives the process section and each linked section

#### Scenario: A link to a screen the user may not open

- **WHEN** a read section links to a chapter whose screen needs a permission the principal lacks
- **THEN** the linked sections are not sent and not cited

#### Scenario: A link without anchor to another screen

- **WHEN** a read section links to another screen's chapter without an anchor
- **THEN** only the introduction section of that chapter is added

#### Scenario: The open screen ranks first

- **WHEN** the chat asks from `/tools/key-value` «¿Cuántos caracteres puede tener una clave?»
- **THEN** the search returns the key-value sections that match before the matching sections of
  other screens, and keeps those other sections after them
- **AND** a search without a route, or with a route no section has, keeps the order of relevance

#### Scenario: A broken link

- **WHEN** a chapter links to a section or a chapter that does not exist, in a bounded context that
  has chapters in that language
- **THEN** the manual compile fails and names the file and the link

#### Scenario: A link to a package not installed

- **WHEN** a chapter links to a bounded context that has no chapter in that language
- **THEN** the manual compiles, and the link is not followed

### Requirement: The assistant remembers a fixed window of the conversation

Before the current question, the backend SHALL send the provider the last N stored turns of the same
conversation, in chronological order, where N is the configured window size. Only the `question` and
the `answer` of each turn SHALL enter the window: no sections, citations, actions or form data. The
window SHALL NOT be summarised or compacted, and SHALL NOT grow beyond N turns.

The turns SHALL ALWAYS be read filtered by the account taken from the authentication token together
with the conversation id. The account SHALL NEVER be taken from the client payload. A conversation id
that belongs to another account SHALL yield no turns. A turn removed by the retention job SHALL leave
the window.

#### Scenario: The first question of a conversation has no previous turns

- **WHEN** an account asks the first question of a new conversation id
- **THEN** the provider receives only the question and the resolved sections, with no prior turns

#### Scenario: A follow-up question carries the previous turns

- **WHEN** an account asks a second question in a conversation that already holds one answered turn
- **THEN** the provider receives that turn's question and answer, as a prior exchange, before the current question

#### Scenario: Only the last N turns are sent, in chronological order

- **WHEN** an account asks a question in a conversation that holds more than N stored turns
- **THEN** the provider receives only the last N turns, ordered from the oldest to the newest of them, before the current question

#### Scenario: A turn contributes only its question and answer

- **WHEN** a stored turn included sections, citations or actions
- **THEN** none of them is sent to the provider as part of the window

#### Scenario: A conversation id of another account yields no turns

- **WHEN** an account sends a conversation id whose turns belong to a different account
- **THEN** no turn of that conversation is read into the window and the provider receives no prior turns

#### Scenario: The account comes from the token, not from the payload

- **WHEN** a client sends an account identifier in the request payload that differs from the account of its token
- **THEN** the window is read for the account of the token only

#### Scenario: Turns of other conversations are not included

- **WHEN** an account asks a question in one conversation while holding stored turns in other conversations
- **THEN** the provider receives only turns of the current conversation id

### Requirement: Each section sent to the model carries its navigation path

Each manual section the backend sends to the provider SHALL carry the navigation path compiled for it,
in the language of the question, even when the text of the section does not mention it. A section
whose compiled path is empty SHALL be sent without one. The path SHALL come only from the compiled
manual, never from the client. Sections keep the permission filter of the requirement «The assistant
answers only from manual sections chosen by id».

#### Scenario: A screen section carries the path of its screen

- **WHEN** the backend sends the account section «Crear una cuenta» for a question in Spanish
- **THEN** that section reaches the provider with the path `Plataforma > IAM > Cuentas`

#### Scenario: A section added by a link carries its own path

- **WHEN** the backend adds a section of the common forms chapter because a key-value section links to it
- **THEN** the added section reaches the provider without a path
- **AND** the key-value section reaches it with the path `Plataforma > Herramientas > Clave-Valor`

#### Scenario: A shell control carries its full path

- **WHEN** the backend sends the section of the general chapter that explains the language control
- **THEN** that section reaches the provider with the path declared by its `nav:` marker

#### Scenario: The client cannot send a path

- **WHEN** a client sends a navigation path in the request payload
- **THEN** the path never reaches the provider: the GraphQL input declares no such field, and the ask
  flow reads only the section ids and takes every path from the compiled manual

### Requirement: The assistant states the navigation path when it sends the user somewhere

The shared system prompt SHALL instruct the model that, when its answer tells the user to go to a
screen or a control, it states the navigation path of the section that documents it, as given. The
instruction SHALL be part of the fixed prompt, so every question keeps the same cacheable prefix.

#### Scenario: Creating a service account

- **WHEN** a user asks in Spanish «¿Cómo creo una cuenta de servicio?» and the account section is sent
- **THEN** the answer states the path `Plataforma > IAM > Cuentas` in addition to the steps

#### Scenario: The prompt prefix stays fixed

- **WHEN** two questions with different sections are sent to the provider
- **THEN** both carry the same system prompt, including the navigation instruction

### Requirement: The model port streams the answer text

The neutral model port SHALL offer, beside the single call, a streaming call with the same input. It
SHALL yield the text of `answer` as the provider generates it and SHALL end with the same parsed answer
and token usage as the single call. Every adapter SHALL implement it, with no provider type in the port
(HR-PORTS-001, HR-BARRELS-002).

#### Scenario: The answer text arrives in pieces

- **WHEN** an adapter streams an answer
- **THEN** the pieces it yields, joined, equal the `answer` of the final parsed result

#### Scenario: Same final result as the single call

- **WHEN** the same input is asked with the single call and with the streaming call
- **THEN** both end with an answer that the same parser and the same deterministic validation accept, and both report the input and output tokens

#### Scenario: A failure after tokens were spent

- **WHEN** a streamed answer cannot be parsed or stops before it is complete
- **THEN** the call fails as a provider error carrying the usage the provider reported, so it is recorded (BR-TOOLS-ASSISTANT-USAGE-001)

#### Scenario: Escaped characters in the answer

- **WHEN** the answer contains quotes, line breaks or non-ASCII characters escaped in the JSON output
- **THEN** the yielded pieces carry the decoded characters, never the escape sequences

### Requirement: The channel of the question changes only the last message to the model

The model input SHALL carry the channel of the question, text or voice. For the voice channel the request
SHALL add an instruction to write the answer for the ear in the last user message; the system prompt and
the earlier messages SHALL stay identical to those of a typed question, so the cacheable prefix is shared.

#### Scenario: A voice question

- **WHEN** a question arrives with the voice channel
- **THEN** the last user message carries the instruction to answer for the ear and the system prompt is unchanged

#### Scenario: A typed question

- **WHEN** a question arrives with the text channel, or from the GraphQL or REST ask
- **THEN** the request is identical to the one sent before this change

### Requirement: The switch turns the assistant on and off

The assistant SHALL read its on/off switch from the `tools` key-value store through its existing
ports (HR-BRIDGES-003). When the switch is off, the assistant SHALL refuse the request without
calling the provider, and the chat SHALL NOT be offered.

#### Scenario: The switch is off

- **WHEN** the switch is off and a user asks a question
- **THEN** the request is refused with a translated message and no provider is called

### Requirement: The assistant has no global cap of its own

The monthly limit of the assistant agent SHALL cover the consumption of every account. The
per-account limits SHALL be checked as `tools-assistant-usage-policies` states.

#### Scenario: The agent reaches its monthly limit

- **WHEN** the assistant agent has reached its monthly token limit
- **THEN** the next request is refused with a translated message and no provider is called

### Requirement: The provider credential lives in the environment

Each provider adapter SHALL read its credential, or the URL of its local server, from its own
environment variable on every question (`ANTHROPIC_API_KEY`, `TOOLS_ASSISTANT_LOCAL_MODEL_URL`). A
missing variable SHALL NOT fail the boot. The logged message SHALL name it and SHALL NOT carry a
value.

#### Scenario: The provider key is not configured

- **WHEN** the switch is on and the environment variable of the provider is missing or blank
- **THEN** the question fails as a provider error, no provider is called and no usage is recorded

#### Scenario: The local server URL is not configured

- **WHEN** the switch is on, the active version uses the OpenAI-compatible provider and its URL
  variable is missing or blank
- **THEN** the question fails as a provider error, no server is called and no usage is recorded

#### Scenario: The key never leaves the backend

- **WHEN** any response of the assistant or of key-value reaches the browser
- **THEN** it does not contain the provider key

### Requirement: The first version keeps the current assistant

Version `1.0` of the assistant agent SHALL send the same system prompt, message text, schema, effort
and maximum tokens as the code it replaces, in the text and voice channels.

#### Scenario: The same request

- **WHEN** the same question is sent through the replaced code and through version `1.0`
- **THEN** both provider requests are equal

### Requirement: The assistant agent stores no conversation text

The assistant agent SHALL mark the question, the previous turns, the sections, the form, the screen
and the answer text as not stored. The question and the answer SHALL stay only in the conversation
turn, under its own retention, except the question of a test case that a person creates
(BR-TOOLS-ASSISTANT-CONVERSATION-001, BR-TOOLS-ASSISTANT-USAGE-006).

#### Scenario: The retention deletes a turn

- **WHEN** the daily purge deletes a turn
- **THEN** no agent run holds its question or its answer

### Requirement: The configured cap becomes the limit of the agent

The migration SHALL copy the value of `tools.assistant.monthlyTokenCap` to the monthly limit of the
assistant agent and delete the key. A null value SHALL give no limit.

#### Scenario: An installation with a cap

- **WHEN** the migration runs and the cap is 5,000,000
- **THEN** the assistant agent has a limit of 5,000,000 and the key does not exist

#### Scenario: An installation without a cap

- **WHEN** the migration runs and the cap is null
- **THEN** the assistant agent has no limit

### Requirement: Each turn names the version that answered

A stored conversation turn SHALL hold the version of the assistant agent that answered. A turn
stored before this change SHALL show none.

#### Scenario: A turn after an activation

- **WHEN** `1.2` is active and a user asks a question
- **THEN** the stored turn names `1.2`

### Requirement: A person can turn a conversation turn into a test case

The conversations screen SHALL let a person with the permissions to read conversations and to create
test cases create one from a turn. The person SHALL give the screen of the question and the expected
coverage and sections, and SHALL be able to edit the question first. The case SHALL NOT hold the
answer or the account.

#### Scenario: An answer rated as incorrect

- **WHEN** a person creates a case from a turn rated `NOT_USEFUL` and names the section it had to
  cite
- **THEN** the next battery of the assistant agent includes that question

#### Scenario: The turn is deleted later

- **WHEN** the retention deletes the turn
- **THEN** the case stays, with no link to the account that asked

#### Scenario: A question with personal data

- **WHEN** the person removes a name from the question before saving
- **THEN** the case holds only the edited question

### Requirement: The assistant battery uses the hand-written questions

The questions of the contract suite SHALL be loadable as cases with a prepared input: the question,
its screen and its language. They SHALL compare the coverage, the cited sections and the chosen
actions, never the answer text.

#### Scenario: A cited section is missing

- **WHEN** a case expects one section and the candidate does not cite it
- **THEN** the case is a miss for the cited sections
