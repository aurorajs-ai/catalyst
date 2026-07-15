# source-healthcheck Specification

## Purpose
TBD - created by archiving change add-gap-finder-system-health. Update Purpose after archive.
## Requirements

### Requirement: Each source adapter performs a real cheap healthcheck probe

Each source adapter SHALL implement `healthcheck()` as a real probe against its source instead of returning `UNKNOWN`: FMP calls `getProfile({ ticker: 'AAPL' })` (a single `/profile` request for a permanently liquid ticker) and FRED calls `getFxRate('EUR', 'USD', <today>)` (a single `DEXUSEU` observation). The probe MUST map its outcome by the typed source-error taxonomy: a well-formed response is `HEALTHY`; a `SourceRateLimitedError` or a `SourceNotFoundError` over the known-good probe subject is `DEGRADED` (the source responds but misbehaves); a `SourceDownError`, timeout, network error or any unexpected error is `DOWN`. The `healthcheck(): Promise<HealthStatus>` contract is unchanged (latency is measured externally by the executor).

#### Scenario: A healthy source probes HEALTHY

- **WHEN** the FMP adapter's `healthcheck()` runs and `/profile?symbol=AAPL` returns a well-formed profile
- **THEN** it resolves `HEALTHY`

#### Scenario: A rate-limited source probes DEGRADED

- **WHEN** an adapter's probe throws `SourceRateLimitedError`
- **THEN** `healthcheck()` resolves `DEGRADED` (the source responds but throttles), never `DOWN`

#### Scenario: A not-found over the known-good subject probes DEGRADED

- **WHEN** the probe throws `SourceNotFoundError` for AAPL / EUR-USD (a subject that always exists)
- **THEN** `healthcheck()` resolves `DEGRADED` (anomalous response), never collapses into `DOWN`

#### Scenario: A down source probes DOWN

- **WHEN** the probe throws `SourceDownError`, times out, or fails with an unexpected error
- **THEN** `healthcheck()` resolves `DOWN`

### Requirement: The executor measures latency and overlays a DEGRADED-by-latency rule

The healthcheck executor SHALL measure the wall-clock latency around each `adapter.healthcheck()` call and, when the adapter returned `HEALTHY` but the measured latency exceeds `DEGRADED_LATENCY_MS` (2000), downgrade the final status to `DEGRADED`. The measured latency in milliseconds MUST be persisted only when the final status is `HEALTHY` or `DEGRADED` (a real round-trip); for a `DOWN` result the persisted latency MUST be `null`. Latency ownership stays in the executor (a cross-source concern), status-by-error stays in the adapter.

#### Scenario: A slow but healthy source is degraded by latency

- **WHEN** an adapter returns `HEALTHY` but the executor measured 2500 ms
- **THEN** the executor records the source as `DEGRADED` with `lastLatencyMs = 2500`

#### Scenario: A down source records no latency

- **WHEN** the final status for a source is `DOWN`
- **THEN** the executor persists `lastLatencyMs = null` (no healthy round-trip to report)

### Requirement: The executor updates source_registry only for active sources with an adapter and never fabricates

The executor SHALL iterate only the `isActive = true`, non-deleted rows of `source_registry`, resolve the adapter by the row's `code`, probe it, and write `health`, `lastHealthcheck = now` and `lastLatencyMs` through the generated `GapFinderUpdateSourceRegistryById` handler (preserving `@ApplySchema` + auditing). A source whose `code` has no registered adapter (a future source) or whose `isActive` is false MUST be skipped with no write, leaving its `health` untouched; a source never successfully probed stays `UNKNOWN` with `lastHealthcheck`/`lastLatencyMs` `null` — it is never reported as green. One source's probe failure MUST NOT abort the run for the others.

#### Scenario: A source with no adapter is skipped honestly

- **WHEN** a `source_registry` row has `code = 'marketaux'` and no adapter is registered for it
- **THEN** the executor writes nothing for that row and its `health` remains `UNKNOWN` (never fabricated as HEALTHY)

#### Scenario: An inactive source is not probed

- **WHEN** a `source_registry` row has `isActive = false`
- **THEN** the executor does not probe it and does not consume source budget for it

#### Scenario: A never-checked source shows sin-dato, not green

- **WHEN** a source has never been successfully probed
- **THEN** its `health` is `UNKNOWN`, `lastHealthcheck` and `lastLatencyMs` are `null`, and it renders «— sin dato»

### Requirement: Healthchecks run both on a scheduled cron and on demand

The healthcheck executor SHALL be driven by a backend-native cron (`@Cron('*/15 * * * *')`, UTC, named job, session advisory lock with an id distinct from every reserved lock, enabled unless `GAP_FINDER_SOURCE_HEALTHCHECK_ENABLED` is `'false'`, placed at `@app/gap-finder/shared/services/` as a thin `@Cron` wrapper delegating to the testable service, registered provider-only in the generated module and reusing the app-wide `ScheduleModule` without `forRoot`) and additionally by an on-demand GraphQL mutation `gapFinderRefreshSourceHealth`. Both invoke the same service; the cron keeps health fresh and the mutation refreshes it immediately when an operator asks.

#### Scenario: The cron refreshes health on schedule

- **WHEN** the source-healthcheck cron fires and the env gate is not `'false'` and it acquires the advisory lock
- **THEN** the executor probes every active source and updates its `health`/`lastHealthcheck`/`lastLatencyMs`

#### Scenario: The on-demand mutation refreshes immediately

- **WHEN** an operator invokes `gapFinderRefreshSourceHealth`
- **THEN** the executor runs the same probe pass and the mutation returns the updated `sources[]`

#### Scenario: The cron reuses ScheduleModule without forRoot

- **WHEN** the gap-finder module wires the source-healthcheck scheduler
- **THEN** it registers the scheduler and service as providers only and does NOT re-add `ScheduleModule.forRoot()`
