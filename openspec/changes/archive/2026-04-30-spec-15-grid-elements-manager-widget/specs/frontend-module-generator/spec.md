## ADDED Requirements

### Requirement: `front.embedSupport` schema flag

The schema SHALL accept an optional `embedSupport: boolean` field inside
the `front` block of the module YAML. When `true`, the codegen generates
the embed-mode artifacts for that module (form-embed component, columns
embed factory, list-component with polymorphic mode). When `false` or
absent, generation is unchanged from the pre-SPEC-15 baseline.

#### Scenario: Module with embedSupport: true generates embed artifacts

- **WHEN** a module YAML declares `front.embedSupport: true`
- **THEN** the codegen emits `[mod]-form-embed.component.ts`, the
  `get{Module}EmbedColumns` factory in `[mod].columns.ts`, and the list
  component template gains `mode` / `parentFilter` / `parentDefaults` inputs

#### Scenario: Module without embedSupport generates as today

- **WHEN** a module YAML omits `front.embedSupport` or declares it `false`
- **THEN** the codegen emits the same files it emits today (no
  form-embed, no embed columns factory, no list mode polymorphism) —
  zero regression for non-embedable modules

### Requirement: Fail-fast validation when widget grid-elements-manager targets a non-embedable module

The generator SHALL fail-fast at codegen time when a property declares
`widget.type: grid-elements-manager` AND its `relationship.modulePath`
points to a module whose YAML does not declare `front.embedSupport: true`.
The error message SHALL identify the parent module, the property, the
target module path, and instruct the developer to add the flag and
regenerate the target module.

#### Scenario: Parent declares grid-elements-manager pointing to non-embedable target

- **WHEN** `iam/bounded-context.aurora.yaml` declares a property with
  `widget.type: grid-elements-manager` and
  `relationship.modulePath: iam/permission`, but
  `iam/permission.aurora.yaml` does not declare `front.embedSupport: true`
- **THEN** regenerating `iam/bounded-context` fails with an error that
  names the parent module, the property name, the target path, and the
  required action (add `front.embedSupport: true` to permission YAML and
  regenerate)

#### Scenario: Parent declares grid-elements-manager pointing to embedable target

- **WHEN** the same parent property targets a module whose YAML declares
  `front.embedSupport: true`
- **THEN** the regen succeeds and the partial emits the embedded list
  component reference

### Requirement: Cross-schema FK resolution

The generator SHALL resolve the foreign key from the parent to the child
by loading the child YAML and locating the property whose
`relationship.modulePath` matches the parent's modulePath AND
`relationship.type === 'many-to-one'`. The name of that property is the
FK field used by the partial for `parentFilter` and `parentDefaults`.

#### Scenario: FK resolved when child has many-to-one back-reference

- **WHEN** the parent is `iam/bounded-context` and the child is
  `iam/permission`, and the child YAML declares a property
  `boundedContextId` with `relationship.type: many-to-one` and
  `relationship.modulePath: iam/bounded-context`
- **THEN** the codegen identifies the FK field as `boundedContextId` and
  emits `parentFilter: { field: 'boundedContextId', value: bcId() }`

#### Scenario: Codegen errors when child lacks many-to-one back-reference

- **WHEN** the child YAML does not declare any `relationship` of type
  `many-to-one` pointing back to the parent
- **THEN** the regen of the parent fails with a clear error indicating
  the child must declare the back-reference for grid-elements-manager
  to work

### Requirement: Partial `grid-elements-manager.eta` emits embedded list

The generator SHALL provide a new partial
`src/templates/codegen/partials/relationships/grid-elements-manager.eta`
that emits the widget for the parent's detail shell:

```html
@if (mode() === 'edit') {
  <section hlmCard class="mt-4">
    <div hlmCardHeader>
      <h3 hlmCardTitle>{{ t('<bcKebab>.<childModKebab>.<ChildAggregatePluralPascal>') }}</h3>
    </div>
    <div hlmCardContent>
      <au-<childModKebab>-list
        mode="embed"
        [parentFilter]="{ field: '<fkField>', value: <parentIdSignal>() }"
        [parentDefaults]="{ <fkField>: <parentIdSignal>() }"
      />
    </div>
  </section>
}
```

The legacy partial `grid-elements-manager-web-component.eta` is REMOVED.

#### Scenario: Detail shell of parent includes the new partial in mode edit

