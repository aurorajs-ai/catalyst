## ADDED Requirements

### Requirement: A task with an unanswered question is not launched

The system SHALL move a selected `Queued` task with a question that has no answer to `Blocked`, before it
takes a slot, with a comment that names each pending question and how to answer. This guard SHALL run after
the guards that refuse a declaration and before the ones that make a task wait. Answering a question SHALL
NOT queue the task: a person moves it to `Queued`.

#### Scenario: An open question blocks the task in the queue

- **WHEN** the selected task has two questions and only the first has an answer
- **THEN** the reconciler moves it to `Blocked` naming the second question by its number and first
  line, and no worker starts

#### Scenario: An answered task is launched

- **WHEN** every question of the selected task has at least one answer
- **THEN** this guard admits the task

#### Scenario: An open question outranks an unfinished dependency

- **WHEN** the selected task has an unanswered question and a dependency that is not `Done`
- **THEN** the reconciler moves it to `Blocked` for its question instead of leaving it `Queued`

### Requirement: The block notice names the open questions

The close of an attempt SHALL state in the `Blocked` comment it writes, and in its notification, which
questions of the task are unanswered. When an attempt ends in `needs-guidance` and the task has no
unanswered question, both SHALL say that the worker recorded none. When the board cannot be read, neither
SHALL claim anything about questions.

#### Scenario: The worker asked before it stopped

- **WHEN** an attempt ends in `needs-guidance` and the task has the unanswered questions 2 and 3
- **THEN** the comment and the notification name Q2 and Q3, and the comment says to answer them before the
  task returns to `Queued`

#### Scenario: The worker stopped without a question

- **WHEN** an attempt ends in `needs-guidance` and the task has no unanswered question
- **THEN** the comment and the notification say that the worker recorded no question

### Requirement: The last result event decides the outcome of an attempt

The system SHALL read the outcome and the report of an attempt from the LAST `result` event of its stream.
A session emits one `result` event each time it ends a turn, also when it only waits for a sub-agent.

#### Scenario: A report after an interim turn

- **WHEN** a stream carries a `result` event that says the session waits for a sub-agent, and a later one
  with the report
- **THEN** the `Blocked` comment carries the report

#### Scenario: A session that ends on a usage limit

- **WHEN** a stream carries a successful `result` event and its last one is an error
- **THEN** the attempt is a failure, not a completion

## MODIFIED Requirements

### Requirement: A worker writes to the board only through the dispatcher's wrapper

The system SHALL grant a dispatched worker exactly two board commands — a read of its own task, and
a dispatcher-owned wrapper bound to that same task id — and SHALL deny it every direct write, both
to the `backlog` CLI and to the backlog files in its slot.

The wrapper exists because a permission rule matches a prefix and cannot narrow what follows it, so
a per-flag grant still admitted a trailing status change. The wrapper validates the whole argument
list before anything reaches the CLI: the task id must be the dispatched one, and only the write
flags a worker legitimately needs are accepted, each at most once. Anything else is refused with a
distinct exit code and writes nothing.

The wrapper SHALL also record a question on the worker's own task, one per invocation and alone in the
command line. It reads the text from a file inside the slot, because the permission matcher denies command
lines that carry ordinary question text, stores it whole, and removes the file once the board has it, so it
does not reach the task's branch. It SHALL offer no way to answer a question.

#### Scenario: A worker attempt to change its own status is refused

- **WHEN** a dispatched worker invokes the wrapper with an allowed flag followed by a status flag
- **THEN** the wrapper writes nothing and exits with its refusal code, naming the flag it refused

#### Scenario: A worker cannot reach the board files in its slot

- **WHEN** a dispatched worker edits a file under `.backlog/` in its own slot
- **THEN** the lane's permissions deny the write, and the close's scope check reports any such
  change as a scope violation on either lane

#### Scenario: A long question is recorded whole

- **WHEN** a dispatched worker passes the wrapper a file with a question of several paragraphs, longer than
  a `Blocked` comment admits
- **THEN** the task carries that question with its whole text, and the file is gone from the slot

#### Scenario: A question that was not recorded keeps its file

- **WHEN** the board CLI fails while it records the question
- **THEN** the wrapper exits with an error and the file stays in the slot

### Requirement: Retry reuses the same branch and prior context

The system SHALL retry a `Blocked` task that a person re-queues on the same `task/<id>` branch,
in a fresh worker context that receives the prior `Blocked` comment and reviewer findings in its
prompt. The prompt of EVERY attempt, the first one and the automated close of a parent included, SHALL
carry each question of the task that has an answer, whole, with all its answers.

#### Scenario: A re-queued task keeps its code

- **WHEN** a person moves a `Blocked` task back to `Queued` without deleting its remote branch
- **THEN** the next dispatch checks out the existing `task/<id>` branch and includes the prior
  Blocked comment and reviewer findings in the new worker's prompt

#### Scenario: The task was queued once without an answer

- **WHEN** an attempt fails, the task returns to `Queued` with an open question, and a person then answers it
- **THEN** the prompt of the retry carries the comment of the failed attempt, not the notice of the guard

#### Scenario: A retry receives the answers

- **WHEN** a person answers the two questions of a `Blocked` task and re-queues it
- **THEN** the prompt of the next worker carries both questions, each with its answer

#### Scenario: A question answered before the first attempt

- **WHEN** a task is launched for the first time with an answered question
- **THEN** the prompt carries that question and its answer
