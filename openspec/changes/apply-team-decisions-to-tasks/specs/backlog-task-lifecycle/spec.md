# Spec Delta

## ADDED Requirements

### Requirement: Accepted decisions are consulted before asking about a new task

Before it asks the person anything about a task it prepares, the system SHALL read the titles of all the
accepted project decisions, open the ones related to the task, apply them, and link them to the task. It SHALL
link only decisions that the accepted list shows, and SHALL NOT ask again what one of them settles.

#### Scenario: The decision uses other words than the request

- **WHEN** an accepted decision says that amounts are stored in the currency («divisa») of the document and a
  person asks for a task about the «moneda» of an export
- **THEN** the task links that decision and the person is not asked which currency to use

#### Scenario: A decision that is only proposed

- **WHEN** the only related decision has the status proposed
- **THEN** the task does not link it, and the doubt is asked to the person

#### Scenario: The request contradicts an accepted decision

- **WHEN** the person asks for something that an accepted decision rules out
- **THEN** the system names the decision and asks whether to replace it or to change the request

### Requirement: An answer that guides more tasks is proposed as a decision

When an answer guides more than its own task, the system SHALL propose to the person to record it as a project
decision, and SHALL mark it accepted only after that person says yes to that decision. The title of a decision
SHALL state the whole agreement in one sentence. A choice for a single task stays in the questions of that task.

#### Scenario: The person accepts

- **WHEN** the person says yes to the proposed decision
- **THEN** the decision is accepted and, when it comes from a question of a task, linked to that answer

#### Scenario: The person does not answer the proposal

- **WHEN** the person gives no yes
- **THEN** no decision becomes accepted

#### Scenario: A choice for one task

- **WHEN** the answer only settles which columns one export has
- **THEN** no decision is proposed

### Requirement: Linked decisions are read before designing

The system SHALL read every decision linked to a task before it designs or changes anything for that task, in a
session and in a dispatched run, and SHALL treat an accepted one as settled.

#### Scenario: Starting a task with a linked decision

- **WHEN** a session or a worker starts a task that links an accepted decision
- **THEN** it reads the content of that decision before it proposes a design

### Requirement: Each kind of record has one responsibility

The documentation SHALL state, in one place that the related documents link to, what a project decision, a
business rule and a harness rule are each responsible for, how to choose between them, and what to do when a
decision contradicts an active rule.

#### Scenario: A reader starts from either rule catalog or from the board skill

- **WHEN** a person or an AI opens the README of the business rules, the README of the harness rules, or the
  skill of the board, the business rules or the harness rules
- **THEN** it finds the comparison or a link to it

#### Scenario: One agreement gives a decision and a rule

- **WHEN** an agreement is later met by the code
- **THEN** the documentation says that the decision keeps the reason, the rule keeps the invariant and its cases,
  and the rule cites the decision instead of copying it
