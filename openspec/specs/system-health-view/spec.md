# system-health-view Specification

## Purpose
TBD - created by archiving change add-gap-finder-system-health. Update Purpose after archive.
## Requirements

### Requirement: Every gap-finder cron writes a run stamp to key-value

Every gap-finder backend-native cron (surveillance, shadow-review, source-healthcheck, study-run janitor) SHALL write, when a run it executes finishes, a `gapFinder.cron.<job>.lastRunAt` (TIMESTAMP) and a `gapFinder.cron.<job>.lastResult` (STRING) through the `TOOLS_KEY_VALUE_CONFIG` port; the two pre-existing crons (surveillance, shadow-review) receive an additive edit to stamp too. These keys MUST be seeded at boot with `value: null` and a description through `TOOLS_KEY_VALUE_SEEDER` (excluding `value` from the conflict-update fields so a reboot never clobbers a written stamp), so a cron that has never executed reads back `null` and renders «— sin dato» rather than a fabricated tick. A failure to write a stamp MUST be logged and MUST NOT abort the cron.

#### Scenario: A finished cron run leaves a stamp

- **WHEN** the source-healthcheck cron completes a run with 2 healthy sources
- **THEN** `gapFinder.cron.sourceHealthcheck.lastRunAt` is set to the finish instant and `gapFinder.cron.sourceHealthcheck.lastResult` records the outcome summary

#### Scenario: An existing cron also stamps after the edit

- **WHEN** the surveillance cron (V5) completes a run
- **THEN** it writes `gapFinder.cron.surveillance.lastRunAt` / `lastResult`, without any change to its surveillance behavior

#### Scenario: A never-run cron reads sin-dato

- **WHEN** the study-run janitor has never executed since boot
- **THEN** `gapFinder.cron.studyRunJanitor.lastRunAt` reads back `null` and the view renders «— sin dato», not a fabricated value

### Requirement: A GraphQL query aggregates source and cron health server-side

A GraphQL query `gapFinderSystemHealth` SHALL be exposed behind `@Auth('gapFinder.health.access')` and return, aggregated server-side without any live source call, `sources[]` from the non-deleted `source_registry` rows (`code`, `health`, `isActive`, `lastHealthcheck`, `lastLatencyMs`, `capabilities`) and `crons[]` built by joining an in-code cron catalogue (`GAP_FINDER_CRON_CATALOG`: job name, `@Cron` expression, env gate, stamp-key prefix) with the key-value stamps (`name`, `cronExpression`, `enabled`, `lastRunAt`, `lastResult`, `lastStatus`). A cron with no stamp MUST appear in the list with `lastStatus` reflecting «unknown»/sin-dato — never omitted and never fabricated. `null`/sin-dato MUST NEVER be coerced to `0`.

#### Scenario: Sources and crons come back aggregated

- **WHEN** `gapFinderSystemHealth` is queried by a user holding `gapFinder.health.access`
- **THEN** it returns every source row and every catalogued cron with its stamp, sin-dato where a stamp or field is null

#### Scenario: The query is denied without the permission

- **WHEN** `gapFinderSystemHealth` is queried without `gapFinder.health.access`
- **THEN** the request is rejected (401/403) and no health data is returned

### Requirement: The query aggregates pipeline health server-side sharing the janitor threshold

The `gapFinderSystemHealth` query SHALL also return a `pipeline` block aggregated server-side from real data — never composed client-side from generated CRUD queries — containing: `stuckRuns[]`, the non-terminal `study_run` rows (`QUEUED`/`RUNNING`, not deleted) whose `updatedAt` is older than the SAME `STALE_RUN_MINUTES` constant exported by the janitor module (single source of truth: what the view flags as stuck is exactly what the janitor will sweep); `recentFailures`, the count of `FAILED` runs with `finishedAt` inside `RECENT_FAILURES_DAYS` (7) plus the most recent run's `error`; `quarantine`, the total of `ingestion_quarantine` rows with `isResolved = false` plus a breakdown grouped by `(ruleViolated, source)`; and `fxFreshness[]`, the most recent `fx_rate` row per distinct `(baseCurrency, quoteCurrency)` pair as `{ pair, rateDate, ingestedAt }`. An empty `fx_rate` table MUST yield an empty `fxFreshness` array (no fabricated pair or date), while a zero quarantine count is a real `0` (an existing, empty tray is data, not sin-dato).

#### Scenario: A stale run is reported with the janitor threshold

- **WHEN** a `study_run` is `RUNNING` with `updatedAt` older than `STALE_RUN_MINUTES` and another is `RUNNING` with `updatedAt` 2 minutes ago
- **THEN** `pipeline.stuckRuns` contains only the stale one, using the same constant the janitor sweeps with

