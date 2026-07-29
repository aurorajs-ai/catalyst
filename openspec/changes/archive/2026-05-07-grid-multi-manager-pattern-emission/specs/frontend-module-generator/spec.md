## ADDED Requirements

### Requirement: Form emits per-widget I/O contract for `grid-select-multiple-elements`

For each property with `widget.type: 'grid-select-multiple-elements'` on an aggregate, the form template SHALL declare 6 signal-based inputs and 4 outputs on the form component class. Naming convention prefixes the camelCase relationship singular name (`<rel>`):

**Inputs (6):** `<rel>LinkedData`, `<rel>LinkedColumns`, `<rel>CandidatesData`, `<rel>CandidatesColumns`, `<rel>LinkedIds`, `<rel>Loading`.
**Outputs (4):** `<rel>LinkedStateChange`, `<rel>CandidatesStateChange`, `<rel>LinkRequested`, `<rel>UnlinkRequested`.

The form SHALL import the type aliases needed for these declarations: `DataTableData`, `DataTableColumnDef`, `ManagerLoadingState`, `ServerTableState` from `@aurora`.

The form SHALL NOT add a FormControl for the property in its `signalForm: FormGroup = this.fb.group({...})`. The property is excluded from the form's submit value because membership is mutated via instant API calls outside the form's lifecycle.

#### Scenario: Form for `iam/role` declares manager-pattern ports for `permissions` widget

- **WHEN** the codegen processes `iam/role` whose `permissions` property declares `widget.type: 'grid-select-multiple-elements'`
- **THEN** the emitted `role-form.component.ts` declares the 10 signals: `permissionLinkedData`, `permissionLinkedColumns`, `permissionCandidatesData`, `permissionCandidatesColumns`, `permissionLinkedIds`, `permissionLoading` (inputs); `permissionLinkedStateChange`, `permissionCandidatesStateChange`, `permissionLinkRequested`, `permissionUnlinkRequested` (outputs)
- **AND** does NOT include `permissionIds` (or the m2m field name) in `signalForm.controls`
- **AND** imports `DataTableData`, `DataTableColumnDef`, `ManagerLoadingState`, `ServerTableState` from `@aurora`

#### Scenario: Aggregate without grid-multi widget is unaffected

- **WHEN** an aggregate has no property with `widget.type: 'grid-select-multiple-elements'`
- **THEN** the emitted form does NOT declare the manager-pattern ports
- **AND** does NOT import `ManagerLoadingState` or `ServerTableState`
- **AND** the FormGroup emission is byte-equivalent to pre-change

### Requirement: Form template emits the manager widget element gated by `mode === 'edit'`

The form template's HTML body SHALL emit `<au-grid-select-multiple-elements>` for each grid-multi property, gated by `@if (mode() === 'edit')`. The element binds the form's input signals (`[<rel>LinkedData]="...()"` etc.) and re-emits the form's output signals (`(linkRequested)="<rel>LinkRequested.emit($event)"` etc.).

In `mode === 'new'`, the widget SHALL NOT render. Membership operations require a `parentId` that does not exist when creating a new parent.

The widget renders WHERE the YAML declares it — inside the `form-body.eta` relational dispatch (un-filtered for non-dialog parents). The dispatch path includes the `partials/relationships/grid-select-multiple-elements.eta` partial which emits the actual element.

#### Scenario: Form template renders manager widget in edit mode

- **WHEN** a form is rendered with `mode() === 'edit'` AND the aggregate has a grid-multi widget
- **THEN** the rendered HTML contains `<au-grid-select-multiple-elements>` with the 6 input bindings + 4 event re-emissions
- **AND** the element is wrapped in `@if (mode() === 'edit')`

#### Scenario: New mode hides the manager widget

- **WHEN** a form is rendered with `mode() === 'new'`
- **THEN** the rendered HTML does NOT contain `<au-grid-select-multiple-elements>` for the grid-multi widget

### Requirement: Detail shell instantiates `useRelationshipPivot` per grid-multi widget

The detail shell template (`__module_name__-detail.component.ts.eta`) SHALL declare one `useRelationshipPivot<TLinked, TCandidate, TPivot>` instance per property with `widget.type: 'grid-select-multiple-elements'` on the aggregate. Naming: `<rel>Pivot` (e.g., `permissionPivot`).

