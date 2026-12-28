# Delta: headless-harness-execution

## ADDED Requirements

### Requirement: Headless worker entry

The system SHALL enter the headless orchestrator's session with a prompt naming the task
("trabajemos <id>"), the same deterministic form a person uses in an interactive session.

#### Scenario: A worker enters by naming its task

- **WHEN** the dispatcher launches a worker for a queued task
- **THEN** its entry prompt is "trabajemos <id>", triggering the same Entrada-de-prompt gate an
  interactive session would use

### Requirement: Headless worker launch configuration

The system SHALL launch the headless orchestrator with `dontAsk` permission mode scoped to the
explicit allowlist of the worker settings, a `--max-turns` cap and a wall-clock timeout, plus a
`--max-budget-usd` cap when the configuration declares one.

#### Scenario: A launch carries every declared bound

- **WHEN** the dispatcher launches a headless orchestrator
- **THEN** the launch sets `dontAsk` with the allowlist, `--max-turns` and a timeout together, and
  `--max-budget-usd` only when the configuration declares it

#### Scenario: The allow list the loaded settings files bring is denied back out

- **WHEN** the dispatcher launches a headless orchestrator, which loads the user and
  project settings sources on purpose (it runs the full harness and needs their hooks and MCP setup)
  and never the local click-approval overlay
- **THEN** the launch emits a deny rule for every allow rule those loaded sources contribute and the
  worker's own allowlist does not grant, so that allowlist is the worker's whole allowance

#### Scenario: A loaded rule with no safe deny blocks the task before a slot is taken

- **WHEN** a loaded settings allow rule is broader than a rule the launch grants, or scopes a file
  tool the worker's allowlist does not cover — so denying it would revoke a granted rule and keeping
  it would widen the worker past what was reviewed
- **THEN** the dispatcher moves the task to `Blocked` naming both rules, before any worktree slot is
  taken

### Requirement: A dispatched Minor gets a review

The system SHALL require one blind judge in fresh context for any dispatched Minor task, with the task's
acceptance criteria as its checklist, even though the interactive tier table asks for no review of Minor work,
because nobody watches the run. The worker SHALL run it before it finishes. TDD is not part of the exception:
it applies in any tier when the task changes the behavior of hand-written code.

#### Scenario: A dispatched Minor task gets a review

- **WHEN** a worker finishes the implementation of a `tier:minor` task
- **THEN** it runs one blind judge over the diff and fixes the confirmed findings before it ticks the last
  criterion

#### Scenario: The close runs no reviewer of its own

- **WHEN** a dispatch of any tier reaches the close
- **THEN** the close goes from the mirror regeneration to the acceptance gate, with no review step

### Requirement: Model of the sub-agents of a worker

The system SHALL run a sub-agent that declares no model on the default sub-agent model of `dispatcher.json`,
Sonnet as shipped, and SHALL keep the model that an agent definition or an agent call declares. The built-in
`Explore` and `Plan` agents inherit the model of the worker when the call names none, so the instructions of
the worker SHALL ask for a model in those calls. Sub-agents launched inside a
worker SHALL share that worker's process server.

#### Scenario: An undeclared sub-agent runs on the default

- **WHEN** a worker on Opus calls an agent, and neither its definition nor the call declares a model
- **THEN** the sub-agent runs on Sonnet

#### Scenario: A declared model is kept

- **WHEN** the agent definition or the call declares a model, as the `catalyst-delegation` table does
- **THEN** the sub-agent runs on that model

## REMOVED Requirements

### Requirement: Executor startup contract

**Reason**: It described the local executor, which ended.

**Migration**: Every worker runs the full harness. See "Headless orchestrator launch configuration".

### Requirement: Executor conduct constraints

**Reason**: It described the local executor, which ended.

**Migration**: The addendum of the worker carries the rules that still apply: the wrapper, no `git`, and `needs-guidance` instead of a guess.

### Requirement: Security paths never dispatch to the local lane

**Reason**: There is no local lane.

**Migration**: A change on the security surface goes through `/security-review` inside the run.

### Requirement: Headless orchestrator entry

**Reason**: There is one kind of worker.

**Migration**: See "Headless worker entry", which keeps the rest of the text.

### Requirement: Headless orchestrator launch configuration

**Reason**: There is one kind of worker, and the budget cap is optional.

**Migration**: See "Headless worker launch configuration", which keeps the rest of the text.

### Requirement: Dispatched-Minor exception to the tier table

**Reason**: The reviewer of the local lane ended.

**Migration**: See "A dispatched Minor gets a review", which keeps the rest of the text.

### Requirement: Sub-agent model resolution inside a worker

**Reason**: The model no longer depends on a lane.

**Migration**: See "Model of the sub-agents of a worker", which keeps the rest of the text.
