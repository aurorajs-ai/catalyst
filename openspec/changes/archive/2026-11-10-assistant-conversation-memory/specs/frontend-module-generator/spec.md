## MODIFIED Requirements

### Requirement: `*-list.component.ts` embeds dialog in dialog mode

When `detailMode: 'dialog'`, the list template SHALL include an `<hlm-dialog>`
that embeds the `dialog-frame` partial, which in turn contains the
`<bc-module-form>`. The `<hlm-dialog>` wrapper SHALL bind state via the
Spartan convention:

- `[state]="dialogOpen() ? 'open' : 'closed'"` (string, NOT boolean `[open]`)
- `(closed)="dialogOpen.set(false)"` (event name is `closed`, NOT `close`)

The generated `<hlm-dialog>` SHALL NOT close on an outside pointer event, so a click outside the
dialog does not close it nor discard the values typed in its form. It SHALL still close with Cancel,
the X button and Escape.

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

#### Scenario: An outside click does not close the generated dialog

- **WHEN** a generated form dialog is open with typed values and the user clicks outside it
- **THEN** the dialog stays open and the typed values are kept

#### Scenario: The generated dialog still closes by its own controls

- **WHEN** a generated form dialog is open and the user presses Cancel, the X button or Escape
- **THEN** the dialog closes
