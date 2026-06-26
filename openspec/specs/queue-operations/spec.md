# queue-operations Specification

## Purpose
TBD - created by syncing change add-queue-manager-bc. Update Purpose after archive.

## Requirements

### Requirement: Flow operations require the operate permission

Retry, promote, pause and resume operations SHALL require the `queue-manager.operate` permission, and retry MUST only apply to jobs in a retryable state (failed or completed).

#### Scenario: An operator retries a failed job

- **WHEN** a user with `queue-manager.operate` retries a failed job
- **THEN** the job is re-enqueued by BullMQ

#### Scenario: Retry is rejected for a non-retryable state

- **WHEN** a retry targets a job that is neither failed nor completed
- **THEN** the operation is rejected without mutating the job

### Requirement: Destructive operations require the destroy permission

Clean, empty and obliterate operations SHALL require the `queue-manager.destroy` permission, MUST be confirmed in the UI before execution, and obliterate MUST require the queue to be paused first.

#### Scenario: Obliterate is blocked on a running queue

- **WHEN** a user with `queue-manager.destroy` obliterates a queue that is not paused
- **THEN** the operation is rejected and the queue is left intact

#### Scenario: A user without destroy cannot empty a queue

- **WHEN** a user lacking `queue-manager.destroy` attempts to empty a queue
- **THEN** the operation is denied

### Requirement: Authoring operations require the author permission

Adding a job, duplicating a job and updating a job's data SHALL require the `queue-manager.author` permission, since they create or mutate job payloads.

#### Scenario: A user duplicates a job with edited data

- **WHEN** a user with `queue-manager.author` submits a duplicate with edited name, data and options
- **THEN** a new job is enqueued with the submitted payload

#### Scenario: A user without author cannot edit job data

- **WHEN** a user lacking `queue-manager.author` attempts to update a job's data
- **THEN** the operation is denied

### Requirement: Every mutation is permission-gated

Every queue mutation SHALL be protected by `@Auth` with the permission tier matching its blast radius (operate / author / destroy), and unauthorized requests MUST be denied before any side effect.

#### Scenario: Read access does not grant mutation

- **WHEN** a user holds only `queue-manager.read`
- **THEN** all retry, promote, pause, resume, clean, empty, obliterate, add, duplicate and update-data mutations are denied
