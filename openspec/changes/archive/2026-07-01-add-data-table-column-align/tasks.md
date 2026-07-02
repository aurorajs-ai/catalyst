> TDD IS ACTIVE for this change (Complex tier). Follow `superpowers:test-driven-development`
> (red → green → refactor): write the FAILING test first, see it fail, THEN the implementation.
> Test runner: `pnpm --filter aurora-front exec ng test --include="<spec>" --watch=false` — scope
> it to the spec under test, not the whole suite. Do NOT write implementation before a failing test.

## 1. Component — column-level align

- [x] 1.1 (TDD, RED) In `frontend/src/@aurora/components/data-table/components/data-table.component.spec.ts`, using the existing harness (`fakeHeader(meta)` + bracket-notation calls to protected methods), add FAILING tests: `isCellRightAligned` returns true when `colDef.align === 'right'` and false when absent/`'left'`; `isHeaderRightAligned` returns true when `colDef.align === 'right'` (in addition to the existing `meta.headerAlign` cases). Run the spec and confirm the new tests fail.
- [x] 1.2 In `frontend/src/@aurora/components/data-table/types.ts`, add `readonly align?: 'left' | 'right'` to `DataTableColumnDef` with JSDoc explaining it right-aligns header + string cell together and that component cells are unaffected (D1).
- [x] 1.3 In `frontend/src/@aurora/components/data-table/components/data-table.component.ts`, add a protected `isCellRightAligned(cell)` reading `colDef.align === 'right'`; bind `[class.text-right]` on the inner cell `<div [innerHTML]>`; extend `isHeaderRightAligned` to `colDef.align === 'right' || meta.headerAlign === 'right'` (D2, D3).
- [x] 1.4 (TDD, GREEN) Re-run `data-table.component.spec.ts`; confirm the new and existing tests pass.

## 2. Reports — delegate alignment to the mechanism

- [x] 2.1 (TDD, RED) In `frontend/src/@aurora/modules/report-viewer/build-report-columns.spec.ts`, update tests: assert the built column sets `colDef.align` from `display.align`; DROP assertions on the `<span class="block text-right">` markup; KEEP the numeric `font-variant-numeric:tabular-nums` assertion. Run the spec and confirm it fails against current code.
- [x] 2.2 In `frontend/src/@aurora/modules/report-viewer/build-report-columns.ts`, set `colDef.align` from `display.align`; DELETE `buildRightAlignedTextCell`; make `buildNumericCell` DROP `text-right` while KEEPING `font-variant-numeric:tabular-nums` (D4).
- [x] 2.3 (TDD, GREEN) Re-run `build-report-columns.spec.ts`; confirm it passes.

## 3. Verify

- [x] 3.1 Run `pnpm --filter aurora-front exec ng test --include="**/data-table.component.spec.ts" --watch=false` — green.
- [x] 3.2 Run `pnpm --filter aurora-front exec ng test --include="**/build-report-columns.spec.ts" --watch=false` — green.
- [x] 3.3 Run `pnpm --filter aurora-front build` — succeeds (the pre-existing bundle-budget warning is acceptable and not a regression of this change).
- [x] 3.4 Verification gate: run `judgment-day` (dual review, Complex tier). Change is presentation-only with no security surface, so no `/security-review` is required. Fix confirmed findings before archive. Test-quality check: each new test must FAIL if its target logic is broken (no tautological/mock-asserting tests). — APPROVED (3 rounds): caught a real CRITICAL (header `text-right` on `<th>` defeated by `hlmTh`'s `text-start`) + a DOM cell-coverage gap; both fixed.
- [x] 3.5 Manual smoke in Chrome (final check): verified live that report cells align end-to-end — this smoke also uncovered a real bug (the report-execution query never selected `display`, so `display`/`align` never crossed the wire; fixed in `execute-report.graphql.ts`) and the sortable-header gap (fixed in Phase 4). The IAM report now renders `total_accounts` left-aligned (header + cell) per its `display.align:'left'`. The right-aligned SORTABLE header case is covered by the fail-on-revert DOM test (no live `align:'right'` column currently exists to visualize).

## 4. Sortable header alignment (post judgment-day live-smoke gap)

Live smoke revealed that sortable columns rendered their header via `SortButton` (`au-sort-button`), which bypasses the inner `<div>` where `text-right` is applied. The `w-full !justify-start` hardcoded on the button kept the label+icon left-aligned regardless of `colDef.align`. `align` was therefore silently ignored on the most common case (most listing columns are sortable).

- [x] 4.1 (TDD, RED) Add `buildFakeTableWithSortButton` helper and a new Strategy B-sortable describe block in `data-table.component.spec.ts`: two tests asserting `th button` carries `!justify-end` (align right) and `!justify-start` (align absent). Confirmed RED against the old `!justify-start`-only button.
- [x] 4.2 Add `readonly align = input<ColumnAlign>()` to `SortButton`. Replace the hardcoded `!justify-start` on the button with `[class.!justify-end]="align() === 'right'"` and `[class.!justify-start]="align() !== 'right'"`. Keep `w-full px-0`. Add JSDoc noting the two coexisting paths.
- [x] 4.3 (TDD, RED) Add `column-helpers.spec.ts` with `applySortHeaders` tests: assert `align` is forwarded into the SortButton `flexRenderComponent` inputs. Confirmed RED (inputs had no `align` key).
- [x] 4.4 In `applySortHeaders` (`column-helpers.ts`), forward `col.align` into `flexRenderComponent(SortButton, { inputs: { label: labelFn(), align: col.align } })`. Add comment noting the two coexisting alignment paths.
- [x] 4.5 (TDD, GREEN) Re-run all four scoped suites — 53 tests pass. Build succeeds.
- [x] 4.6 Update `design.md` (D6), `spec.md` (sortable-header scenario), and `tasks.md` (this phase).
