## Context

`iam/role.aurora.yaml` declares `permissions` (and likely `accounts`) as many-to-many with `widget.type: grid-select-multiple-elements`. The runtime `<au-grid-select-multiple-elements>` is the SPEC-10 manager pattern (`linkedData / candidatesData / linkedIds / loading / linkedStateChange / candidatesStateChange / linkRequested / unlinkRequested`), orchestrated by `useRelationshipPivot<TLinked, TCandidate, TPivot>` (composable preset at `@aurora/composables/presets/use-relationship-pivot.ts`).

The codegen currently emits a stub for this widget (`fix-codegen-template-emission-bugs` did the deferral). The form template's `hasGridSelectMultipleField` is hard-coded `false`, the form-body's `isRenderableField` filters out the widget type, and the partial is an HTML comment. Sub-change C reverses each of these and adds the per-widget I/O contract to the form + the orchestrator instantiation to the detail shell.

The architectural rule (confirmed by the project owner during the umbrella's exploration): the widget renders WHERE the YAML declares it (inside the form, in `form-body.eta`'s relational dispatch). The form receives signals as inputs, emits events as outputs — it remains a "dumb leaf" per the SPEC-08 contract. The detail shell instantiates the orchestrator and binds form events to its methods. Each link/unlink is an instant API call (POST/DELETE on the pivot table), NOT buffered until form submit; therefore the field is excluded from the form's FormGroup.

## Goals / Non-Goals

**Goals:**

- Re-enable `<au-grid-select-multiple-elements>` emission inside the form body, gated by `mode === 'edit'`.
- Emit per-widget I/O signals on the form: 6 inputs + 4 outputs.
- Exclude grid-multi properties from the form's FormGroup (membership ≠ form value).
- Emit `useRelationshipPivot<TLinked, TCandidate, TPivot>` instantiation in the detail shell per grid-multi widget.
- Bind the form template tag's manager inputs/outputs to the orchestrator's signals/methods.
- Warn (and skip) when grid-multi is declared on a dialog-mode aggregate.
- Preserve byte-equivalence for aggregates without any grid-multi widget.

**Non-Goals:**

- A `<rel>Manager` bundle pattern (single object aggregating all 10 ports). Defer to follow-up if the explicit ports prove unwieldy.
- Resolver pre-loading of `<rel>LinkedData` / `<rel>CandidatesData`. The orchestrator handles the initial load via `init()`. No resolver template changes.
- Schema validation that fails fast when grid-multi is declared on dialog mode. The warning + silent skip is consistent with `grid-elements-manager` precedent.
- Bundling C with sub-changes A and B. C is independent and ships alone.
- Composite keys / composite display for the manager widget's column rendering. Pivot rendering uses the target aggregate's `displayField` (added in sub-change A) — no special case here.

## Decisions

### Decision 1 — Per-widget I/O naming: `<rel>LinkedData`, `<rel>LinkRequested`, etc.

For each property `<prop>` declared with `widget.type: grid-select-multiple-elements`, the form emits 10 ports prefixed with `<rel>` (the camelCase singular relationship name — e.g. `permission` for the `permissions` m2m on `iam/role`):

**Inputs (6):**
- `<rel>LinkedData: input<DataTableData<TLinked>>`
- `<rel>LinkedColumns: input<DataTableColumnDef<TLinked>[]>`
- `<rel>CandidatesData: input<DataTableData<TCandidate>>`
- `<rel>CandidatesColumns: input<DataTableColumnDef<TCandidate>[]>`
- `<rel>LinkedIds: input<Set<string>>`
- `<rel>Loading: input<ManagerLoadingState>`

**Outputs (4):**
- `<rel>LinkedStateChange: output<ServerTableState>`
- `<rel>CandidatesStateChange: output<ServerTableState>`
- `<rel>LinkRequested: output<string[]>`
- `<rel>UnlinkRequested: output<string[]>`

For `iam/role` with the `permissions` m2m: `permissionLinkedData`, `permissionCandidatesData`, ..., `permissionLinkRequested`, `permissionUnlinkRequested`.

**Why over alternative (suffix-only `<rel>` name):** prefix-with-relSingular keeps each widget's ports grouped lexically (alphabetical sort of inputs/outputs reads `permission*` together, then `accounts*`, etc.). Aurora's existing `<rel>Options` / `<rel>Columns` convention from sync m2m widgets follows the same prefix pattern.

