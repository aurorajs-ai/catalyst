# Frontend Module Generator

## Purpose

This capability defines the contract between aggregate YAML schemas (`front.detailMode`) and the Angular feature templates emitted by the frontend module generator: which files are emitted (form / detail / list), their shape, and how the form component is shared across view-mode and dialog-mode shells via a stable contract.

## Requirements

### Requirement: Schema — `front.detailMode` field

The system SHALL accept an optional `front.detailMode` field in the aggregate
YAML schema with two admissible values: `'view'` (default when unset) or
`'dialog'`. Any other value SHALL be rejected at schema-load time with a
descriptive error naming the module and the offending value.

The field SHALL be defaulted to `'view'` by `addDefaults` only at read time,
and stripped back out by `stripDefaults` when persisting, so YAML stays clean
for modules that use the default.

#### Scenario: Unset detailMode defaults to view

- **WHEN** a module's YAML omits `front.detailMode`
- **THEN** the generator treats the module as if `detailMode: 'view'` was declared

#### Scenario: Explicit detailMode 'dialog' accepted

- **WHEN** a module declares `front: { detailMode: 'dialog' }`
- **THEN** the schema loads without error and emission follows the dialog branch

#### Scenario: Invalid detailMode value rejected

- **WHEN** a module declares `front: { detailMode: 'modal' }` (any value other than `view`/`dialog`)
- **THEN** the schema loader throws a `TypeError` naming the module and the invalid value

### Requirement: Emission matrix — which files are generated

The generator SHALL decide which module feature files to emit based on
`detailMode` alone:

| `detailMode`         | `*-form.component.ts`       | `*-detail.component.ts`         | `*-list.component.ts`                 |
|----------------------|-----------------------------|---------------------------------|---------------------------------------|
| `view` (default)     | emitted (fields populated)  | emitted (shell + `<au-form/>`)  | standalone list                       |
| `dialog`             | emitted (fields populated)  | NOT emitted                     | list + `<hlm-dialog>` + `<au-form/>`  |

`*-form.component.ts` SHALL be emitted in BOTH cells. Custom form bodies
are supported via the `AURORA:FORM-FIELDS-START/END` preservation region
inside `*-form.component.ts` — a separate `formMode` schema field is NOT
introduced because the region already provides full body customization with
byte-for-byte preservation across regens (see the preservation-regions spec).

#### Scenario: View mode emits detail shell importing the form

- **WHEN** a module has `detailMode: 'view'` (default)
- **THEN** the generator emits BOTH `*-form.component.ts` AND `*-detail.component.ts`, with the detail component importing and rendering `<au-module-form />`

#### Scenario: Dialog mode skips detail shell

- **WHEN** a module has `detailMode: 'dialog'`
- **THEN** the generator does NOT emit `*-detail.component.ts`; the list template embeds `<hlm-dialog>` and `<au-module-form />` instead

#### Scenario: Fields populated by default, customizable via preservation region

- **WHEN** a module is generated (either `detailMode` value) for the first time
- **THEN** `*-form.component.ts` is emitted with every allowed aggregate property rendered as its matching field partial inside the `AURORA:FORM-FIELDS-START/END` region

#### Scenario: Custom form body preserved across regens

- **WHEN** the developer edits the body inside `AURORA:FORM-FIELDS-START/END` (adds, removes, or reorders fields, or authors a fully bespoke layout) and regenerates
- **THEN** the edited body is preserved byte-for-byte per the preservation-regions contract; the rest of `*-form.component.ts` (imports, class, `submit()`) is re-emitted from the template

### Requirement: `*-form.component.ts` contract

The emitted form component SHALL be a DUMB component that owns its
`FormGroup`, validators, and the `<form>` body layout (the field grid). It
SHALL NOT own mutations (no `useGraphqlDetail`, no Apollo) AND SHALL NOT
own any frame — no `<section hlmCard>`, no `<hlm-dialog-content>`, no
page header, no action buttons. Chrome and action buttons are the
responsibility of the shell that embeds the form.

