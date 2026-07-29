# Archive Memo — restructure-claude-md-conventions

**Archived:** 2026-05-06
**Schema:** spec-driven

## Summary

`CLAUDE.md` had accumulated changelog-flavored prose (Migration notes tagged with SPEC-N, "deferred to SPEC-N" sentences, byte-identity claims tied to specific baselines). This change established a new convention — `CLAUDE.md` describes only present-state invariants — and audited / cleaned the existing content. Three retroactive archive memos were created to host the migration prose moved out of `CLAUDE.md`. The rule is encoded in a new capability spec `documentation-conventions`.

## Bucket categorization (final)

| CLAUDE.md line | Content (abbrev.) | Bucket | Action |
|---|---|---|---|
| 246 | Migration note pre-SPEC-08 region migration | B | Moved to `archive/2026-04-25-spec-08-form-extraction-detail-mode/archive-memo.md` |
| 248 | Routes — SPEC-08 does NOT modify... | A | Stripped "SPEC-08" framing; kept present-state prose |
| 250 | Relational dispatch (SPEC-09 + SPEC-16) | A | Stripped tag |
| 261 | Table row "DEFERRED SPEC-19" | C | Reformulated row to "(disabled)" + linked to deferral note below table |
| 267 | "...byte-identical to pre-SPEC-09" claim | B | Removed (claim no longer true post `migrate-list-template-to-paginated-data-table`); preserved in SPEC-09 archive memo |
| 271 | Migration note SPEC-09 resolver shape | B | Moved to `archive/2026-04-26-spec-09-relationship-webcomponent-dispatch/archive-memo.md` |
| 273 | FK column auto-include (SPEC-17) | A | Stripped tag; reframed `front.displayField` reference to point at pending proposal |
| 275 | Cells folder convention (SPEC-18) | A | Stripped tag |
| 284 | Boolean cell dispatch (SPEC-18) | A | Stripped tag |
| 286 | Cell renderer reactivity gotcha (SPEC-18) | A | Renamed to "rule" (no longer "gotcha"); stripped tag; removed "byte-identical to pre-SPEC-18" fragment |
| 288 | Migration note SPEC-18 boolean column diff | B | Moved to `archive/2026-05-02-spec-18-boolean-cell-dispatch/archive-memo.md` |
| 290 | grid-elements-manager deferred to SPEC-10 | C | Reframed as "currently disabled at codegen" |
| 292 | grid-select-multiple-elements deferred to SPEC-19 | C | Reframed as "currently disabled at codegen" |

## Archive memos created or extended during this change

1. `openspec/changes/archive/2026-04-25-spec-08-form-extraction-detail-mode/archive-memo.md` — created (retroactive)
2. `openspec/changes/archive/2026-04-26-spec-09-relationship-webcomponent-dispatch/archive-memo.md` — created (retroactive)
3. `openspec/changes/archive/2026-05-02-spec-18-boolean-cell-dispatch/archive-memo.md` — created (retroactive)
4. `openspec/changes/restructure-claude-md-conventions/archive-memo.md` — this file

## Rule encoded in spec

The convention is captured in three ADDED requirements under the new `documentation-conventions` capability:

- "CLAUDE.md describes only present-state invariants"
- "Migration notes live in the change's archive memo"
- "Active deferrals are framed as present-state, with a tracking pointer"

After `/opsx:archive` runs, these requirements land in `openspec/specs/documentation-conventions/spec.md` as the canonical reference for future contributors.

## Out of scope (not done in this change)

- Auto-enforcement (linter / pre-commit hook). Manual discipline + the new spec is enough for the team's size.
- Restructuring `openspec/specs/<capability>/spec.md` files. Those are governed by OpenSpec and follow their own format.
- Renaming SPEC-N to a different identifier scheme. The OpenSpec change names (slug + archive date) ARE the identifier; SPEC-N tags in CLAUDE.md were redundant pointers and have been removed.
- Reviewing every archived change retroactively for migration notes that should be backfilled. Only the three changes whose content was being moved out of `CLAUDE.md` got memos.

## Verification snapshot

- `rg -n 'SPEC-[0-9]+' CLAUDE.md` → zero matches.
- `rg -in 'migration note' CLAUDE.md` → zero matches outside the new "Documentation conventions" section's label.
- CLAUDE.md size: ~30% reduction in the affected sections (lines 246-292 collapsed from 47 lines to ~22 lines net).

## Pointers for future work

- When a future change introduces a regen-triggering template edit, migration notes go in that change's `archive-memo.md` — NOT in CLAUDE.md.
- When a future change resolves an active deferral (e.g. SPEC-10 ships, `grid-elements-manager` becomes usable), the deferral entry in CLAUDE.md SHALL be rewritten to describe the new present-state.
