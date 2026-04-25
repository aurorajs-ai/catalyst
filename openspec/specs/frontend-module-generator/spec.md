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
own any chrome — no `<section hlmCard>`, no `<hlm-dialog-content>`, no
page header, no action buttons. Chrome and action buttons are the
responsibility of the shell that embeds the form.

It SHALL expose exactly this surface, using Angular's signal-based
`input()` / `output()` API (NOT the legacy `@Input()` / `@Output()` decorators),
to stay consistent with the rest of the Aurora runtime (prototype uses
signal inputs/outputs throughout):

```typescript
import { input, output } from '@angular/core';

readonly initial = input<T | null>(null);               // default null = "new"; object = "edit"
readonly mode = input.required<'new' | 'edit'>();       // required — shell must pass it explicitly (compile error otherwise)
readonly save = output<T>();                            // emits FormGroup value when submit() validates
readonly cancel = output<void>();                       // emitted when the shell requests cancel
submit(): void;                                          // public method; validates and emits `save` if valid, marks touched otherwise
```

`mode` is `input.required()` specifically so that a shell forgetting to
pass it becomes a compile-time error rather than a silent default.

The component SHALL be embeddable without modification in any of these shells:
the routed detail shell (view mode), the list-with-dialog shell (dialog mode),
and the SPEC-06 `grid-elements-manager` (relational child form).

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

### Requirement: Shell chrome partials (`card-chrome.eta`, `dialog-chrome.eta`)

The generator SHALL provide two Eta partials under
`src/templates/codegen/partials/form/`:

- `card-chrome.eta` — emits the view-mode chrome: a toolbar with Cancel
  (`router.back()`) and Save (`f.submit()`) buttons above a `<section hlmCard>`
  containing `<div hlmCardHeader>` + `<div hlmCardContent><bc-form #f ... /></div>`.
- `dialog-chrome.eta` — emits the dialog-mode chrome: `<hlm-dialog-content
  *hlmDialogPortal="let ctx">` wrapping `<hlm-dialog-header>` + `<bc-form #f ... />`
  + `<hlm-dialog-footer>` with Cancel (`ctx.close()`) and Save (`f.submit()`) buttons.

Both partials SHALL use a template-reference variable (`#f`) on the form
element and call `f.submit()` from the Save button. The `<bc-form>` tag in
both partials SHALL receive `[initial]`, `[mode]`, `(save)`, and `(cancel)`
bindings from the shell that includes the partial.

The view-mode detail shell template SHALL include `card-chrome.eta`. The
dialog-mode list shell template SHALL wrap `dialog-chrome.eta` inside its
`<hlm-dialog>` element.

#### Scenario: card-chrome includes form with template-ref and save button wired to submit()

- **WHEN** a view-mode detail component template includes `card-chrome.eta`
- **THEN** the rendered output contains `<bc-...-form #f ... />` inside a `<section hlmCard>` and a `<button (click)="f.submit()">` in the toolbar

#### Scenario: dialog-chrome wraps form in hlm-dialog-content with ctx.close on cancel

- **WHEN** a dialog-mode list component template includes `dialog-chrome.eta` inside `<hlm-dialog>`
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
that embeds the `dialog-chrome` partial, which in turn contains the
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
