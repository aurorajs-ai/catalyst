# Spec: study-pipeline

El orquestador backend-native del estudio: gate de arranque, `study_run` observable, ejecución fire-and-forget del encadenado, y las operaciones GraphQL protegidas (design D1-D7, D9-D10).

# study-pipeline Specification

## Purpose
TBD - created by archiving change add-gap-finder-study-pipeline. Update Purpose after archive.
## Requirements

### Requirement: Launch operation protected by Catalyst auth
The system SHALL expose a GraphQL mutation `gapFinderLaunchStudy(payload)` — where payload carries `{ticker, origin, note?, force?, peerOverrides?, idempotencyKey?}` — as a thin resolver dispatching to a single composite handler `LaunchStudyHandler` (complies HR-FLOWS-001, registered by barrel-and-spread in the generated `gap-finder.module.ts`), protected by `@Auth('gapFinder.pipeline.create')`, with input validated inside the handler (established `assertValidInput` pattern). The mutation SHALL return immediately with `{runId, status, existingRecentStudy}` without awaiting the pipeline.

#### Scenario: Unauthenticated rejected
- **WHEN** the mutation is called without a token
- **THEN** the request is rejected with an authentication error and no `study_run` is created

#### Scenario: Missing permission rejected
- **WHEN** an authenticated caller without `gapFinder.pipeline.create` calls the mutation
- **THEN** the request is rejected with an authorization error and no `study_run` is created

#### Scenario: Malformed payload yields 400
- **WHEN** the payload has an empty ticker or an origin outside the enum
- **THEN** the handler rejects with a 400-class error and no `study_run` is created

### Requirement: Live ticker validation gates run creation
The handler SHALL validate the ticker against the external source in live via `ProfileProvider.getProfile` (NOT a local `company` table check — implements the ticker-existence gate business rule): a ticker the source does not recognize SHALL yield a 422 with a translated message and NO `study_run` is created; a source that is down or rate-limited SHALL surface as a 503-class error, also without creating a run.

#### Scenario: Unknown ticker yields 422 without a run
- **WHEN** launch is requested for a ticker the source returns 404 for
- **THEN** the response is a 422 error and the `study_run` count is unchanged

#### Scenario: Known ticker proceeds past validation
- **WHEN** launch is requested for a ticker the source resolves to a profile
- **THEN** validation passes and the flow proceeds to the dedupe gate

### Requirement: Recent-study dedupe gate blocks accidental re-spend
The handler SHALL implement the FR-15 dedupe gate: if the ticker's most recent `study` has a `studyDate` less than 30 calendar days old AND `force` is false, the handler SHALL respond with `existingRecentStudy {studyId, studyDate, verdict}` and a non-queued status, WITHOUT creating a `study_run` (no ingestion, no compute). When `force` is true, or when there is no company/prior study, or when the last study is 30 days old or older, the flow SHALL proceed and create a run. The "no earnings in between" condition of the normative contract is NOT evaluated in v1 (no earnings-calendar source exists) — the gate keys on the 30-day window only.

#### Scenario: Recent study without force is not re-run
- **WHEN** launch is requested for a ticker whose latest study is 12 days old and force is false
- **THEN** the response carries `existingRecentStudy` with that study's id/date/verdict and no new `study_run` is created

#### Scenario: Force overrides the dedupe gate
- **WHEN** launch is requested for a ticker with a 12-day-old study and force is true
- **THEN** a new `study_run` is created and the pipeline proceeds

#### Scenario: No prior study proceeds
- **WHEN** launch is requested for a ticker with no company row or no prior study
- **THEN** the dedupe gate does not fire and a `study_run` is created

#### Scenario: Exactly-30-days boundary proceeds
- **WHEN** the latest study is exactly 30 days old and force is false
- **THEN** the gate does NOT block and a `study_run` is created

