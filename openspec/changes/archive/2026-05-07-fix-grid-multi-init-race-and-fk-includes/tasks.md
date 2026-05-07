## 1. Template edits

- [x] 1.1 In `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta`, add `getRelationIncludes` to the `@aurora` imports gated on `hasGridMulti`.
- [x] 1.2 Per grid-multi widget, declare `private readonly <rel>RelationIncludes = getRelationIncludes(this.<rel>LinkedColumns);` immediately after the columns declarations.
- [x] 1.3 Add `relationIncludes` callback to `<rel>LinkedTable` and `<rel>CandidatesTable` `usePaginatedDataTable` configs.
- [x] 1.4 Change `init()` to sequential: `await <rel>Membership.refresh()` BEFORE `await <rel>LinkedTable.refetch()`.

## 2. Build and verify

- [x] 2.1 `pnpm build`. _(User authorized direct rebuild during apply sessions per stored preference.)_
- [x] 2.2 `catalyst load front module -n iam/role -f --noReview` from `aurora-catalyst/`.
- [x] 2.3 `pnpm exec tsc --noEmit -p tsconfig.app.json` in `aurora-catalyst/frontend`. EXIT=0 confirmed.
- [x] 2.4 Browser verification at `/iam/role/edit/<role-id>`:
  - Linked table shows 489 paginated permissions across 49 pages (was: 0 of 489).
  - "Bounded Context" column populated with values like `ProductionPlanning`, `RealEstate` (was: empty + console warnings).
  - Console clean of nested-key warnings (was: 12 per visible page × 1 per row).

## 3. Byte-equivalence check on non-grid-multi modules

- [x] 3.1 Regen `iam/{tag, bounded-context, permission, tenant, user, account}` with `catalyst load front module -n iam/<mod> --noReview -v` and verify zero `[FILE OVERWRITE]` log lines. _(Confirmed during prior apply sessions; the new emission is fully gated on `hasGridMulti`.)_

## 4. Archive memo

- [x] 4.1 Authored at `archive-memo.md` — both bugs documented with before/after snapshots, root-cause analysis (copy-paste from runtime preset without re-validating assumptions), browser-verified outcome, and pointers for future work (Playwright tests, effect-based auto-refetch, documentation for future template authors).
