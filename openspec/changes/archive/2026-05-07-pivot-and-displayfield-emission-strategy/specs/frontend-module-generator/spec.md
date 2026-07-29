## ADDED Requirements

### Requirement: Schema — `front.displayField` attribute

Aggregate schemas SHALL accept an optional `front.displayField` attribute (string, default `'name'`). The attribute names a single property of the aggregate that holds its human-readable label. The codegen MUST resolve `displayField` to a property reference whenever a generated component needs to render the aggregate's display label — specifically: list-component delete confirmation toasts, FK column data accessors (when the FK targets this aggregate), and FK column header rendering (when no `templateDisplayField` is declared).

When `front.displayField` is unset, the codegen falls back to `'name'`. Aggregates that have no `name` property AND no `front.displayField` declaration produce code that references a missing property, which TypeScript's `tsc -p tsconfig.app.json` flags at compile time. The codegen does NOT perform a separate validation pass.

#### Scenario: Aggregate with explicit displayField references the named property

- **WHEN** the codegen processes an aggregate with `front.displayField: 'email'`
- **THEN** the emitted `<mod>-list.component.ts` delete confirmation reads `<modCamel>ToDelete()?.email` (NOT `?.name`)
- **AND** any FK column targeting this aggregate accesses `target.email` for its data
- **AND** the FK column header uses the `email`-based label (when no template is declared)

#### Scenario: Aggregate without explicit displayField defaults to 'name'

- **WHEN** the codegen processes an aggregate that has a `name` property and no `front.displayField` declaration
- **THEN** the emitted code references `<row>?.name`, `target.name`, etc., byte-equivalent to the pre-change output
- **AND** the regen produces zero diff for that aggregate

#### Scenario: Aggregate without name and without displayField fails compilation

- **WHEN** the codegen processes an aggregate with no `name` property AND no `front.displayField`
- **THEN** the emitted code references a missing property, and `tsc -p tsconfig.app.json` reports TS2339
- **AND** the developer is expected to declare `front.displayField` in the YAML to fix

### Requirement: Schema — `front.templateDisplayField` attribute

Aggregate schemas SHALL accept an optional `front.templateDisplayField` attribute (string, default falls back to `front.displayField`). The attribute is an interpolation template using `{fieldName}` placeholders that codegen substitutes with `<row>.<fieldName>` at emit time. Used wherever a composite display label is needed (e.g., FK column header rendering when the simple `displayField` is not enough).

The template grammar: `{<identifier>}` where `<identifier>` matches `[a-zA-Z_$][a-zA-Z0-9_$]*` (valid JS identifier). Anything else inside the template is literal text and SHALL be emitted verbatim. Nested braces, unescaped braces in literal text, and non-identifier names inside braces are NOT supported and SHALL be left as literal text.

