# Archive Memo — migrate-list-template-to-paginated-data-table

**Archived:** 2026-05-06
**Schema:** spec-driven

## Summary

Migrated the CLI's `__module_name__-list.component.ts.eta` template to consume the runtime composable preset `usePaginatedDataTable<T>` (introduced in `aurora-catalyst` by the `refactor-data-table-to-atomic-composables` runtime change). The pre-migration template emitted ~110 LOC of inline boilerplate (`searchValue`/`columnFilters`/`pagination` signals + `useDataTable` setup + private `fetchData()` method) plus imports of `buildSortOrder` / `buildSearchWhere` / `buildFilterWhere` that the runtime barrel no longer re-exports, breaking TypeScript compilation on regen. After this change, the emitted list-component is ~140 LOC, delegates all server-paginated state to the composable, and binds toolbar widgets directly to `paginated.setSearch` / `paginated.setFilters`.

## Migration note (task 9.1)

### Canary modules and class coverage

Four modules in `aurora-catalyst/frontend/.../iam/` served as the acceptance set, covering the 5-axis condition matrix (`detailMode` × `supportsEmbed` × `hasRelational` × `hasManyToOneFk` × `dialogNeedsAsyncSearch`):

| Module | detailMode | embed | hasRel | FK | asyncSearch | Diff vs hand-written reference |
|---|---|---|---|---|---|---|
| `iam/bounded-context` | view | no | no | no | no | 1 hunk (Prettier — call broken across 3 lines vs 1) |
| `iam/tag` | dialog | no | no | no | no | 1 hunk (comment `// signals` → `// state`) |
| `iam/tenant` | dialog | no | yes (parent self-FK) | yes | no | 3 hunks (Prettier wrapping + arrow-body parens) |
| `iam/permission` | dialog | yes | yes | yes | no | 5 hunks (cosmetic ordering + comments + Prettier) |

All diffs are formatting / comment-level. Zero behavioral differences. `tsc --noEmit` exits 0 in `aurora-catalyst/frontend` after regen.

**Coverage gaps** (axes not exercised by canary, risk accepted):
- `dialogNeedsAsyncSearch === true` — no canary uses `async-search-select` widget. The conditional emits `useAsyncSearchList`, which is orthogonal to the table composable, so the risk is contained but not formally tested.
- `view × hasRelational` — no canary covers view-mode + relational FK widgets. The branch reuses the same conditionals as dialog, so behavior should match, but a downstream module hitting this combination first may surface an emission bug.

### Obsolete byte-identity claim (SPEC-17 baseline)

CLAUDE.md previously stated that "aggregates without FK relations regenerated after SPEC-17 are byte-identical to the pre-SPEC-17 baseline" (originally written in the `frontend-module-generator` spec scenario language as well). This claim is no longer true after this change — the entire shape of `*-list.component.ts` changed for ALL modules, FK or not. The claim was extracted to the SPEC-09 archive memo during `restructure-claude-md-conventions` (2026-05-06) as part of the same documentation cleanup. Future contributors should not expect byte-equivalence against any pre-2026-05-06 list-component baseline.

### Unblocks `spec-12-form-tabs-and-detail-ordering`

Before this change, regenerating any module with the existing template produced TypeScript errors against the new runtime barrel. `spec-12`'s task 7.1 (canary regen of the `blueprint/` set) was therefore impossible to complete. After this change, regen produces compiling code, and `spec-12` task 7.1 / 7.2 / 7.3 / 7.4 (manual smoke validation) become executable. The next session should retake `spec-12` and close it.

## Region preservation note (task 9.2)

This change modifies `__module_name__-list.component.ts.eta` directly — it does NOT touch any preservation region. The list-component template has no `AURORA:FORM-FIELDS` region (that region lives in the form template). Therefore there is NO `[REGION DROPPED]` warning risk from this change.

However, downstream Aurora projects that have **hand-edited their generated `*-list.component.ts` files** (for example, to add a custom toolbar action or override the dialog wiring) will see a substantial diff on first regen after this change. The CLI's `.origin` review mechanism will gate the overwrite — the existing hand-edited file stays in place, the regenerated content lands at `*-list.component.origin.ts`, and the developer is asked to manually reconcile.

**Recommended remediation path for downstream hand-edits:**

1. Run `catalyst load front module -n <bc>/<mod> -f --noReview` and inspect the resulting `.origin.ts`.
2. Identify what custom logic exists in the hand-edited version (e.g., extra signals, toolbar buttons, dialog overrides).
3. Either:
   - **Adopt the new shape:** copy the regen output over the hand-edited file and re-add the customizations on top, in a way that survives the next regen (e.g., `paginated.refetch()` instead of a custom `fetchData()`).
   - **Author a sibling override:** if the customization is substantial, extract it into a non-generated component file (e.g., `<mod>-list-actions.component.ts`) imported by the generated list. The generator will not touch the override file.
4. Direct edit of the generated `*-list.component.ts` is NOT recommended going forward — it creates merge friction every regen.

## Tasks left intentionally incomplete

| Task | Reason |
|---|---|
| 7.6 — Manual UX smoke in browser | User-driven; requires running dev server. Not automatable from CLI. The user can validate by opening any of the four canary modules in the browser and exercising search / filter / sort / pagination / dialog open/close. |

## Pointers for future work

- **`spec-12-form-tabs-and-detail-ordering`** — tasks 7.1-7.4 are now executable. Recommend retaking that change next.
- **`pivot-and-displayfield-emission-strategy`** — Class 5 deferred from `fix-codegen-template-emission-bugs`. Pivots without `id`/`name` (e.g. `IamPermissionRole`, `IamRoleAccount`) still fail TS2339 on the regenerated list-components. The list template assumes `<row>.id` for routing and `<row>?.name` for the delete confirmation dialog. The proper fix is bundled with the SPEC-19 manager-pattern rewrite.