**Why over alternative (bundle as `<rel>Manager` object):** explicit ports are easier to wire in templates (one binding per port), easier to debug (each signal traceable in dev tools), and easier to type. The bundle is a refactor follow-up if the surface gets unwieldy (>3 widgets per form).

### Decision 2 — Detail shell instantiates the orchestrator; form is a passthrough

The detail shell (`__module_name__-detail.component.ts.eta`) declares one `useRelationshipPivot<TLinked, TCandidate, TPivot>` instance per grid-multi widget on the aggregate. Naming convention: `<rel>Pivot` (e.g., `permissionPivot` for the `permissions` m2m).

```typescript
// In role-detail.component.ts (emitted):
readonly permissionPivot = useRelationshipPivot<IamPermission, IamPermission, IamPermissionRole>({
  linkedListConfig: { /* paginate via PERMISSION_ROLE_LIST_CONFIG */, ... },
  candidatesListConfig: { /* paginate via PERMISSION_LIST_CONFIG */, ... },
  pivotMembershipConfig: {
    pivotConfig: PERMISSION_ROLE_DATA_ACCESS,  // graphql operations bundle
    parentField: 'roleId',
    childField: 'permissionId',
    parentId: () => this.parentId(),
  },
});
```

In the shell's HTML template (the form tag binds 10 ports per widget):

```html
<au-role-form
  [permissionLinkedData]="permissionPivot.linked.data()"
  [permissionLinkedColumns]="permissionLinkedColumns"
  [permissionCandidatesData]="permissionPivot.candidates.data()"
  [permissionCandidatesColumns]="permissionCandidatesColumns"
  [permissionLinkedIds]="permissionPivot.membership.linkedIds()"
  [permissionLoading]="{ linked: permissionPivot.linked.loading(), candidates: permissionPivot.candidates.loading() }"
  (permissionLinkedStateChange)="permissionPivot.linked.setState($event)"
  (permissionCandidatesStateChange)="permissionPivot.candidates.setState($event)"
  (permissionLinkRequested)="permissionPivot.link($event)"
  (permissionUnlinkRequested)="permissionPivot.unlink($event)"
/>
```

The `<rel>LinkedColumns` and `<rel>CandidatesColumns` are not signals — they are static `DataTableColumnDef[]` arrays sourced from the target aggregate's `get<Target>StandaloneColumns({ translator })` factory at construction time. The shell declares them as readonly fields.

**Why over alternative (form instantiates the orchestrator):** orchestrator has shell concerns (parentId resolution, route data, init lifecycle). Form is a leaf with FormGroup, validators, and field layout — no fetching, no mutations.

### Decision 3 — Form excludes grid-multi properties from the FormGroup

When the codegen emits the form's `signalForm: FormGroup = this.fb.group({...})`, properties declared with `widget.type: grid-select-multiple-elements` are SKIPPED. Membership lives in the pivot table, mutated by instant API calls (`useRelationshipPivot.link / unlink`), independent of the form's create/update lifecycle.

This diverges from the simple m2m widgets (`multiple-select`, `multiple-search-select`, `async-multiple-search-select`) which keep their `<prop>: [defaultValue]` FormControl and submit the `string[]` value with the form. The codegen branches based on `widget.type` when emitting the FormGroup.

**Why:** instant API mutations don't fit a FormGroup model. Including the property would create confusion (developer expects `signalForm.value.permissionIds` to reflect the membership, but the source of truth is the pivot table, not the form).

### Decision 4 — Widget renders only in `mode === 'edit'`

The form template wraps the `<au-grid-select-multiple-elements>` element in `@if (mode() === 'edit') { ... }`. In `mode === 'new'` the parent has no id; `useRelationshipPivot`'s `parentId()` returns null/empty; membership operations are no-ops. Showing the widget in new-mode would create a non-functional UI.

The user flow for managing membership on a newly-created parent: create parent → submit → navigate to edit → manage membership. Standard Aurora pattern (matches `grid-elements-manager` from SPEC-15).

**Why over alternative (β: render disabled with placeholder):** confusing UX. Why over alternative (γ: buffer + flush on submit): too much code (local membership buffer + post-create flush + partial-failure handling) for a marginal UX gain.

### Decision 5 — Dialog-mode parent + grid-multi: warning + skip

When an aggregate declares `front.detailMode: 'dialog'` AND any property has `widget.type: grid-select-multiple-elements`, the codegen prints a warning at emission time and skips the widget rendering for that aggregate. The form-body's filter restores the `GRID_SELECT_MULTIPLE_ELEMENTS` skip ONLY in dialog mode.