It SHALL expose this surface, using Angular's signal-based `input()` /
`output()` API (NOT the legacy `@Input()` / `@Output()` decorators), to stay
consistent with the rest of the Aurora runtime:

```typescript
import { input, output } from '@angular/core';

readonly initial = input<T | null>(null);               // default null = "new"; object = "edit"
readonly mode = input.required<'new' | 'edit'>();       // required — shell must pass it explicitly (compile error otherwise)
readonly save = output<T>();                            // emits FormGroup value when submit() validates
readonly cancel = output<void>();                       // emitted when the shell requests cancel
submit(): void;                                          // public method; validates and emits `save` if valid, marks touched otherwise

// Per relational property — added by SPEC-09
readonly <relSingularName>Options = input<TargetAggregate[]>([]);
// Additionally, when widget.type is grid-select-element or
// grid-select-multiple-elements, the form gains a Columns input:
readonly <relSingularName>Columns = input<DataTableColumnDef<TargetAggregate>[]>([]);
```

For each aggregate property whose `widget.type` is one of the 5
relational types (`select`, `multiple-select`, `async-search-select`,
`grid-select-element`, `grid-select-multiple-elements`), the form component
SHALL declare an additional `input<T[]>()` named `<relSingularName>Options`
where `relSingularName` is the camelCase form of `relationship.singularName`
(or `relationship.field` as fallback for many-to-one). The form does NOT load
these values — the shell, fed by the route resolver, passes them in.

For relations using `grid-select-element` or `grid-select-multiple-elements`,
the form SHALL ALSO declare `<relSingularName>Columns: input<DataTableColumnDef<T>[]>([])`
because those Spartan components require `[columns]` as `input.required`. The
shell sources the columns from the target aggregate's
`get<TargetPascal>BaseColumns({ translator })` factory (already shipped in
SPEC-06).

`mode` is `input.required()` specifically so that a shell forgetting to
pass it becomes a compile-time error rather than a silent default.

The component SHALL be embeddable without modification in any of these shells:
the routed detail shell (view mode), the list-with-dialog shell (dialog mode),
and the SPEC-06 `grid-elements-manager` (relational child form, deferred to
SPEC-10 in production).

#### Scenario: Form does not import Apollo or detail config

- **WHEN** the generator emits `*-form.component.ts`
- **THEN** the file does NOT import `useGraphqlDetail`, any Apollo symbol, or `*_DETAIL_CONFIG`

#### Scenario: Mode is passed explicitly, not derived

- **WHEN** the parent shell wants to clone an existing row as a new record
- **THEN** it can pass `[initial]="existingRow"` together with `[mode]="'new'"` and the form treats it as a new record, not an edit

#### Scenario: Submit emits form value when valid

- **WHEN** a shell calls the form's public `submit()` method and `signalForm.valid` is true
- **THEN** the component emits `(save)` with the current FormGroup value; it does NOT call any mutation

#### Scenario: Submit is a no-op when invalid

- **WHEN** a shell calls `submit()` and `signalForm.valid` is false
- **THEN** the component does NOT emit `(save)`; it marks invalid controls as touched so field-level validation messages appear

#### Scenario: Cancel emits without side effects

- **WHEN** the user clicks the cancel button
- **THEN** the component emits `(cancel)` with no payload; it does NOT navigate or close any dialog

#### Scenario: Form gains options input per relational widget

- **WHEN** an aggregate has a property with `widget.type: 'select'` (or any other relational type) and `relationship.singularName: 'boundedContext'` (or `relationship.field` for many-to-one)
- **THEN** the emitted form component declares `readonly boundedContextOptions = input<IamBoundedContext[]>([])` alongside the other inputs

#### Scenario: Form without relational widgets has no relation inputs

