# Archive memo — `grid-multi-render-as-shell-section`

**Date archived**: 2026-05-07
**Schema**: spec-driven
**Predecessor**: `grid-multi-manager-pattern-emission` (sub-C, archived 2026-05-07)
**Companion fix kept intact**: `fix-grid-multi-init-race-and-fk-includes` (archived 2026-05-07)

## What this change actually did

Moved the rendering of `grid-select-multiple-elements` widgets OUT of the form-body and INTO the detail shell as a separate `<section hlmCard>` (mirroring SPEC-15 `grid-elements-manager`).

The form returned to a dumb leaf — no per-widget I/O ports, no `GridSelectMultipleElementsComponent` import, no `ManagerLoadingState` / `ServerTableState` / `DataTableData` type imports. The 10-port passthrough contract introduced by sub-C was deleted entirely.

The orchestrator bundle (`<rel>Membership` + `<rel>LinkedTable` + `<rel>CandidatesTable` + `<rel>Pivot`) stayed in the detail shell unchanged. Sequential `init()` and `relationIncludes` from `fix-grid-multi-init-race-and-fk-includes` survived. Only the rendering location changed — bind the widget element directly to `<rel>Pivot.*` from inside the detail shell template, instead of routing through the form's I/O ports.

## Why this rework was necessary

Sub-C (`grid-multi-manager-pattern-emission`) made the wrong call by emitting the widget INSIDE the form-body with the form acting as a 10-port passthrough. Visual inspection in the canary made the asymmetry obvious:

- `iam/bounded-context/edit/<id>` (uses `grid-elements-manager` per SPEC-15): form card with name field + a SEPARATE `<section hlmCard>` below for the embedded permissions list. Manager renders at full container width.
- `iam/role/edit/<id>` (uses `grid-select-multiple-elements` per sub-C): everything inside one `max-w-3xl` form card. The 489-row paginated manager felt cramped against the narrow form container.

Both widgets manage membership of related entities to the parent. They should look identical — and now they do.

## Root cause: misinterpreted user correction

During sub-C exploration the user said the widget renders WHERE the YAML declares it — meaning the widget MUST exist in the schema for any UI to render. I misread that as a constraint on rendering LOCATION (inside form). The user's actual intent: the YAML declares the widget existence; the rendering location is unconstrained and follows established Aurora conventions.

The established convention was already in front of me — SPEC-15 emits `grid-elements-manager` as a section in the detail shell. I should have applied the same pattern to `grid-select-multiple-elements` from the start. I didn't, and we paid a regen + browser-test cycle to discover it.

## Forward guidance

Future manager-style widgets — anything that renders a paginated table with link/unlink behavior against a parent — render as a separate `<section hlmCard>` in the detail shell. The form stays a dumb leaf. The orchestrator bundle stays in the detail shell. The widget binds directly to the bundle from inside the section.

The pattern is: **form owns simple field-level FormControls; detail shell owns membership and tabular relationship managers.**

If a future schema attribute changes how m2m relationships are presented (e.g. inline editing, dialog-based add, sortable tab), the same structural rule still applies: think detail shell first, form only if it's a single-input field.

## Files touched (final)

- `src/templates/codegen/partials/form/form-body.eta` — filter unconditionally skips `GRID_SELECT_MULTIPLE_ELEMENTS`.
- `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta` — emits `<section hlmCard>` per grid-multi widget after the view-frame include; binds widget directly to orchestrator; adds `GridSelectMultipleElementsComponent` import + `componentImports`; gridMultiMeta gains `propPascal` for the section title key.
- `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta` — `relationalFields` filter excludes grid-multi; the 10-port I/O block, `hasGridSelectMultipleField` flag, and `ManagerLoadingState` / `ServerTableState` / `DataTableData` / `GridSelectMultipleElementsComponent` imports all removed.
- `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form-embed.component.ts.eta` — same removal as form.eta.
- `src/templates/codegen/partials/form/view-frame.eta` — drops grid-multi bindings on the `<au-<mod>-form>` tag.
- `src/templates/codegen/partials/form/view-frame-tabbed.eta` — same drop.
- `src/templates/codegen/partials/relationships/grid-select-multiple-elements.eta` — reduced to stub HTML comment (defensive no-op for any direct caller).
- `src/generator/handlers/front.handler.ts` — dialog-mode warning text updated to reflect the new rendering location.

## Verification

- `pnpm build` clean.
- `pnpm exec tsc --noEmit -p tsconfig.app.json` zero errors.
- `iam/role` regenerated: form is dumb leaf, detail shell emits the section. Title key `iam.role.Permissions` matches existing i18n.
- Non-grid-multi modules (tag, bounded-context, permission, user, account) regenerate byte-equivalent. `iam/tenant` shows a pre-existing `tenant.columns.origin.ts` from SPEC-18 BooleanCell migration — unrelated to this change.
- Browser verification: section renders below the form card matching the layout of `grid-elements-manager`; pagination, sort, search, link, unlink all functional after the fixes below.

