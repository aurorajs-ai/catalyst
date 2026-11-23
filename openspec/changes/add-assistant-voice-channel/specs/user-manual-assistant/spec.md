## MODIFIED Requirements

### Requirement: The provider sits behind a neutral port chosen per installation

The model SHALL be reached through a neutral port: the question, the sections and the allowed guided
actions in; the answer, its declared coverage (`ANSWERED`, `PARTIAL` or `NOT_FOUND`), the cited
section ids, the chosen actions and the token usage of the call (input and output tokens) out. A
coverage outside those three values SHALL be treated as a provider error. There SHALL be one adapter per provider. The installation SHALL
choose its adapter at its composition point in `@config/`. No provider type SHALL appear in the
handler, the transport or the frontend (HR-PORTS-001, HR-ACL-001). The system prompt, the answer schema and the answer parsing SHALL be neutral and shared by every adapter, so an adapter only maps them to its provider's request format.

#### Scenario: Changing the provider changes no consumer

- **WHEN** an installation switches its adapter from one provider to another
- **THEN** only the composition point in `@config/` changes

#### Scenario: Every adapter passes the same contract suite

- **WHEN** an adapter is added
- **THEN** it runs the shared contract suite of real questions with their expected cited sections
- **AND** its scores are recorded beside those of the other adapters

#### Scenario: The contract suite calls the port

- **WHEN** the contract suite runs
- **THEN** it calls the neutral port bound for the suite, never a provider SDK directly, so the same suite runs against any adapter

#### Scenario: Adapters share the prompt and the answer contract

- **WHEN** two adapters receive the same question, sections and actions
- **THEN** both send the same system prompt and read the answer with the same schema and parser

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
credential, or for an adapter that reaches a local server the URL of that server, from its own
environment variable on every question, never at boot (`ANTHROPIC_API_KEY` for the Anthropic adapter,
`TOOLS_ASSISTANT_LOCAL_MODEL_URL` for the OpenAI-compatible one), so an installation that never turns
the assistant on boots without it. A missing or blank variable SHALL make that question a provider
error, with no provider call and no usage recorded; the logged message SHALL name the variable and never carry a value. The cap SHALL be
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

#### Scenario: The local server URL is not configured

- **WHEN** the switch is on, the OpenAI-compatible adapter is bound and its URL variable is missing or blank
- **THEN** the question fails as a provider error, no server is called and no usage is recorded

#### Scenario: The key never leaves the backend

- **WHEN** any response of the assistant or of key-value reaches the browser
- **THEN** it does not contain the provider key