The orchestrator config SHALL include:
- `linkedListConfig`: a `PaginatedDataTableConfig<TLinked>` configured with the pivot's list-config (`<PIVOT>_LIST_CONFIG`) for the linked-rows table.
- `candidatesListConfig`: a `PaginatedDataTableConfig<TCandidate>` configured with the target aggregate's list-config (`<TARGET>_LIST_CONFIG`) for the candidate picker.
- `pivotMembershipConfig`: a `PivotMembershipConfig` with `pivotConfig` (graphql operations bundle from the pivot's `<mod>.graphql.ts`), `parentField` (FK column on the pivot referencing the parent aggregate), `childField` (FK column on the pivot referencing the target aggregate), and `parentId` (a `() => string | null` resolver, typically reading the route param).

The shell template's HTML binds the form tag's manager inputs to the orchestrator's signals (`[<rel>LinkedData]="<rel>Pivot.linked.data()"` etc.) and wires the form's events to the orchestrator's methods (`(<rel>LinkRequested)="<rel>Pivot.link($event)"` etc.).

The shell SHALL declare the `<rel>LinkedColumns` and `<rel>CandidatesColumns` as static `DataTableColumnDef[]` arrays from the target aggregate's column factory `get<Target>StandaloneColumns({ translator })`.

#### Scenario: Detail shell instantiates orchestrator and binds form

- **WHEN** the codegen emits the detail shell for `iam/role` (which has `permissions` grid-multi widget)
- **THEN** the shell declares `permissionPivot = useRelationshipPivot<IamPermission, IamPermission, IamPermissionRole>({...})`
- **AND** the form template tag binds `[permissionLinkedData]="permissionPivot.linked.data()"` and the other 9 ports
- **AND** the events `(permissionLinkRequested)` / `(permissionUnlinkRequested)` are wired to `permissionPivot.link / unlink`

### Requirement: `partials/relationships/grid-select-multiple-elements.eta` emits the manager-pattern element

The partial SHALL emit `<au-grid-select-multiple-elements>` (an Angular component, NOT a stub) with the 6 input bindings + 4 output re-emissions per Decision 1 of the design. The bindings reference the form component's input signals (passed in by the shell) and the events re-emit via the form's output signals (back up to the shell).

The partial SHALL NOT use `signalForm.controls['<prop>']` access (the property is excluded from the FormGroup). The partial does not interact with the form's reactive forms model.

The partial's emission is gated by the form template's `@if (mode() === 'edit')` wrapper.

#### Scenario: Partial emits the manager element with bindings

- **WHEN** the form-body dispatches a property with `widget.type: 'grid-select-multiple-elements'` to this partial
- **THEN** the rendered output contains `<au-grid-select-multiple-elements>` with bindings to `<rel>LinkedData()`, `<rel>LinkedColumns()`, `<rel>CandidatesData()`, etc.
- **AND** does NOT contain any reference to `signalForm.controls`

### Requirement: Codegen warns and skips when grid-multi is declared on a dialog-mode aggregate

When an aggregate declares `front.detailMode: 'dialog'` AND has at least one property with `widget.type: 'grid-select-multiple-elements'`, the codegen SHALL print a warning at emission time and skip rendering the manager widget for that aggregate. The form-body's `isRenderableField` filter SHALL exclude `GRID_SELECT_MULTIPLE_ELEMENTS` ONLY when `detailMode === 'dialog'`. In `view` mode (the default), the widget renders.

The warning format mirrors existing precedents (SPEC-12 tabs-in-dialog, SPEC-15 grid-elements-manager-in-dialog):

```
[grid-select-multiple-elements warning] Module <bc>/<mod> declares widget.type: 'grid-select-multiple-elements' but uses detailMode: 'dialog'. The manager widget does not fit inside <hlm-dialog> and mode='new' has no parentId. The widget is skipped at codegen time.
```

#### Scenario: Dialog-mode aggregate with grid-multi widget gets warning + skip

- **WHEN** the codegen processes an aggregate with `front.detailMode: 'dialog'` AND a grid-multi widget
- **THEN** the codegen prints the `[grid-select-multiple-elements warning]` to stderr
- **AND** the emitted form does NOT include the widget element nor the per-widget I/O signals
- **AND** the form's FormGroup also excludes the property (consistent with view-mode)

#### Scenario: View-mode aggregate with grid-multi widget renders normally

- **WHEN** the codegen processes an aggregate with `front.detailMode: 'view'` (or unset, which defaults to `'view'`) AND a grid-multi widget
- **THEN** no warning is printed
- **AND** the form emits the per-widget I/O signals + the widget element + the orchestrator instantiation in the detail shell

## MODIFIED Requirements

### Requirement: `grid-select-multiple-elements.eta` partial

The codegen SHALL emit a working manager-pattern UI for `widget.type: 'grid-select-multiple-elements'` per the ADDED requirements above. The previous deferral (stub partial + `hasGridSelectMultipleField = false` hardcode + form-body filter + columns exclusion) introduced by `fix-codegen-template-emission-bugs` SHALL be reversed in this change. See design.md Decision 6 for the coupled reversal list.

In `view`-mode aggregates the widget MUST render with full functionality. In `dialog`-mode aggregates the codegen MUST print the warning and skip rendering (per the dialog-mode warning requirement above).

The partial `partials/relationships/grid-select-multiple-elements.eta` emits the `<au-grid-select-multiple-elements>` element with the manager-pattern bindings — 6 input bindings (`linkedData`, `linkedColumns`, `candidatesData`, `candidatesColumns`, `linkedIds`, `loading`) and 4 event re-emissions (`linkedStateChange`, `candidatesStateChange`, `linkRequested`, `unlinkRequested`). The element is wrapped in `@if (mode() === 'edit')`. Bindings reference the form's input/output signals (declared per the I/O contract requirement above), not `signalForm.controls`.

#### Scenario: Partial emits the manager element with manager-pattern bindings

- **WHEN** form-body dispatches a property with `widget.type: 'grid-select-multiple-elements'` to this partial
- **THEN** the rendered output contains `<au-grid-select-multiple-elements>` with the 6 input bindings and 4 event re-emissions
- **AND** the element is wrapped in `@if (mode() === 'edit')`
- **AND** does NOT contain any reference to `signalForm.controls`

#### Scenario: `grid-select-multiple-elements` widget is no longer deferred

- **WHEN** an aggregate declares `widget.type: 'grid-select-multiple-elements'` on a property
- **THEN** the codegen emits a working manager-pattern UI (per the ADDED requirements above), NOT a stub
- **AND** the form-body filter does NOT skip the widget in view mode
- **AND** `hasGridSelectMultipleField` returns its honest derivation (true when at least one such widget exists)