The warning format mirrors existing precedents (SPEC-12 tabs-in-dialog, SPEC-15 grid-elements-manager-in-dialog):

```
[grid-select-multiple-elements warning] Module <bc>/<mod> declares widget.type: 'grid-select-multiple-elements' but uses detailMode: 'dialog'. The manager widget does not fit inside <hlm-dialog> and mode='new' has no parentId. The widget is skipped at codegen time.
```

**Why over alternative (fail-fast / error):** consistent with sibling deferral patterns. The schema validation may legitimately want to declare the widget for some aggregates that ALSO have `detailMode: 'view'` (the common case). A warn + skip lets the YAML stay declarative and pushes the check to the dev's eyes.

### Decision 6 — Honest `hasGridSelectMultipleField`; restore the import + componentImports

The `fix-codegen-template-emission-bugs` change forced `hasGridSelectMultipleField = false` in both `__module_name__-form.component.ts.eta` (line 114) and `__module_name__-form-embed.component.ts.eta` (line 132). This sub-change reverses both: the variable returns to its honest derivation:

```typescript
const hasGridSelectMultipleField = relationalFields.some(
  p => p.widget.type === it.widgetType.GRID_SELECT_MULTIPLE_ELEMENTS,
);
```

When `true`, the form imports `GridSelectMultipleElementsComponent` from `@aurora` and includes it in the `@Component.imports` array. The `<rel>Columns` input emission for grid-multi widgets — disabled in `fix-codegen-template-emission-bugs` via the `needsColumns = ... === GRID_SELECT_ELEMENT` reduction — is also restored. `needsColumns` returns to its honest derivation `... === GRID_SELECT_ELEMENT || ... === GRID_SELECT_MULTIPLE_ELEMENTS`.

The form-body partial filter (`isRenderableField` skipping `GRID_SELECT_MULTIPLE_ELEMENTS`) is removed in non-dialog mode. In dialog mode the filter restores per Decision 5.

**Why all in one decision:** these four reversals are coupled. Doing them piecemeal would leave the codegen in inconsistent states between commits.

### Decision 7 — `<rel>LinkedColumns` / `<rel>CandidatesColumns` are static, not signals

Columns are static descriptions of the table layout — they don't change at runtime. Both the form's `<rel>LinkedColumns: input<DataTableColumnDef<T>[]>` and the shell's binding emit a static array sourced from `get<Target>StandaloneColumns({ translator })`. The shell-side declaration:

```typescript
private readonly transloco = inject(TranslocoService);
private readonly permissionLinkedColumns = getPermissionStandaloneColumns({ translator: this.transloco });
private readonly permissionCandidatesColumns = getPermissionStandaloneColumns({ translator: this.transloco });
```

For the manager pattern, both linked and candidate columns CAN be the same factory — they describe the same target aggregate. The form treats them as separate inputs to allow per-side customization in the future (e.g., showing fewer columns in the candidates picker than in the linked table).

**Why static, not signal:** `getPermissionStandaloneColumns` returns a fresh array each call. Wrapping in a signal would re-evaluate unnecessarily. Static is fine because the translator instance is stable for the component's lifetime.

## Risks / Trade-offs

- **[Risk] Form's I/O surface explodes with multiple grid-multi widgets.**
  An aggregate with 3 grid-multi widgets has ~30 form ports just for membership. → Mitigation: rare in practice. If/when it becomes a problem, refactor to `<rel>Manager` bundle pattern (one input + one output per widget).

- **[Risk] Cross-schema resolution for the orchestrator config is non-trivial.**
  The shell needs the target aggregate's list-config, columns factory, AND the pivot's graphql operations. Three cross-schema lookups per widget. → Mitigation: extend `cross-schema-resolver.ts` with helper functions; tests for each lookup. The plumbing exists for SPEC-15 / SPEC-17 already.

- **[Risk] `mode === 'new'` UX confusion: user creates role, doesn't see permissions widget, doesn't realize they need to save first.**
  → Mitigation: out of scope here (UX polish for follow-up). A future change can add a translated placeholder ("Save first to manage permissions").

- **[Risk] `pivotConfig.getQuery / insertMutation / deleteMutation` come from the pivot's graphql.ts file emitted by sub-change B's preserved data-access. The exports might not match the names the orchestrator expects.**
  → Mitigation: read the pivot's `<mod>.graphql.ts` template during preflight; verify the exports match the manager widget's expected `pivotConfig.getQuery` / etc. surface. Adjust during apply.

