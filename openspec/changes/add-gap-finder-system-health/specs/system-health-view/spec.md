# system-health-view — delta spec

## ADDED Requirements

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

### Requirement: An on-demand mutation triggers a healthcheck under a distinct permission

A GraphQL mutation `gapFinderRefreshSourceHealth` SHALL be exposed behind `@Auth('gapFinder.health.run')` — a permission distinct from the read `gapFinder.health.access` because triggering probes consumes external source budget (least privilege) — and it MUST invoke the same healthcheck executor as the cron and return the updated `sources[]`. Both permissions are seeded with `roleIds: []` in a manually-maintained region of the gap-finder seed.

#### Scenario: Refresh runs the probe pass

- **WHEN** a user with `gapFinder.health.run` invokes `gapFinderRefreshSourceHealth`
- **THEN** the executor probes the active sources and the mutation returns their updated health

#### Scenario: Read access does not grant refresh

- **WHEN** a user holds `gapFinder.health.access` but not `gapFinder.health.run`
- **THEN** they can read `gapFinderSystemHealth` but the `gapFinderRefreshSourceHealth` mutation is rejected

### Requirement: The V8 workbench view renders sources and crons honestly

A workbench view at `/gap-finder/workbench/health` SHALL render, behind the `gapFinder.health.access`-gated navigation entry, a sources table (name+type derived from `capabilities`, last check, mono latency, Éxito/Degradado/Caído badge with a colored dot) and a crons table (name, mono cron expression, last execution, result badge), using `WorkbenchPageShell` with its mandatory states, semantic tokens only (no hardcoded colors), `NullableValue` for sin-dato, `formatEsNumber`, and es/en i18n parity. A `DOWN` or never-checked source MUST show its latency as «—»; the excluded backups/disk cards MUST be represented by an honest note (infra-level, outside Catalyst) rather than a fabricated placeholder.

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