#### Scenario: Unresolved quarantine is grouped

- **WHEN** `ingestion_quarantine` holds three unresolved rows — two for `(rule A, fmp)` and one for `(rule B, fred)` — and one resolved row
- **THEN** `pipeline.quarantine` reports total 3 with groups `(rule A, fmp): 2` and `(rule B, fred): 1`

#### Scenario: FX freshness is per pair and never fabricated

- **WHEN** `fx_rate` holds several rows for EUR/USD and none for any other pair
- **THEN** `pipeline.fxFreshness` contains exactly one entry — EUR/USD with the `rateDate` and `ingestedAt` of its most recent row — and an empty table would yield an empty array

### Requirement: The pipeline row is honest about what the run counts can and cannot see

The pipeline block SHALL reflect BR-GAPFINDER-016/017/018 semantics: gate failures (recent-study dedupe, unknown ticker 422, source down 503 at launch) create NO `study_run` and therefore MUST NOT be expected in `stuckRuns` or `recentFailures` — the view MUST state this scope limit in visible copy; a stuck run's `currentStep` is the last REAL step written by the orchestrator (never fabricated progress); and the view only ANTICIPATES the janitor («colgado — el janitor lo pasará a FAILED») — it never transitions a run itself.

#### Scenario: A gate failure never appears in the counts

- **WHEN** a launch was rejected by the live ticker validation (422, no run created per BR-GAPFINDER-017)
- **THEN** nothing about it appears in `pipeline.stuckRuns` or `pipeline.recentFailures`, and the card's copy states that gate failures are not visible here

#### Scenario: The view anticipates but never acts

- **WHEN** the health view renders a stuck run
- **THEN** it labels it «colgado — el janitor lo pasará a FAILED» and offers no action that would transition the run

### Requirement: An on-demand mutation triggers a healthcheck under a distinct permission

A GraphQL mutation `gapFinderRefreshSourceHealth` SHALL be exposed behind `@Auth('gapFinder.health.run')` — a permission distinct from the read `gapFinder.health.access` because triggering probes consumes external source budget (least privilege) — and it MUST invoke the same healthcheck executor as the cron and return the updated `sources[]`. Both permissions are seeded with `roleIds: []` in a manually-maintained region of the gap-finder seed.

#### Scenario: Refresh runs the probe pass

- **WHEN** a user with `gapFinder.health.run` invokes `gapFinderRefreshSourceHealth`
- **THEN** the executor probes the active sources and the mutation returns their updated health

#### Scenario: Read access does not grant refresh

- **WHEN** a user holds `gapFinder.health.access` but not `gapFinder.health.run`
- **THEN** they can read `gapFinderSystemHealth` but the `gapFinderRefreshSourceHealth` mutation is rejected

### Requirement: The V8 workbench view renders sources and crons honestly

A workbench view at `/gap-finder/workbench/health` SHALL render, behind the `gapFinder.health.access`-gated navigation entry, a sources table (name+type derived from `capabilities`, last check, mono latency, Éxito/Degradado/Caído badge with a colored dot), a crons table (name, mono cron expression, last execution, result badge), and — below the mockup grid — a pipeline-health row with three read-only cards (stuck/failed runs, unresolved ingestion quarantine, FX freshness per pair) fed by the same query's `pipeline` block, using `WorkbenchPageShell` with its mandatory states, semantic tokens only (no hardcoded colors), `NullableValue` for sin-dato, `formatEsNumber`, and es/en i18n parity. A `DOWN` or never-checked source MUST show its latency as «—»; the excluded backups/disk cards MUST be represented by an honest note (infra-level, outside Catalyst) rather than a fabricated placeholder.

#### Scenario: A down source shows sin-dato latency

- **WHEN** a source's `health` is `DOWN` (or it was never checked)
- **THEN** the row shows the Caído (or «— sin dato») badge and its latency cell renders «—», never `0`

#### Scenario: Backups and disk are honestly absent

- **WHEN** the V8 view renders
- **THEN** it shows the sources and crons tables and an honest note that backups/disk are managed at the infrastructure level (outside Catalyst), not a fabricated card

### Requirement: The dormant healthUrl input is wired on every workbench page

The `WorkbenchPageShell.healthUrl` input, currently `null` everywhere, SHALL be set to `/gap-finder/workbench/health` on every workbench page that uses the shell, so each view's error state offers a jump to the system-health view. This is an additive change per page that MUST NOT alter any page's data behavior.

#### Scenario: A view's error state links to health

- **WHEN** any workbench page (e.g. decisions, postmortem) renders its error state
- **THEN** the shell shows a link to `/gap-finder/workbench/health`