### Requirement: Study run is created and executed fire-and-forget
On proceeding, the handler SHALL create a `study_run` with `status='QUEUED'`, the given `origin`, `note`, `ticker`, and `startedAt`, then schedule the pipeline in the background of the same process (not awaited — ADR-007: `study_run` + polling, no queues) and return `{runId, status:'QUEUED', existingRecentStudy}` before the pipeline completes. The background pipeline SHALL transition the run through real steps only — `RUNNING/INGESTION` (via `IngestionService.ingestTicker`) → `CALCULATION` (via `ComputeStudyHandler.main`, which persists the study) → `PERSISTENCE` → `DONE` with `studyId` and `finishedAt` — and SHALL NOT write the `PEERS`, `SENTIMENT`, or `AI_ANALYSIS` steps, which have no separable/backed work in v1 (honest progress, no fabrication).

#### Scenario: Response returns before the pipeline finishes
- **WHEN** an authorized launch proceeds
- **THEN** the mutation returns `{runId, status:'QUEUED'}` immediately while the run is still QUEUED/RUNNING

#### Scenario: Successful run reaches DONE with a study
- **WHEN** the background pipeline completes for an ingestable ticker
- **THEN** the `study_run` ends at `status='DONE'` with `studyId` populated and `finishedAt` set, and a new `study` row exists (created by the engine — implements BR-GAPFINDER-004, never an update)

#### Scenario: Current step reflects only real operations
- **WHEN** the run is observed mid-flight
- **THEN** `currentStep` is one of INGESTION/CALCULATION/PERSISTENCE and never SENTIMENT/AI_ANALYSIS/PEERS

### Requirement: Failure leaves an honest terminal state
When any pipeline step throws, the background execution SHALL update the `study_run` to `status='FAILED'` with `error` (name + message), `currentStep=null`, and `finishedAt` set, and SHALL NOT re-throw. Already-ingested data is NOT deleted (ingestion is idempotent by upsert; vintages are append) so a retried run reuses the cache.

#### Scenario: A failing step marks the run FAILED
- **WHEN** ingestion or compute throws during the background pipeline
- **THEN** the run ends at `status='FAILED'` with a populated `error` and `finishedAt`, and does not remain `RUNNING`

### Requirement: Ticker validation and peers preview are separate read operations
The system SHALL expose `query gapFinderValidateTicker(ticker)` → `{valid, name?, exchange?, currency?}` (via `ProfileProvider.getProfile`) and `query gapFinderPeersPreview(ticker)` → `{peers: [{ticker}]}` (via `PeersProvider.getPeers`, source `stock-peers`), both thin resolvers over the composite handler and protected by `@Auth('gapFinder.pipeline.access')`. Peers preview returns the source-proposed starting set (tickers only) that the form edits into `peerOverrides` at launch time.

#### Scenario: Validate returns profile essentials for a known ticker
- **WHEN** an authorized caller validates a recognized ticker
- **THEN** the result is `{valid:true, name, exchange, currency}`

#### Scenario: Validate returns invalid for an unknown ticker
- **WHEN** an authorized caller validates a ticker the source does not recognize
- **THEN** the result is `{valid:false}` (no run created; this is a read)

#### Scenario: Peers preview returns the source peer set
- **WHEN** an authorized caller previews peers for a known ticker
- **THEN** the result lists the source-proposed peer tickers

### Requirement: idempotencyKey is accepted but not enforced in v1
The launch payload SHALL accept an optional `idempotencyKey` for forward-compatibility with the n8n contract (Fase 5), but v1 SHALL NOT persist or enforce it (the `study_run` schema has no such column); accidental same-ticker double-submits are absorbed by the recent-study dedupe gate.

#### Scenario: idempotencyKey does not change v1 behavior
- **WHEN** two launches are sent with the same idempotencyKey for a ticker with no recent study and force false
- **THEN** each proceeds by the dedupe gate alone (the key itself is not a guard in v1)
