## MODIFIED Requirements

### Requirement: Shell frame partials (`view-frame.eta`, `dialog-frame.eta`)

The generator SHALL provide three Eta partials under
`src/templates/codegen/partials/form/`:

- `view-frame.eta` — emits the view-mode frame for forms without tabs:
  a toolbar with a Cancel (`router.back()`) button and a Save button
  (`type="submit"`, associated to the form element via the HTML `form`
  attribute) above a `<section hlmCard>` containing `<div hlmCardHeader>` +
  `<div hlmCardContent><bc-form #f ... /></div>`. For a module with
  `hasCustomFields: true`, `view-frame.eta` SHALL NOT emit that
  `<section hlmCard>`: the form is placed directly below the toolbar and
  the form component owns its card(s), because whether it renders flat or
  tabbed is only known at runtime (see `custom-field-value-frontend`). The
  card the form emits in its flat shape SHALL carry the same header keys
  (`<ModulePascal>Details`, `<ModulePascal>DetailsDescription`) and the same
  field-count width class the frame would have emitted.
- `view-frame-tabbed.eta` — emits the view-mode frame for forms with tabs:
  a toolbar with Cancel/Save buttons above a `<hlm-tabs>` wrapper
  containing `<hlm-tabs-list>` (one trigger per tab with translation key +
  error badge) and N `<hlm-tabs-content>` panels (each panel containing
  its own `<section hlmCard>` with header/content for the fields of that
  tab). The form reference `#f` is shared across panels — there is a
  single `<bc-form #f>` instance whose `<form [formGroup]>` body is split
  visually by tabs but logically remains one FormGroup.
- `dialog-frame.eta` — emits the dialog-mode frame: `<hlm-dialog-content
  *hlmDialogPortal="let ctx">` wrapping `<hlm-dialog-header>` + `<bc-form #f ... />`
  + `<hlm-dialog-footer>` with a Cancel (`ctx.close()`) button and a Save
  button (`type="submit"`, associated to the form element via the HTML
  `form` attribute).
  The `<hlm-dialog-content>` element SHALL carry the class
  `max-h-[90vh] <width-class> overflow-y-auto`, where `<width-class>` is the
  definite, viewport-bounded width resolved from `front.dialogWidth` via
  `it.filters.getDialogWidthClass(it.schema.front?.dialogWidth)` (default token
  `md` → `w-[min(92vw,42rem)] sm:max-w-none`). The width class SHALL NOT be a hard-coded
  literal in the template. `max-h-[90vh]` and `overflow-y-auto` are invariant.
  Dialog mode IGNORES tabs (per the dialog-mode-tabs warning requirement);
  `widget.tab` declarations on fields are still preserved in the schema
  but produce no tabs in dialog markup.

The form component's `<form>` element (emitted by `form-body.eta`) SHALL
carry `id="<mod>-form"` (embed variant: `id="<mod>-form-embed"`),
`novalidate`, and `(submit)="$event.preventDefault(); submit()"`, so that
pressing Enter inside a text control triggers the browser's implicit
submission. Each partial's Save button SHALL be `type="submit"` with a
`form` attribute referencing that id — association via the HTML `form`
attribute is valid across DOM boundaries, and the button's `[disabled]`
gate (invalid / pristine / loading) remains authoritative for BOTH click
and Enter. Both sides of the id pairing SHALL be resolved through
`it.filters.getFormHtmlId` (`src/generator/domain/form-id.ts`) — never a
hardcoded literal. Partials SHALL keep a template-reference variable
(`#f`) on the `<bc-form>` tag for the Save button's `[disabled]` binding,
and the `<bc-form>` tag in all partials SHALL receive `[initial]`,
`[mode]`, `(save)`, and `(cancel)` bindings from the shell that includes
the partial.

The view-mode detail shell template SHALL include `view-frame.eta` when
the module has no tabs, OR `view-frame-tabbed.eta` when the module has
at least one `widget.tab`. The dialog-mode list shell template SHALL wrap
`dialog-frame.eta` inside its `<hlm-dialog>` element regardless of tab
declarations.

#### Scenario: view-frame includes form with template-ref and submit-type save button

- **WHEN** a view-mode detail component template (no tabs) includes `view-frame.eta`
- **THEN** the rendered output contains `<bc-...-form #f ... />` inside a `<section hlmCard>` and a Save `<button type="submit" form="<mod>-form">` in the toolbar carrying the `[disabled]` gate

#### Scenario: view-frame leaves the card to a hasCustomFields form