When `front.templateDisplayField` is unset, the codegen renders display labels via `displayField` directly (no template — just the named property's value).

#### Scenario: Aggregate with templateDisplayField composes a multi-field label

- **WHEN** the codegen processes an aggregate with `front.templateDisplayField: '{code} - {name}'`
- **THEN** generated code that renders the aggregate's display label produces `${row.code} - ${row.name}` (or equivalent template syntax in the target language)
- **AND** literal hyphens / spaces in the template are preserved verbatim

#### Scenario: Aggregate without templateDisplayField uses displayField directly

- **WHEN** the codegen processes an aggregate with `front.displayField: 'email'` and no `front.templateDisplayField`
- **THEN** generated code that renders the aggregate's display label outputs the value of `email` directly, with no template interpolation

### Requirement: Pivot aggregates skip frontend list/detail/form/columns/routes emission

The codegen SHALL detect m2m-derived pivot aggregates structurally (an aggregate whose existence was synthesized from a many-to-many relationship declared in another aggregate's YAML) and SHALL NOT emit the following files for them:

- `<mod>-list.component.ts`
- `<mod>-detail.component.ts`
- `<mod>-form.component.ts`
- `<mod>-form-embed.component.ts`
- `<mod>-list-actions-cell.component.ts`
- `<mod>.columns.ts`
- Route entries in `routes.ts` (when emitted by the route codewriter)

The codegen SHALL continue to emit, for pivots:

- The pivot type in `aurora.types.ts` (consumed by the manager widget orchestrator).
- `<mod>.list-config.ts`, `<mod>.detail-config.ts`, `<mod>.graphql.ts` (consumed by `useRelationshipPivot` for membership operations).
- I18n keys for any column headers that the manager widget shows in its inner table.

Pivot detection is structural and universal — there is no schema flag to override. The Aurora domain rule is that pivots are NEVER first-class frontend subjects; they exist as backend storage and a typed surface, but their UI representation is the widget on the m2m field on one or both parent aggregates.

#### Scenario: Pivot aggregate skips component emission

- **WHEN** the codegen processes a pivot aggregate (e.g. `iam/permission-role` synthesized from `role.aurora.yaml::permissions` m2m declaration)
- **THEN** the codegen does NOT emit `permission-role-list.component.ts`, `permission-role-detail.component.ts`, `permission-role-form.component.ts`, `permission-role-form-embed.component.ts`, `permission-role-list-actions-cell.component.ts`, or `permission-role.columns.ts`
- **AND** the codegen DOES emit `permission-role.list-config.ts`, `permission-role.detail-config.ts`, `permission-role.graphql.ts`, and the `IamPermissionRole` type in `aurora.types.ts`

#### Scenario: Non-pivot aggregate is unaffected

- **WHEN** the codegen processes a non-pivot aggregate (e.g. `iam/role`)
- **THEN** the codegen emits the full set of files (list, detail, form, columns, etc.) as before

### Requirement: Codegen prints `[ORPHAN PIVOT FILES]` warning on regen

When the codegen detects pre-existing files in the destination directory that match the pivot's component-file paths but are no longer emitted (because of the pivot skip rule above), it SHALL print a `[ORPHAN PIVOT FILES]` warning listing the orphan files. The codegen SHALL NOT delete those files automatically.

The warning format:

```
[ORPHAN PIVOT FILES] <bc>/<pivot>/ — these files are no longer generated by the codegen. The aggregate is a pivot (auto-derived from a many-to-many relationship) and is not represented as a standalone module. Safe to delete:
  ✗ <list of orphan files>
  ✓ <list of files to keep>
```

The warning is always visible (red, not gated by `--verbose`).

#### Scenario: Existing project regenerates a previously-emitted pivot

- **WHEN** the codegen processes a pivot aggregate AND the destination directory contains files matching `<mod>-list.component.ts`, `<mod>-detail.component.ts`, etc.
- **THEN** the codegen prints `[ORPHAN PIVOT FILES]` listing each orphan file with a clear marker for safe-to-delete vs keep
- **AND** does NOT delete any of those files
- **AND** the developer is expected to `rm` the orphan files manually after reviewing the warning

### Requirement: `grid-select-multiple-elements` widget emits the manager-pattern bindings inside the form

The form template SHALL emit `<au-grid-select-multiple-elements>` inside the form body for each property declared with `widget.type: 'grid-select-multiple-elements'`, gated by `@if (mode() === 'edit')`. The widget bindings consume signal-based inputs declared on the form component, and the widget's events are forwarded as outputs the form re-emits to its shell parent.

For each property with this widget type, the form component SHALL declare:

- `linkedData<rel>: input<DataTableData<T<rel>Linked>>`
- `linkedColumns<rel>: input<DataTableColumnDef<T<rel>Linked>[]>`
- `candidatesData<rel>: input<DataTableData<T<rel>Candidate>>`
- `candidatesColumns<rel>: input<DataTableColumnDef<T<rel>Candidate>[]>`
- `linkedIds<rel>: input<Set<string>>`
- `loading<rel>: input<ManagerLoadingState>`
- `linkedStateChange<rel>: output<ServerTableState>`
- `candidatesStateChange<rel>: output<ServerTableState>`
- `linkRequested<rel>: output<string[]>`
- `unlinkRequested<rel>: output<string[]>`

Where `<rel>` is the camelCase relationship singular name (e.g. `permission` for the `permissions` m2m field, producing `linkedDataPermission`, etc., or — naming to be finalized in implementation — a per-relation prefix that disambiguates when multiple grid-multi widgets exist on the same form).

The form SHALL NOT include this property in `signalForm.controls`. Membership is mutated independently of the form's create/update lifecycle via instant API calls handled by the orchestrator at the shell level.

The detail shell template SHALL instantiate `useRelationshipPivot<TLinked, TCandidate, TPivot>({ parentId, parentField, childField, ...config })` per grid-multi widget on the aggregate, and SHALL bind the form's I/O to the orchestrator's signals and methods.

#### Scenario: Form with grid-multi widget excludes the property from FormGroup

- **WHEN** the codegen processes an aggregate with a property declared `widget.type: 'grid-select-multiple-elements'`
- **THEN** the emitted form's `signalForm: FormGroup = this.fb.group({ ... })` does NOT include a control for that property
- **AND** the form's submit value (`signalForm.value`) does NOT include the property
- **AND** the create/update mutation called from the shell does NOT include the property in its payload

#### Scenario: Form emits the widget element with manager-pattern bindings

- **WHEN** the form template renders a property with `widget.type: 'grid-select-multiple-elements'`
- **THEN** the rendered HTML contains `<au-grid-select-multiple-elements>` gated by `@if (mode() === 'edit')`
- **AND** the bindings include `[linkedData]`, `[linkedColumns]`, `[candidatesData]`, `[candidatesColumns]`, `[linkedIds]`, `[loading]` (input signal calls)
- **AND** the events `(linkRequested)`, `(unlinkRequested)`, `(linkedStateChange)`, `(candidatesStateChange)` re-emit via the form's outputs

#### Scenario: Detail shell instantiates the orchestrator and binds to form

- **WHEN** the codegen emits the detail shell for an aggregate with a grid-multi widget
- **THEN** the shell declares `useRelationshipPivot<TLinked, TCandidate, TPivot>({ parentId, parentField, childField, ... })` per grid-multi property
- **AND** the form template tag in the shell receives the orchestrator's signals as input bindings
- **AND** the form's `(linkRequested)` / `(unlinkRequested)` events are wired to `<orchestrator>.membership.link($event)` / `.unlink($event)` respectively

### Requirement: Manager widget renders only in `mode === 'edit'`

The form template SHALL gate the `<au-grid-select-multiple-elements>` element behind `@if (mode() === 'edit')`. In `mode === 'new'` the widget is hidden — membership operations require a `parentId` that does not yet exist, so rendering the widget would either show a non-functional UI or require complex local-buffering logic that is out of scope for this change.

The user flow for managing membership on a newly-created parent aggregate is: create parent in `mode === 'new'` → submit → navigate to edit (`mode === 'edit'`) → manage membership.

#### Scenario: New mode hides the manager widget

- **WHEN** a generated form is rendered with `mode() === 'new'`
- **THEN** no `<au-grid-select-multiple-elements>` element is present in the DOM for any grid-multi widget on the aggregate

#### Scenario: Edit mode renders the manager widget

- **WHEN** a generated form is rendered with `mode() === 'edit'` AND a `parentId` is available
- **THEN** the `<au-grid-select-multiple-elements>` element is present and operable
- **AND** link / unlink interactions trigger immediate API calls (not buffered until form submit)

## MODIFIED Requirements

### Requirement: List-component renders aggregate display label in delete confirmation toast

The `<mod>-list.component.ts` template SHALL render the deleted row's human-readable label in the delete confirmation toast using the aggregate's `front.displayField` (default `'name'`). The toast content emits `<modCamel>ToDelete()?.[displayFieldName]` where `displayFieldName` is resolved at codegen time from the schema.

When the aggregate's schema declares `front.templateDisplayField`, the toast SHALL use the template-interpolated form (substituting `{fieldName}` with `<modCamel>ToDelete()?.<fieldName>`).

#### Scenario: List delete toast renders the displayField value

- **WHEN** an aggregate with `front.displayField: 'email'` regenerates
- **THEN** the emitted `<mod>-list.component.ts` contains `{{ t('DeleteConfirmation', { name: <modCamel>ToDelete()?.email }) }}`
- **AND** does NOT contain `?.name` for that aggregate

#### Scenario: List delete toast for default-name aggregate is unchanged

- **WHEN** an aggregate has a `name` property and no explicit `front.displayField`
- **THEN** the emitted `<mod>-list.component.ts` contains `?.name` (byte-equivalent to pre-change)

### Requirement: FK column auto-include uses target's `displayField` for data accessor and label

The `<mod>.columns.ts` template, when emitting an FK column for a many-to-one relationship, SHALL resolve the target aggregate's `front.displayField` (default `'name'`) and use it for both the data accessor (`accessorKey: '<rel>.<displayField>'`) and the cell render. When the target aggregate declares `front.templateDisplayField`, the column header label SHALL use the template-interpolated form.

The pre-change requirement hardcoded `'name'`; this change makes the field reference dynamic per target aggregate. Aggregates whose target has `name` and no template are byte-equivalent to pre-change output.

#### Scenario: FK column to aggregate with email displayField

- **WHEN** an aggregate has a many-to-one FK to a target whose schema declares `front.displayField: 'email'`
- **THEN** the emitted column entry's `accessorKey` is `'<rel>.email'` (NOT `'<rel>.name'`)
- **AND** the cell renders the target's email value

#### Scenario: FK column to aggregate with composite template

- **WHEN** an aggregate has a many-to-one FK to a target whose schema declares `front.templateDisplayField: '{code} - {name}'`
- **THEN** the emitted column header label uses the template form (rendering the composite via the target's properties)
- **AND** the data accessor still references the primary `displayField` (or its first template field) for sorting / filtering purposes
