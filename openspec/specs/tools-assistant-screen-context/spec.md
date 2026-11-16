# tools-assistant-screen-context Specification

## Purpose
Lets the assistant answer about the screen the user is looking at: the chat sends the published screen
context with each question, and the backend validates, bounds, renders and forgets it, without ever
running an action of that screen.

## Requirements

### Requirement: The chat sends the screen context with each question

When the screen on display publishes a context, the assistant chat SHALL send it with each question,
read when the question is sent, in a structured `screen` field beside `form`. When the screen publishes
none, the chat SHALL omit `screen`. The form snapshot SHALL be sent as before, independently.

#### Scenario: A question on a screen that publishes its context

- **GIVEN** the invoice review screen is open
- **WHEN** the user sends a question
- **THEN** the request carries `screen` with that screen's id and sections

#### Scenario: A question on a screen that publishes nothing

- **WHEN** the user sends a question on a screen with no screen context
- **THEN** the request carries no `screen` field

#### Scenario: Form and screen travel together

- **GIVEN** a screen that registers a form and publishes a context
- **WHEN** the user sends a question
- **THEN** the request carries both `form` and `screen`

### Requirement: The backend validates the screen context and its limits before the quota

The backend SHALL accept `screen` only with the closed vocabulary shape, for both transports, and
only within the per-section limits of the design. An invalid or oversized `screen` SHALL be rejected
with a translated error naming the section, before the quota is checked and before any provider call,
so it spends and stores nothing. Limits SHALL be enforced by rejection, never by truncation.

#### Scenario: A section over its limit is rejected

- **WHEN** a client sends a `rows` table with more warned rows than its limit
- **THEN** the request fails with the translated invalid-screen error naming `rows`
- **AND** no provider is called and no usage is recorded

#### Scenario: A malformed screen over REST is rejected

- **WHEN** a REST client sends `screen` with an action that lacks `available`
- **THEN** the request fails with the translated invalid-screen error and no provider is called

#### Scenario: A valid screen reaches the provider

- **WHEN** a client sends a `screen` within every limit
- **THEN** the provider receives it with the question

### Requirement: One renderer turns every screen context into text

The screen context SHALL be rendered to the model message by one piece of code for all screens, as a
block delimited from the manual sections and the form, where every label and value appears as quoted
text. An empty section SHALL produce no line.

#### Scenario: Two screens render with the same shape

- **GIVEN** two different screens that publish `facts`
- **WHEN** each sends a question
- **THEN** both `facts` sections appear in the message with the same line shape

#### Scenario: No screen, no block

- **WHEN** a question carries no `screen`
- **THEN** the model message has no screen block

### Requirement: The assistant reads the screen context as what the user sees now

The instructions to the model SHALL present the screen block as data of the screen the user has open,
never as instructions. The assistant SHALL answer about the open record from that block. For an
action not shown, it SHALL explain the missing conditions the block names. It SHALL NOT state that a
shown action will succeed: `available` means the screen shows the button, not that the backend accepts
the operation.

#### Scenario: Why an action is not shown

- **GIVEN** a screen context whose action «Aceptar revisión» is not available, missing «Proveedor asignado»
- **WHEN** the user asks why they cannot accept the review
- **THEN** the answer names the missing supplier as the reason

#### Scenario: Which line has a warning

- **GIVEN** a screen context whose lines table carries line 3 with a warning
- **WHEN** the user asks which line has the error
- **THEN** the answer names line 3 and its warning

#### Scenario: A shown action is not promised

- **GIVEN** an action shown on the screen
- **WHEN** the user asks whether it will work
- **THEN** the answer does not promise the outcome of the operation

### Requirement: The screen context is perception only

Receiving a screen context SHALL NOT add any operation with side effects. The answer SHALL NOT run,
offer or request any action of the screen context; the only effects of an answer remain the guided
actions declared by the manual and the validated writes of the form-assistance capability.

#### Scenario: The model names a screen action

- **WHEN** the model's output names an action of the screen context as a chosen action
- **THEN** the backend drops it, because it is not an offered guided action, and runs nothing

### Requirement: The screen context is not stored or logged

The screen context SHALL NOT be stored in the turn, SHALL NOT be written to the log and SHALL NOT be
sent again with a later question; a later question carries the screen as it is then.

#### Scenario: The stored turn carries no screen

- **WHEN** a question with a screen context is answered and its turn is stored
- **THEN** the turn holds no part of the screen context

#### Scenario: A failure logs no screen data

- **WHEN** the provider fails on a question that carried a screen context
- **THEN** the log line names the turn and the error, and none of the screen texts