- **WHEN** an aggregate has no relational `widget.type` (e.g. a pivot or a flat aggregate)
- **THEN** the emitted form component declares ONLY `initial`, `mode`, `save`, `cancel`, `submit` — no `*Options` inputs

### Requirement: Shell frame partials (`view-frame.eta`, `dialog-frame.eta`)

The generator SHALL provide two Eta partials under
`src/templates/codegen/partials/form/`:

- `view-frame.eta` — emits the view-mode frame: a toolbar with Cancel
  (`router.back()`) and Save (`f.submit()`) buttons above a `<section hlmCard>`
  containing `<div hlmCardHeader>` + `<div hlmCardContent><bc-form #f ... /></div>`.
- `dialog-frame.eta` — emits the dialog-mode frame: `<hlm-dialog-content
  *hlmDialogPortal="let ctx">` wrapping `<hlm-dialog-header>` + `<bc-form #f ... />`
  + `<hlm-dialog-footer>` with Cancel (`ctx.close()`) and Save (`f.submit()`) buttons.

Both partials SHALL use a template-reference variable (`#f`) on the form
element and call `f.submit()` from the Save button. The `<bc-form>` tag in
both partials SHALL receive `[initial]`, `[mode]`, `(save)`, and `(cancel)`
bindings from the shell that includes the partial.

The view-mode detail shell template SHALL include `view-frame.eta`. The
dialog-mode list shell template SHALL wrap `dialog-frame.eta` inside its
`<hlm-dialog>` element.

#### Scenario: view-frame includes form with template-ref and save button wired to submit()

- **WHEN** a view-mode detail component template includes `view-frame.eta`
- **THEN** the rendered output contains `<bc-...-form #f ... />` inside a `<section hlmCard>` and a `<button (click)="f.submit()">` in the toolbar

#### Scenario: dialog-frame wraps form in hlm-dialog-content with ctx.close on cancel

- **WHEN** a dialog-mode list component template includes `dialog-frame.eta` inside `<hlm-dialog>`
- **THEN** the rendered output contains `<hlm-dialog-content *hlmDialogPortal="let ctx">`, `<bc-...-form #f ... />`, and `<hlm-dialog-footer>` with `(click)="ctx.close()"` on Cancel and `(click)="f.submit()"` on Save

### Requirement: `*-detail.component.ts` becomes a thin shell (view mode only)

In `detailMode: 'view'`, the detail component SHALL delegate field rendering
entirely to `<bc-module-form />` and SHALL delegate data-access (find, create,
update, loading, error) entirely to the `useAggregateShell` composable. It
SHALL NOT declare a `FormGroup`, validators, `signalModel`, or field markup.

#### Scenario: Detail component holds no form definition

- **WHEN** the generator emits `*-detail.component.ts` in view mode
- **THEN** the file does NOT contain `FormBuilder`, `signalForm`, `signalModel`, or a `<form>` element; the body of `<bc-module-form />` appears in the template

#### Scenario: Detail component wires save/cancel handlers

- **WHEN** the detail component renders the form
- **THEN** the template binds `(save)="onSave($event)"` and `(cancel)="onCancel()"`, and the class delegates these to `shell.save(value, mode())` and `router.navigate([listRoute])`

### Requirement: `*-list.component.ts` embeds dialog in dialog mode

When `detailMode: 'dialog'`, the list template SHALL include an `<hlm-dialog>`
that embeds the `dialog-frame` partial, which in turn contains the
`<bc-module-form>`. The `<hlm-dialog>` wrapper SHALL bind state via the
Spartan convention:

- `[state]="dialogOpen() ? 'open' : 'closed'"` (string, NOT boolean `[open]`)
- `(closed)="dialogOpen.set(false)"` (event name is `closed`, NOT `close`)

The list component SHALL expose state to:

