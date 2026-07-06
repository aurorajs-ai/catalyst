# Spec: gap-finder-decision-tracking

Decisión humana y post-mortem del BC `gap-finder` (núcleo G4 del PRD, FR-20..25). El juicio del analista se modela como datos de primera clase: toda decisión queda anclada al estudio que la motivó y todos los caminos siguen generando datos después de decidir.

## ADDED Requirements

### Requirement: Decision with three outcomes anchored to a study
The system SHALL provide a `GapFinderDecision` aggregate with mandatory studyId FK (point-in-time anchor), companyId FK, outcome enum (DISCARD, WAIT, ENTER), mandatory comment, discardCategory enum (DEBT, MOAT, VALUATION, COMPLEXITY, SECTOR, OTHER), waitKind enum (VALUATION, TIMING), interestPriceLow/High, ownThesis, killCriteria json, mandatory priceAtDecision, and benchmarkSector/benchmarkMarket fixed at decision time (ADR-012). Comment and priceAtDecision MUST be non-nullable in the schema (declared business rule: toda decisión exige comentario).

#### Scenario: Decision without comment rejected
- **WHEN** a decision is created without a comment
- **THEN** the generated validation rejects the mutation before persistence

#### Scenario: Decision anchored to its study
- **WHEN** a decision is created with outcome WAIT, waitKind VALUATION and an interest range
- **THEN** it persists linked to the study and company that motivated it, with the range available for future alerting (FR-22, later phase)

### Requirement: Watchlist items link decisions to vigilance
The system SHALL provide a `GapFinderWatchlistItem` aggregate with companyId FK, decisionId FK, status enum (WAITING, ALERTED, CONVERTED, ARCHIVED), nextEarnings date and notes (FR-22 data model; alerting logic is a later phase).

#### Scenario: Watchlist entry from a wait decision
- **WHEN** a watchlist-item is created referencing a WAIT decision
- **THEN** it persists with status WAITING and resolves its decision navigation

### Requirement: Positions opened by enter decisions with exit taxonomy
The system SHALL provide a `GapFinderPosition` aggregate with companyId FK, decisionId FK (the ENTER decision that opens it), status enum (OPEN, CLOSED), openedAt/closedAt, exitReason enum (THESIS_FULFILLED, KILL_CRITERION, STOP, BETTER_OPPORTUNITY, MISTAKE_ADMITTED, LIQUIDITY_NEED), exitKillCriterion, realized P/L fields and the four benchmark/alpha fields filled at close (FR-20.3, FR-25).

#### Scenario: Close a position
- **WHEN** a position is updated to CLOSED with exitReason and realized P/L
- **THEN** the exit taxonomy and alpha fields persist for post-mortem analysis

### Requirement: Position events are append-only
The system SHALL provide a `GapFinderPositionEvent` aggregate (positionId FK, kind enum ENTRY/ADD/TRIM/EXIT, eventDate, price, quantity) with an inverse navigation from position, and the generated API SHALL NOT expose bulk update or upsert operations (implements ADR-011; v1 operates single entry+exit but the model supports partials without migration; updateById remains until the CLI supports excluding it, design D6).

#### Scenario: Events visible from position detail
- **WHEN** ENTRY and EXIT events exist for a position
- **THEN** the position detail resolves its positionEvents navigation in chronological order

#### Scenario: No bulk update mutation generated
- **WHEN** the GraphQL schema for position-event is introspected after generation
- **THEN** no bulk update or upsert mutation exists for the aggregate

### Requirement: Decision reviews record shadow tracking per horizon
The system SHALL provide a `GapFinderDecisionReview` aggregate with decisionId FK, horizonMonths int (6, 12 or 24), asset/sector/market return percentages, alpha vs both benchmarks, rangeReached boolean (for waits) and computedAt, with a composite unique index on (decisionId, horizonMonths) and no bulk update/upsert operations (FR-24: shadow tracking for ALL decisions, including discards and closed positions; design D6).

#### Scenario: One review per decision and horizon
- **WHEN** a second review is created for the same decisionId and horizonMonths
- **THEN** the database rejects it by the composite unique index