- **WHEN** a view-mode detail component template (no tabs) of a `hasCustomFields` module includes `view-frame.eta`
- **THEN** the rendered output contains `<bc-...-form #f ... />` with no enclosing `<section hlmCard>`, and the rendered form component emits a `<section hlmCard>` with the `<ModulePascal>Details` header in its flat shape

#### Scenario: view-frame-tabbed wraps form in hlm-tabs with N panels

- **WHEN** a view-mode detail component template (module has tabs `personal-data` and `security`) includes `view-frame-tabbed.eta`
- **THEN** the rendered output contains `<hlm-tabs>` with `<hlm-tabs-list>` containing two triggers, plus two `<hlm-tabs-content>` panels each with its own `<section hlmCard>` and the form body for that tab

#### Scenario: dialog-frame wraps form in hlm-dialog-content with ctx.close on cancel

- **WHEN** a dialog-mode list component template includes `dialog-frame.eta` inside `<hlm-dialog>`
- **THEN** the rendered output contains `<hlm-dialog-content *hlmDialogPortal="let ctx">`, `<bc-...-form #f ... />`, and `<hlm-dialog-footer>` with `(click)="ctx.close()"` on Cancel and `type="submit" form="<mod>-form"` (embed branch: `form="<mod>-form-embed"`) on Save, carrying the `[disabled]` gate

#### Scenario: dialog-frame width class comes from the resolved dialogWidth token

- **WHEN** the generator renders `dialog-frame.eta` for a module whose resolved `front.dialogWidth` is `lg`
- **THEN** the emitted `<hlm-dialog-content>` class is `max-h-[90vh] w-[min(92vw,56rem)] sm:max-w-none overflow-y-auto`
- **AND** the width segment is produced by `it.filters.getDialogWidthClass(...)`, not a literal in the template

#### Scenario: Detail template chooses correct frame based on hasTabs

- **WHEN** the generator emits a detail component for a module without tabs
- **THEN** the detail template includes `view-frame.eta` (existing behavior)

#### Scenario: Detail template chooses tabbed frame when tabs declared

- **WHEN** the generator emits a detail component for a module with at least one `widget.tab`
- **THEN** the detail template includes `view-frame-tabbed.eta` instead of `view-frame.eta`

### Requirement: `HlmTabsImports` conditional import

The form template SHALL import `HlmTabsImports` from `@spartan-ng/helm/tabs`
ONLY when the form can render tabs: when the module declares at least one
`widget.tab` and is not in dialog mode, OR when the module has
`hasCustomFields: true` and is not in dialog mode (a group with `isTab`
creates tabs at runtime). The form-embed template SHALL keep importing it
only for declared `widget.tab`, since it never creates group-tabs.
Otherwise the import is omitted (zero regression for non-tabbed forms).

The same conditional drives the import of `computed` and `signal` from
`@angular/core` (if not already imported for another reason), used by the
`activeTab` signal and the `<X>HasErrors` computeds.

#### Scenario: Tabbed module imports HlmTabsImports

- **WHEN** a module has at least one `widget.tab`
- **THEN** the emitted form imports `HlmTabsImports` from `@spartan-ng/helm/tabs` AND lists it in the `@Component.imports` array

#### Scenario: A view-mode hasCustomFields module imports HlmTabsImports

- **WHEN** a view-mode module with `hasCustomFields: true` declares no `widget.tab`
- **THEN** the emitted form imports `HlmTabsImports` AND lists it in the `@Component.imports` array

#### Scenario: A dialog-mode hasCustomFields module does NOT import HlmTabsImports

- **WHEN** a dialog-mode module with `hasCustomFields: true` declares no `widget.tab`
- **THEN** the emitted form does NOT import `HlmTabsImports`

#### Scenario: Non-tabbed module does NOT import HlmTabsImports

- **WHEN** a module has no `widget.tab` declared anywhere and no `hasCustomFields`
- **THEN** the emitted form does NOT import `HlmTabsImports`

## ADDED Requirements

### Requirement: A hasCustomFields form compiles and is covered in every tab shape

The generator SHALL keep the generated form and form-embed of a `hasCustomFields` module compiling in each of the three shapes: view mode without `widget.tab`, view mode with `widget.tab`, and dialog mode. Each shape SHALL be covered by a generator test that renders the template and typechecks the output, and each template change of this capability SHALL be asserted by at least one generator test.

#### Scenario: The three shapes typecheck

- **WHEN** the generator test suite renders the form of a `hasCustomFields` module without tabs, with YAML tabs, and in dialog mode
- **THEN** each rendered form typechecks with no diagnostics

#### Scenario: The generator suite stays green

- **WHEN** `pnpm cli:test` runs after the template changes
- **THEN** every test passes, including the pre-existing form, tab and custom-field tests
