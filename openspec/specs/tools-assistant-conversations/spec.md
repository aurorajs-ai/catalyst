# tools-assistant-conversations Specification

## Purpose

Stores each question and answer of the manual assistant with the signals that measure its quality,
lets a dedicated reader review them, and deletes them after a configurable retention period. Part of
the `tools` bounded context, under its «Assistant» navigation section.

## Requirements

### Requirement: Every question is stored as a turn with its quality signals

The assistant SHALL store one turn per question it sends to the provider, for the token's account,
holding: the question text, the answer text, the declared coverage (`ANSWERED`, `PARTIAL` or
`NOT_FOUND`), the section ids sent, the section ids cited, the input and output tokens, and the ids
of the guided actions offered. Turns of the same chat conversation SHALL share a conversation id. No
client payload SHALL name the account the turn belongs to (implements BR-IAM-ACCOUNT-009).

#### Scenario: An answered question is stored

- **WHEN** the assistant answers a question citing one of three sent sections and offering one action
- **THEN** a turn exists with the question, the answer, the coverage, the three sent ids, the cited
  id, the tokens and the offered action id

#### Scenario: A question the assistant declines is stored

- **WHEN** the assistant declares `NOT_FOUND` for a question
- **THEN** a turn exists with coverage `NOT_FOUND` and no cited section

### Requirement: The user can rate an answer and the chat reports what happened to its action

The account that asked SHALL be able to mark a turn as useful or not useful; «not useful» SHALL
carry one reason among `MISSING_INFO`, `INCORRECT` and `UNCLEAR`. The chat SHALL report on the turn
the guided action the user opened and whether its tour was completed. These updates SHALL only apply
to a turn of the calling account.

#### Scenario: The user marks an answer as not useful

- **WHEN** the user marks an answer as not useful with the reason `MISSING_INFO`
- **THEN** the turn holds feedback `NOT_USEFUL` and reason `MISSING_INFO`

#### Scenario: Another account's turn cannot be rated

- **WHEN** an account rates a turn that belongs to another account
- **THEN** the request is refused as not found and the turn is unchanged

#### Scenario: An opened action and its tour are recorded

- **WHEN** the user opens the offered action and completes its tour
- **THEN** the turn holds the opened action id and the tour as completed

### Requirement: Reading conversations needs its own permission

Reading stored turns SHALL require the permission `tools.assistantConversation.get`, distinct from
`tools.assistant.access`, which governs the assistant's configuration. The conversations screen SHALL
be read-only, and the generated API SHALL expose no create, update, upsert or delete operation for
turns.

#### Scenario: A policy administrator without the read permission

- **WHEN** an account holding `tools.assistant.access` but not `tools.assistantConversation.get`
  requests the stored turns
- **THEN** the request is refused as forbidden

#### Scenario: A reader lists the turns

- **WHEN** an account holding `tools.assistantConversation.get` opens the conversations screen
- **THEN** it sees the turns with no create, edit or delete action

### Requirement: Turns are deleted after the configured retention period

A periodic job SHALL delete, with a real delete, the turns older than the number of days held in
the key-value `tools.assistant.conversationRetentionDays`, seeded with 90. The value SHALL be read on
each run, so a change applies without a deploy. A `null` value SHALL delete nothing. With several
instances running, only one SHALL purge per run.

#### Scenario: Old turns are deleted

- **WHEN** the retention is 90 days and the job runs
- **THEN** every turn created more than 90 days ago no longer exists and newer turns are unchanged

#### Scenario: A changed retention applies on the next run

- **WHEN** an administrator sets the retention to 30 days and the job runs
- **THEN** every turn created more than 30 days ago no longer exists

#### Scenario: No retention declared

- **WHEN** the retention value is `null` and the job runs
- **THEN** no turn is deleted

### Requirement: Conversation text never reaches the logs

The question and the answer text SHALL NOT be written to application logs by the assistant, its
adapters or the retention job; errors SHALL identify a turn by its id.

#### Scenario: A provider error is logged

- **WHEN** a provider call fails
- **THEN** the log entry carries the turn or conversation id and not the question text

### Requirement: The conversations screen shows the account of each turn

Every stored turn SHALL hold, beside its account id, the username of the account as carried by the
authenticated token of the question, frozen when the turn is stored. The username SHALL come from
the token, never from a client payload (implements BR-IAM-ACCOUNT-009). The `tools` bounded context
SHALL obtain the label without reading the account directory of `iam`, at write time or at read
time: the label is a copy stored in the turn. A later change of the account's username SHALL NOT
change the turns already stored. The conversations screen SHALL show the username as a column of
the list. Turns stored before this capability existed SHALL keep an empty account label; none is
filled in afterwards. The label is deleted with its turn by the retention job.

#### Scenario: A stored turn shows its account

- **WHEN** the account with username `maria.lopez` asks a question and the turn is stored
- **THEN** a reader of the conversations screen sees that turn with `maria.lopez` in the account
  column

#### Scenario: A renamed account keeps its old label on old turns

- **WHEN** an account asks a question as `mlopez`, is renamed to `maria.lopez`, and asks again
- **THEN** the first turn shows `mlopez` and the second turn shows `maria.lopez`

#### Scenario: The label survives the deletion of the account

- **WHEN** an account that asked a question is deleted before the retention period ends
- **THEN** its turn still shows the username it had when it asked

#### Scenario: A payload cannot choose the label

- **WHEN** a client sends an account id or a username inside the ask payload
- **THEN** the turn is stored under the token's account and with the token's username

#### Scenario: Turns stored before the change

- **WHEN** a reader opens the conversations screen and a turn was stored before this capability
  existed
- **THEN** that turn is listed with an empty account column