- Track whether the dialog is open (`signal<boolean>`)
- Track the `mode` passed to the form (`'new' | 'edit'`)
- Track the `initial` value passed to the form (`T | null`)
- Open the dialog in `'new'` mode (e.g. from a "Create" button) with `initial = null`
- Open the dialog in `'edit'` mode (e.g. from a row-level "Edit" action) AFTER calling
  `shell.fetchForEdit(row.id)` to hydrate `initial` with the complete aggregate
- Close the dialog on `(cancel)` and after a successful `(save)`

When `detailMode: 'view'`, the list template SHALL NOT include any dialog
markup; the "Create"/"Edit" actions SHALL navigate to `/new` and `/edit/:id`
via `routerLink` as they do pre-SPEC-08.

#### Scenario: Dialog list wires open/close + mode/initial state

- **WHEN** the generator emits `*-list.component.ts` for a module with `detailMode: 'dialog'`
- **THEN** the component declares `dialogOpen`, `dialogMode`, `dialogInitial` signals and emits an `<hlm-dialog>` with `[state]="dialogOpen() ? 'open' : 'closed'"` and `(closed)="dialogOpen.set(false)"`, and imports `HlmDialogImports` from `@spartan-ng/helm/dialog`

#### Scenario: Row edit fetches full aggregate before opening

- **WHEN** the user triggers edit on a row in dialog mode
- **THEN** the component awaits `shell.fetchForEdit(row.id)`, assigns the result to `dialogInitial`, sets `dialogMode = 'edit'`, and opens the dialog (the row data from the list is NOT reused directly, because it may be missing relational includes)

#### Scenario: View mode list has no dialog markup

- **WHEN** a module has `detailMode: 'view'` (default)
- **THEN** the list template does NOT contain `hlm-dialog` or `<bc-...-form />`; the create action is an `<a routerLink="new">` and row edit navigates to `/edit/:id`

### Requirement: Target route shape per `detailMode` (documentation only — not enforced by SPEC-08)

SPEC-08 SHALL NOT modify the route emitter. Per-module route entries in this
codebase are generated by a `ts-morph`-based codewriter, not by any `.eta`
template, and SPEC-08 leaves both the codewriter and `routes.ts.eta`
untouched. A follow-up change SHALL make the codewriter honour `detailMode`
as described below; this requirement freezes the target contract so the
follow-up has a stable acceptance bar.

Target shapes (for the follow-up change, not enforced by SPEC-08):

- `view` (default): emit three routes — `''` → list, `'new'` → detail shell with `mode: 'new'` resolver, `'edit/:id'` → detail shell with `mode: 'edit'` resolver.
- `dialog`: emit ONE route — `''` → list. No `/new`, no `/edit/:id`; the detail shell is not emitted and not routable.

#### Scenario: SPEC-08 does not alter route emission

- **WHEN** SPEC-08 is applied and route generation runs
- **THEN** the generated routes file is byte-identical to its pre-SPEC-08 output for the same module set, regardless of `detailMode` (the codewriter has not yet been updated; that is tracked by a follow-up change)

#### Scenario: Target shape serves as contract for follow-up change

- **WHEN** the follow-up change that updates the route codewriter lands
- **THEN** its acceptance criteria SHALL be that modules with `detailMode: 'view'` produce `''` + `'new'` + `'edit/:id'` entries, and modules with `detailMode: 'dialog'` produce only `''`

### Requirement: `useAggregateShell` composable in `@aurora/lib/`

The runtime library SHALL publish a `useAggregateShell<T>` composable at
`aurora-catalyst/frontend/src/@aurora/lib/use-aggregate-shell.ts`. This file
is HAND-AUTHORED and lives in the Aurora frontend runtime, NOT in the CLI
templates; the CLI does not emit or touch it.

The composable SHALL expose, at minimum:

- `fetchForEdit(id: string): Promise<T>` — standardized fetch that includes all relations configured in `detailConfig` (covers includes, relational fields)
- `save(value: T, mode: 'new' | 'edit'): Promise<void>` — dispatches create when `mode === 'new'`, update when `mode === 'edit'`
- `loading: Signal<boolean>` — reflects any in-flight mutation or fetch
- `error: Signal<Error | null>` — last error from save/fetch, cleared on next success