- **WHEN** the parent declares `widget.type: grid-elements-manager` for
  property `permissions` and the parent is in mode `edit`
- **THEN** the rendered detail shell contains the `<section hlmCard>`
  with `<au-permission-list mode="embed">` inside `@if (mode() === 'edit')`

#### Scenario: Detail shell omits widget in mode new

- **WHEN** the parent is in mode `new`
- **THEN** the rendered detail shell does NOT include the widget — the
  parent has no id yet, no children can be associated

### Requirement: List-component polymorphism (mode embed)

When `front.embedSupport: true`, the generator SHALL extend the
`*-list.component.ts.eta` template with the polymorphic mode:

```typescript
readonly mode = input<'standalone' | 'embed'>('standalone');
readonly parentFilter = input<{ field: string; value: string } | null>(null);
readonly parentDefaults = input<Record<string, unknown> | null>(null);
```

In mode `embed`:

- The header (module title + module icon) is OMITTED.
- The breadcrumb is OMITTED.
- The "+New" button opens a dialog (with `<au-X-form-embed>` inside),
  forcing dialog-mode behavior independent of the child's `detailMode`.
- All queries (`paginate`, etc.) apply `parentFilter` as a persistent
  AND condition that the user CANNOT remove via the UI filters.
- The columns come from `getXEmbedColumns(...)` instead of
  `getXStandaloneColumns(...)`.
- The dialog's child form is `<au-X-form-embed>` (not `<au-X-form>`),
  receiving `parentValue` derived from `parentDefaults().{fkField}`.

In mode `standalone`, the list behaves identically to the pre-SPEC-15
baseline (header, breadcrumb, +New routes, no parentFilter, standalone
columns, child form is `<au-X-form>`).

#### Scenario: Standalone mode renders header and breadcrumb

- **WHEN** the list-component renders with `mode="standalone"` (default)
- **THEN** the rendered output contains the module header (title + icon)
  and the breadcrumb

#### Scenario: Embed mode hides header and breadcrumb

- **WHEN** the list-component renders with `mode="embed"`
- **THEN** the rendered output does NOT contain the header or breadcrumb;
  it starts directly with the toolbar + table

#### Scenario: Embed mode applies parentFilter persistently

- **WHEN** the list-component is in mode `embed` with
  `parentFilter: { field: 'boundedContextId', value: 'bc-123' }`
- **THEN** every paginate query sends a `where` clause that includes
  `boundedContextId === 'bc-123'` AND-ed with the user's filters; the
  user has no UI control to remove this constraint

#### Scenario: Embed mode +New uses dialog regardless of detailMode

- **WHEN** the list-component is in mode `embed` and the child YAML
  declares `front.detailMode: view`
- **THEN** the +New button opens a `<hlm-dialog>` (NOT a router
  navigation to `/<bc>/<mod>/new`)

### Requirement: Form-embed component template

When `front.embedSupport: true`, the generator SHALL emit
`[mod]-form-embed.component.ts` with selector `au-<mod>-form-embed`.
The form-embed component SHALL:

- Mirror the standalone form's contract (`initial`, `mode`, `save`,
  `cancel`, `submit()`) PLUS a required `parentValue: input.required<string>()`.
- Build its `signalForm` WITHOUT a control for the FK to the parent
  (the FK is injected programmatically at submit time).
- Inject the FK in the emitted save payload:
  `this.save.emit({ ...formValue, [fkField]: this.parentValue() } as T)`.
- Skip the imports of `<rel>Options` and `<rel>ItemToString` for the FK
  to the parent (they would be unused).
- Skip the validator block for the FK control (it does not exist in the
  FormGroup).

The standalone form template (`[mod]-form.component.ts.eta`) is unchanged.

#### Scenario: Form-embed signalForm does not include the FK control

- **WHEN** generating `permission-form-embed.component.ts` for child
  `iam/permission` with FK `boundedContextId` to parent `iam/bounded-context`
- **THEN** the emitted `signalForm` group has NO entry for
  `boundedContextId`

#### Scenario: Form-embed submit injects parentValue as FK

- **WHEN** the form-embed's submit() is called with a valid form
- **THEN** the emitted `save` event payload contains the FK populated
  with the value of `parentValue()`, even though the FK was not in the
  FormGroup

#### Scenario: Form-embed receives parentValue as required input

