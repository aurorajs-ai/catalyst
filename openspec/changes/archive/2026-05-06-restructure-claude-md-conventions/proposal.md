## Why

`CLAUDE.md` (project root) has accumulated entries shaped like changelog notes — "Migration note (SPEC-08): preservation region moved...", "Migration note (SPEC-18): modules with boolean properties regenerated after this SPEC will get a diff...", "grid-elements-manager deferred to SPEC-10", and now "grid-select-multiple-elements deferred to SPEC-19". These describe transient, time-bound facts (one-time regen diffs, in-flight deferrals tied to a SPEC number) that decay into noise once the migration is done. The file conflates two distinct concerns: durable architectural conventions (which belong here) and historical migration notes (which should live with the change that introduced them). The result: CLAUDE.md is harder to read for onboarding contributors and humans / AI assistants spend cognitive budget filtering out stale guidance.

## What Changes

- **Establish a new convention**: CLAUDE.md describes ONLY present-state invariants and conventions. Historical migration notes — "regenerated modules will get a diff", "the AURORA:FORM-FIELDS region moved from X to Y in SPEC-N" — live in the change's `archive-memo.md` (the pattern already adopted by `fix-codegen-template-emission-bugs`).
- **Audit and clean** existing CLAUDE.md content. For each entry tagged with a SPEC-N reference, decide: (a) keep as present-state convention, drop the SPEC-N tag; (b) move to the relevant archived change's `archive-memo.md`, removing from CLAUDE.md; (c) reformulate transient deferrals as present-state invariants (e.g., "grid-select-multiple-elements widget is currently disabled at codegen — the form skips it" instead of "deferred to SPEC-19").
- **Backfill `archive-memo.md`** for archived changes that have migration notes still living in CLAUDE.md but no archive memo of their own. Each affected archive directory under `openspec/changes/archive/` gets a memo if missing.
- **Add a meta-section to CLAUDE.md**: a short "Documentation conventions" block stating the new rule explicitly so future contributors know where migration notes belong.

## Capabilities

### New Capabilities

- `documentation-conventions`: A meta capability describing how project-level documentation (`CLAUDE.md`, archive memos, design docs) is partitioned by concern — present-state in `CLAUDE.md`, transient migration notes in archive memos, decision rationale in design docs.

### Modified Capabilities

<!-- None — this change adds a new meta capability and refactors documentation, but does not alter codegen or product capabilities. -->

## Impact

- **Files modified**: `CLAUDE.md` (substantial restructure — estimated ~30% reduction in size). Multiple `openspec/changes/archive/<date>-<change>/archive-memo.md` files created or extended.
- **Files NOT modified**: `src/` (no code changes); `openspec/specs/` (capability specs untouched); `bin/`, `package.json`, etc.
- **Out of scope**: the structure of `openspec/specs/` (already governed by OpenSpec); the convention for design.md content (already implicit via `openspec instructions design`); any auto-tooling to enforce the convention (manual discipline + this proposal as the governing doc).