The composable SHALL accept a `{ listConfig, detailConfig }` options object
sourced from the module's generated `*.list-config.ts` and `*.detail-config.ts`.

The same composable SHALL be consumed, byte-identically, by both the
view-mode detail shell and the dialog-mode list shell — the generated code
must not branch on `detailMode` when calling it.

Unit tests covering each exposed method SHALL ship alongside the composable.

#### Scenario: Save dispatches create vs update by mode

- **WHEN** a caller invokes `shell.save(value, 'new')`
- **THEN** the composable calls the `create` mutation from `detailConfig`; when invoked with `'edit'`, it calls `update`

#### Scenario: fetchForEdit returns full aggregate

- **WHEN** a caller invokes `shell.fetchForEdit(id)`
- **THEN** the composable returns the full aggregate including configured relational includes (not just the shallow row shape from the list query)

#### Scenario: Same composable used by detail shell and list dialog

- **WHEN** comparing the `useAggregateShell` call site in a generated detail component versus a generated list component (dialog mode) for the same module
- **THEN** both pass the same `{ listConfig, detailConfig }` options and consume the same `{ loading, error, fetchForEdit, save }` surface

### Requirement: Preservation region `AURORA:FORM-FIELDS` relocates to form component

The generator SHALL declare the `AURORA:FORM-FIELDS-START` / `AURORA:FORM-FIELDS-END`
preservation region inside `*-form.component.ts` (NOT `*-detail.component.ts`).
The region SHALL wrap the rendered field body produced by `form-body.eta`.

The system SHALL NOT perform any automated migration of user-edited region
bodies from the old host file to the new host file. Developers upgrading to
SPEC-08 with a pre-existing custom `FORM-FIELDS` body inside a detail component
MUST copy that body into the new form component manually before regenerating.

The CLI SHALL emit `[REGION DROPPED] <detail-component-path>: FORM-FIELDS`
on the first regeneration after SPEC-08 (as per existing preservation-regions
semantics) so the developer is made aware the detail-hosted body was abandoned.

#### Scenario: New emission places region in form file

- **WHEN** the generator emits a fresh module
- **THEN** the `AURORA:FORM-FIELDS-START`/`END` markers appear inside `*-form.component.ts` and do NOT appear in `*-detail.component.ts`

#### Scenario: Upgrade regeneration flags dropped region in detail

- **WHEN** a module is regenerated on a working copy where the previous generation hosted `AURORA:FORM-FIELDS` inside `*-detail.component.ts`
- **THEN** the CLI emits `[REGION DROPPED] <detail-file>: FORM-FIELDS` and writes a fresh form file with the standard populated field body inside the new region

### Requirement: Zero regression for pre-SPEC-08 projects

The generator SHALL produce runtime behavior indistinguishable from the
pre-SPEC-08 generator for any module whose YAML has `detailMode` unset (or
set to `'view'`): identical list, identical detail routing, identical form
layout, identical create / edit / cancel flows. The only observable
difference SHALL be that the form body now lives in a separate
`*-form.component.ts` file instead of inside `*-detail.component.ts`.

#### Scenario: Default-mode regeneration preserves runtime behavior

- **WHEN** a module with no `detailMode` override is regenerated
- **THEN** manual smoke testing (create, open edit, save, cancel, delete, list filters) in the app shell behaves identically to the pre-SPEC-08 output

#### Scenario: Default-mode routes file unchanged in shape

- **WHEN** comparing the generated routes file for a default-mode bounded context before and after SPEC-08
- **THEN** the emitted route shapes (`''` → list, `'new'` → detail with `mode: 'new'`, `'edit/:id'` → detail with `mode: 'edit'`) are preserved