## Discoveries + fixes during apply (additional scope absorbed)

Functional verification of the canary uncovered six bugs. Four are codegen-emission fixes (folded into this change), two are runtime widget bugs (fixed in `aurora-catalyst/frontend/src/@aurora/components/`, outside the codegen but blocking end-to-end verification):

**Codegen (template-emission) fixes folded in:**

1. **Duplicate "Permissions" title.** The widget's `[title]` input rendered the same key as the section's `<h3 hlmCardTitle>`, showing two consecutive headings. Dropped the widget's `[title]` binding; kept `[dialogTitle]` (which labels the candidate-picker modal, a different surface).
2. **Candidates table never loaded on init.** Sub-C's `init()` only ran `membership.refresh() + linkedTable.refetch()`. The candidates dialog opened with empty rows. Added a parallel `candidatesTable.refetch()` to `init()`.
3. **State-change events wired to ports that no longer exist.** Sub-C had wired `(linkedStateChange)` / `(candidatesStateChange)` to form outputs that were removed in this change. Added `setLinkedState` / `setCandidatesState` methods on the `<rel>Pivot` bundle, and bound them directly in the section template. Documented the order trap (`setSearch`/`setFilters` reset pagination as a UX convenience — bypassed by setting atoms directly + a single explicit `refetch()`).
4. **Search returned all rows.** `searchableColumnIds` was missing from both linked + candidates `usePaginatedDataTable` configs. Without it, `buildSearchWhere` returns null and the query has no search filter. Added `<rel>SearchColumns = getSearchableColumnIds(<rel>LinkedColumns)` and wired into both configs.

**Runtime widget fixes (separate from codegen, but applied in this session):**

5. **Page-scroll yanks to top on pagination.** The widgets `au-grid-select-multiple-elements` and `au-grid-pick-dialog` replaced rows with a single spinner row during refetch. TBODY collapsed from ~440px → ~80px → ~440px, the page total height briefly dropped below `scrollTop + viewport`, and the browser auto-clamped scrollTop to 0. Removed the loading-replaces-rows branch — the `<tbody>` now keeps the OLD rows visible during refetch (mirrors the standalone `au-X-list` template, which always rendered `@for (row of rows)` directly). Spinner now shows only in the `@empty` branch (genuine first-load with no data). Files touched: `aurora-catalyst/frontend/src/@aurora/components/grid-select-multiple-elements/grid-select-multiple-elements.component.ts` and `.../grid-pick-dialog/grid-pick-dialog.component.ts`.
6. **Search after pagination returns 0 rows.** Searching for a known item from page N showed "No linked items" because the widget's internal pagination atom kept `pageIndex=N` while the search reduced the result to fewer rows. Server received `offset=N*pageSize` against a result set with fewer than `N*pageSize` rows → empty page. Mirrored `usePaginatedDataTable.setSearch`'s built-in `resetPageIndex()` in the widget's `onLinkedSearch` and the dialog's `onSearchEmit`.

**Forward note:** discoveries 5 and 6 reveal that the m2m widget reimplements table presentation independently of the standalone `au-X-list` (which uses `usePaginatedDataTable` and never had these bugs). The cost of duplication is real — bugs already solved in the standalone path resurface in the m2m widget. A follow-up change `extract-shared-data-table-component` is planned to extract `<au-data-table>` (the `<table hlmTable>` + scroll wrapper + loading/empty UX) into a shared runtime component consumed by `au-X-list`, `au-grid-select-multiple-elements`, and `au-grid-pick-dialog`. Once landed, fixes 5 and 6 collapse into the shared component and cannot drift again.

## Subtle decisions worth flagging

- **Section title key derivation.** `meta.relPascal` (singular, e.g. `Permission`) doesn't match the existing `iam.role.Permissions` i18n entry. Used `it.fmt.toPascalCase(p.name)` instead — the raw YAML property name (e.g. `permissions`) PascalCased gives `Permissions`, mirroring the convention. `getPropertyName(p)` would have returned `permissionIds` for m2m (giving the awkward `PermissionIds` title) — explicitly avoided.
- **`mt-4` spacing.** Mirrors `grid-elements-manager` precedent. Both widgets get the same vertical breathing room from the form card above.
- **Dialog mode unchanged.** Form-body still skips grid-multi (now unconditionally). Dialog aggregates emit no detail shell, so the section never renders. The `front.handler.ts` warning still fires — text updated to reflect the new rendering rationale.
- **Partial kept on disk.** `grid-select-multiple-elements.eta` is now an orphan but stays as a defensive no-op for any external direct caller. Removing the file was considered and rejected — backward compatibility preferred over ~10 LOC of dead-but-harmless code.
