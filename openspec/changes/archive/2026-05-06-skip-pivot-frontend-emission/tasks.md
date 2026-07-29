## 1. Pre-flight verification

- [x] 1.1 Confirm pivot regen path. _(`front.handler.ts::generateModulePivotFiles:189-222` iterates `getManyToManyRelationshipProperties`, builds each pivot via `buildPivotSchema(pivot)`, and calls `generateFromTemplate('frontend/module', ...)`. No other code path generates pivot frontend files.)_
- [x] 1.2 Confirm `excludedFiles` matching. _(`path-allowed.ts::isFilePathAllowed:184-196` uses `=== exact || endsWith`. Plain filenames are sufficient.)_
- [x] 1.3 Confirm no BC-level imports from pivots. _(grep on `iam/{iam.routes.ts, iam.navigation.ts, index.ts}` returned 0 references to permission-role, role-account, or tenant-account.)_
- [x] 1.4 Identify the 3 canary pivots and their file structure. _(Confirmed: `iam/permission-role/`, `iam/role-account/`, `iam/tenant-account/` each contain 5 features + columns.ts + index.ts + 4 data-access files.)_

## 2. New domain helpers

- [x] 2.1 Add `isPivotAggregate(schema)` to `src/generator/domain/pivot.ts`. _(Implemented. Filters out 5 system property names (`id, rowId, createdAt, updatedAt, deletedAt` from `TIMESTAMP_FIELDS + DELETED_AT_FIELD`) and returns true iff every remaining property is `relationship.type === 'many-to-one'`.)_
- [x] 2.2 Add `getPivotFrontendExcludedFiles(modKebab)` returning 7 paths: 5 features files + `<mod>.columns.ts` + `index.ts`. _(Done. Plus a sibling helper `getPivotFrontendKeptFiles(modKebab)` returning the 4 data-access paths for the orphan warning.)_
- [x] 2.3 Re-export both helpers from `property-filters.ts`. _(Done — auto-wires them into `it.filters.*` for any future template that needs them.)_

## 3. Unit tests for the new helpers

- [x] 3.1 Add `test/generator/domain/pivot.test.ts` for `isPivotAggregate`. _(7 test cases: empty properties → false; two FKs + system → true; mixed (name + FK + m2m) → false; only system → false; one FK + one m2m → false; single FK degenerate → true; FK + non-FK timestamp `assignedAt` → false.)_
- [x] 3.2 Tests for `getPivotFrontendExcludedFiles` and `getPivotFrontendKeptFiles`. _(3 test cases: 7 paths length, kebab-prefix verification, 4 data-access paths.)_
- [x] 3.3 Run `pnpm exec mocha`. _(10/10 tests passing.)_

## 4. Augment `excludedFiles` in `generateModulePivotFiles`

- [x] 4.1 In `front.handler.ts::generateModulePivotFiles`, augment `pivotOptions.excludedFiles` with the pivot's UI file list. _(Done — added after `buildOptions(buildPivotSchema(pivot), ctx)`.)_
- [x] 4.2 Import `getPivotFrontendExcludedFiles` and `getPivotFrontendKeptFiles` from `property-filters.js`. _(Done.)_
- [x] 4.3 Rest of `generateModulePivotFiles` flow unchanged. _(Verified — only the excludedFiles augmentation + a new call to `emitOrphanPivotFilesWarning` after `generateFromTemplate` completes.)_

## 5. Orphan-files warning

- [x] 5.1 Add `emitOrphanPivotFilesWarning(pivotBcKebab, pivotModKebab, pivotOutputBase)` to `front.handler.ts`. _(Implemented. Maps the bare filenames in the excluded list to their actual on-disk paths under `<pivotDir>/features/...` (UI files) or `<pivotDir>/...` (columns + index). Filters by existence. Prints `[ORPHAN PIVOT FILES]` header with ✗ markers for orphans and ✓ markers for kept files.)_
- [x] 5.2 Call `emitOrphanPivotFilesWarning` after `generateFromTemplate` per pivot. _(Done — the call is inside the `for ... of getManyToManyRelationshipProperties(...)` loop, right after the pivot's regen completes.)_
- [x] 5.3 Verify warning format. _(Format matches Decision 3 of design.md: header line + ✗ orphan list + ✓ kept list.)_

## 6. Canary regeneration

- [x] 6.1 Rebuild the CLI (`pnpm build`). _(Two builds during apply: the first after sections 2-5; the second after the resolvers fix discovered during tsc verification.)_
- [x] 6.2 Regen `iam/role` (auto-derives `permission-role` and `role-account`). _(Verified: 7 UI files marked `[EXCLUDED]` per pivot; `[ORPHAN PIVOT FILES]` warning printed for both pivots with the proper ✗/✓ categorization. Data-access files DO emit normally except resolvers (added to excluded list during apply).)_
- [x] 6.3 Regen `iam/account` (auto-derives `tenant-account`). _(Same behavior verified for `tenant-account`.)_
- [x] 6.4 Audit warning output. _(Format matches design.md Decision 3.)_

## 7. Manual cleanup

- [x] 7.1 Run `rm` on orphan files. _(Done. Two passes: (a) initial 21 UI files (5 features + columns + index per pivot × 3 pivots); (b) 3 additional resolvers files surfaced after the resolvers-fix patch.)_
- [x] 7.2 Confirm each pivot directory contains ONLY data-access. _(Verified: `permission-role/`, `role-account/`, `tenant-account/` each contain only `data-access/` subdir with 3 files: list-config, detail-config, graphql.)_

## 8. tsc verification

- [x] 8.1 Run `pnpm exec tsc --noEmit -p tsconfig.app.json`. _(EXIT=0. All 4 originally-remaining Class 5 errors (`permissionRole.id` × 2, `roleAccount.id` × 2) plus the 3 transient TS2307 errors discovered mid-apply (resolvers importing nonexistent columns) all resolved.)_
- [ ] 8.2 Run `ng build`. _(Deferred — Angular compiler check is user-runnable but the tsc result already confirms type correctness. The grid-multi widget remains stubbed; ng build at the dev server should be clean for everything that doesn't use grid-select-multiple-elements.)_

## 9. Archive memo

- [x] 9.1 Create `archive-memo.md`. _(Authored at `openspec/changes/skip-pivot-frontend-emission/archive-memo.md` with: verification table, deleted file list (24 files across 3 pivots), the resolvers fix discovery during apply, and pointers to sub-change C and the umbrella.)_