### Requirement: Relational `widget.type` dispatch in `form-body.eta`

The generator SHALL dispatch each aggregate property whose `widget.type`
is one of `select`, `multiple-select`, `async-search-select`,
`grid-select-element`, or `grid-select-multiple-elements` to its corresponding
partial under `partials/relationships/`, via the shared form body partial
(`src/templates/codegen/partials/form/form-body.eta`). The dispatch SHALL run
BEFORE the basic-type dispatch (varchar / int / boolean / etc.) so that a
relational widget declared on an `id`-typed FK is rendered as a relationship
partial rather than as a numeric input.

The id filter that today drops every `type: 'id'` property MUST be relaxed:
properties with `type: 'id'` AND a non-null `widget` SHALL pass through to the
dispatch. Properties with `type: 'id'` and no `widget` continue to be filtered
out (legacy behavior — the primary key field on most aggregates).

#### Scenario: FK id with `widget.type: select` reaches the relationship dispatch

- **WHEN** an aggregate property has `type: 'id'`, `relationship: { ... }`, and `widget: { type: 'select' }`
- **THEN** `form-body.eta` includes `partials/relationships/select.eta` for that property and emits a Spartan dropdown bound to the FK control

#### Scenario: PK id without widget is still filtered out

- **WHEN** an aggregate property has `type: 'id'`, `primaryKey: true`, and no `widget`
- **THEN** `form-body.eta` skips the property (legacy filter behavior preserved for primary keys)

#### Scenario: Relational dispatch precedes basic-type dispatch

- **WHEN** a property has `type: 'varchar'` AND `widget.type: 'select'` (hypothetical mismatch)
- **THEN** the relationship partial wins — `form-body.eta` does NOT fall through to `partials/fields/varchar-field.eta`

### Requirement: Spartan-migrated `select.eta` partial

The generator SHALL provide `src/templates/codegen/partials/relationships/select.eta`
that emits a Spartan-ng `<hlm-select>` (no Material Design markup). The partial
SHALL bind:

- `formControlName` to the kebab-case property name (FK column name).
- `<hlm-select-content>` populated by `@for` over the relation's options input
  signal (`<relSingularName>Options()`).
- Each `<hlm-select-item>` SHALL set `[value]="option.id"` and render
  `option.name` (or whatever `displayField` the relation declares — fallback
  to `name`).

The partial SHALL be wrapped in `<hlm-field>` + `<label hlmFieldLabel>` so that
field-level error rendering is consistent with the basic-type partials.

#### Scenario: select partial emits Spartan markup, not Material

- **WHEN** the generator emits `select.eta` for a module with a `boundedContextId` FK
- **THEN** the rendered output contains `<hlm-select>`, `<hlm-select-trigger>`, `<hlm-select-content>`, and `<hlm-select-item>` tags; it does NOT contain `<mat-form-field>`, `<mat-select>`, or `<mat-option>`

#### Scenario: select partial uses options input signal

- **WHEN** a partial is included for a relation with singular name `boundedContext`
- **THEN** the rendered output contains `@for (option of boundedContextOptions(); ...)` reading the `<bcSingularName>Options` input signal of the form component

### Requirement: Spartan-migrated `multiple-select.eta` partial

