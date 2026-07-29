## ADDED Requirements

### Requirement: Schema — `front.dialogWidth` attribute

Aggregate schemas SHALL accept an optional `front.dialogWidth` attribute, a named-token enum controlling the emitted width of the create/edit dialog. The permitted tokens are `sm`, `md`, `lg`, `xl`, and `full`; the default is `md`. The attribute only affects output when `front.detailMode: dialog`; in `view` mode it is inert (read by no template) and is neither an error nor a warning.

Each token maps to a fixed Tailwind arbitrary-value width class emitted onto `<hlm-dialog-content>` in `dialog-frame.eta`. Every class is a **definite, viewport-bounded** width of the form `w-[min(<vw>,<cap>)]` (or the capped `full` variant) so the dialog width can never become content-driven. The mapping is:

| Token | Emitted class |
| --- | --- |
| `sm` | `w-[min(92vw,28rem)] sm:max-w-none` |
| `md` (default) | `w-[min(92vw,42rem)] sm:max-w-none` |
| `lg` | `w-[min(92vw,56rem)] sm:max-w-none` |
| `xl` | `w-[min(92vw,72rem)] sm:max-w-none` |
| `full` | `w-[min(95vw,90rem)] sm:max-w-none` |

`sm:max-w-none` SHALL be present in every emitted class, for every token including `sm`. Rationale (confirmed via live browser verification, not merely by unit assertion — see the test-limitation note in `dialog-width-emission.test.ts`): Spartan's `HlmDialogContent` host carries a base `sm:max-w-md` (max-width: 448px) class. `width` and `max-width` are different CSS properties, so the `w-[min(...)]` utility alone does not override that host cap — `twMerge` only drops `sm:max-w-md` when a later `sm:max-w-*` utility is present in the merged class list. Without `sm:max-w-none`, every token except `sm` (which happens to equal 448px) would render silently clipped at 448px regardless of the token declared.

The token→class mapping SHALL be implemented as a pure helper `getDialogWidthClass(token)` in `src/generator/domain/dialog-width.ts`, backed by a `DIALOG_WIDTH` token map in `src/generator/domain/config.ts`, and re-exported through the `property-filters` barrel so it is reachable from templates as `it.filters.getDialogWidthClass(...)`. The class strings SHALL NOT be inlined in the `.eta` template.

The schema loader SHALL validate `dialogWidth` against the five tokens (unknown value → load-time error), default an unset value to `md`, and strip the value when it equals `md` before persisting a schema, so round-tripped schemas stay minimal.

The `md` token SHALL emit the class `w-[min(92vw,42rem)] sm:max-w-none`. This replaces the width class the template hard-coded before this change, `sm:max-w-2xl` — a content-driven, non-definite width that caused the dialog to visibly resize ("dance") as form contents changed. Regenerating an existing dialog module that does not declare `dialogWidth` therefore fixes the dance: the resulting diff (`sm:max-w-2xl` → `w-[min(92vw,42rem)] sm:max-w-none`) is the intended outcome of a regen, not a regression to avoid. No forced sweep of already-generated modules is required by this change — each module picks up the fix organically the next time it is regenerated for any reason.

#### Scenario: Default (unset) dialogWidth resolves to the md class, fixing the dance

- **WHEN** the codegen processes a `detailMode: dialog` aggregate that does not declare `front.dialogWidth`
- **THEN** the loader resolves `dialogWidth` to `md`
- **AND** the emitted `<hlm-dialog-content>` carries `w-[min(92vw,42rem)] sm:max-w-none`
- **AND** regenerating a module previously generated with the old `sm:max-w-2xl` literal replaces it with `w-[min(92vw,42rem)] sm:max-w-none`, fixing the width-dancing bug for that module

#### Scenario: Each token emits its mapped width class

- **WHEN** the codegen processes a `detailMode: dialog` aggregate declaring `front.dialogWidth: sm` (respectively `lg`, `xl`, `full`)
- **THEN** `getDialogWidthClass` returns `w-[min(92vw,28rem)] sm:max-w-none` (respectively `w-[min(92vw,56rem)] sm:max-w-none`, `w-[min(92vw,72rem)] sm:max-w-none`, `w-[min(95vw,90rem)] sm:max-w-none`)
- **AND** the emitted `<hlm-dialog-content>` carries exactly that class

