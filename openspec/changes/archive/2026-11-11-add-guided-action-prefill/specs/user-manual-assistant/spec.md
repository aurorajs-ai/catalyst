## MODIFIED Requirements

### Requirement: The assistant answers only from manual sections chosen by id

The assistant operation SHALL accept the question, a list of manual section ids and, optionally, the
snapshot of the form the user has open, and SHALL NOT accept free text as context. The backend SHALL
resolve each id to its text from its own copy of the compiled manual, drop any id whose screen
permission the user does not hold, and send to the provider only the question, the resolved sections,
the snapshot when one was sent, and the prior turns of the conversation window defined by the
requirement «The assistant remembers a fixed window of the conversation». The snapshot SHALL be a
structured field defined by the form-assistance capability, never free text.

#### Scenario: Free text as context is rejected

- **WHEN** a client sends the assistant a context field with free text
- **THEN** the request fails validation and no provider is called

#### Scenario: A section of a forbidden screen is not sent

- **WHEN** a user sends the id of a section whose screen permission they do not hold
- **THEN** that section's text is not sent to the provider

#### Scenario: The snapshot of the open form is sent with the question

- **WHEN** a user sends a question together with the snapshot of the form they have open
- **THEN** the provider receives the question, the allowed sections and that snapshot

#### Scenario: The request carries no snapshot

- **WHEN** a user sends a question without a snapshot
- **THEN** the provider receives only the question, the allowed sections and the prior turns

### Requirement: Business concepts are in scope, business data is not

The assistant SHALL answer questions about how the application works and about the business
concepts the manual explains. It SHALL NOT read, search or report the application's business data,
and it SHALL NOT receive any record of the database as context: its only context is the question,
the allowed manual sections, the allowed guided-action declarations and the snapshot of the form the
user has open. The snapshot holds what the user has typed in that form, with the exclusions of the
form-assistance capability: it never carries the value of a `password` or `encrypted` field, nor of a
field that declares `hasAssistant: false`.

#### Scenario: A question about data is declined

- **WHEN** a user asks how many invoices were rejected last week
- **THEN** the assistant says it cannot query data and, when the manual explains where to find it,
  cites that section

#### Scenario: The open form is context, stored records are not

- **WHEN** a user asks a question while a creation form is open
- **THEN** the context sent to the provider includes the snapshot of that form and no record read from
  the database

#### Scenario: Excluded values are not part of the context

- **GIVEN** an open form with a `password` field the user has filled
- **WHEN** the user sends a question
- **THEN** the context sent to the provider does not contain that password