The generator SHALL provide `src/templates/codegen/partials/relationships/multiple-select.eta`
that emits a `<hlm-select>` with the `multiple` attribute. The bound FormControl
SHALL accept `string[]` (FK ids array). All other behavior matches `select.eta`
(options come from the relation's input signal, items render `[value]="option.id"`).

#### Scenario: multiple-select partial emits multiple attribute

- **WHEN** the partial is included for a many-to-many relation
- **THEN** the rendered `<hlm-select>` has `multiple` attribute and the underlying FormControl is initialized as `string[]`

### Requirement: `async-search-select.eta` partial

The generator SHALL provide `src/templates/codegen/partials/relationships/async-search-select.eta`
that emits the `<aurora-async-select-search>` component (from
`aurora-catalyst/frontend/src/@aurora/components/async-select-search/`). The
partial SHALL bind the FormControl via the `[value]` / `(valueChange)` pattern
(the component is a dumb pure-input/output — it does NOT support
`formControlName`). On `(valueChange)`, the partial sets the FormControl value
and calls `markAsDirty()` to keep parity with form-state validation. The
partial SHALL also wire `(searchChange)` to a host method (the form template
emits a `<rel>Search` handler that filters the in-memory options).

The partial SHALL be the chosen dispatch for relations with cardinality
many-to-one and large option sets where a paginated/searchable dropdown is
preferred over a simple `<hlm-select>`. The choice between `select.eta` and
`async-search-select.eta` is 100 % manual via the YAML's `widget.type` field
— the generator does NOT decide automatically.

#### Scenario: async-search-select partial emits aurora-async-select-search

- **WHEN** the partial is included for a many-to-one relation with `widget.type: 'async-search-select'`
- **THEN** the rendered output contains `<aurora-async-select-search>` with the relation's options/search inputs wired

### Requirement: `grid-select-element.eta` partial

The generator SHALL provide `src/templates/codegen/partials/relationships/grid-select-element.eta`
that emits the `<aurora-grid-select-element>` component (many-to-one with a
table-style selector). Bindings: `[value]/(valueChange)` for the selected FK
id (the component does NOT accept `formControlName`); `[columns]` sourced from
the per-relation columns input signal `<relSingularName>Columns`; `[options]`
sourced from the per-relation options input signal `<relSingularName>Options`.
On `(valueChange)`, the partial updates the FormControl and calls `markAsDirty()`.

#### Scenario: grid-select-element partial emits aurora-grid-select-element

- **WHEN** a partial is included for a many-to-one with `widget.type: 'grid-select-element'`
- **THEN** the rendered output contains `<aurora-grid-select-element>` with the proper bindings

### Requirement: `grid-select-multiple-elements.eta` partial

The generator SHALL provide `src/templates/codegen/partials/relationships/grid-select-multiple-elements.eta`
that emits `<aurora-grid-select-multiple-elements>` for many-to-many relations
where the developer prefers a multi-row table selector over the simpler
`multiple-select`. Same `[value]/(valueChange)` pattern as `grid-select-element`,
except `[value]` is `string[]` and `(valueChange)` emits `string[]`. The
`[columns]` input is sourced from the same per-relation
`<relSingularName>Columns` input signal.

#### Scenario: grid-select-multiple-elements partial emits the right component

- **WHEN** a partial is included for a many-to-many with `widget.type: 'grid-select-multiple-elements'`
- **THEN** the rendered output contains `<aurora-grid-select-multiple-elements>` with the proper bindings

### Requirement: Form component receives one `<rel>Options` input per relational property

The generator SHALL declare, for every aggregate property with a relational
`widget.type` (one of the 5 listed above), a signal-based input named
`<relSingularName>Options` on the emitted `*-form.component.ts`, typed as
`<TargetAggregate>[]`, where `relSingularName` is the camelCase form of
`relationship.singularName` (or `relationship.field` as fallback for
many-to-one relationships). The shell that embeds the form MUST pass the
option list (loaded by the route resolver). The form remains dumb regarding
data fetching — it does NOT call `useGraphqlList` or any Apollo client; it
only consumes the input signal.

#### Scenario: form gains one input per relational widget

- **WHEN** an aggregate has two relational FKs (e.g. `boundedContextId` with `select` and `roleId` with `select`)
- **THEN** the emitted `*-form.component.ts` declares `readonly boundedContextOptions = input<IamBoundedContext[]>([])` AND `readonly roleOptions = input<IamRole[]>([])`

#### Scenario: form does not own data fetching for relations

- **WHEN** the generator emits a form with relational inputs
- **THEN** the file does NOT import `useGraphqlList`, `useGraphqlPaginate`, or any list fetcher; it only declares the input signals and lets the shell pass values

#### Scenario: pivot form without relational widgets has no relation inputs

- **WHEN** an aggregate has only basic-type fields and no FK with `widget`
- **THEN** the emitted `*-form.component.ts` declares NO `<rel>Options` inputs (zero regression for non-relational modules)

### Requirement: Form template extends conditional imports for relational types

The form component template's conditional imports SHALL recognize each
relational `widget.type` and import only the dependencies that are
actually used:

- `select` or `multiple-select` present → import `HlmSelectImports` from
  `@spartan-ng/helm/select` AND `BrnSelectImports` from `@spartan-ng/brain/select`.
- `async-search-select` present → import the
  `AsyncSelectSearchComponent` (or its public name) from `@aurora`.
- `grid-select-element` present → import `GridSelectElementComponent` from `@aurora`.
- `grid-select-multiple-elements` present → import
  `GridSelectMultipleElementsComponent` from `@aurora`.

A module without any relational `widget.type` SHALL NOT import any of
these symbols (zero regression for non-relational modules; pivot tables stay
import-clean).

#### Scenario: select-only module imports only select primitives

- **WHEN** a module has one FK with `widget.type: 'select'` and no other relational types
- **THEN** the emitted form imports `HlmSelectImports` and `BrnSelectImports` but does NOT import the SPEC-06 components

#### Scenario: pivot module imports no relational dependencies

- **WHEN** a pivot aggregate has only `id` PKs and FKs without `widget`
- **THEN** the emitted form imports NO Spartan select primitives and NO SPEC-06 components

### Requirement: Resolver pre-loads options for each relational property

The generated route resolver SHALL pre-load the option list for every aggregate
property with a relational `widget.type`. The resolver returns these
under stable keys in `route.snapshot.data` (naming convention:
`<relSingularName>Options`). The shell reads them and forwards them to the form
component's matching input signals.

The resolver SHALL run the option queries in parallel (e.g. via `forkJoin`)
together with the existing aggregate-by-id query, so the route waits for ONE
combined emission instead of N sequential roundtrips.

#### Scenario: resolver loads aggregate + options in parallel

- **WHEN** the route resolver runs for a module with two relational FKs
- **THEN** the resolver issues three GraphQL queries in parallel (the aggregate fetch + two option lists) and returns when all three resolve

#### Scenario: shell forwards options from resolver to form

- **WHEN** the detail shell renders `<au-<mod>-form>`
- **THEN** the shell binds each `<rel>Options` input from `route.snapshot.data['<relSingularName>Options']`

### Requirement: Renamed relationship partials drop `-field` and `-web-component` suffixes

The generator SHALL use unsuffixed names for the relationship partials in
`src/templates/codegen/partials/relationships/`: `select.eta`,
`multiple-select.eta`, `async-search-select.eta`, `grid-select-element.eta`,
`grid-select-multiple-elements.eta`. The legacy Material partials
(`select-web-component.eta`, `multiple-select-web-component.eta`,
`grid-elements-manager-web-component.eta`,
`async-search-multiple-select-web-component.eta`,
`grid-select-element-web-component.eta`,
`grid-select-multiple-elements-web-component.eta`) SHALL be removed during
SPEC-09, with the exception that any partial whose target type is deferred to
a future SPEC (e.g. `grid-elements-manager`) MAY remain temporarily to avoid
losing reference markup, but SHALL NOT be referenced from `form-body.eta`.

The legacy filename suffix `-web-component` is retained ONLY in the deferred
`grid-elements-manager-web-component.eta` reference file. New partials never
carry the suffix.

#### Scenario: form-body.eta references unsuffixed partial names

- **WHEN** dispatch fires for a property with `widget.type: 'select'`
- **THEN** the include path is `partials/relationships/select` (not `select-field` and not `select-web-component`)
