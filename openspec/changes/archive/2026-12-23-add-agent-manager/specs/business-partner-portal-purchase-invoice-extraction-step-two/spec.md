# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: Step 2 is a portal port with an Anthropic adapter and an empty adapter`
- TO: `### Requirement: Step 2 is a portal port with an agent adapter and an empty adapter`

## MODIFIED Requirements

### Requirement: Step 2 is a portal port with an agent adapter and an empty adapter

The portal SHALL define its own step 2 port with two adapters. The agent adapter reads the requested
fields by running the invoice agents through the agent port of `tools`, and the active version
chooses the provider. The empty adapter answers no field, so every step 1 value stays as it is.
Exactly one adapter SHALL be bound, in the business-partner-portal composition point, by code and
without any environment switch. The bounded context SHALL NOT import a provider SDK.

#### Scenario: Empty adapter wired

- **WHEN** a project binds the empty adapter and an invoice runs step 2
- **THEN** no field is replaced, every requested field is traced with outcome `NOT_FOUND`, and the
  invoice reaches `EXTRACTED` with an empty `stepTwoDiscrepancies`

#### Scenario: Core barrels stay SDK-free

- **WHEN** the business-partner-portal barrels, the agent adapter included, are imported with every
  provider SDK made to throw on load
- **THEN** the import succeeds

### Requirement: Step 2 has a batch mode that defers the job without a failure

The agent adapter SHALL read the batch mode from key-value on every attempt; the model comes from
the active version of the agent. In batch mode it SHALL start a deferred run and return its
reference. The job SHALL then keep that reference, defer itself without recording a failure or
consuming an attempt as failed, and collect the result on a later pass. A pending poll SHALL collect
before it builds any context. A batch that ends without a usable result SHALL be a failure of that
attempt, and the job SHALL drop the reference first, so the next attempt submits again instead of
collecting the same ended batch. An agent without a version to run SHALL fail the job without
retries. A batch that waits longer than `businessPartnerPortal.processing.timeoutMinutes` is moved
to `ERROR` with `TIMEOUT` by the timeout sweep.

#### Scenario: Pending batch

- **WHEN** batch mode is on and the batch is still processing
- **THEN** the job is delayed, no failure is recorded, and the invoice stays in `EXTENDING`

#### Scenario: A pending poll builds no context

- **WHEN** a pass finds the batch still processing
- **THEN** the context (document, profile, definitions, current values) is not built

#### Scenario: Batch ended without a usable result

- **WHEN** a pass finds the batch `expired`, `canceled` or `errored`, or an answer the mapper
  rejects
- **THEN** the job data loses its reference, the attempt fails, and the next attempt submits a new
  request

#### Scenario: Batch ended

- **WHEN** a later pass finds the batch ended with a result
- **THEN** the result is reconciled as in direct mode and the invoice reaches `EXTRACTED`

#### Scenario: Missing model

- **WHEN** the agent has no active version
- **THEN** the job fails at once without retries and the invoice is in `IN_REVIEW` with
  `EXTENDING_FAILED`

#### Scenario: A reference from before the agent manager

- **WHEN** a pass collects a reference that no agent run holds
- **THEN** the job data loses its reference, the attempt fails, and the next attempt submits a new
  request

## REMOVED Requirements

### Requirement: The Anthropic API key is a secret read fail-closed

**Reason**: the provider now comes from the active agent version, so the portal cannot know at boot
which credential it needs. **Migration**: `tools-agent-execution` reads the credential from the
environment on each call and fails with an error that names the variable. `tools-agent-versions`
refuses to activate a version whose credential is missing. The credential stays in the
SOPS-encrypted environment and is never stored, logged or traced.

## ADDED Requirements

### Requirement: A missing provider credential fails step 2 visibly

When the credential of the provider of the active version is missing, the step 2 job SHALL fail
without retries and the invoice SHALL be in `IN_REVIEW` with `EXTENDING_FAILED`. The error SHALL
name the variable and SHALL NOT carry a value. The boot SHALL succeed.

#### Scenario: Missing credential

- **WHEN** the backend runs without the credential and an invoice enters `EXTENDING`
- **THEN** the invoice ends in `IN_REVIEW` with `EXTENDING_FAILED` and the trace names the variable
