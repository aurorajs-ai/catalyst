# queue-inspection Specification

## Purpose
TBD - created by syncing change add-queue-manager-bc. Update Purpose after archive.

## Requirements

### Requirement: Enumerate queues with per-status counts

The read API SHALL return every registered queue with its per-status job counts (active, waiting, waiting-children, prioritized, completed, failed, delayed, paused) and its paused flag.

#### Scenario: Queue list reflects live Redis state

- **WHEN** a client requests the queue list
- **THEN** each queue is returned with its current counts per status and whether it is paused

### Requirement: Paginate jobs by status

The read API SHALL return a queue's jobs filtered by a job status, paginated by page and page size, reading live from Redis.

#### Scenario: Jobs are paginated within a status

- **WHEN** a client requests jobs for a queue with `status=failed`, `page=1`, `pageSize=20`
- **THEN** at most 20 failed jobs of that queue are returned for the requested page

### Requirement: Job detail with logs

The read API SHALL return a single job's data, options, progress, attempts, timestamps, state and return value, plus its log lines.

#### Scenario: A job's full detail is retrievable

- **WHEN** a client requests a job by queue name and job id
- **THEN** the job's data, options, progress, attempts made, timestamps, state and logs are returned

### Requirement: Redis stats and queue metrics

The read API SHALL expose Redis server stats (memory used/total, peak memory, fragmentation ratio, connected and blocked clients, version, mode, OS, uptime) and per-queue completed/failed metrics.

#### Scenario: Redis stats are available for the KPI header

- **WHEN** a client requests Redis stats
- **THEN** memory usage, peak, fragmentation, client counts, version and uptime are returned

### Requirement: The read API exposes Aurora-owned types

The read API SHALL expose Aurora-owned DTOs mapped from bull-board's typings inside the infrastructure adapter, and MUST NOT leak bull-board view-model shapes into the public GraphQL contract.

#### Scenario: bull-board types stay inside infrastructure

- **WHEN** the adapter wraps `@bull-board/api/bullMQAdapter`
- **THEN** its results are mapped to the BC's own DTOs before crossing the domain boundary, with no `as unknown as` cast