#### Scenario: full token is ultrawide-capped

- **WHEN** the codegen processes an aggregate declaring `front.dialogWidth: full`
- **THEN** the emitted class is `w-[min(95vw,90rem)] sm:max-w-none` (capped at 90rem), NOT a bare `w-[95vw]`

#### Scenario: Unknown token is a load-time error

- **WHEN** a schema declares `front.dialogWidth: huge` (a value outside the five tokens)
- **THEN** the schema loader raises a validation error naming the offending value
- **AND** no code is generated for that schema

#### Scenario: md is stripped on persist

- **WHEN** a schema is loaded, defaulted, and re-persisted, and its resolved `dialogWidth` equals `md`
- **THEN** the persisted schema does NOT contain a `dialogWidth` attribute

#### Scenario: dialogWidth is inert in view mode

- **WHEN** an aggregate declares `front.detailMode: view` together with any `front.dialogWidth` value
- **THEN** the generator emits no dialog frame and reads no width class
- **AND** the loader raises neither an error nor a warning for the unused attribute

## MODIFIED Requirements

### Requirement: Shell frame partials (`view-frame.eta`, `dialog-frame.eta`)

The generator SHALL provide three Eta partials under
`src/templates/codegen/partials/form/`:

- `view-frame.eta` — emits the view-mode frame for forms without tabs:
  a toolbar with Cancel (`router.back()`) and Save (`f.submit()`) buttons
  above a `<section hlmCard>` containing `<div hlmCardHeader>` +
  `<div hlmCardContent><bc-form #f ... /></div>`.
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
  + `<hlm-dialog-footer>` with Cancel (`ctx.close()`) and Save (`f.submit()`) buttons.
  The `<hlm-dialog-content>` element SHALL carry the class
  `max-h-[90vh] <width-class> overflow-y-auto`, where `<width-class>` is the
  definite, viewport-bounded width resolved from `front.dialogWidth` via
  `it.filters.getDialogWidthClass(it.schema.front?.dialogWidth)` (default token
  `md` → `w-[min(92vw,42rem)] sm:max-w-none`). The width class SHALL NOT be a hard-coded
  literal in the template. `max-h-[90vh]` and `overflow-y-auto` are invariant.
  Dialog mode IGNORES tabs (per the dialog-mode-tabs warning requirement);
  `widget.tab` declarations on fields are still preserved in the schema
  but produce no tabs in dialog markup.

All partials SHALL use a template-reference variable (`#f`) on the form
element and call `f.submit()` from the Save button. The `<bc-form>` tag in
all partials SHALL receive `[initial]`, `[mode]`, `(save)`, and `(cancel)`
bindings from the shell that includes the partial.

The view-mode detail shell template SHALL include `view-frame.eta` when
the module has no tabs, OR `view-frame-tabbed.eta` when the module has
at least one `widget.tab`. The dialog-mode list shell template SHALL wrap
`dialog-frame.eta` inside its `<hlm-dialog>` element regardless of tab
declarations.

#### Scenario: view-frame includes form with template-ref and save button wired to submit()

- **WHEN** a view-mode detail component template (no tabs) includes `view-frame.eta`
- **THEN** the rendered output contains `<bc-...-form #f ... />` inside a `<section hlmCard>` and a `<button (click)="f.submit()">` in the toolbar

#### Scenario: view-frame-tabbed wraps form in hlm-tabs with N panels

- **WHEN** a view-mode detail component template (module has tabs `personal-data` and `security`) includes `view-frame-tabbed.eta`
- **THEN** the rendered output contains `<hlm-tabs>` with `<hlm-tabs-list>` containing two triggers, plus two `<hlm-tabs-content>` panels each with its own `<section hlmCard>` and the form body for that tab

#### Scenario: dialog-frame wraps form in hlm-dialog-content with ctx.close on cancel

- **WHEN** a dialog-mode list component template includes `dialog-frame.eta` inside `<hlm-dialog>`
- **THEN** the rendered output contains `<hlm-dialog-content *hlmDialogPortal="let ctx">`, `<bc-...-form #f ... />`, and `<hlm-dialog-footer>` with `(click)="ctx.close()"` on Cancel and `(click)="f.submit()"` on Save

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
