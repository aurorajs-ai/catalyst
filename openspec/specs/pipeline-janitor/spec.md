# pipeline-janitor Specification

## Purpose
TBD - created by archiving change add-gap-finder-system-health. Update Purpose after archive.
## Requirements

### Requirement: A native cron sweeps orphaned non-terminal study runs to FAILED

A backend-native scheduler SHALL run every 15 minutes (`@Cron('*/15 * * * *')`, UTC, named job, session advisory lock with an id distinct from every reserved lock, enabled unless `GAP_FINDER_STUDY_RUN_JANITOR_ENABLED` is `'false'`, placed at `@app/gap-finder/shared/services/` as a thin `@Cron` wrapper delegating to a testable service, registered provider-only in the generated module and reusing the app-wide `ScheduleModule` without `forRoot`) and sweep every non-terminal `study_run` (`status` in `QUEUED` or `RUNNING`, `deletedAt` null) whose `updatedAt` is older than `STALE_RUN_MINUTES` (30), transitioning each to `FAILED` through the generated `GapFinderUpdateStudyRunById` handler. The janitor performs only database writes (no source calls), so its cadence is independent of the FMP budget window.

#### Scenario: An orphaned RUNNING run is swept

- **WHEN** the janitor runs and a `study_run` has `status = RUNNING` and `updatedAt` 45 minutes ago
- **THEN** it is transitioned to `FAILED`

#### Scenario: An orphaned QUEUED run is swept

- **WHEN** a `study_run` has `status = QUEUED` and `updatedAt` older than `STALE_RUN_MINUTES` (the process crashed before advancing to RUNNING)
- **THEN** it is transitioned to `FAILED` (the same crash class as a stale RUNNING run)

#### Scenario: The cron reuses ScheduleModule without forRoot

- **WHEN** the gap-finder module wires the janitor scheduler
- **THEN** it registers the scheduler and service as providers only and does NOT re-add `ScheduleModule.forRoot()`

### Requirement: The janitor preserves BR-GAPFINDER-018 failure semantics

Each swept run SHALL be written with exactly the terminal-FAILED semantics of BR-GAPFINDER-018: `status = FAILED`, `error = 'timeout/crash janitor'`, `finishedAt = now`, `currentStep = null`, and `studyId` left `NULL` (an orphaned run never reached PERSISTENCE, so it never earned a `studyId`). The janitor MUST NOT invent progress, populate `studyId`, or touch any aggregate other than the swept `study_run` row.

#### Scenario: A swept run keeps studyId null

- **WHEN** the janitor sweeps a `RUNNING` run whose `studyId` was `NULL`
- **THEN** the resulting `FAILED` row has `studyId` still `NULL`, `finishedAt` set, `currentStep` null and `error = 'timeout/crash janitor'`

### Requirement: The sweep never touches fresh runs and is idempotent

The janitor SHALL compare `updatedAt` (refreshed by auditing on every step transition) against `STALE_RUN_MINUTES` so a run that is still legitimately progressing is never swept, and MUST only ever act on non-terminal states — a run already in `DONE` or `FAILED` is never re-processed. Each sweep is an independent write; one failed row MUST NOT roll back the others.

#### Scenario: A fresh in-progress run is left alone

- **WHEN** a `study_run` is `RUNNING` with `updatedAt` 2 minutes ago
- **THEN** the janitor does not touch it (within the staleness threshold)

#### Scenario: A terminal run is never re-processed

- **WHEN** a `study_run` is already `FAILED` or `DONE`
- **THEN** the janitor does not read it as a sweep candidate and never rewrites it
