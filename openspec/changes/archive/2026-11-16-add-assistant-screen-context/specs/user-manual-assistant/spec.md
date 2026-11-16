# Spec Delta

## MODIFIED Requirements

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
