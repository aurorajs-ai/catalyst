## Purpose

Lets the end user ask a question in natural language and get an answer built only from the manual,
with citations, through any AI provider the installation chooses, under an on/off switch and a
monthly cap.

## ADDED Requirements

### Requirement: The assistant answers only from manual sections chosen by id

The assistant operation SHALL accept the question and a list of manual section ids, and SHALL NOT
accept free text as context. The backend SHALL resolve each id to its text from its own copy of the
compiled manual, drop any id whose screen permission the user does not hold, and send only the
question and the resolved sections to the provider.

#### Scenario: Free text as context is rejected

- **WHEN** a client sends the assistant a context field with free text
- **THEN** the request fails validation and no provider is called

#### Scenario: A section of a forbidden screen is not sent

- **WHEN** a user sends the id of a section whose screen permission they do not hold
- **THEN** that section's text is not sent to the provider

### Requirement: Every answer cites the sections it used

The answer SHALL carry the ids of the manual sections it is based on, and the help panel SHALL link
each cited id to its section. When the sections do not answer the question, the assistant SHALL say
so instead of answering from outside the manual.

#### Scenario: The answer links its sources

- **WHEN** the assistant answers a question
- **THEN** the response includes at least one cited section id
- **AND** the panel shows a link to each cited section

### Requirement: A cited section offers the guided tour of its screen

When a cited section belongs to a chapter whose screen declares a guided tour, the help panel SHALL
offer, beside that citation, an action that opens the screen and starts its tour from the first step.
The link from a citation to a tour SHALL follow what is already declared (section, chapter, chapter
route, the tour of the screen at that route); the model SHALL NOT name a tour, and the assistant port
SHALL NOT change for it.

#### Scenario: The answer offers the tour of the screen it cites

- **WHEN** the assistant cites a section of the `iam` account chapter and the account list declares a tour
- **THEN** the panel offers to show the tour beside that citation
- **AND** choosing it opens the account list and starts its tour from the first step

#### Scenario: No tour, no offer

- **WHEN** the assistant cites a section of a chapter whose screen declares no tour
- **THEN** the panel shows the citation link only

### Requirement: The provider sits behind a neutral port chosen per installation

The model SHALL be reached through a neutral port (question and sections in, answer and cited section
ids out) with one adapter per provider. The installation SHALL choose its adapter at its composition
point in `@config/`. No provider type SHALL appear in the handler, the transport or the frontend
(HR-PORTS-001, HR-ACL-001).

#### Scenario: Changing the provider changes no consumer

- **WHEN** an installation switches its adapter from one provider to another
- **THEN** only the composition point in `@config/` changes

#### Scenario: Every adapter passes the same contract suite

- **WHEN** an adapter is added
- **THEN** it passes the shared contract suite of real questions with their expected cited sections

### Requirement: The switch, the monthly cap and the provider key live in key-value

The assistant SHALL read its on/off switch, its monthly request cap and its encrypted provider key
from the `tools` key-value store through its existing ports (HR-BRIDGES-003). When the switch is off,
or the cap for the current month is reached, the assistant SHALL refuse the request without calling
the provider, and the help panel SHALL hide or disable the question box.

#### Scenario: The switch is off

- **WHEN** the switch is off and a user asks a question
- **THEN** the request is refused with a translated message and no provider is called

#### Scenario: The monthly cap is reached

- **WHEN** the number of requests this month equals the cap
- **THEN** the next request is refused with a translated message and no provider is called

#### Scenario: The key never leaves the backend

- **WHEN** any response of the assistant or of key-value reaches the browser
- **THEN** it does not contain the provider key
