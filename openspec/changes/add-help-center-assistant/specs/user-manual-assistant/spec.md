## RENAMED Requirements

- FROM: `### Requirement: The switch, the monthly cap and the provider key live in key-value`
- TO: `### Requirement: The switch and the monthly cap live in key-value, the provider key in the environment`

## MODIFIED Requirements

### Requirement: Every answer cites the sections it used

The answer SHALL carry the ids of the manual sections it is based on, and the assistant chat SHALL
link each cited id to its section in the help sheet. When the sections do not answer the question,
the assistant SHALL say so instead of answering from outside the manual.

#### Scenario: The answer links its sources

- **WHEN** the assistant answers a question
- **THEN** the response includes at least one cited section id
- **AND** the chat shows a link to each cited section

#### Scenario: A question the manual does not answer

- **WHEN** none of the sent sections answers the question
- **THEN** the assistant says the manual does not cover it and cites no section

### Requirement: The provider sits behind a neutral port chosen per installation

The model SHALL be reached through a neutral port: the question, the sections and the allowed guided
actions in; the answer, its declared coverage (`ANSWERED`, `PARTIAL` or `NOT_FOUND`), the cited
section ids, the chosen actions and the token usage of the call (input and output tokens) out. A
coverage outside those three values SHALL be treated as a provider error. There SHALL be one adapter per provider. The installation SHALL
choose its adapter at its composition point in `@config/`. No provider type SHALL appear in the
handler, the transport or the frontend (HR-PORTS-001, HR-ACL-001).

#### Scenario: Changing the provider changes no consumer

- **WHEN** an installation switches its adapter from one provider to another
- **THEN** only the composition point in `@config/` changes

#### Scenario: Every adapter passes the same contract suite

- **WHEN** an adapter is added
- **THEN** it passes the shared contract suite of real questions with their expected cited sections

#### Scenario: The contract suite separates the failure layers

- **WHEN** the contract suite runs against an adapter
- **THEN** it reports, apart from each other: out-of-scope questions not declared `NOT_FOUND`,
  in-scope questions not declared `ANSWERED`, questions whose expected section was not among the
  sent candidates, and the accuracy and input tokens per candidate count compared

#### Scenario: Every call reports its token usage

- **WHEN** an adapter completes a call, whether the answer uses the sections or declines the question
- **THEN** it returns the input and output tokens the provider reported for that call

### Requirement: The switch and the monthly cap live in key-value, the provider key in the environment

The assistant SHALL read its on/off switch and its global monthly token cap from the `tools`
key-value store through its existing ports (HR-BRIDGES-003). Each provider adapter SHALL read its
credential from its own environment variable on every question, never at boot (`ANTHROPIC_API_KEY`
for the Anthropic adapter), so an installation that never turns the assistant on boots without it.
A missing or blank variable SHALL make that question a provider error, with no provider call and no
usage recorded; the logged message SHALL name the variable and never carry a value. The cap SHALL be
counted in tokens, summed over every account for the current calendar month. When the switch is off,
the assistant SHALL refuse the request without calling the provider, and the chat SHALL not be
offered. The cap and the per-account limits are checked as `tools-assistant-usage-policies` states.

#### Scenario: The switch is off

- **WHEN** the switch is off and a user asks a question
- **THEN** the request is refused with a translated message and no provider is called

#### Scenario: The monthly cap is reached

- **WHEN** the tokens consumed this month by all accounts reach the cap
- **THEN** the next request is refused with a translated message and no provider is called

#### Scenario: The provider key is not configured

- **WHEN** the switch is on and the adapter's environment variable is missing or blank
- **THEN** the question fails as a provider error, no provider is called and no usage is recorded

#### Scenario: The key never leaves the backend

- **WHEN** any response of the assistant or of key-value reaches the browser
- **THEN** it does not contain the provider key

## ADDED Requirements

### Requirement: Business concepts are in scope, business data is not

The assistant SHALL answer questions about how the application works and about the business
concepts the manual explains. It SHALL NOT read, search or report the application's business data,
and it SHALL NOT receive any record of the database as context: its only context is the question,
the allowed manual sections and the allowed guided-action declarations.

#### Scenario: A question about data is declined

- **WHEN** a user asks how many invoices were rejected last week
- **THEN** the assistant says it cannot query data and, when the manual explains where to find it,
  cites that section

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
