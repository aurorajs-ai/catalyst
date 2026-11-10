## MODIFIED Requirements

### Requirement: The assistant answers only from manual sections chosen by id

The assistant operation SHALL accept the question and a list of manual section ids, and SHALL NOT
accept free text as context. The backend SHALL resolve each id to its text from its own copy of the
compiled manual, drop any id whose screen permission the user does not hold, and send to the provider
only the question, the resolved sections and the prior turns of the conversation window defined by
the requirement «The assistant remembers a fixed window of the conversation».

#### Scenario: Free text as context is rejected

- **WHEN** a client sends the assistant a context field with free text
- **THEN** the request fails validation and no provider is called

#### Scenario: A section of a forbidden screen is not sent

- **WHEN** a user sends the id of a section whose screen permission they do not hold
- **THEN** that section's text is not sent to the provider

## ADDED Requirements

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