- **[Trade-off] Static columns vs reactive columns.**
  Static is simpler. If the columns ever need per-user customization (e.g., role-based column visibility), revisit. Out of scope.

- **[Trade-off] FormGroup exclusion creates two parallel paths for m2m widgets.**
  Sync m2m widgets keep `<prop>: [array]` in FormGroup and submit with form. Grid-multi excludes the property entirely. The codegen branches by `widget.type`. The cost is one more conditional in the FormGroup emission; the benefit is correct semantics for the manager pattern.

## Migration Plan

1. Add per-widget input / output signal emission to the form template. Restore the `hasGridSelectMultipleField` honesty + import + componentImports.
2. Restore `needsColumns` honesty (include GRID_SELECT_MULTIPLE_ELEMENTS).
3. Exclude grid-multi properties from the FormGroup emission.
4. Rewrite `partials/relationships/grid-select-multiple-elements.eta` from the stub to the manager-pattern element.
5. Update `partials/form/form-body.eta::isRenderableField` to un-filter grid-multi for non-dialog parents.
6. Update detail shell template to instantiate `useRelationshipPivot` per grid-multi widget and bind to form.
7. Same updates to `__module_name__-form-embed.component.ts.eta`.
8. Add the dialog-mode warning in `front.handler.ts::generateModuleFiles`.
9. Update `cross-schema-resolver.ts` with any new helpers needed for the orchestrator config.
10. Rebuild CLI; regen `iam/role` and verify:
    - `role-form.component.ts` has `permissionLinkedData / permissionLinkedColumns / ... / permissionLinkRequested / ...` ports.
    - `role-form.component.ts` does NOT have `permissionIds` in its FormGroup.
    - `role-detail.component.ts` instantiates `useRelationshipPivot` for `permissions`.
    - `role-form.component.ts` template includes `<au-grid-select-multiple-elements>` element gated by `mode === 'edit'`.
11. Run `pnpm exec tsc --noEmit -p tsconfig.app.json` in `aurora-catalyst/frontend`. Expect EXIT=0.
12. Manual UX smoke (deferred to user): open `iam/role` form in edit mode, link/unlink permissions, verify instant API calls.

**Rollback**: revert all touched template files. The changes are entirely in templates + handler — no runtime code outside `aurora-catalyst-cli/src/` is touched. Regen returns the codegen to the stubbed state from `fix-codegen-template-emission-bugs`.

## Open Questions

**RESOLVED during preflight (2026-05-06):**

- ✓ **`pivotConfig` shape**. The pivot's `<mod>.graphql.ts` already exports `getQuery`, `insertMutation`, `deleteMutation`, `fields` directly — no template extension needed. The orchestrator's `pivotConfig` is composed at the shell as `{ getQuery, getKey: 'objects', insertMutation, deleteMutation, fields }`. The `getKey: 'objects'` follows Aurora's GraphQL alias convention (`objects: iamGetPermissionsRoles(...)` in the query body).

- ✓ **Coexistence with sync m2m widgets**. The form template's `relMeta` builder already records `widgetType` per property. The codegen branches per `widgetType`: sync m2m widgets keep their `<rel>Options` input + FormControl; grid-multi widgets emit the 10-port manager contract + skip FormGroup. Mutually exclusive per property — no conflict.

- ⚠ **`ManagerLoadingState` shape — CORRECTION**. Only 2 fields, not 3: `{ linked?: boolean; candidates?: boolean }`. There is NO `membership` field. The shell composes the binding from `<rel>Pivot.linked.loading()` + `<rel>Pivot.candidates.loading()` only. The orchestrator's `<rel>Pivot.membership.loading()` is NOT exposed to the widget — that's a separate signal the shell can use elsewhere (e.g., disabling buttons during link/unlink) but it doesn't go into `ManagerLoadingState`. Update Decision 2's binding example accordingly.

- ✓ **`useRelationshipPivot.init()` timing — DECIDED**. Call `init()` in the constructor. The orchestrator's `init()` calls `linked.refetch()` and `membership.refresh()`; both gate on `parentId() !== null` internally. In `mode === 'new'` parentId is null so init is a safe no-op; in `mode === 'edit'` parentId is available from the route param at construction time. No need to wait for `ngOnInit`.

**Still open (verify during apply):**

- Whether the per-relation columns factory (`get<Target>StandaloneColumns({ translator })`) needs to receive any additional context for the candidates table (the picker may want subset-of columns vs the linked table's full set). Default: same factory for both. If a real use case needs differentiation, add a follow-up.
