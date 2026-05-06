# documentation-conventions Specification

## Purpose
TBD - created by archiving change restructure-claude-md-conventions. Update Purpose after archive.
## Requirements
### Requirement: CLAUDE.md describes only present-state invariants

`CLAUDE.md` (project root, auto-loaded into Claude Code sessions) SHALL contain only durable, present-state content: architectural conventions, command references, project structure, non-obvious invariants, and pointers to other documentation. It MUST NOT contain transient migration prose tied to a specific SPEC number or change — entries shaped like "regenerated modules will see a diff", "the X region moved from A to B in SPEC-N", or "modules upgraded from pre-SPEC-N will trigger a `.origin` review" belong elsewhere.

A SPEC-N tag in a heading is a signal that the entry is changelog-flavored and likely belongs in an archive memo. The exception is when the SPEC-N reference is a load-bearing pointer (e.g. "see `openspec/changes/archive/<spec-N-name>/` for design rationale") — those pointers are allowed but the entry's own prose must read as present-state.

#### Scenario: A new convention is documented after a change ships

- **WHEN** a contributor finishes implementing and archiving an OpenSpec change that establishes a new convention (e.g. a new partial dispatch rule)
- **THEN** they MAY add a description of the new present-state convention to `CLAUDE.md` without referencing the SPEC-N change name
- **AND** they MUST NOT include time-bound prose like "modules regenerated after this SPEC will see X"

#### Scenario: A convention's underlying mechanism is reworked

- **WHEN** an existing CLAUDE.md entry is invalidated by a new change (e.g. an old dispatch rule no longer applies)
- **THEN** the contributor SHALL update the CLAUDE.md entry to reflect the new present state
- **AND** SHALL NOT leave the old prose as historical record — that record lives in the change's `archive-memo.md` and `design.md`

### Requirement: Migration notes live in the change's archive memo

When an OpenSpec change introduces a non-obvious migration step that contributors will encounter exactly once during regen, upgrade, or rollout, that note SHALL be authored in `openspec/changes/<change-name>/archive-memo.md` (or `openspec/changes/archive/<date>-<change-name>/archive-memo.md` once archived) — NOT in `CLAUDE.md`.

The archive memo is the canonical, time-bound location for:
- One-shot regeneration warnings ("regen will produce a diff in file X").
- Transition guides ("if you had a custom body in the old region, recover from git").
- Rollback hints specific to the change.
- Pointers to follow-up work that the change deferred.

Archive memos MAY be created at any point during the change's lifecycle (proposal, design, apply) but MUST be finalized before `/opsx:archive` is invoked.

#### Scenario: A change introduces a regen-triggering template edit

- **WHEN** a change modifies a template that will produce a diff against existing generated files
- **THEN** the change's `archive-memo.md` SHALL include a "Migration note" section describing what diff to expect and the recommended remediation
- **AND** that note SHALL NOT be duplicated into `CLAUDE.md`

#### Scenario: An archived change's migration note is later relevant again

- **WHEN** a contributor needs to revisit a historical migration's context
- **THEN** they SHALL look in `openspec/changes/archive/<date>-<change-name>/archive-memo.md`
- **AND** SHALL NOT expect to find that historical context in `CLAUDE.md`

### Requirement: Active deferrals are framed as present-state, with a tracking pointer

Codegen widgets, schema features, or behaviors that are currently disabled or stubbed pending a future change SHALL be documented in `CLAUDE.md` as present-state invariants ("widget X is currently disabled at codegen — schemas may declare it, but the form skips it") rather than as past-tense migrations ("widget X was deferred in SPEC-N").

The entry MAY include a tracking pointer to the active or future change that owns the rewrite ("Tracking: `openspec/changes/<change-name>/` or follow-up SPEC-N proposal pending").

#### Scenario: A widget is filtered out of codegen pending a rewrite

- **WHEN** a change converts a partial into a stub and filters its widget out of `form-body.eta::isRenderableField` until a future rewrite lands
- **THEN** the CLAUDE.md entry SHALL describe the present-state behavior ("the widget is currently disabled — schemas may declare it but the form skips it")
- **AND** MAY append a "Tracking" line pointing to the future change's directory or spec

#### Scenario: A deferral is resolved by a future change

- **WHEN** the future change (e.g. SPEC-19) ships and the previously-disabled widget becomes usable again
- **THEN** the CLAUDE.md entry SHALL be rewritten to describe the new present-state (e.g. "widget X is dispatched via partial Y using composable Z")
- **AND** the archived deferral change retains the historical "deferred" framing in its own archive memo

