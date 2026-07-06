# Spec: gap-finder-study-lifecycle

Ciclo de vida del estudio del BC `gap-finder`. Fuente normativa: PRD §2.2 (FR-13..18), spec v2 §3 y `plantilla-informe-estudio.md` (contrato de `fullReport`).

## ADDED Requirements

### Requirement: Study run as observable pipeline execution
The system SHALL provide a `GapFinderStudyRun` aggregate with ticker, origin enum (MANUAL, IDEA, SPECIAL_SITUATION, REQUARTERLY), note, status enum (QUEUED, RUNNING, DONE, FAILED), currentStep enum (INGESTION, PEERS, CALCULATION, SENTIMENT, AI_ANALYSIS, PERSISTENCE), optional studyId FK filled on completion, error text, startedAt and finishedAt, so the UI can poll execution state (FR-14).

#### Scenario: Poll a running study
- **WHEN** an authenticated user queries a study-run by id while the pipeline is executing
- **THEN** the response exposes status and currentStep as generated enum fields

#### Scenario: CRUD protected by Catalyst auth (DoD Fase 1)
- **WHEN** a request without a valid token calls any study-run operation
- **THEN** the API rejects it with an authentication error

### Requirement: Study as immutable snapshot with structured report
The system SHALL provide a `GapFinderStudy` aggregate anchored to companyId with studyDate, price/marketCap/enterpriseValue, the multiples of spec §3 (peTtm, peFwd, evEbitda, evSales, pFcf, peg, fcfYield, netDebtEbitda, debtEquity, interestCoverage), peer medians, sector/market references, the three sentiment percentiles plus sentimentContext, compositeScore, verdict enum (HIGHLY_OVERVALUED, OVERVALUED, FAIRLY_VALUED, UNDERVALUED, HIGHLY_UNDERVALUED), fair value bear/base/bull, upsideBasePct, thesisSummary, sectorOutlook and fullReport json (input for the Catalyst report engine). Study evolution MUST be read by comparing snapshots, never by editing them (declared business rule; runtime enforcement arrives with the engine phase).

#### Scenario: Evolution query over snapshots
- **WHEN** several studies exist for the same company at different studyDate values
- **THEN** the generated paginate query filtered by companyId and ordered by studyDate returns the verdict/compositeScore/upsideBasePct series

### Requirement: Special situations register detected events
The system SHALL provide a `GapFinderSpecialSituation` aggregate with companyId, type enum (SPINOFF, DIVESTITURE, RESTRUCTURING, ACTIVIST_13D), detectedDate, eventDate, sourceUrl, summary and status (FR-11).

#### Scenario: Record a detected spin-off
- **WHEN** a special-situation of type SPINOFF is created for a company
- **THEN** it persists with its source URL and is listable filtered by type

### Requirement: Investment ideas feed the triage inbox
The system SHALL provide a `GapFinderInvestmentIdea` aggregate with ticker, source, investor, action enum (NEW_BUY, ADD, TRIM, EXIT), capturedAt, raw json and isStudied flag (FR-19), so captured ideas can be triaged and marked once studied.

#### Scenario: Mark idea as studied
- **WHEN** an idea's isStudied flag is updated to true after launching its study
- **THEN** the idea no longer appears when filtering the inbox by isStudied = false
