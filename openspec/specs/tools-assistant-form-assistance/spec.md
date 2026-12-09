# tools-assistant-form-assistance Specification

## Purpose

Lets the manual assistant help inside the form the user has open: it receives a snapshot of that
form with each question, explains any field, and writes an enum or boolean selector only when the
user asks, highlighting and announcing the write; text and relation fields stay with the user and
nothing is ever saved.

## Requirements

### Requirement: The chat sends the snapshot of the open form with each question

When a form that takes part is open, the assistant chat SHALL send, with each question, the snapshot
of that form: the values, the errors and the required fields that are still empty. The snapshot
SHALL be taken when the question is sent. When no such form is open, the chat SHALL send no
snapshot. The backend SHALL accept the snapshot only as a structured field of the assistant
operation, never as free text, and SHALL forward it to the provider with the question.

#### Scenario: A question inside an open form carries the snapshot

- **GIVEN** an open form that takes part, with `priority` set and a required field empty
- **WHEN** the user sends a question
- **THEN** the request carries the values, the errors and the empty required fields of that form

#### Scenario: A question outside any form carries none

- **WHEN** the user sends a question while no form that takes part is open
- **THEN** the request carries no snapshot

#### Scenario: The snapshot is structured data

- **WHEN** a client sends the snapshot as free text instead of its structured fields
- **THEN** the request fails validation and no provider is called

### Requirement: The snapshot never carries the value of a password, encrypted or excluded field

The snapshot sent to the provider SHALL NOT carry the value of a field of type `password` or
`encrypted`, nor of a field whose property declares `hasAssistant: false`; for those fields it SHALL
carry only their state. A form of a module that does not declare `hasAssistant: true` SHALL NOT take
part and SHALL NOT send any snapshot.

#### Scenario: A secret typed by the user does not leave the browser

- **GIVEN** an open form with a `password` field and an `encrypted` field the user has filled
- **WHEN** the user sends a question
- **THEN** the request carries the state of both fields and neither value

#### Scenario: An excluded field is sent without its value

- **GIVEN** a field whose property declares `hasAssistant: false`
- **WHEN** the user sends a question
- **THEN** the request carries the state of that field and not its value

#### Scenario: A module without the flag sends nothing

- **WHEN** the user sends a question inside the form of a module that does not declare
  `hasAssistant: true`
- **THEN** the request carries no snapshot

### Requirement: The snapshot is not stored in the turn

The backend SHALL NOT persist the snapshot, in the conversation turn or anywhere else. The snapshot
SHALL belong to the current question only: it SHALL NOT enter the window of previous turns sent with
a later question.

#### Scenario: The snapshot is absent from the stored turn

- **WHEN** a question with a snapshot has been answered
- **THEN** the stored turn holds the question and the answer and does not hold the snapshot

#### Scenario: A later question does not replay the snapshot

- **GIVEN** a conversation whose first question carried a snapshot
- **WHEN** the user sends a second question
- **THEN** the previous turns sent to the provider do not contain the first snapshot

### Requirement: The assistant explains any field of the open form

The assistant SHALL explain any field of the open form, whatever its type, from the snapshot and the
manual sections it was given. Explaining a field SHALL NOT change the form. When the explanation is
about one field, the chat SHALL put the focus on that field or highlight it.

#### Scenario: A field is explained

- **WHEN** the user asks inside an open form what a field means
- **THEN** the answer explains it and the form is unchanged

#### Scenario: The explained field is highlighted or focused

- **WHEN** the answer explains a single field of the open form
- **THEN** that field receives the focus, or the highlight when it is a fixed-option selector

### Requirement: The assistant writes only fixed-option selectors, only when the user asks

The assistant SHALL write a field of the open form only when the user asks for it in the question,
and only a fixed-option selector (`enum` or `boolean`). The write SHALL be direct, with no
confirmation control: the written field SHALL be highlighted and the answer SHALL announce which
field was written and with which value. The assistant SHALL NOT write text or relation fields; the
user fills them. The assistant SHALL NOT write a `password` or `encrypted` field. The assistant
SHALL NOT submit, save or delete anything.

#### Scenario: The user asks for a selector value

- **GIVEN** an open form with an `enum` field `priority` of options `normal` and `express`
- **WHEN** the user says "make it express"
- **THEN** `priority` holds `express`, the field is highlighted and the answer announces the write

#### Scenario: A write nobody asked for does not happen

- **WHEN** the user only asks what `priority` means
- **THEN** no field of the form is written

#### Scenario: A text field is not written

- **WHEN** the user asks the assistant to type a name into a text field
- **THEN** the field is not written and the answer tells the user to fill it

#### Scenario: A relation field is not written

- **WHEN** the user asks the assistant to choose a related record
- **THEN** the field is not written and the answer tells the user to choose it

#### Scenario: The form is never saved

- **WHEN** the assistant has written a field and the user has not pressed save
- **THEN** nothing is saved

### Requirement: A value outside the options is dropped and not announced as written

When the model proposes a value for a field of the open form that is not among that field's options,
the value SHALL be dropped, the field SHALL be unchanged and the answer SHALL NOT announce it as
written.

#### Scenario: An invalid option is not announced

- **WHEN** the model proposes `priority: urgent` and `urgent` is not an option of the field
- **THEN** `priority` keeps its previous value and the chat does not announce a write

### Requirement: An answer acts only on the form its question was asked from

The chat SHALL write, focus and announce the proposals of an answer only when the form registered
when the answer arrives is the same registration that was open when the question was sent. When it is
another form, another record of the same form, or none, the answer SHALL be shown as text only.

#### Scenario: The form changed before the answer

- **GIVEN** a question sent from the form of one record
- **WHEN** another form is registered before the answer arrives
- **THEN** the answer writes nothing, focuses nothing and announces nothing

#### Scenario: The same form is still open

- **WHEN** the answer arrives and the form the question came from is still open
- **THEN** its writes and focus are applied and announced
