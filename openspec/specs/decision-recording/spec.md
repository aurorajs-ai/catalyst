# decision-recording Specification

## Purpose
TBD - created by archiving change add-gap-finder-decisions-watchlist. Update Purpose after archive.
## Requirements

### Requirement: Single mutation records a decision, dispatching by outcome

The backend SHALL expose one GraphQL mutation `gapFinderRecordDecision` whose composite handler dispatches by the `outcome` discriminator (DISCARD | WAIT | ENTER) to outcome-specific sub-handlers, per the protocol-flow pattern (HR-FLOWS-001): the resolver parses and delegates, and MUST NOT replicate the dispatch. DISCARD writes the `decision` only; WAIT writes `decision` + `watchlist-item`; ENTER writes `decision` + `position` + `position-event` of kind ENTRY.

#### Scenario: ENTER creates three aggregates

- **WHEN** `gapFinderRecordDecision` is called with outcome ENTER, a valid studyId, comment, entry price > 0 and quantity > 0
- **THEN** one `decision` (outcome ENTER), one `position` (status OPEN, openedAt set) and one `position-event` (kind ENTRY, with the given price and quantity) are persisted, all referencing each other

#### Scenario: WAIT creates decision plus watchlist item

- **WHEN** `gapFinderRecordDecision` is called with outcome WAIT and waitKind VALUATION with a valid interest range (low < high)
- **THEN** one `decision` (with interestPriceLow/High) and one `watchlist-item` (status WAITING, linked to the decision and company) are persisted

#### Scenario: Unknown outcome is rejected

- **WHEN** the composite receives an input whose outcome is not DISCARD, WAIT or ENTER
- **THEN** it throws a typed error and nothing is persisted

### Requirement: Outcome writes are atomic

Multi-aggregate writes for one recorded decision MUST be atomic: the composite opens a single Drizzle transaction and threads it to the generated create handlers via `handlerMeta.repositoryOptions.transaction`, so a failure in any dependent write rolls back the whole outcome. No partially recorded decision (decision without its position, position without its ENTRY event) may ever be observable.

#### Scenario: Dependent write failure rolls back the decision

- **WHEN** recording an ENTER decision and the `position-event` insert fails
- **THEN** the transaction rolls back and neither the decision nor the position remains persisted

### Requirement: Decision creation enforces BR-GAPFINDER-001 with server-resolved price

Decision persistence SHALL keep flowing through the generated create handler whose `@ApplySchema` enforces `comment`, `priceAtDecision` and `studyId` as mandatory (BR-GAPFINDER-001, blocking — cited, not duplicated here). `priceAtDecision` MUST be resolved server-side by the composite from the live source (`ProfileProvider.getProfile().price`) at record time; if the source is down or returns no price, the mutation fails honestly (503-mapped error) and nothing is persisted — the price is never fabricated or taken from the (possibly stale) report.

#### Scenario: Missing comment is rejected

- **WHEN** `gapFinderRecordDecision` is called with an empty or absent comment
- **THEN** the mutation is rejected and no aggregate is persisted

#### Scenario: Live source down blocks recording

- **WHEN** the profile provider throws a source-down error while resolving `priceAtDecision`
- **THEN** the mutation fails with an honest unavailable error and no aggregate is persisted

### Requirement: Recording a decision settles active watch state for the company

Within the same transaction, an ENTER decision SHALL transition any WAITING or ALERTED `watchlist-item` of the same company to CONVERTED, and a DISCARD decision SHALL transition it to ARCHIVED. CONVERTED and ARCHIVED are terminal states.

#### Scenario: ENTER converts the active watch

- **WHEN** an ENTER decision is recorded for a company that has a watchlist item in status ALERTED
- **THEN** that watchlist item ends in status CONVERTED in the same transaction

### Requirement: Closing a position is an append-only exit with computed realized P/L

The backend SHALL expose a GraphQL mutation `gapFinderClosePosition` that, in one transaction: validates the position is OPEN and has an ENTRY event, appends a `position-event` of kind EXIT (never updating or deleting existing events — BR-GAPFINDER-002), and updates the position to status CLOSED with `closedAt`, the given `exitReason` (all SIX schema values are valid: THESIS_FULFILLED, KILL_CRITERION, STOP, BETTER_OPPORTUNITY, MISTAKE_ADMITTED, LIQUIDITY_NEED), `exitKillCriterion` only when exitReason is KILL_CRITERION, and `realizedPnl`/`realizedPnlPct` computed from entry to exit and rounded to the schema scale (2 and 4 decimals) before persisting. Benchmark and alpha fields MUST remain NULL in this change.

#### Scenario: Close computes realized P/L

- **WHEN** a position entered at 40.00 × 100 is closed at 50.00 with exitReason THESIS_FULFILLED
- **THEN** an EXIT event is appended and the position ends CLOSED with realizedPnl 1000.00 and realizedPnlPct 25.0000, with alpha and benchmark return fields NULL

#### Scenario: Closing a non-open position is rejected

- **WHEN** `gapFinderClosePosition` targets a position already CLOSED
- **THEN** the mutation is rejected and no event is appended

### Requirement: Judgment mutations are permission-protected

Both mutations SHALL be protected with `@Auth('gapFinder.judgment.create')` at the resolver, and the new permissions (`gapFinder.judgment.create`, `gapFinder.judgment.access`) MUST be seeded with empty role assignments (role wiring is manual via the IAM panel, per project convention).

#### Scenario: Missing permission is rejected

- **WHEN** an authenticated account without `gapFinder.judgment.create` calls `gapFinderRecordDecision`
- **THEN** the request is rejected with an authorization error and nothing is persisted
