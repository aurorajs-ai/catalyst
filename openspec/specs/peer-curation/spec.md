# peer-curation Specification

## Purpose
TBD - created by archiving change add-gap-finder-ai-layer. Update Purpose after archive.

## Requirements

### Requirement: Peer curation can only discard or comment resolved candidates

The peer-curation pilot SHALL send the already-resolved peer candidates to the LLM and accept back `[{ ticker, keep, reason }]` (validated by a zod schema, `reason` non-empty), applying: `keep=false` sets the matching `peer_group.isActive=false`; any `reason` is stored in `peer_group.curationReason`. The curation MUST NEVER create new peers — a result whose `ticker` is not in the candidate set is ignored.

#### Scenario: Discard flips isActive and stores the reason

- **WHEN** the LLM returns `{ ticker: 'X', keep: false, reason: '...' }` for a candidate `X`
- **THEN** the peer_group row for `X` is updated to `isActive=false` with `curationReason` set to the reason

#### Scenario: Keep with comment stores the reason only

- **WHEN** the LLM returns `{ ticker: 'Y', keep: true, reason: '...' }` for a candidate `Y`
- **THEN** the peer_group row for `Y` keeps `isActive` unchanged and stores `curationReason`

#### Scenario: Invented ticker is ignored

- **WHEN** the LLM returns a `ticker` that is not among the resolved candidates
- **THEN** that result is ignored — no peer_group row is created or modified for it

### Requirement: curationReason column added to peer-group via schema

The `peer-group` aggregate SHALL gain a nullable `curationReason` field (varchar) declared in `cliter/gap-finder/peer-group.aurora.yaml` and regenerated via `catalyst generate`, so the LLM's reason is persisted with the peer it explains. The existing `source` enum MUST NOT be repurposed for the curation reason (it is provenance, not a curation outcome), and `isActive` continues to carry the keep/discard state.

#### Scenario: Reason persisted on the peer it explains

- **WHEN** curation comments or discards a candidate
- **THEN** the reason is written to that candidate's `peer_group.curationReason`, not to `ai_usage` or a log only

### Requirement: Curation runs as the PEERS step with real work behind it

The pipeline SHALL run peer curation in the `PEERS` step, between ingestion's peer resolution and the CALCULATION step: after `ingestTicker` persists the peer_group candidates, the run transitions to `currentStep: PEERS`, curates the active peers, then proceeds to CALCULATION. This makes PEERS a step with real work behind it (BR-GAPFINDER-018's own "hasta que sus capas existan" clause), while SENTIMENT and AI_ANALYSIS remain unwritten.

#### Scenario: PEERS is written now that it has a layer

- **WHEN** a study pipeline runs with the AI layer present
- **THEN** the run's `currentStep` passes through `PEERS` (real curation work) between INGESTION and CALCULATION, and never writes SENTIMENT or AI_ANALYSIS

### Requirement: LLM failure degrades, never fails the pipeline

An LLM failure during curation — `LlmDownError` / `LlmRateLimitedError` (after fallback), `BudgetExceededError`, or `LlmInvalidJsonError` — SHALL be caught inside the PEERS step and MUST degrade rather than fail: the peers are left uncurated (as ingestion resolved them, `curationReason` null), a structured warning is logged, and the pipeline continues to CALCULATION. The study proceeds with uncurated peers (degradation), it does not fail.

#### Scenario: Budget exceeded leaves peers uncurated and continues

- **WHEN** the curation call throws `BudgetExceededError`
- **THEN** the peer_group rows keep their ingestion state (no `curationReason` set), a warning is logged with the studyRunId, and the run advances to CALCULATION and can still reach DONE

#### Scenario: LLM down does not mark the run FAILED

- **WHEN** the curation call throws `LlmDownError` after fallback
- **THEN** the run is not transitioned to FAILED for that reason; it degrades and proceeds
