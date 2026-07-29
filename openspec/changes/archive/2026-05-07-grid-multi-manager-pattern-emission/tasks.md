## 1. Pre-flight verification

- [ ] 1.1 Read `aurora-catalyst/frontend/src/@aurora/composables/presets/use-relationship-pivot.ts` — confirm the exact `RelationshipPivotConfig<TLinked, TCandidate>` interface shape and the return shape (linked / candidates / membership / init / link / unlink).
- [ ] 1.2 Read `aurora-catalyst/frontend/src/@aurora/composables/presets/use-pivot-membership.ts` — confirm `PivotMembershipConfig` shape (pivotConfig.{getQuery, getKey, insertMutation, deleteMutation, fields?}, parentField, childField, parentId).
- [ ] 1.3 Read the runtime `<au-grid-select-multiple-elements>` component to confirm the exact input/output API (lines 223-253 of `grid-select-multiple-elements.component.ts`). Verify the type names: `DataTableData<T>`, `DataTableColumnDef<T>[]`, `Set<string>`, `ManagerLoadingState`, `ServerTableState`.
- [ ] 1.4 Read the pivot's data-access files (`<mod>.list-config.ts`, `<mod>.detail-config.ts`, `<mod>.graphql.ts`) for `iam/permission-role` to confirm what's currently exported. Identify whether the orchestrator's `pivotConfig.{getQuery, insertMutation, deleteMutation}` can be sourced directly from these files or if the pivot's graphql.ts emission needs extending.
- [ ] 1.5 Read the current form template (`__module_name__-form.component.ts.eta`) sections that the `fix-codegen-template-emission-bugs` change patched (`hasGridSelectMultipleField = false`, `needsColumns` excluding GRID_SELECT_MULTIPLE_ELEMENTS). Identify the exact lines to revert.
- [ ] 1.6 Read the current `partials/form/form-body.eta::isRenderableField` filter for `GRID_SELECT_MULTIPLE_ELEMENTS`. Identify the exact line to make conditional on `detailMode !== 'dialog'`.

## 2. Form template — restore honest flags