- **WHEN** a host instantiates `<au-permission-form-embed>` without
  binding `[parentValue]`
- **THEN** Angular raises a compile error (input.required missing)

### Requirement: Two columns factories when embedSupport is true

When `front.embedSupport: true`, the generator SHALL emit
`[mod].columns.ts` with TWO exported factory functions:

- `get{Module}StandaloneColumns({ translator })` — full column set,
  including the column for the FK to the parent (with the column showing
  the parent aggregate's display name via the FK→aggregate-name
  resolution).
- `get{Module}EmbedColumns({ translator })` — same column set, MINUS the
  FK to the parent (every row in embed view shares the same parent, so
  the column would be redundant).

For modules without `embedSupport: true`, only `get{Module}StandaloneColumns(...)`
is emitted.

#### Scenario: Embed columns exclude the parent FK column

- **WHEN** the codegen emits `permission.columns.ts` with `embedSupport: true`
- **THEN** `getPermissionEmbedColumns(...)` returns an array WITHOUT the
  column for `boundedContextId`, while `getPermissionStandaloneColumns(...)`
  includes it

#### Scenario: List-component picks the correct factory by mode

- **WHEN** the list-component renders in `mode="standalone"`
- **THEN** it consumes `getPermissionStandaloneColumns(...)`

- **WHEN** the list-component renders in `mode="embed"`
- **THEN** it consumes `getPermissionEmbedColumns(...)`

### Requirement: Layout integration with SPEC-12 (`widget.tab`) and SPEC-14 (`widget.span` ignored)

The widget SHALL respect SPEC-12's `widget.tab` system: if the property
declares `widget.tab`, the widget renders inside that tab; otherwise it
renders inline after the parent's form card. The widget IGNORES
`widget.span` (it is always full-width — a section, not a field).

`widget.detailSort` and `widget.isDetailHidden` apply normally (the
widget is treated as a "logical field" for ordering and hiding purposes).

#### Scenario: Widget renders in declared tab

- **WHEN** the property declares `widget.tab: 'permissions'`
- **THEN** the widget renders inside the `<hlm-tabs-content [id]="permissions">`
  panel, alongside any other fields in that tab

#### Scenario: Widget renders inline when no tab declared

- **WHEN** the property does not declare `widget.tab`
- **THEN** the widget renders as a sibling section AFTER the parent's
  form card (NOT as a field inside the form)

#### Scenario: widget.span ignored on grid-elements-manager

- **WHEN** the property declares `widget.span: 6` AND
  `widget.type: grid-elements-manager`
- **THEN** the widget renders full-width (the `span` value is ignored
  and a warning is emitted at codegen time)

### Requirement: Dialog-in-dialog restriction

The generator SHALL emit a console warning AND omit the widget from the
parent's emission when the parent declares `front.detailMode: dialog`
AND has any property with `widget.type: grid-elements-manager`. The user
sees a non-tabbed, non-widget dialog form and a warning explains why the
widget was skipped.

#### Scenario: Parent with detailMode dialog skips grid-elements-manager

- **WHEN** the parent has `front.detailMode: dialog` AND a property
  with `widget.type: grid-elements-manager`
- **THEN** the generator emits a warning naming the parent and the
  property, and the rendered dialog form DOES NOT include the widget

### Requirement: Removal of legacy artifacts

The generator SHALL NOT reference the legacy `grid-elements-manager`
artifacts after this change. The following artifacts are removed:

- `src/templates/codegen/partials/relationships/grid-elements-manager-web-component.eta`
  (Material legacy partial, replaced by `grid-elements-manager.eta`).
- `aurora-catalyst/frontend/src/@aurora/components/grid-elements-manager/`
  (5 files: component, actions-cell, spec, stories, index — orphan
  runtime that the new approach makes unused).

The generator SHALL emit no references to these paths after SPEC-15
lands.

#### Scenario: Legacy partial removed from CLI templates

- **WHEN** the SPEC-15 implementation lands
- **THEN** the file
  `src/templates/codegen/partials/relationships/grid-elements-manager-web-component.eta`
  does NOT exist

#### Scenario: Legacy runtime removed from aurora-catalyst

- **WHEN** the SPEC-15 implementation lands
- **THEN** the directory
  `aurora-catalyst/frontend/src/@aurora/components/grid-elements-manager/`
  does NOT exist
