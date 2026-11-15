# Spec Delta

## MODIFIED Requirements

### Requirement: Migration notes live in the change's archive memo

When an OpenSpec change introduces a non-obvious migration step that contributors will encounter exactly once during regen, upgrade, or rollout, that note SHALL be authored in `openspec/changes/<change-name>/archive-memo.md` (or `openspec/changes/archive/<date>-<change-name>/archive-memo.md` once archived) — NOT in `CLAUDE.md`.

The archive memo is the canonical, time-bound location for:
- One-shot regeneration warnings ("regen will produce a diff in file X").
- Transition guides ("if you had a custom body in the old region, recover from git").
- Rollback hints specific to the change.
- Pointers to follow-up work that the change deferred.

Archive memos MAY be created at any point during the change's lifecycle (proposal, design, apply) but MUST be finalized before the archive workflow (`/openspec-archive-change`) is invoked.

#### Scenario: A change introduces a regen-triggering template edit

- **WHEN** a change modifies a template that will produce a diff against existing generated files
- **THEN** the change's `archive-memo.md` SHALL include a "Migration note" section describing what diff to expect and the recommended remediation
- **AND** that note SHALL NOT be duplicated into `CLAUDE.md`

#### Scenario: An archived change's migration note is later relevant again

- **WHEN** a contributor needs to revisit a historical migration's context
- **THEN** they SHALL look in `openspec/changes/archive/<date>-<change-name>/archive-memo.md`
- **AND** SHALL NOT expect to find that historical context in `CLAUDE.md`