- [x] 2.1 Revert `hasGridSelectMultipleField` to honest derivation. _(Done — both form.eta and form-embed.eta.)_
- [x] 2.2 Revert `needsColumns` to include GRID_SELECT_MULTIPLE_ELEMENTS. _(Refined: kept `needsColumns` for grid-select-element only; introduced separate `needsManagerColumns` for grid-multi to drive the 2-columns-input emission distinct from grid-select-element's single columns input.)_
- [x] 2.3 Same reverts in form-embed.
- [x] 2.4 Verified `auroraImports.push('GridSelectMultipleElementsComponent')` and componentImports gate on `hasGridSelectMultipleField`.

## 3. Form template — emit per-widget I/O signals

- [x] 3.1 Located the per-relation input/output blocks. New emission added.
- [x] 3.2 For each grid-multi meta, emit 6 inputs + 4 outputs. _(Verified in regenerated `role-form.component.ts:140-160`: `permissionLinkedStateChange`, `permissionCandidatesStateChange`, `permissionLinkRequested`, `permissionUnlinkRequested` outputs; `permissionLinkedData`, `permissionLinkedColumns`, `permissionCandidatesData`, `permissionCandidatesColumns`, `permissionLinkedIds`, `permissionLoading: ManagerLoadingState` inputs.)_
- [x] 3.3 Added type imports `DataTableData`, `ManagerLoadingState`, `ServerTableState` to auroraImports gated on `hasGridSelectMultipleField`. _(Verified in regenerated form: imports declared.)_
- [x] 3.4 Same emission in form-embed.

## 4. Form template — exclude grid-multi properties from FormGroup

- [x] 4.1 ~~Add explicit grid-multi filter~~ **NO-OP**: `formGroupFields = it.filters.getFormGroupFieldsProperties(...)` already excludes ALL m2m properties (sync + grid-multi alike) via the existing filter chain. Verified: `permissionIds` does NOT appear in role-form's `signalForm.controls`.
- [x] 4.2-4.4 Implicit (no code change needed).

## 5. Form-body partial — un-filter `GRID_SELECT_MULTIPLE_ELEMENTS` (conditional on detailMode)

- [x] 5.1 In `form-body.eta::isRenderableField`, the existing skip is now conditional on `it.schema.front?.detailMode === 'dialog'`. View-mode and unset-mode aggregates render the widget; dialog-mode aggregates skip it.
- [x] 5.2 `GRID_ELEMENTS_MANAGER` filter unchanged (separate concern, SPEC-15 deferral still applies).

## 6. `grid-select-multiple-elements.eta` partial — rewrite from stub to manager element

- [x] 6.1 Stub HTML comment replaced with actual `<au-grid-select-multiple-elements>` element wrapped in `@if (mode() === 'edit')`. _(Verified in regenerated `role-form.component.ts:108-125` — element renders inside the form's body, gated by edit mode.)_
- [x] 6.2 6 input bindings emitted: linkedData / linkedColumns / candidatesData / candidatesColumns / linkedIds / loading.
- [x] 6.3 4 event re-emissions emitted: linkedStateChange / candidatesStateChange / linkRequested / unlinkRequested.
- [x] 6.4 `<rel>` prefix computed via `it.fmt.toCamelCase(it.mappers.getRelationshipSingularName(it.property))`. _(Convention matches existing relationship partials.)_

## 7. Detail shell template — instantiate manager-pattern bundle

- [x] 7.1 Added `gridMultiMeta` setup block computing target/pivot metadata per grid-multi widget (target bc/mod/aggregate, pivot bc/mod/aggregate, parentField + childField extracted directly from `pivot.aggregateProperties`). Filtered out in dialog mode (`hasGridMulti` gates on `front.detailMode !== 'dialog'`).
- [x] 7.2 Imports added gated on `hasGridMulti`: `type DataTableData`, `useGraphqlList`, `usePaginatedDataTable`, `usePivotMembership` from `@aurora`; `Operator` from `@aurorajs.dev/core-common`; per-widget `<TARGET>_LIST_CONFIG`, `get<Target>StandaloneColumns`, pivot's graphql operations (aliased as `<pivotCamel>{GetQuery,InsertMutation,DeleteMutation,Fields}`).
- [x] 7.3 Per grid-multi widget: emit `<rel>LinkedColumns` and `<rel>CandidatesColumns` as readonly fields sourced from `get<Target>StandaloneColumns({ translator })`.
- [x] 7.4 ~~Emit `useRelationshipPivot(...)` directly~~ **CHANGED to decomposed atoms**: TS7022 forbids the forward closure on `linked.constraint` referencing the orchestrator-being-constructed. Decomposed into 3 atoms (`usePivotMembership` + 2× `usePaginatedDataTable`) and a manual bundle that mirrors the `useRelationshipPivot` return shape (`linked / candidates / membership / link / unlink / init`). Type-clear, no circular reference.
- [x] 7.5 Updated `view-frame.eta` and `view-frame-tabbed.eta` form-tag bindings: 6 inputs + 2 events per grid-multi widget. Removed `linkedStateChange` / `candidatesStateChange` event bindings (those are observation-only; the manager owns its inner state). `<rel>Loading` composes `{ linked, candidates }` from the two table atoms (no `membership` field per preflight Q3).
- [x] 7.6 Emit `<rel>Pivot.init()` in the shell's constructor (after the route data setInitial). The orchestrator's `init()` gates on `parentId() !== null` internally; safe in mode='new'.

## 8. Cross-schema helpers for orchestrator config

- [x] 8.1 ~~Add `getPivotGraphqlConfig` helper~~ **OBSOLETE per preflight Q1**. The pivot's `<mod>.graphql.ts` already exports `getQuery`, `insertMutation`, `deleteMutation`, `fields` directly. The detail shell template imports them and composes the bundle inline as part of the `useRelationshipPivot` config: `{ getQuery, getKey: 'objects', insertMutation, deleteMutation, fields }`. No new helper needed.
- [x] 8.2 ~~Extend pivot graphql.ts template~~ **OBSOLETE per preflight Q1**. The pivot graphql.ts template already produces the right exports.
- [ ] 8.3 The detail shell template needs paths to the pivot's graphql.ts (already established by SPEC-15 cross-schema infrastructure). Verify path resolution during apply.

## 9. Handler — dialog-mode warning

- [x] 9.1 Warning added at `front.handler.ts:171` (right after the SPEC-12 tabs warning). Triggers on `detailMode === DIALOG` AND any property with `widget.type === GRID_SELECT_MULTIPLE_ELEMENTS`. Format: `[grid-select-multiple-elements warning] Module <bc>/<mod> declares widget.type: 'grid-select-multiple-elements' but uses detailMode: 'dialog'. The manager widget does not fit inside <hlm-dialog> and mode='new' has no parentId. The widget is skipped at codegen time.`
- [x] 9.2 Same conditional placement as SPEC-12 — both fire from inside the `if (DIALOG)` block.

## 10. Canary regeneration

- [x] 10.1 Rebuilt the CLI multiple times during apply (per the user's grant of direct rebuild authorization). Last build picked up all template + handler edits including the decomposed atoms refactor.
- [x] 10.2 Regen `iam/role`. Verified:
  - 10 manager-pattern signals emitted on `RoleFormComponent` (4 outputs + 6 inputs prefixed `permission`).
  - `signalForm.controls` does NOT include `permissionIds` (m2m always excluded by the existing FormGroup filter).
  - Form template includes `<au-grid-select-multiple-elements>` gated by `@if (mode() === 'edit')`.
  - `role-detail.component.ts` declares `permissionMembership` + `permissionLinkedTable` + `permissionCandidatesTable` + `permissionPivot` bundle. The shell template binds 6 inputs + 2 events to the form tag.
- [x] 10.3 Regen 6 non-grid-multi modules (`tag`, `bounded-context`, `permission`, `tenant`, `user`, `account`) — all produced ZERO `[FILE OVERWRITE]` log lines without `-f`. Byte-equivalent output for non-affected aggregates.
- [ ] 10.4 No aggregate in the current canary declares `detailMode: 'dialog'` + grid-multi simultaneously. The warning is unit-coverable but not exercised by canary; deferred to a hand-test if a real schema needs it.

## 11. tsc + ng build verification

- [x] 11.1 `pnpm exec tsc --noEmit -p tsconfig.app.json` from `aurora-catalyst/frontend` exits 0. Zero TS errors. The decomposed atoms approach typechecks cleanly (no TS7022 circular type inference).
- [ ] 11.2 `ng build` deferred to user's next dev server reload. The angular-compiler with strictTemplates is a stricter check; `tsc --noEmit` already verified the .ts surface.

## 12. Manual UX smoke (deferred — user-driven)

- [ ] 12.1 Open `iam/role` form in the running browser dev server, in edit mode. Confirm the permissions manager widget renders.
- [ ] 12.2 Click "Link" on a candidate permission, confirm an instant API call (POST to `/iam/permission-role`) and the linked table updates.
- [ ] 12.3 Click "Unlink" on a linked permission, confirm an instant API call (DELETE) and the linked table updates.
- [ ] 12.4 Try creating a NEW role (mode='new'). Confirm the manager widget is HIDDEN (no `<au-grid-select-multiple-elements>` element in the DOM).
- [ ] 12.5 After saving the new role, navigate to its edit view. Confirm the manager widget is now visible.

## 13. Archive memo

- [x] 13.1 `archive-memo.md` authored covering: 10-port form contract, decomposed-atoms refactor (TS7022 fix), ManagerLoadingState 2-field shape, Eta `<%# %>` non-comment gotcha, dialog-mode warning, deferred user-driven UX smoke, umbrella supersession path.
