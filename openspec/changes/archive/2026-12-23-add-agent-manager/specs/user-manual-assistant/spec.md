# Spec Delta

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: The switch and the monthly cap live in key-value, the provider key in the environment

**Reason**: The monthly limit of the assistant agent measures the same consumption as the global
cap. **Migration**: A migration copies the cap to the limit of the agent. The switch and the
credential do not change; each one has its own requirement below.

## ADDED Requirements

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
