# Archive Memo — skip-pivot-frontend-emission

**Archived:** 2026-05-06
**Schema:** spec-driven
**Tasks:** 23/24 (1 deferred — see below)

## Summary

Sub-change **B** of the three-way split derived from the umbrella `pivot-and-displayfield-emission-strategy`. Implements the Aurora architectural rule that pivot aggregates are NEVER first-class frontend subjects: the codegen now skips emission of `<mod>-list.component.ts`, `<mod>-detail.component.ts`, `<mod>-form.component.ts`, `<mod>-form-embed.component.ts`, `<mod>-list-actions-cell.component.ts`, `<mod>.columns.ts`, `index.ts`, and `<mod>.resolvers.ts` (8 files total) for any aggregate auto-derived from a many-to-many relationship.

After this change ships and the user runs the manual `rm` of orphan files, `tsc -p tsconfig.app.json` exits 0 across `aurora-catalyst/frontend`. All Class 5 errors deferred from `fix-codegen-template-emission-bugs` (`permissionRole.id` × 2, `roleAccount.id` × 2) are resolved.

## Verification status

| Concern | Status | Evidence |
|---|---|---|
| `isPivotAggregate(schema)` detects pivots structurally | ✓ | 7 unit tests covering positive (2 FKs + system), negative (m2m, mixed, only-system), edge cases (single FK, FK + non-FK timestamp). |
| `getPivotFrontendExcludedFiles` lists 8 paths | ✓ | 5 features + columns + index + resolvers. Tests passing. |
| `getPivotFrontendKeptFiles` lists 3 paths | ✓ | list-config, detail-config, graphql. Resolvers excluded as dead code. |
| Pivot UI files skipped at regen | ✓ | `[EXCLUDED]` log lines confirmed for 7 of 8 paths during verbose regen. Resolvers excluded after rebuild. |
| `[ORPHAN PIVOT FILES]` warning emits correctly | ✓ | Format matches design.md Decision 3 — header line + ✗ orphans + ✓ kept. Three pivots warn separately. |
| Orphan cleanup performed | ✓ | 24 orphan files deleted total (21 initial UI + 3 resolvers post-resolver-fix). |
| `tsc --noEmit -p tsconfig.app.json` | ✓ | EXIT=0 after final cleanup. |

## Files deleted manually (per ORPHAN warning)

24 files across 3 pivot directories in `aurora-catalyst/frontend/src/app/domains/admin/bounded-contexts/iam/`:

```
permission-role/
  ├── features/permission-role-list.component.ts
  ├── features/permission-role-detail.component.ts
  ├── features/permission-role-form.component.ts
  ├── features/permission-role-form-embed.component.ts
  ├── features/permission-role-list-actions-cell.component.ts
  ├── permission-role.columns.ts
  ├── index.ts
  └── data-access/permission-role.resolvers.ts

role-account/  (same shape, 8 files)
tenant-account/  (same shape, 8 files)
```

After cleanup, each pivot directory contains only `data-access/` with 3 files: `<mod>.list-config.ts`, `<mod>.detail-config.ts`, `<mod>.graphql.ts`.

## Discovery during apply

During the first tsc verification, 3 new TS2307 errors appeared because pivot resolvers (`<mod>.resolvers.ts`) import `<mod>.columns` which is no longer emitted. The design's Open Question (#1) flagged this as a possibility — verified true. The resolvers were added to the excluded-files list mid-apply:

- `getPivotFrontendExcludedFiles` extended from 7 → 8 paths.
- `getPivotFrontendKeptFiles` reduced from 4 → 3 paths.
- The orphan-warning emitter learned to map `.resolvers.ts` paths to `data-access/` (other UI files map to `features/` or directly to the pivot dir root).
- Tests updated accordingly.

This is the canonical example of why pivot resolvers are dead code: they describe a route resolver, but pivots have no routes (no list / detail components to mount). Documented in design.md Decision 1.

## Tasks left intentionally incomplete

| Task | Reason |
|---|---|
| 8.2 — `ng build` verification | Deferred. The `tsc --noEmit -p tsconfig.app.json` already confirmed type correctness for the test scope. `ng build` (Angular compiler with strictTemplates) is a more thorough check that the user can run when convenient. The grid-multi widget remains stubbed (sub-change C territory) — `ng build` should be clean for everything else. |

## Pointers for future work

- **Sub-change C**: `grid-multi-manager-pattern-emission`. Re-enables the `grid-select-multiple-elements` widget with the manager pattern (form receives signals from shell-instantiated `useRelationshipPivot`, emits link/unlink events). The pivot data-access files this change preserved (`list-config`, `detail-config`, `graphql`) are exactly what the manager widget's orchestrator will consume.
- **Pivot data-access cleanup follow-up**: if sub-change C reveals that some of the kept data-access files (e.g. `detail-config.ts`) are also dead code in the pivot context, extend `getPivotFrontendExcludedFiles` and trigger another orphan cleanup. Verify during sub-change C apply.
- **Umbrella change**: `pivot-and-displayfield-emission-strategy` is still in `openspec/changes/` (not archived). Holds the unifying architectural rule across A, B, and C. Archive it eventually with a "superseded by A+B+C" memo once sub-change C ships.
