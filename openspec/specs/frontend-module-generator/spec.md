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

### Requirement: Emission matrix — which files are generated

The generator SHALL decide which module feature files to emit based on
`detailMode` alone:

| `detailMode`         | `*-form.component.ts`       | `*-detail.component.ts`         | `*-list.component.ts`                 |
|----------------------|-----------------------------|---------------------------------|---------------------------------------|
| `view` (default)     | emitted (fields populated)  | emitted (shell + `<au-form/>`)  | standalone list                       |
| `dialog`             | emitted (fields populated)  | NOT emitted                     | list + `<hlm-dialog>` + `<au-form/>`  |

`*-form.component.ts` SHALL be emitted in BOTH cells. The field body is plain
template markup (no preservation region) — custom edits are reconciled via the
`.origin` flow on regen: a user-modified form diverges from its lock, so the
regen emits a `.origin` proposal, and the developer applies their custom hunk
on top of the accepted template via `catalyst origin diff`.

#### Scenario: View mode emits detail shell importing the form

- **WHEN** a module has `detailMode: 'view'` (default)
- **THEN** the generator emits BOTH `*-form.component.ts` AND `*-detail.component.ts`, with the detail component importing and rendering `<au-module-form />`

#### Scenario: Dialog mode skips detail shell

- **WHEN** a module has `detailMode: 'dialog'`
- **THEN** the generator does NOT emit `*-detail.component.ts`; the list template embeds `<hlm-dialog>` and `<au-module-form />` instead

#### Scenario: Fields populated by default, customizable via the .origin flow

- **WHEN** a module is generated (either `detailMode` value) for the first time
- **THEN** `*-form.component.ts` is emitted with every allowed aggregate property rendered as its matching field partial in the form body

#### Scenario: Custom form body reconciled via .origin on regen

- **WHEN** the developer has edited `*-form.component.ts` (adds, removes, or reorders fields, or authors a fully bespoke layout) and regenerates
- **THEN** the regen produces a `.origin` proposal because the modified file diverges from its lock; the developer reconciles via `catalyst origin diff`, re-applying their custom hunk on top of the re-emitted template

### Requirement: `*-form.component.ts` contract

The emitted form component SHALL be a DUMB component that owns its FormGroup, validators, and the `<form>` body layout (the field grid), and SHALL emit that field body as PLAIN template markup — NOT wrapped in any `AURORA:FORM-FIELDS` preservation region. The component SHALL NOT own mutations (no `useGraphqlDetail`, no Apollo) and SHALL NOT own any frame (no `<section hlmCard>`, no `<hlm-dialog-content>`, no page header, no action buttons). Chrome and action buttons are the responsibility of the shell that embeds the form. The field block is reconciled across regenerations through the standard `.origin` flow, identical to every other generated file — there is no per-region merge.

It SHALL expose this surface, using Angular's signal-based `input()` / `output()` API:

```typescript
readonly initial = input<T | null>(null);               // default null = "new"; object = "edit"
readonly mode = input.required<'new' | 'edit'>();       // required — shell must pass it explicitly (compile error otherwise)
readonly save = output<T>();                            // emits the model value when submit() validates
readonly cancel = output<void>();                       // emitted when the shell requests cancel
submit(): void;                                          // public; validates and emits `save` if valid, marks touched otherwise

// Per relational property — one options input
readonly <relSingularName>Options = input<TargetAggregate[]>([]);

// Embedded-i18n modules only (isI18n fields, i18nStrategy !== 'table') — see below
readonly editLang = input<string>(environment.lang.base);
```

The field markup produced by `form-body.eta` SHALL appear directly inside the `<ng-container *transloco>` of the component template, with no `<!-- #region AURORA:FORM-FIELDS-START -->` / `<!-- #endregion AURORA:FORM-FIELDS-END -->` delimiters. `mode` remains `input.required()` so a shell forgetting to pass it is a compile-time error. The public form-component I/O is otherwise unchanged from the pre-change contract, EXCEPT for embedded-i18n modules (below) and for modules that declare `hasAssistant: true` (below).

For a module with at least one `isI18n: true` field under `i18nStrategy: 'embedded'` (the default), the form SHALL additionally expose `readonly editLang = input<string>(environment.lang.base)` — the locale slice being edited. Embedded stores the full per-locale map (e.g. `labelI18n`) on the aggregate's own row, and the GraphQL contract exposes ONLY that map key, never the raw scalar; the form edits ONE locale at a time. For each `isI18n` field, the Signal Forms model SHALL keep the SCALAR control name (e.g. `label: string`) as the editable field, but SHALL initialize it as `<field>Map[editLang()] ?? <field>Map[environment.lang.base] ?? <default>` — slicing the target locale first, falling back to the BASE-language slice as an editable guide (so creating a translation of an existing row starts with the original text, mirroring the table-strategy guide UX), and only then the field's normal empty default. `submit()` SHALL merge the edited value back into a COPY of the original map, keyed by `editLang()` — removing the locale key entirely when the value is emptied/`null`, so the server-recomputed `translatedLocales` stays truthful. When the shell does not bind `[editLang]`, it defaults to `environment.lang.base`. `i18nStrategy: 'table'` modules and non-i18n modules do NOT get `editLang` — their form is unaffected by this paragraph.

For a module that declares `hasAssistant: true`, the form SHALL register itself with the assisted-form registry when it opens, exposing its Signal Forms model, and SHALL unregister when it closes. The registration SHALL follow what the YAML declares and nothing else: a property that declares `hasAssistant: false`, and every `password` or `encrypted` property, SHALL be registered as excluded from the snapshot values. A module that does not declare `hasAssistant: true` SHALL generate a form with no reference to the registry, byte-for-byte as before this paragraph. The framework SHALL NOT infer the flag for a module from the flag of another.

#### Scenario: Embedded-i18n form exposes editLang and slices/merges the per-locale map

- **WHEN** a module has at least one `isI18n: true` field and `i18nStrategy: 'embedded'` (the default)
- **THEN** the form emits `readonly editLang = input<string>(environment.lang.base)`; the model initializer slices each `isI18n` field's control from its per-locale map at `editLang()`, falling back to the base-language slice as an editable guide when the target locale is absent; and `submit()` merges the edited value back into a copy of the original map, removing the locale key when the value is emptied, never emitting the raw scalar key in the save payload

#### Scenario: Table-strategy and non-i18n forms do not gain editLang

- **WHEN** a module has `i18nStrategy: 'table'`, or has no `isI18n: true` fields at all
- **THEN** the form is emitted exactly as it was before the embedded-i18n fix — no `editLang` input, no map slicing/merging

#### Scenario: Field body is emitted without preservation-region markers

- **WHEN** the generator emits `*-form.component.ts` for any module
- **THEN** the rendered field body sits directly inside `<ng-container *transloco>` and the file contains NO `AURORA:FORM-FIELDS-START` or `AURORA:FORM-FIELDS-END` markers

#### Scenario: A customized form body is reconciled via `.origin`

- **WHEN** a developer edits the field body of an emitted `*-form.component.ts` and regenerates the module
- **THEN** the regeneration produces an `.origin` carrying the new template body (because the file diverged from its lock `integrity`), and the developer reconciles it with `catalyst origin diff/accept/reject` — the body is NEVER overwritten in place

#### Scenario: Form does not import Apollo or detail config

- **WHEN** the generator emits `*-form.component.ts`
- **THEN** the file does NOT import `useGraphqlDetail`, any Apollo symbol, or `*_DETAIL_CONFIG`

#### Scenario: Submit emits form value when valid

- **WHEN** a shell calls the form's public `submit()` method and the form is valid
- **THEN** the component emits `(save)` with the current model value; it does NOT call any mutation

#### Scenario: A form of a module with the flag registers with the registry

- **WHEN** the generator emits `*-form.component.ts` for a module that declares `hasAssistant: true`
- **THEN** the form registers with the assisted-form registry when it opens and unregisters when it closes

#### Scenario: Excluded and masked properties are registered as excluded

- **GIVEN** a module with `hasAssistant: true` whose property `internalNote` declares `hasAssistant: false` and which has a `password` property
- **WHEN** the generator emits its form
- **THEN** both properties are registered as excluded from the snapshot values

#### Scenario: A module without the flag generates exactly as before

- **WHEN** the generator emits `*-form.component.ts` for a module that does not declare `hasAssistant: true`
- **THEN** the file has no reference to the assisted-form registry and is identical to what the generator emitted before this change

#### Scenario: The flag of a parent does not reach its children

- **WHEN** a module declares `hasAssistant: true` and a child module it embeds does not
- **THEN** the form of the child module generates with no reference to the registry

### Requirement: The form component locks a create-only property in edit mode

The generated `*-form.component.ts` MUST honor a `createOnly: true` property differently depending on
the EFFECTIVE mode it is operating in: the required `mode` input (`'new' | 'edit'`, the route mode,
used for the verb and the title) refined by an optional `transportMode` input (`'new' | 'edit'`, the
create/update TRANSPORT the emitted payload must honor) via `(this.transportMode() ?? this.mode())`.
`transportMode` is bound only on the standalone form, by the detail view frames
(`partials/form/view-frame.eta:139`, `partials/form/view-frame-tabbed.eta:129`), from the detail
component's `effectiveMode()`, and only for embedded-i18n aggregates. The embed form declares
`transportMode` too, but no template binds it, so its gating falls back to `mode()`. Both forms
gate on `(this.transportMode() ?? this.mode())`.

- in `new` EFFECTIVE mode the property SHALL be treated exactly as an ordinary writable property —
  rendered as a control, present in the model type and initializer, carrying every validator it would
  otherwise carry (including `required` when `nullable: false`), and counted in the visible field
  list that drives the column spans and the last-row auto-expand;
- in `edit` EFFECTIVE mode the SAME emitted component SHALL disable the control.

Disabling SHALL be emitted through the form library's `disabled()` primitive, alongside the existing
conditional `disabled()` statement the generator already emits for non-i18n fields in translation
mode. A read-only marker MUST NOT be used instead: it was MEASURED in this project that the
read-only marker is silently dropped on non-native controls, so the field would stay editable with
no error anywhere.

The property SHALL remain in the model type and initializer in BOTH modes, so the current value is
displayed in edit mode rather than vanishing from the form.

There SHALL be exactly ONE emitted component for both modes — the generator MUST NOT emit a second,
edit-specific form component or a second model shape.

#### Scenario: New mode renders an enabled, validated control

- **WHEN** the form component is emitted for an aggregate with a non-nullable `createOnly` property and rendered in `new` mode
- **THEN** the control SHALL be rendered and enabled
- **AND** its `required` validator, its visual required marker and its `aria-required` attribute SHALL be present

#### Scenario: Edit mode disables the control through `disabled()`

- **WHEN** the same component's effective mode (`transportMode() ?? mode()`) is `edit`
- **THEN** the emitted component SHALL apply `disabled()` to that property's path, conditioned on the effective mode
- **AND** it SHALL contain no read-only marker standing in for the disabling

#### Scenario: The property stays in the model in both modes

- **WHEN** the model type and initializer are emitted for that aggregate
- **THEN** the `createOnly` property SHALL be declared and initialized, exactly as an ordinary writable property

#### Scenario: The property counts toward the layout

- **WHEN** the column spans and the last-row auto-expand are computed for the form body
- **THEN** the `createOnly` property SHALL be part of the visible field list, unlike a `readOnly` property, which is filtered out

### Requirement: The emitted save payload omits a create-only property in edit mode

The generated form MUST OMIT a `createOnly` property's key from the object it emits on `save` when
the EFFECTIVE mode (`transportMode() ?? mode()`) is `edit`, and MUST include it when the effective
mode is `new`. The emitted payload SHALL omit the key entirely in edit mode; it MUST NOT carry the
key with a `null`, `undefined` or empty-string value.

Omitting is normative, not cosmetic. MEASURED: the template emits the WHOLE model today, so without
this exclusion an edit would send a field the update input no longer declares — a GraphQL
unknown-field validation error over GraphQL, and the pipeline's `400` over REST. Sending an explicit
`null` would fail as well, because the pipeline enforces `nullable: false` on a key that is present.

The same behavior SHALL apply to the embed form component, which shares the model and the save
contract.

#### Scenario: Edit-mode payload omits the key

- **WHEN** the generated form emits its `save` payload in `edit` mode for an aggregate with a `createOnly` property
- **THEN** the payload object SHALL NOT contain that property as a key

#### Scenario: New-mode payload carries the key

- **WHEN** the same form emits its `save` payload in `new` mode
- **THEN** the payload object SHALL contain that property with the value the user supplied

#### Scenario: The key is omitted, never nulled

- **WHEN** the edit-mode payload is emitted
- **THEN** the property SHALL NOT appear with a `null`, `undefined` or empty-string value

#### Scenario: Embed form applies the same exclusion

- **WHEN** the embed form component is emitted for the same aggregate
- **THEN** it SHALL omit the key from its edit-mode payload exactly as the standalone form

#### Scenario: An aggregate without the flag emits an unchanged payload

- **WHEN** the form component is emitted for an aggregate declaring no `createOnly` property
- **THEN** the emitted `save` payload SHALL be identical to the one emitted before this capability existed

### Requirement: The embed form gates its parent-FK injection by the same effective mode

The generated embed form component (`*-form-embed.component.ts`) MUST gate the parent id it injects
into the emitted payload — as the many-to-one FK property linking the nested record to its parent —
by the same effective mode as every other `createOnly` property, when that FK property is ITSELF
`createOnly: true`: injected when the effective mode (`transportMode() ?? mode()`) is `new`, omitted
when it is `edit`. An aggregate whose parent FK does not declare `createOnly` keeps injecting it in
every effective mode, unchanged.

A `createOnly` FK reaches this state only through a many-to-one relationship (`type: 'id'` plus a
`relationship` block): the schema loader refuses `createOnly` on every `relationship`-TYPED property
(many-to-many, or a one-to-many/one-to-one navigation property), so the flag can never land on a
property with no scalar field-schema entry for the runtime guard to attach to.

#### Scenario: New-mode payload still injects the parent FK

- **WHEN** the embed form's effective mode is `new` and its parent FK property declares `createOnly: true`
- **THEN** the emitted payload SHALL include the parent FK with the current parent's id

#### Scenario: Edit-mode payload omits the create-only parent FK

- **WHEN** the embed form's effective mode is `edit` and its parent FK property declares `createOnly: true`
- **THEN** the emitted payload SHALL NOT include the parent FK key

#### Scenario: A non-create-only parent FK is unaffected

- **WHEN** the embed form's parent FK property does not declare `createOnly`
- **THEN** the emitted payload SHALL include the parent FK in every effective mode, exactly as before this capability existed

### Requirement: Canonical validation-message pipe scaffold and form import

The scaffold (`catalyst init`, `@aurora/pipes/`) SHALL provide two validation-message pipes:

- **`ValidationMessagePipe`** (canonical, Signal Forms) — class in `validation-message.pipe.ts`,
  selector `signalValidationMessage`, hosts the shared motor: `VALIDATION_MESSAGE_RULES` token,
  `DEFAULT_VALIDATION_RULES` (EXTENDED — covers both classic Reactive Forms keys `minlength`/
  `maxlength` with `requiredLength` payload AND Signal Forms keys `minLength`/`maxLength` with
  same-named payload, plus the shared `required`/`min`/`max`/`email`/`pattern` entries),
  `provideValidationMessages()`, and the `ValidationMessageRule`/`ValidationMessageRules` types.
- **`ValidationMessageLegacyPipe`** (Reactive Forms, legacy) — class in
  `validation-message-legacy.pipe.ts`, selector `validationMessage`, imports its motor from
  the canonical file (`VALIDATION_MESSAGE_RULES` from `./validation-message.pipe`), does NOT
  re-declare the motor.

The scaffold barrel `@aurora/pipes/index.ts` SHALL export both pipes plus `to-options.pipe`.

The codegen (`*-form.component.ts` and `*-form-embed.component.ts` templates) SHALL import
`ValidationMessagePipe` (canonical, Signal Forms) from `@aurora` — NOT `SignalValidationMessagePipe`
— in both the TypeScript `import` statement and the `@Component.imports` array, whenever the
module has at least one non-boolean field (`hasNonBooleanField`). This closes the drift between
scaffold and codegen: what the codegen imports MUST exist in the scaffold barrel.

The `signalValidationMessage` selector emitted by `partials/form/field-errors.eta` SHALL remain
unchanged (Fase 2 deferred change); the canonical pipe retains that selector, so the binding
resolves without modification.

#### Scenario: Scaffold barrel exports canonical pipe

- **WHEN** a project is initialised with `catalyst init`
- **THEN** `@aurora/pipes/index.ts` exports `ValidationMessagePipe` (canonical, Signal Forms)
  from `./validation-message.pipe` AND `ValidationMessageLegacyPipe` (Reactive Forms, legacy)
  from `./validation-message-legacy.pipe`

#### Scenario: Codegen form imports canonical pipe name for non-boolean modules

- **WHEN** the generator emits `*-form.component.ts` or `*-form-embed.component.ts` for a module
  that has at least one non-boolean field
- **THEN** the emitted file imports `ValidationMessagePipe` from `@aurora` and lists it in
  `@Component.imports`; it does NOT import `SignalValidationMessagePipe`

#### Scenario: Codegen form does not import any validation pipe for boolean-only modules

- **WHEN** the generator emits `*-form.component.ts` for a module where every field is boolean
- **THEN** neither `ValidationMessagePipe` nor `SignalValidationMessagePipe` appears in the
  `@aurora` import or `@Component.imports`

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

### Requirement: Relation sections MAY be placed in form tabs through `widget.tab`

A `grid-elements-manager` or `grid-select-multiple-elements` property that declares `widget.tab`
SHALL render its section card INSIDE that tab of the detail form's tab strip. The tab list SHALL
come from ONE domain function, `getFormTabs` (`property-filters.ts`), which marks each tab `fields`
or `relations` (a tab whose every visible property is a relation section is a `relations` tab; a tab
that mixes both fails generation, see the scenario "Mixed tab fails generation"). Order and label rules are those of field tabs: first appearance
after the `detailSort` sort, label key `<bc>.<mod>.<TabPascal>`.

The form component SHALL render, for each relation tab, a trigger and a panel only when `mode()` is
`'edit'`; the panel SHALL hold `<ng-content select="[auFormTab=<tabId>]" />`. The `hlmTabs` element
SHALL be the outer element, and the `<form>` SHALL wrap ONLY the field panels and the custom-field
group panels: relation panels SHALL sit after the `<form>`, still inside `hlmTabs`. The shell Save
button keeps its `form="<mod>-form"` association. A relation tab SHALL NOT emit a `<tab>HasErrors`
computed, an error badge, or a `findFirstTabWithErrors` entry. The form's initial `activeTab` SHALL
be the first tab that has fields, and the custom-field capture form (section groups) SHALL be placed
in that tab.

The detail shell SHALL project each relation card of a relation tab into `<au-<mod>-form>` inside an
element carrying `auFormTab="<tabId>"`, reusing the same card markup it emits below the form. A
relation WITHOUT `widget.tab` SHALL render exactly as without
the feature: a card below the form. `form-embed` SHALL ignore relation tabs entirely. The generator
SHALL fail generation, before any file is written, when a tab mixes fields and relation sections.

#### Scenario: Relation tab renders a projection slot outside the form, in edit mode only

- **WHEN** the form component is rendered for a module with a `grid-elements-manager` property whose `widget.tab` is `contacts` and a field tab `detail`
- **THEN** the `detail` panel is inside the `<form>`
- **AND** the `contacts` trigger and panel are each wrapped in `@if (mode() === 'edit')`, the panel sits after `</form>` and contains `<ng-content select="[auFormTab=contacts]" />`
- **AND** no `contactsHasErrors` computed exists

#### Scenario: Form opens on the first tab with fields

- **WHEN** the tab order after `detailSort` is `contacts` (relation tab), `detail` (fields tab)
- **THEN** `activeTab` is initialised to `'detail'`

#### Scenario: Detail shell projects the relation card into its tab

- **WHEN** the detail shell is rendered for a module with a `grid-select-multiple-elements` property whose `widget.tab` is `members`
- **THEN** the card appears between `<au-<mod>-form ...>` and `</au-<mod>-form>` inside an element with `auFormTab="members"`
- **AND** no card for it is rendered below the form

#### Scenario: Relation without widget.tab is unchanged

- **WHEN** a relation section declares no `widget.tab`, or declares a tab that also holds fields
- **THEN** its card renders below the form with the same markup as before this requirement, and the form tag stays self-closing when nothing is projected

#### Scenario: Mixed tab fails generation

- **WHEN** a tab holds both fields and a relation section (and `detailMode` is not `dialog`)
- **THEN** generation throws a `[widget.tab ERROR]` naming `<bc>/<module>`, the tab id and the relation properties, and tells the developer to give each relation section its own tab id

#### Scenario: form-embed ignores relation tabs

- **WHEN** `form-embed` is rendered for a module with a relation tab
- **THEN** no trigger, panel, `auFormTab` slot or `<tab>HasErrors` is emitted for it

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

`shell.save(value, mode())` is the PLAIN (non-i18n) call shape. For a module with at least one `isI18n: true` field, `onSave` SHALL branch by `i18nStrategy` — this is a permanent carve-out, NOT a transitional state to "conform" back to the plain shape:

- **`i18nStrategy: 'table'`**: `onSave` SHALL call `shell.save(value, mode(), { 'Content-Language': contentLanguage })`, where `contentLanguage` is `translationLangIso6392() ?? environment.lang.base` — the backend resolves the companion-row write locale SOLELY from this header.
- **`i18nStrategy: 'embedded'`** (default): `onSave` SHALL NOT send a `Content-Language` header at all — the embedded create/update handlers ignore it entirely; they receive the full `<field>I18n` map in the payload and recompute `<field>I18nSearchText` / `translatedLocales` from it themselves. `onSave` SHALL instead compute an `effectiveMode` that remaps `mode() === 'new'` to `'edit'` whenever the route also carries a target `:langId` (i.e. `new/:id/:langId`, creating the translation of an EXISTING row) — the base row already exists, so a plain create would collide on its id — and SHALL call `shell.save(value, effectiveMode)`. The toast verb SHALL still key off `mode()` (the user's action), never off `effectiveMode` (the transport): creating the FIRST translation of an existing row is a "create" from the user's point of view even though it travels over the wire as an update.

#### Scenario: table-strategy i18n module sends Content-Language on save

- **WHEN** a module has `i18nStrategy: 'table'` and at least one `isI18n: true` field
- **THEN** `onSave` calls `shell.save(value, mode(), { 'Content-Language': contentLanguage })`, with `contentLanguage` falling back to `environment.lang.base` when no route `:langId` is present

#### Scenario: embedded i18n module never sends Content-Language and remaps new/:id/:langId to an update

- **WHEN** a module has `isI18n: true` fields under the default `i18nStrategy: 'embedded'`
- **THEN** `onSave` calls `shell.save(value, effectiveMode)` with NO `Content-Language` header; `effectiveMode` is `'edit'` when `mode() === 'new'` and a target `:langId` is present, and equals `mode()` otherwise; the success toast verb is keyed off `mode()`, not `effectiveMode`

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

The generator SHALL NO LONGER declare any `AURORA:FORM-FIELDS` preservation region in the form component (this requirement previously relocated the region from the detail component into `*-form.component.ts`; the region is now removed entirely). The preservation-region engine is gone; `*-form.component.ts` and `*-form-embed.component.ts` carry the field markup as plain template content. Customization is reconciled exclusively through the `.origin` three-way flow on regeneration — there is no region wrapper, no per-region hash, and no `[REGION ...]` logging.

The generator SHALL NOT perform any automated migration of previously region-wrapped bodies. On the first regeneration after this change, an existing form file (whose on-disk content still contains the old markers) diverges from its lock entry and produces an `.origin` with the new region-free template body; the developer reconciles it manually.

#### Scenario: Fresh emission has no region markers anywhere

- **WHEN** the generator emits a fresh module
- **THEN** neither `*-form.component.ts` nor `*-form-embed.component.ts` contains `AURORA:FORM-FIELDS-START`/`END` markers, and no `[REGION ...]` log line is ever printed

#### Scenario: Regenerating a module that still has on-disk markers yields an `.origin`

- **WHEN** a module is regenerated on a working copy whose form file still contains the old `AURORA:FORM-FIELDS` markers
- **THEN** the CLI writes `<form-file>.origin.<ext>` with the new region-free body and leaves the current file untouched, so the developer reviews the diff via `catalyst origin diff` (standard forms accept; custom bodies are re-applied on top)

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

### Requirement: `grid-select-multiple-elements.eta` partial

The codegen SHALL keep the dispatch partial `partials/relationships/grid-select-multiple-elements.eta` as a stub HTML comment, because the grid-multi widget never renders through the form-body dispatch path: in `view` mode it renders as a `<section hlmCard>` manager in the detail shell, and in `dialog` mode its declaration aborts generation (per the fail-fast requirement), so the partial is never reached in any mode. The stub is kept on disk as a defensive no-op for any direct caller.

In `view`-mode aggregates the manager section MUST render with full functionality, gated by `@if (mode() === 'edit')`. In `dialog`-mode aggregates the grid-multi widget is NOT permitted — the codegen fails fast (per the fail-fast requirement) rather than rendering or skipping it.

#### Scenario: Partial is a stub HTML comment

- **WHEN** the partial `partials/relationships/grid-select-multiple-elements.eta` is invoked directly (defensive path; the form-body dispatch never reaches it)
- **THEN** the rendered output is a single HTML comment line documenting that the widget is rendered by the detail shell (view mode), not by this partial
- **AND** does NOT contain `<au-grid-select-multiple-elements>` or any binding

#### Scenario: `grid-select-multiple-elements` widget renders in detail shell in view mode

- **WHEN** an aggregate declares `widget.type: 'grid-select-multiple-elements'` on a property with `front.detailMode: 'view'`
- **THEN** the codegen emits a working manager-pattern UI as a `<section hlmCard>` in the detail shell
- **AND** the form-body filter skips the widget in the form (view mode)

### Requirement: Form component receives one `<rel>Options` input per relational property

The generator SHALL declare a signal-based options input on the emitted `*-form.component.ts` for every aggregate property whose `widget.type` is relational, covering BOTH the relational-property case AND the scalar-array case, EXCEPT `grid-select-element`, which receives the picker inputs of the requirement "Form component receives the picker contract of each grid-select-element property" instead. For a property backed by a `relationship`, the input is named `<relSingularName>Options` (camelCase of `relationship.singularName`, or `relationship.field` for many-to-one) and typed `<TargetAggregate>[]`. For a scalar `array` property that carries a relational `widget.type` but has NO `relationship` (e.g. `scopeOptions` with `widget.type: 'multiple-search-select'`), the input is named `<propCamel>` (the camelCase property name, matching the `[options]="<propCamel>()"` binding the relationship partial already emits) and typed `Option[]`. The form remains dumb regarding data fetching — it only consumes the input signal.

For the scalar-array-with-relational-widget case, the form's `init` projection in the model `linkedSignal` computation SHALL null-filter the array element-wise AND coalesce the null source — `(init?.<propCamel> ?? []).flatMap((v) => (v != null ? [v] : []))` — so the `Maybe<string>[]` read shape is coerced to the control's `string[]` type without violating Angular strict-mode null checks, mirroring the many-to-many `flatMap` null-guard. The `init?.` source coalesce (rather than `init.`) is required because the `linkedSignal` computation runs even when `initial()` is `null`.

#### Scenario: form gains one input per relational property

- **WHEN** an aggregate has two relational FKs (e.g. `boundedContextId` with `select` and `roleId` with `select`)
- **THEN** the emitted `*-form.component.ts` declares `readonly boundedContextOptions = input<IamBoundedContext[]>([])` AND `readonly roleOptions = input<IamRole[]>([])`

#### Scenario: grid-select-element gets no options input

- **WHEN** an aggregate has an FK `permissionId` with `widget.type: 'grid-select-element'`
- **THEN** the emitted form declares no `permissionOptions` input

#### Scenario: scalar-array field with a relational widget gains an Option options input

- **WHEN** an aggregate has a scalar `array` property `scopeOptions` carrying `widget.type: 'multiple-search-select'` and NO `relationship`
- **THEN** the emitted `*-form.component.ts` declares `readonly scopeOptions = input<Option[]>([])`, imports `Option` from `@aurora`, and the relationship partial's `[options]="scopeOptions()"` binding resolves

#### Scenario: scalar-array init projection is null-filtered and null-safe on source

- **WHEN** the form projects an edit-mode `initial` value into the model for a scalar-array-with-relational-widget field
- **THEN** the emitted projection inside the `linkedSignal` computation is `(init?.scopeOptions ?? []).flatMap((v) => (v != null ? [v] : []))`, producing a clean `string[]` from the `Maybe<string>[]` read shape and not throwing when `initial()` is `null`

#### Scenario: form without relational widgets has no options inputs

- **WHEN** an aggregate has no relational `widget.type` (e.g. a pivot or a flat aggregate)
- **THEN** the emitted form declares ONLY `initial`, `mode`, `save`, `cancel`, `submit` — no `*Options` inputs

### Requirement: Form template extends conditional imports for relational types

The form component template's conditional imports SHALL recognize each
relational `widget.type` and import only the dependencies that are
actually used:

- `select` or `multiple-select` present → import `HlmSelectImports` from
  `@spartan-ng/helm/select` AND `BrnSelectImports` from `@spartan-ng/brain/select`.
- `async-search-select` present → import the
  `AsyncSelectSearchComponent` (or its public name) from `@aurora`.
- `grid-select-element` present → import `GridSelectElement` and
  `expandDisplayFieldTemplate`, and the types `DataTableData` and `ServerTableState`,
  from `@aurora`: the form declares the picker inputs and output of each such property.

For `grid-select-multiple-elements`, the form template SHALL NOT import `GridSelectMultipleElementsComponent` or `ManagerLoadingState`, and SHALL NOT import `DataTableData` or `ServerTableState` on its behalf: that widget renders in the detail shell, which owns these imports. Only a `grid-select-element` property brings `DataTableData` and `ServerTableState` into the form.

A module without any relational `widget.type` SHALL NOT import any of
these symbols (zero regression for non-relational modules; pivot tables stay
import-clean).

#### Scenario: select-only module imports only select primitives

- **WHEN** a module has one FK with `widget.type: 'select'` and no other relational types
- **THEN** the emitted form imports `HlmSelectImports` and `BrnSelectImports` but does NOT import the SPEC-06 components

#### Scenario: pivot module imports no relational dependencies

- **WHEN** a pivot aggregate has only `id` PKs and FKs without `widget`
- **THEN** the emitted form imports NO Spartan select primitives and NO SPEC-06 components

#### Scenario: grid-multi-only aggregate does not import the manager component

- **WHEN** an aggregate has a grid-multi widget but no other relational types that demand the manager component (i.e., the form only sees the m2m field but the widget renders elsewhere)
- **THEN** the emitted form does NOT import `GridSelectMultipleElementsComponent`, `DataTableData`, `ManagerLoadingState`, or `ServerTableState`
- **AND** the detail shell imports `GridSelectMultipleElementsComponent` and the type aliases instead

#### Scenario: grid-select-element module imports the picker contract

- **WHEN** a module has one many-to-one property with `widget.type: 'grid-select-element'`
- **THEN** the emitted form imports `GridSelectElement`, `expandDisplayFieldTemplate`, `type DataTableData` and `type ServerTableState` from `@aurora`
- **AND** it lists `GridSelectElement` in the component `imports`

### Requirement: Resolver pre-loads options for each relational property

The generated route resolver SHALL pre-load the option list for every aggregate
property with a relational `widget.type`, EXCEPT `grid-select-element` (its picker host
requests pages on demand) and `grid-select-multiple-elements` (its manager loads its own
data). The resolver returns these under stable keys in `route.snapshot.data` (naming
convention: `<relSingularName>Options`). The shell reads them and forwards them to the form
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

#### Scenario: grid-select-element is not pre-loaded

- **WHEN** the resolvers file is generated for a module whose only relational property `permissionId` has `widget.type: 'grid-select-element'`
- **THEN** neither the detail nor the list resolver issues a target query for it, and no `permissionOptions` key is returned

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

### Requirement: Uniform 12-column grid for `form-body.eta`

The generator SHALL emit a single uniform grid wrapper class for every form,
group, and tab panel:

```
class="grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-5"
```

The previous tier-based system (`compact` / `medium` / `full` keyed by
`fieldCount` and `isDialog`) is REMOVED. There is exactly one grid
configuration in the entire codegen.

#### Scenario: Form with one field uses 12-column grid

- **WHEN** a module has a single visible aggregate property (e.g. `tag` with
  only `name`)
- **THEN** the rendered `<form>` carries class `grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-5`

#### Scenario: Form with many fields uses the same grid

- **WHEN** a module has 12+ visible aggregate properties
- **THEN** the rendered `<form>` carries the SAME class — no jump from
  `grid-cols-2` to `grid-cols-6` to `grid-cols-12` based on count

#### Scenario: Tabs reuse the same grid per panel

- **WHEN** a module declares `widget.tab` and renders multiple
  `<hlm-tabs-content>` panels
- **THEN** each panel emits its own grid wrapper using the SAME 12-col class

#### Scenario: Dialog mode uses the same grid (no capping)

- **WHEN** a module has `front.detailMode: dialog`
- **THEN** the dialog form-body wrapper uses the same
  `grid-cols-1 md:grid-cols-12` class — the modal CSS `max-width` controls
  rendered width, not the template

### Requirement: `widget.span` YAML override

The schema SHALL accept an optional `span` integer field inside `widget` for
each aggregate property. Allowed range: `1` to `12` inclusive. Out-of-range
values are a schema validation error.

When `widget.span` is declared, the generator SHALL emit the corresponding
`md:col-span-<N>` class on the field's `<hlm-field>` wrapper, overriding the
default span.

#### Scenario: Span override emitted verbatim

- **WHEN** a property declares `widget.span: 8`
- **THEN** the rendered `<hlm-field>` carries class `col-span-12 md:col-span-8`

#### Scenario: Span override prevails over the type default

- **WHEN** a `boolean` property (default span 3) declares `widget.span: 12`
- **THEN** the rendered field uses `md:col-span-12`, NOT the `md:col-span-3`
  the type default would emit

#### Scenario: Schema rejects out-of-range span

- **WHEN** a property declares `widget.span: 13` or `widget.span: 0`
- **THEN** the JSON schema validation rejects the YAML before generation
  starts

#### Scenario: Missing widget.span uses the default

- **WHEN** a property declares `widget` without `span`
- **THEN** the generator computes the default span via `getDefaultSpan(property)`
  and emits the corresponding `md:col-span-<N>` class

### Requirement: Default span table by type

When `widget.span` is NOT declared, the generator SHALL pick a default
according to this table (`maxLength` is consulted ONLY for `varchar`):

| Property shape | Default span |
| -------------- | ------------ |
| `boolean` | 3 |
| `date` / `time` | 3 |
| `enum` with ≤ 5 options | 3 |
| `enum` with > 5 options | 4 |
| `int` / `smallint` / `bigint` / `decimal` / `float` | 4 |
| `id` with relational widget (`select` / `multiple-select`) | 4 |
| `id` with `async-search-select` widget | 6 |
| `password` | 6 |
| `varchar` with `maxLength` ≤ 30 | 4 |
| `varchar` with `maxLength` 31–80 | 6 |
| `varchar` with `maxLength` > 80 or undefined | 12 |
| `text` | 12 |
| relational widget `grid-select-element` / `grid-select-multiple-elements` | 12 |

The previous heuristics — `lengthToProportion(length)` for `char`,
`lengthToProportion(maxLength)` for `varchar`/`int`/`smallint`/`bigint`,
`spans.third` blanket for `boolean`/`date`/`enum` — are REMOVED.

#### Scenario: Boolean default

- **WHEN** a `boolean` property has no `widget.span`
- **THEN** the default span is 3 (rendered as `md:col-span-3`)

#### Scenario: varchar default by maxLength

- **WHEN** a `varchar` has `maxLength: 64` and no `widget.span`
- **THEN** the default span is 6 (range 31–80) → `md:col-span-6`

#### Scenario: varchar without maxLength defaults to full

- **WHEN** a `varchar` declares no `maxLength`
- **THEN** the default span is 12 → `md:col-span-12`

#### Scenario: Number default

- **WHEN** an `int` (or any numeric scalar) has no `widget.span`
- **THEN** the default span is 4 → `md:col-span-4`

#### Scenario: Grid relational widget default

- **WHEN** a property has `widget.type: 'grid-select-element'` and no
  `widget.span`
- **THEN** the default span is 12 → `md:col-span-12`

#### Scenario: maxLength is ignored for non-varchar types

- **WHEN** an `int` has `maxLength: 5` (validation hint) and no `widget.span`
- **THEN** the default span is 4 (from the int row), NOT influenced by
  `maxLength`

### Requirement: Auto-expand of last field in incomplete row

The generator SHALL run a single-pass auto-expand algorithm when emitting
fields for a container (the entire form, a `widget.group`, or a
`<hlm-tabs-content>` panel):

1. Walk the visible+sorted fields in render order.
2. Maintain a row accumulator (resets to 0 when a field would overflow 12).
3. For each field, the resolved span is `widget.span ?? getDefaultSpan(property)`.
4. If a field would overflow the current row (`acc + span > 12`), wrap to a
   fresh row before emitting it.
5. **If the field is the last in the container AND `acc + span < 12`**,
   override its span to `12 - acc` so the field fills the remaining row.
6. Otherwise, emit the resolved span and update `acc = (acc + span) % 12`.

The existing `containerSize === 1` short-circuit is preserved as a special
case of this algorithm: a container with one field always emits span 12.

#### Scenario: Single-field container fills the row

- **WHEN** a form/group/tab has exactly one field with default span 6
- **THEN** that field is emitted with `md:col-span-12` (auto-expanded from 6)

#### Scenario: Two short fields auto-fill the row

- **WHEN** a form has two `varchar(20)` fields (each default span 4)
- **THEN** the first emits `md:col-span-4`; the SECOND auto-expands to
  `md:col-span-8` so the row reaches 12

#### Scenario: Auto-expand respects multi-row layouts

- **WHEN** a form has fields with spans `[6, 6, 4]`
- **THEN** the first row holds the two 6-span fields (acc 12, wrap), and the
  third field (the last) auto-expands from 4 to 12 in its own row

#### Scenario: Auto-expand does NOT touch full-width fields

- **WHEN** a form has fields with spans `[6, 6, 12]`
- **THEN** the third field is already 12 — no expansion happens, output is
  exactly `[6, 6, 12]`

#### Scenario: Auto-expand applies per group independently

- **WHEN** a form has two `widget.group`s, each with one field of span 4
- **THEN** EACH group's single field auto-expands to 12 (each group is its
  own container)

#### Scenario: Auto-expand applies per tab independently

- **WHEN** a tabbed form has tab `personal-data` with one field (span 6) and
  tab `security` with two fields (spans 6+4)
- **THEN** the `personal-data` field expands to 12; in `security` the second
  field auto-expands from 4 to 6 (12 - 6)

### Requirement: Mobile baseline span

The generator SHALL emit a baseline `col-span-12` (without `md:` prefix) for
every field's wrapper, paired with the `md:col-span-<N>` for desktop:

```html
<hlm-field class="col-span-12 md:col-span-6">...</hlm-field>
```

The mobile baseline ensures every field stacks vertically on small screens
(below the `md` breakpoint, 768px), regardless of its desktop span. This is
required by the grid wrapper using `grid-cols-1` at the base breakpoint.

#### Scenario: Mobile baseline is always 12

- **WHEN** a field has any desktop span N (1–12)
- **THEN** the rendered class is `col-span-12 md:col-span-<N>`

#### Scenario: Mobile baseline is not duplicated when N is 12

- **WHEN** a field has desktop span 12
- **THEN** the rendered class is `col-span-12 md:col-span-12` (the redundancy
  is acceptable for codegen simplicity; equivalent to a single `col-span-12`)

### Requirement: Removal of legacy width helpers from `form-body.eta`

The generator SHALL NOT reference any of the legacy width-calculation
constructs in `form-body.eta` after this change. The following constructs
are removed:

- `SPAN_TABLE` constant
- `pickGridMode(count)` function and the `gridMode` derivation
- `lengthToProportion(length)` function
- `gridClasses` map (compact / medium / full strings)
- `formGridClass` and per-tab `tab.gridClass` resolution
- `calculateFieldColSpan(property, gridMode)` function
- The `containerSize === 1 ? 'col-span-full' : calculateFieldColSpan(...)`
  override inside `fieldCtx` (replaced by the auto-expand algorithm)

They are replaced by:

- `getDefaultSpan(property)` — exported from a new generator-side helper.
- `resolveFieldSpan(property)` — wrapper that returns
  `property.widget?.span ?? getDefaultSpan(property)`.
- A single-pass `applyAutoExpand(fields)` helper that returns the final
  per-field span.

#### Scenario: Template no longer references SPAN_TABLE

- **WHEN** the SPEC-14 implementation lands
- **THEN** `form-body.eta` does NOT contain the strings `SPAN_TABLE`,
  `pickGridMode`, `lengthToProportion`, `gridClasses`, or
  `calculateFieldColSpan`

#### Scenario: Generator helper exposes getDefaultSpan and resolveFieldSpan

- **WHEN** a developer imports from the generator domain layer
- **THEN** `getDefaultSpan(property)` and `resolveFieldSpan(property)` are
  available as named exports

### Requirement: Schema — `widget` properties

The schema SHALL support these `widget` object properties (consolidating
existing per-feature additions + the SPEC-14 `span`):

- `type` (existing) — relational widget type discriminator.
- `tab` (existing, SPEC-12) — tab id.
- `group` (existing) — group id within a tab/form.
- `detailSort` (existing, SPEC-12) — ordering within container.
- `isDetailHidden` (existing, SPEC-12) — visibility filter.
- **`span`** (NEW, SPEC-14) — integer 1–12, optional. Per-property override
  of the desktop column span. When undefined, the default is computed via
  `getDefaultSpan(property)`.
- **`hint`** — optional object `{ text, example? }`: `text` (required string)
  is the field help shown in a tooltip beside the form label; `example`
  (optional string) adds an example line to that tooltip. Both values are
  translation seeds (see "Hint translation keys are seeded add-if-missing").
  The generator never derives a hint from any other key.

#### Scenario: widget.span accepted in YAML

- **WHEN** a YAML declares `widget.span: 8` on a property
- **THEN** the loader accepts the value, stores it on `Property.widget.span`,
  and the codegen emits `md:col-span-8` for that field

#### Scenario: widget.span out of range rejected

- **WHEN** a YAML declares `widget.span: 0` or `widget.span: 13`
- **THEN** the JSON schema validation produces an error before generation

#### Scenario: widget.span coexists with other widget keys

- **WHEN** a property declares `widget.type: 'select'`, `widget.tab: 'main'`,
  AND `widget.span: 4`
- **THEN** all three are honored: select dispatch + tab assignment + span 4

#### Scenario: widget.hint accepted in YAML without a widget type

- **WHEN** a scalar property declares only `widget: { hint: { text: 'Records per request.', example: '500' } }`
- **THEN** the loader accepts it, stores it on `Property.widget.hint`, the field
  keeps its type-based dispatch and default span, and the codegen emits the
  hint trigger for that field

#### Scenario: widget.hint coexists with other widget keys

- **WHEN** a property declares `widget.type: 'select'`, `widget.span: 6` AND
  `widget.hint: { text: 'Owning legal entity.' }`
- **THEN** all three are honored: select dispatch + span 6 + hint trigger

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

- **WHEN** `iam/bounded-context.module.yaml` declares a property with
  `widget.type: grid-elements-manager` and
  `relationship.modulePath: iam/permission`, but
  `iam/permission.module.yaml` does not declare `front.embedSupport: true`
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

### Requirement: New widget types for searchable selects (sync and multi variants)

The Aurora YAML schema SHALL accept three new values for `widget.type`:

- `search-select` — sync, single. Combobox with type-to-filter. All options preloaded.
- `multiple-search-select` — sync, multi. Same as `search-select` with multi-selection.
- `async-multiple-search-select` — async, multi. Multi variant of the existing `async-search-select`.

The existing `async-search-select` SHALL continue to function unchanged at the YAML level (no rename of the YAML widget type — only the Aurora component selector changes).

#### Scenario: Sync search-select declared in YAML

- **WHEN** a property declares `widget.type: search-select` and points to a `many-to-one` relationship
- **THEN** the codegen emits a `<au-search-select>` tag in the form-component template
- **AND** the resolver pre-loads all target aggregates via `paginate({ where: {} })`
- **AND** the form-component declares a `<rel>Options: input<TargetAggregate[]>([])` (NO accompanying `<rel>AsOptions` computed — the adaptation lives in the `[options]` binding via `ToOptionsPipe`)

#### Scenario: Sync multiple-search-select declared in YAML

- **WHEN** a property declares `widget.type: multiple-search-select` on a `many-to-many` relationship
- **THEN** the codegen emits a `<au-multiple-search-select>` tag
- **AND** the FormControl is typed as `string[]` (FK ids)
- **AND** the partial emits `[value]="signalForm.controls.<prop>.value ?? []"` to ensure non-null array binding

#### Scenario: Async multi-select declared in YAML

- **WHEN** a property declares `widget.type: async-multiple-search-select`
- **THEN** the codegen emits a `<au-async-multiple-search-select>` tag with debounced `(searchChange)` wired to a per-relation handler `onSearch<RelPascal>`
- **AND** the FormControl is typed as `string[]`

### Requirement: Aurora component naming convention `au-*`

The four Aurora components for the searchable select family SHALL use the `au-*` selector prefix:

- `<au-search-select>` (new, sync single)
- `<au-multiple-search-select>` (new, sync multi)
- `<au-async-search-select>` (renamed from `aurora-async-select-search`, async single)
- `<au-async-multiple-search-select>` (new, async multi)

The existing component `aurora-async-select-search` (carpeta `async-select-search/`, clase `AsyncSelectSearchComponent`) SHALL be renamed:

- Folder: `async-select-search/` → `async-search-select/`
- Class: `AsyncSelectSearchComponent` → `AsyncSearchSelectComponent`
- Selector: `aurora-async-select-search` → `au-async-search-select`
- Stories file: `async-select-search.stories.ts` → `async-search-select.stories.ts`
- Spec file: `async-select-search.component.spec.ts` → `async-search-select.component.spec.ts`
- Barrel export in `@aurora/components/index.ts` updated.

Aurora components for `grid-select-element` and `grid-select-multiple-elements` are NOT in scope (separate follow-up SPEC).

#### Scenario: Existing async-search-select widget regenerates with new tag

- **WHEN** a module with `widget.type: async-search-select` is regenerated after this SPEC
- **THEN** the form-component import changes from `AsyncSelectSearchComponent` to `AsyncSearchSelectComponent`
- **AND** the emitted tag changes from `<aurora-async-select-search>` to `<au-async-search-select>`
- **AND** the YAML file is NOT modified

### Requirement: Four Aurora components, one per (sync/async × single/multi) cell

The Aurora frontend library SHALL expose exactly FOUR components for the searchable select family, each with a focused, type-safe API:

- `<au-search-select>` (sync, single). Backed by `<hlm-combobox>` with default filter. Value type: `string | null`.
- `<au-multiple-search-select>` (sync, multi). Backed by `<hlm-popover>` + `<hlm-command>`: a trigger button with the selected labels, a "Selected options" group, and a client-filtered main list without the selected ids. Value type: `string[]`.
- `<au-async-search-select>` (async, single). Backed by `<hlm-combobox>` with `[filter]="noopFilter"` plus debounced `(searchChange)` and `loading: boolean` input. Value type: `string | null`.
- `<au-async-multiple-search-select>` (async, multi). Backed by `<hlm-popover>` + `<hlm-command>` with no client filtering, plus debounced `(searchChange)`, `(loadMore)` and `loading: boolean` input: the same trigger and "Selected options" group as the sync multi. Value type: `string[]`.

All four components SHALL emit a `touch` output of type `void` whenever their popover closes. This addresses the gotcha where opening and closing the selector without selecting does not mark the form field as touched.

The shared API surface (across the four wrappers, modulo value-type) consists of:

- `value: model<...>(...)` — the FK id(s); a `model()` so the component binds through `[formField]` (Signal Forms).
- `options: input<Option[]>([])` — the option list (preloaded for sync, paginate-loaded for async).
- `placeholder: input<string>('Search...')`.
- `disabled: input<boolean>(false)`.
- `emptyMessage: input<string>('No results')`.
- `valueChange` — emits the FK id(s) (the `model()` change event).
- `touch: output<void>()` — fires on popover close.

The two multi wrappers (`<au-multiple-search-select>` and `<au-async-multiple-search-select>`) SHALL additionally expose:

- `selected: input<Option[]>([])` — labels of ids already in `value` that may be missing from `options` (edit-mode relation objects). The component never drops a selected id because `options` changed, and renders an id with no known label as the raw id.

The async wrappers (`<au-async-search-select>` and `<au-async-multiple-search-select>`) SHALL additionally expose:

- `loading: input<boolean>(false)`.
- `debounce: input<number>(300)`.
- `searchChange: output<string>()` — debounced query string.

#### Scenario: Sync single component

- **WHEN** the host renders `<au-search-select [value]="x" [options]="opts" />`
- **THEN** the rendered combobox uses Spartan's default filter (client-side)
- **AND** `(valueChange)` emits `string | null`
- **AND** there is NO debounce, NO `(searchChange)` output, NO loading state

#### Scenario: Sync multi component

- **WHEN** the host renders `<au-multiple-search-select [value]="ids" [options]="opts" [selected]="labels" />`
- **THEN** the component renders a popover trigger with the selected labels and a command panel whose main list is filtered on the client
- **AND** `(valueChange)` emits `string[]`

#### Scenario: Async multi component

- **WHEN** the host renders `<au-async-multiple-search-select [options]="filtered" [selected]="labels" (searchChange)="onSearch($event)" />`
- **THEN** the component renders a popover trigger with the selected labels and a command panel that does not filter `options` on the client
- **AND** `(searchChange)` is debounced (default 300ms)
- **AND** `(valueChange)` emits `string[]`

#### Scenario: Touched output fires on combobox close

- **WHEN** the user clicks the trigger to open the selector and then clicks outside or presses Escape to close it without selecting an option
- **THEN** the component emits `touch` once (on close)

### Requirement: Async search refetch flow — form emits output, shell handles refetch

For async search-select variants (`async-search-select`, `async-multiple-search-select`), the form-component SHALL NOT generate an `onSearch<RelPascal>` private method. Instead, it SHALL emit an `output<string>()` named `<relSingular>Search`. The corresponding partial SHALL wire the wrapper's `(searchChange)` to `<relSingular>Search.emit($event)`.

The shell-component (detail or list, whichever hosts the form) SHALL generate a handler `async on<RelPascal>Search(query: string)` for each async relation, which:

1. Builds a `where` clause using `buildSearchWhere(query, this.<relSingular>SearchColumns)`.
2. Calls `queryPaginate<TargetAggregate>(LIST_CONFIG.queryPagination, LIST_CONFIG.paginationKey, { query: { where, offset: 0, limit: DEFAULT_PAGE_SIZE, order: buildSortOrder([]) } })` — the fetcher no longer takes a `fields` argument, but (unlike `queryFind`/`queryGet`/`queryFindById`) it still takes an explicit caller-supplied `<TargetAggregate>` generic for the row type: `paginationQuery`'s `rows` field is an untyped JSON scalar with no subselection, so there is nothing in the `TypedDocumentNode` to infer the row type from.
3. Updates the `<relSingular>Options` signal with the resulting rows.

The shell SHALL pre-compute `<relSingular>SearchColumns = getSearchableColumnIds(get<TargetPascal>StandaloneColumns({ translator: this.transloco }))` once at construction.

The frame partials (`view-frame.eta`, `view-frame-tabbed.eta`, `dialog-frame.eta`) SHALL forward `(<relSingular>Search)="on<RelPascal>Search($event)"` for each async relation.

Sync search-select variants do NOT need this flow — Spartan's built-in client-side filter handles the type-to-filter UX over the preloaded `<relSingular>Options`.

#### Scenario: Async search triggers a server-side refetch

- **WHEN** the user types into a `<au-async-search-select>` field
- **AND** the wrapper debounces and emits `(searchChange)` after 300ms
- **THEN** the form re-emits via its `<relSingular>Search` output to the shell
- **AND** the shell's `on<RelPascal>Search(query)` handler runs `queryPaginate` with the search where-clause (no `fields` argument)
- **AND** the shell's `<relSingular>Options` signal is updated with the new rows
- **AND** the form's `<au-async-search-select>` re-renders with the filtered options

#### Scenario: Sync search-select does not need a refetch flow

- **WHEN** the user types into a `<au-search-select>` field
- **THEN** Spartan's default combobox filter runs client-side over the preloaded `<relSingular>Options`
- **AND** no output is emitted from the form
- **AND** no handler is generated in the shell

### Requirement: Form template extends RELATIONAL_TYPES and AsOptions adapter generation

The form-component template (`__module_name__-form.component.ts.eta`) SHALL include the three new widget types in its `RELATIONAL_TYPES` set, ensuring the dispatch in `form-body.eta` recognizes them as relational properties (not basic types).

The form-component template SHALL NOT emit a `<rel>AsOptions` computed adapter. The `TargetAggregate[]` → `Option[]` conversion lives at the binding site inside the relationship partial, via `ToOptionsPipe`. For each property whose `widget.type` is one of the four search-select variants, the form-component declares only the `<rel>Options: input<TargetAggregate[]>([])` signal input; the binding emitted by the partial is `[options]="<rel>Options() | toOptions:'<displayFieldExpr>'"` where `displayFieldExpr` is resolved per relation via `getTargetDisplayFieldTemplate(modulePath)`.

The form-component template SHALL emit a default `onSearch<RelPascal>(query: string): void` handler ONLY for properties whose `widget.type` is `async-search-select` or `async-multiple-search-select`.

The form-component template SHALL emit `<rel>ItemToString` ONLY for `select` and `multiple-select` (the combobox component handles its own item-to-string internally).

The form-component template SHALL include `ToOptionsPipe` in its `@aurora` import set AND in the `@Component.imports[]` array when at least one search-select-family widget is present (`hasAnySearchSelectField`).

The form-component template SHALL NOT import `type Option` from `@aurora` when the search-select-family is the only branch that would have required it (which is the case in the present codegen — no other emission consumes `Option` inside the form component).

The form-component template SHALL NOT import `computed` from `@angular/core` when no remaining branch needs it. The tab-error branch (`useFormTabs`) is the only remaining consumer; absent that branch, `computed` is dropped from the core import set.

#### Scenario: Sync search-select declares input but no AsOptions computed

- **WHEN** the codegen processes a property with `widget.type: search-select`
- **THEN** the emitted form-component declares `readonly <rel>Options = input<TargetAggregate[]>([])`
- **AND** the form-component does NOT declare `protected readonly <rel>AsOptions`
- **AND** the relationship partial emits `[options]="<rel>Options() | toOptions:'<displayFieldExpr>'"` where `<displayFieldExpr>` is the result of `getTargetDisplayFieldTemplate` for the target aggregate
- **AND** the form-component does NOT declare `onSearch<RelPascal>`
- **AND** the form-component does NOT declare `<rel>ItemToString`

#### Scenario: Async multi-select declares onSearch but no AsOptions computed

- **WHEN** the codegen processes a property with `widget.type: async-multiple-search-select`
- **THEN** the emitted form-component declares `onSearch<RelPascal>(query: string)` with default in-memory pass-through
- **AND** the form-component does NOT declare `<rel>AsOptions`
- **AND** the relationship partial emits the `ToOptionsPipe` binding identically to the sync case

#### Scenario: Search-select-family form imports the pipe

- **WHEN** an aggregate has at least one property with `widget.type` in `{ search-select, multiple-search-select, async-search-select, async-multiple-search-select }`
- **THEN** the emitted form-component imports `ToOptionsPipe` from `@aurora`
- **AND** the `@Component.imports[]` array includes `ToOptionsPipe`
- **AND** the form-component does NOT import `type Option` from `@aurora`
- **AND** the form-component does NOT import `computed` from `@angular/core` unless `useFormTabs` is true

#### Scenario: Aggregate with displayField template shape interpolates correctly

- **WHEN** the target aggregate of a search-select-family widget declares `front.displayField: '{code} - {name}'`
- **THEN** the relationship partial emits `[options]="<rel>Options() | toOptions:'{code} - {name}'"`

### Requirement: `ToOptionsPipe` in `@aurora` frontend lib

The Aurora frontend lib SHALL expose a pure standalone pipe `ToOptionsPipe` (selector `toOptions`) that adapts an array of items into the `Option[]` shape consumed by the search-select-family components.

The pipe SHALL:

- Accept `items: ReadonlyArray<T | null | undefined> | null | undefined`.
- Accept a second argument `template: string` defaulting to `'{name}'`.
- Skip items where `id` is missing, `null`, or `undefined` (no `Option` emitted for them).
- Interpolate every `{<identifier>}` placeholder in `template` with the corresponding property of the item, coercing `null`/`undefined` to empty string.
- Emit non-matching characters in `template` verbatim, preserving separators (`'{code} - {name}'` → `'AB - Foo'`).
- Be declared `pure: true` so OnPush + zoneless consumers memoize by reference.

The pipe SHALL be re-exported from the `@aurora` public barrel so consumers import it as `import { ToOptionsPipe } from '@aurora'`.

#### Scenario: Identifier-shape template emits single-field label

- **WHEN** the pipe is invoked as `items | toOptions:'name'` with `items = [{ id: 'a', name: 'Foo' }]`
- **THEN** the result is `[{ value: 'a', label: 'Foo' }]`

#### Scenario: Curly-wrapped identifier template emits single-field label

- **WHEN** the pipe is invoked as `items | toOptions:'{name}'` with `items = [{ id: 'a', name: 'Foo' }]`
- **THEN** the result is `[{ value: 'a', label: 'Foo' }]`

#### Scenario: Multi-placeholder template interpolates and preserves separators

- **WHEN** the pipe is invoked as `items | toOptions:'{code} - {name}'` with `items = [{ id: 'a', code: 'AB', name: 'Foo' }]`
- **THEN** the result is `[{ value: 'a', label: 'AB - Foo' }]`

#### Scenario: Default template falls back to `{name}`

- **WHEN** the pipe is invoked as `items | toOptions` with `items = [{ id: 'a', name: 'Foo' }]`
- **THEN** the result is `[{ value: 'a', label: 'Foo' }]`

#### Scenario: Items without id are skipped

- **WHEN** the pipe is invoked with `items = [{ id: null, name: 'X' }, { id: 'a', name: 'Y' }]`
- **THEN** the result is `[{ value: 'a', label: 'Y' }]`

#### Scenario: Null and undefined inputs return empty array

- **WHEN** the pipe is invoked with `items = null` (or `undefined`)
- **THEN** the result is `[]`

#### Scenario: Null property value coerces to empty string

- **WHEN** the pipe is invoked as `items | toOptions:'{code} - {name}'` with `items = [{ id: 'a', code: null, name: 'Foo' }]`
- **THEN** the result is `[{ value: 'a', label: ' - Foo' }]`

### Requirement: Generator helper `getTargetDisplayFieldTemplate`

The generator SHALL expose `getTargetDisplayFieldTemplate(modulePath: string): string` (sister to the existing `getTargetDisplayField`), returning the full `displayField` value of the target aggregate suitable for use as the second argument of `ToOptionsPipe`:

- Identifier shape (e.g. `'email'`) → returned wrapped as `'{email}'`.
- Template shape (e.g. `'{code} - {name}'`) → returned verbatim.
- Unset → returned as `'{name}'`.

The existing `getTargetDisplayField` (which returns only the first identifier) SHALL remain unchanged and continue to power FK accessor-key emission and delete-toast property access.

#### Scenario: Helper returns wrapped identifier for identifier shape

- **WHEN** the target aggregate declares `front.displayField: 'email'`
- **THEN** `getTargetDisplayFieldTemplate(modulePath)` returns `'{email}'`

#### Scenario: Helper returns template verbatim for template shape

- **WHEN** the target aggregate declares `front.displayField: '{code} - {name}'`
- **THEN** `getTargetDisplayFieldTemplate(modulePath)` returns `'{code} - {name}'`

#### Scenario: Helper defaults to `{name}` when unset

- **WHEN** the target aggregate does NOT declare `front.displayField`
- **THEN** `getTargetDisplayFieldTemplate(modulePath)` returns `'{name}'`

### Requirement: FormGroup emits a control for every many-to-many property with a widget

For every aggregate property whose `relationship.type` is `many-to-many` AND whose `widget.type` is one of the three m2m widget variants (`multiple-select`, `multiple-search-select`, `async-multiple-search-select`), the emitted form component's `FormGroup` SHALL declare a `FormControl` named via `getPropertyName(property)` — i.e. `<relationship.singularName>Ids` in camelCase. The control's initial value SHALL be `[]` (empty array of FK ids). The control's validators SHALL be computed by `getValidators(property)` and follow the m2m validators rule defined below.

The previous behavior — where the FormGroup builder filtered m2m properties out via `allowManyToManyRelationShip: false` — SHALL no longer apply to properties that carry a widget. Properties without `widget.type` continue NOT to receive a FormControl (and continue NOT to render), preserving the opt-in model.

#### Scenario: m2m property with `multiple-select` widget produces an Ids FormControl

- **WHEN** an aggregate has a property `applications` with `type: 'relationship'`, `relationship.type: 'many-to-many'`, `relationship.singularName: 'application'`, and `widget: { type: 'multiple-select' }`
- **THEN** the emitted form component's `FormGroup` declaration contains an entry `applicationIds: [[], [...]]` (control name is `<singularName>Ids`, default `[]`)
- **AND** the template's `formControlName="applicationIds"` from `multiple-select.eta` resolves to this control at runtime (no "Cannot find control" error)

#### Scenario: m2m property with `multiple-search-select` widget produces an Ids FormControl

- **WHEN** an aggregate has a property `applications` with `relationship.type: 'many-to-many'`, `relationship.singularName: 'application'`, and `widget: { type: 'multiple-search-select' }`
- **THEN** the emitted form component's `FormGroup` declaration contains `applicationIds: [[], [...]]`

#### Scenario: m2m property with `async-multiple-search-select` widget produces an Ids FormControl

- **WHEN** an aggregate has a property `applications` with `relationship.type: 'many-to-many'`, `relationship.singularName: 'application'`, and `widget: { type: 'async-multiple-search-select' }`
- **THEN** the emitted form component's `FormGroup` declaration contains `applicationIds: [[], [...]]`

#### Scenario: m2m property WITHOUT widget produces NO FormControl

- **WHEN** an aggregate has a property `applications` with `relationship.type: 'many-to-many'` and NO `widget` declared
- **THEN** the emitted form component's `FormGroup` does NOT declare `applicationIds`
- **AND** the form-body partial does NOT render any field for the property (status quo)

### Requirement: Validators for non-nullable many-to-many properties

The validator emission helper `src/generator/domain/property-validators.ts::getValidators` SHALL, for any property whose `relationship.type` is `many-to-many` AND whose `nullable` is `false`, emit a validators array containing `Validators.required` followed by `arrayMinLengthValidator(1)`. For m2m properties whose `nullable` is `true`, the helper SHALL emit an empty validators array.

The form component template SHALL conditionally add `arrayMinLengthValidator` to its `@aurora` import only when at least one m2m property in the aggregate is non-nullable; aggregates with only nullable m2m (or no m2m) MUST NOT import the validator.

#### Scenario: Non-nullable m2m emits required + arrayMinLengthValidator(1)

- **WHEN** an aggregate has `applications` with `relationship.type: 'many-to-many'`, `nullable: false`, `widget: { type: 'multiple-select' }`
- **THEN** the emitted FormGroup entry is `applicationIds: [[], [Validators.required, arrayMinLengthValidator(1)]]`

#### Scenario: Nullable m2m emits no validators

- **WHEN** an aggregate has `applications` with `relationship.type: 'many-to-many'`, `nullable: true`, `widget: { type: 'multiple-select' }`
- **THEN** the emitted FormGroup entry is `applicationIds: [[]]` (no validators array)

#### Scenario: Form template conditionally imports the validator

- **WHEN** an aggregate has at least one m2m property with `nullable: false`
- **THEN** the emitted form component imports `arrayMinLengthValidator` from `@aurora` via the import manager
- **AND** when the aggregate has only nullable m2m (or no m2m at all) the import is omitted

### Requirement: `arrayMinLengthValidator` is hand-authored in the frontend lib

The frontend runtime library `aurora-catalyst/frontend/src/@aurora/lib/validators/` SHALL provide an `arrayMinLengthValidator(min: number): ValidatorFn` that returns Angular `ValidationErrors` of the shape `{ arrayMinLength: { requiredLength: number, actualLength: number } }` when the control value is `null`, `undefined`, NOT an array, OR an array whose length is strictly below `min`. Otherwise it SHALL return `null`. The validator SHALL be re-exported from the `@aurora` barrel so codegen can resolve `import { arrayMinLengthValidator } from '@aurora'`.

This validator is HAND-AUTHORED — NOT emitted by codegen — following the same convention as `useAggregateShell` and other primitives under `@aurora/lib/`.

#### Scenario: Validator rejects empty array

- **WHEN** `arrayMinLengthValidator(1)` is applied to a `FormControl` initialized with `[]`
- **THEN** the control reports `errors: { arrayMinLength: { requiredLength: 1, actualLength: 0 } }`

#### Scenario: Validator rejects null

- **WHEN** `arrayMinLengthValidator(1)` is applied to a `FormControl` initialized with `null`
- **THEN** the control reports `errors: { arrayMinLength: { requiredLength: 1, actualLength: 0 } }`

#### Scenario: Validator accepts non-empty array

- **WHEN** `arrayMinLengthValidator(1)` is applied to a `FormControl` initialized with `['uuid-a']`
- **THEN** the control reports `errors: null` (valid)

#### Scenario: Validator is consumable via the `@aurora` barrel

- **WHEN** a generated form component contains `import { arrayMinLengthValidator } from '@aurora';`
- **THEN** the resolved symbol is the function from `aurora-catalyst/frontend/src/@aurora/lib/validators/array-min-length.validator.ts`

### Requirement: M2M include lives in DETAIL_CONFIG / LIST_CONFIG and propagates to every call site

For every aggregate property whose `relationship.type` is `many-to-many` AND whose `widget.type` is one of the three m2m widget variants, the generated `<mod>.detail-config.ts` SHALL emit a `constraintFindById: { include: [{ association: '<plural>' }, ...] }` field on the `<MOD>_DETAIL_CONFIG` object, AND the generated `<mod>.list-config.ts` SHALL emit a `constraintPagination: { include: [{ association: '<plural>' }, ...] }` field on the `<MOD>_LIST_CONFIG` object. The hand-authored `useGraphqlDetail` and `useGraphqlList` composables SHALL read these fields and merge them into every `findById` / `paginate` call's `variables.constraint`, so that all three call sites (route resolver, `useAggregateShell.fetchForEdit`, interactive `usePaginatedDataTable`) carry the same `constraint.include`.

When the aggregate has NO m2m properties with a widget, the configs SHALL NOT emit the constraint fields. M2m properties WITHOUT a declared `widget.type` SHALL NOT contribute an include entry (opt-in model). The m2o `query.include` path (driven by `getRelationIncludes`) is independent and unaffected.

#### Scenario: DETAIL_CONFIG emits constraintFindById when m2m widget exists

- **WHEN** an aggregate has a property `applications` with `relationship.type: 'many-to-many'` and `widget.type: 'multiple-select'`
- **THEN** the emitted `<MOD>_DETAIL_CONFIG` object contains `constraintFindById: { include: [{ association: 'applications' }] }`
- **AND** when there are no m2m widgets, the `constraintFindById` field is omitted from the config

#### Scenario: LIST_CONFIG emits constraintPagination when m2m widget exists

- **WHEN** an aggregate has a property `applications` with `relationship.type: 'many-to-many'` and `widget.type: 'multiple-select'`
- **THEN** the emitted `<MOD>_LIST_CONFIG` object contains `constraintPagination: { include: [{ association: 'applications' }] }`
- **AND** when there are no m2m widgets, the `constraintPagination` field is omitted from the config

#### Scenario: useGraphqlDetail propagates constraintFindById to every findById call

- **WHEN** a component calls `useGraphqlDetail(config).findById(id)` and `config.constraintFindById` is `{ include: [{ association: 'applications' }] }`
- **THEN** the underlying GraphQL request payload contains `variables.constraint = { include: [{ association: 'applications' }] }`
- **AND** when the caller passes its own constraint via `findById(id, { constraint: { ... } })`, the per-call value wins for conflicting keys (no deep array merge)

#### Scenario: useGraphqlList propagates constraintPagination to every paginate call

- **WHEN** a component calls `useGraphqlList(config).paginate(input)` and `config.constraintPagination` is `{ include: [{ association: 'applications' }] }`
- **THEN** the underlying GraphQL request payload contains `variables.constraint = { include: [{ association: 'applications' }] }`
- **AND** when the caller passes its own constraint, the per-call value wins for conflicting keys

#### Scenario: Route resolver reads from the config

- **WHEN** an aggregate has at least one m2m property with a widget
- **THEN** the emitted detail resolver passes `constraintFindById` from `<MOD>_DETAIL_CONFIG` (directly or via literal reproduction) into the `queryFindById` call
- **AND** the emitted list resolver passes `constraintPagination` from `<MOD>_LIST_CONFIG` (directly or via literal reproduction) into the `queryPaginate` call

#### Scenario: M2m without widget does NOT contribute an include

- **WHEN** an aggregate has a property `applications` with `relationship.type: 'many-to-many'` and NO `widget` declared
- **THEN** neither `constraintFindById` nor `constraintPagination` includes that association
- **AND** the form has no UI for the relation (consistent with the opt-in model)

### Requirement: M2M write contract over GraphQL boundary is preserved

The form component's `save` output and the resulting GraphQL mutation payload SHALL continue to carry m2m references as `<singularName>Ids: string[]` (e.g. `applicationIds: ['uuid-1', 'uuid-2']`). The codegen SHALL NOT alter the backend DTO, GraphQL input type, or repository hook contract — the existing `*CreateInput.applicationIds: [ID]` shape stays untouched.

The shape translation between the denormalized read aggregate (`applications: Application[]`) and the normalized write input (`applicationIds: string[]`) lives entirely INSIDE the form component (in the `effect` projection for edit mode and in the FormControl shape for submit), NOT in the backend or in the aggregate model.

#### Scenario: Mutation payload uses Ids, not nested objects

- **WHEN** the user submits an m2m form with two `application` selections and `mode: 'new'`
- **THEN** `signalForm.value` contains `applicationIds: ['uuid-1', 'uuid-2']`
- **AND** the shell calls the `oAuthCreateClient` mutation with `payload: { ..., applicationIds: ['uuid-1', 'uuid-2'] }`
- **AND** the GraphQL input variable is typed as `[ID]` (no schema change)

#### Scenario: Repository hook is unchanged

- **WHEN** the backend codegen regenerates the Sequelize repository for an aggregate with m2m
- **THEN** the emitted `createdAggregateHook` / `updatedByIdAggregateHook` continues to read `aggregate.<singularName>Ids` and call `model.$add(<plural>, aggregate.<singularName>Ids)` / `model.$set(...)`
- **AND** no template emits code that reads `aggregate.<plural>` to extract ids

### Requirement: Resolver template pre-loads options for all search-select variants

The detail and list resolver templates SHALL include pre-loading for properties of the four search-select widget types. The pre-load fetcher SHALL use `paginate({ where: {} })` for the sync variants (full target dataset) and `paginate({ where: {}, limit: PAGE_SIZE })` for the async variants (initial page).

The resolver SHALL return the resolved data shape `{ item, <rel>Options }` (detail) or `{ pagination, <rel>Options }` (list), matching the existing SPEC-09 contract for relational widgets.

#### Scenario: Sync search-select pre-loads full dataset

- **WHEN** the detail resolver is generated for a module with a `widget.type: search-select` property
- **THEN** the resolver invokes `paginate({ where: {} })` for the target aggregate via `forkJoin`
- **AND** the resolved object includes `<rel>Options: TargetAggregate[]`

#### Scenario: Async search-select pre-loads first page

- **WHEN** the detail resolver is generated for a module with a `widget.type: async-search-select` property
- **THEN** the resolver invokes `paginate({ where: {}, limit: DEFAULT_PAGE_SIZE })` for the target aggregate
- **AND** the resolved object includes `<rel>Options: TargetAggregate[]`

### Requirement: Empty-state i18n key

The four search-select Aurora components SHALL accept an `emptyMessage: string` input that the host SHALL bind to a transloco-resolved key. The relationship partials in the CLI SHALL emit `[emptyMessage]="t('Aurora.NoResults')"` so the empty state is consistent across all generated forms.

The `Aurora.NoResults` key SHALL be defined in the Aurora frontend transloco scope so that consumers of the Aurora library do NOT need to add it to each bounded-context dictionary.

#### Scenario: Empty state shows translated message

- **WHEN** the user types a query that filters out all options in a sync search-select
- **THEN** the `<hlm-combobox-empty>` renders the translated string from `Aurora.NoResults`

### Requirement: JSON schema enum extension

The file `aurora-json-schema/aurora-1.4.json` SHALL include the three new widget types in the `widget.type` enum:

- `search-select`
- `multiple-search-select`
- `async-multiple-search-select`

The existing `async-search-select` enum value SHALL remain unchanged.

#### Scenario: New widget type validates against schema

- **WHEN** a YAML file with `widget.type: search-select` is validated against `aurora-1.4.json`
- **THEN** validation passes

### Requirement: List columns auto-include FK relations

The `<mod>.columns.ts` template SHALL emit, for each property in the aggregate that is a many-to-one relationship (`relationship.type: 'many-to-one'`), an additional column entry that displays the related entity's `name` field via dot-notation accessor.

The emitted column SHALL include:

- `accessorKey: '<targetCamel>.name'` and `id: '<targetCamel>.name'` (dot-notation).
- `relation: { association: '<targetCamel>' }` so that `getRelationIncludes(columns)` derives the Sequelize include tree automatically.
- `label: () => translator?.translate('<bcKebab>.<modKebab>.<TargetPascal>') ?? '<TargetPascal>'`.
- `sortable: true`, `searchable: true`, `filterable: true`, `exportable: true`.
- `cell: (info) => \`${info.getValue<string>() ?? ''}\``.

The column is emitted in the same position the FK property declares in the YAML — preserving the developer's declarative order.

The original `<rel>Id` property does NOT generate a column (existing rule: `property.type !== 'id'` excludes it); this SPEC adds the related-entity column alongside.

#### Scenario: many-to-one FK generates an auto-include column

- **WHEN** the codegen processes a property with `type: 'id'` and `relationship: { type: 'many-to-one', modulePath: '<bc>/<mod>' }`
- **THEN** `<mod>.columns.ts` includes a column entry with `accessorKey: '<targetCamel>.name'`
- **AND** the entry has `relation: { association: '<targetCamel>' }`
- **AND** the entry's id label key is `<bcKebab>.<modKebab>.<TargetPascal>`
- **AND** the entry has `searchable: true`, `filterable: true`, `sortable: true`, `exportable: true`

#### Scenario: aggregate without FK emits no relation column

- **WHEN** the aggregate has no many-to-one relationship properties
- **THEN** `<mod>.columns.ts` is byte-identical to the pre-SPEC-17 baseline (no relation columns added)

### Requirement: Resolver pre-loads first page with relation includes

The `<mod>.resolvers.ts` template SHALL, when the aggregate has at least one many-to-one relationship:

- Import `getRelationIncludes` from `@aurora`.
- Import `get<OwnPascal>StandaloneColumns` from the local `<mod>.columns`.
- In the list resolver (and the no-relational variant), compute `const include = getRelationIncludes(get<OwnPascal>StandaloneColumns())` and pass `include: include.length > 0 ? include : undefined` to the `queryPaginate` call's `query`.

When the aggregate has NO many-to-one relationships, the resolver SHALL NOT import or compute `include` — byte-identical to pre-SPEC-17 baseline.

#### Scenario: List resolver pre-loads with include

- **WHEN** the codegen processes an aggregate with a many-to-one relationship
- **THEN** the list resolver imports `getRelationIncludes` and `get<OwnPascal>StandaloneColumns`
- **AND** the resolver computes `include` and passes it in `queryPaginate`'s query
- **AND** the first page returned by the route resolver carries the related entity's data (no flicker on first render)

### Requirement: List-component wires `getRelationIncludes` into paginate query

The `<mod>-list.component.ts` template SHALL, when the aggregate has at least one many-to-one relationship:

- Import `getRelationIncludes` from `@aurora`.
- Declare a private field `private readonly relationIncludes = getRelationIncludes(this.baseColumns)`.
- Pass `relationIncludes` to the `usePaginatedDataTable` config via the `relationIncludes` callback:

  ```typescript
  protected readonly paginated = usePaginatedDataTable<T>({
    paginate: (input) => /* ... */,
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
    defaultPageSize: DEFAULT_PAGE_SIZE,
    relationIncludes: () =>
      this.relationIncludes.length > 0 ? this.relationIncludes : [],
  });
  ```

The composable's internal `buildFetchInput` is responsible for forwarding `include` in both `query.include` and `constraint.include` when the array is non-empty. The component SHALL NOT compose the `include` argument manually nor invoke `paginate()` directly.

When the aggregate has NO many-to-one relationships, the import, field, and config callback SHALL NOT be emitted.

#### Scenario: list-component without FK relations omits relationIncludes config

- **WHEN** the codegen processes an aggregate with no many-to-one relationships
- **THEN** `<mod>-list.component.ts` does NOT import `getRelationIncludes`
- **AND** the `usePaginatedDataTable` config does NOT include the `relationIncludes` field
- **AND** no `private readonly relationIncludes` field is declared

#### Scenario: list-component with FK relations passes includes via composable callback

- **WHEN** the codegen processes an aggregate with one or more many-to-one relationships
- **THEN** `<mod>-list.component.ts` imports `getRelationIncludes` from `@aurora`
- **AND** the class declares `private readonly relationIncludes = getRelationIncludes(this.baseColumns)`
- **AND** the `usePaginatedDataTable` config includes `relationIncludes: () => this.relationIncludes.length > 0 ? this.relationIncludes : []`
- **AND** the component does NOT call `paginate()` directly nor compose `include` inline

### Requirement: Search and filter on FK columns work via dot-path translation

The `searchable: true` flag on FK columns combined with the dot-path id (`'<rel>.name'`) SHALL produce nested where clauses via the existing `buildSearchWhere` helper. The filter on a foreign-key column is different: its filter type is `relation` and it filters by the FK field (`<rel>Id`) with `in` or `notIn` over the picked uuids, not by the display text of the dot-path. No additional codegen logic is required for the search.

The list-component template SHALL NOT introduce any custom search-clause logic for FK columns — it relies entirely on the existing `getSearchableColumnIds(this.baseColumns)` + `buildSearchWhere(query, this.searchColumns)` flow.

#### Scenario: General search matches across FK columns

- **WHEN** the user types `'iam'` in the global search input
- **AND** the list has both a local `name` column (searchable) and a `boundedContext.name` FK column (searchable)
- **THEN** `getSearchableColumnIds(baseColumns)` returns `['name', 'boundedContext.name']`
- **AND** `buildSearchWhere('iam', [...])` produces a where clause with an `or` of `{ name: { iLike: '%iam%' } }` and `{ boundedContext: { name: { iLike: '%iam%' } } }`
- **AND** the backend returns rows where either column matches

#### Scenario: Per-column filter on FK column

- **WHEN** the user filters the `boundedContext.name` column by picking one bounded context in the relation filter
- **THEN** the compiled where is `{ boundedContextId: { in: ['<id>'] } }`, with no condition on `boundedContext.name`
- **AND** the backend returns matching rows

### Requirement: One-to-one relations projected as GraphQL subfield blocks

The codegen SHALL emit a subfield block (`<navAlias> { id rowId <scalar1> <scalar2> ... }`) inside the aggregate fragment (`fragment <AggregateName>Fields on <AggregateName>`) of `<module>.graphql.ts` for every property whose `relationship.type` is `one-to-one`, identical in shape to the existing many-to-one block. The block MUST include `id` plus every non-timestamp non-relationship scalar of the related aggregate, in declaration order. (Prior to this change the block lived inside an `export const fields` string; the selection is byte-equivalent — only its container changed from the string to the real GraphQL fragment.)

The HasOne navigation variant (`type: relationship` + one-to-one + NO `relationship.field`) emits ONLY the navigation block. No FK scalar is emitted for the property name.

The BelongsTo variant (`type: id` + one-to-one + WITH `relationship.field`) emits the FK scalar (under the property name) AND the navigation block (under `relationship.field`), exactly as many-to-one does today.

Properties carrying a `widget` (e.g., `SELECT`, `SEARCH_SELECT`) are routed through the existing widget-typed relational path and are NOT covered by this requirement.

#### Scenario: HasOne navigation projects subfield block, no scalar leaf

- **GIVEN** an aggregate `OAuthAccessToken` declares property `refreshToken` with `type: relationship`, `relationship.type: one-to-one`, `relationship.aggregateName: OAuthRefreshToken`, NO `relationship.field`, and NO `widget`
- **AND** `OAuthRefreshToken` exposes scalars `id`, `rowId`, `token`, `isRevoked`, `expiresAt` (plus timestamps)
- **WHEN** the frontend module codegen runs for `OAuthAccessToken`
- **THEN** the generated `<module>.graphql.ts` fragment `OAuthAccessTokenFields` contains a block `refreshToken { id rowId token isRevoked expiresAt }`
- **AND** the fragment does NOT contain a bare `refreshToken` scalar leaf
- **AND** the resulting GraphQL document parses and validates against the backend schema (no `ScalarLeafsRule` violation when the fragment is spread into `findByIdQuery` or `updateByIdMutation`)

#### Scenario: BelongsTo one-to-one projects FK scalar plus subfield block

- **GIVEN** an aggregate `OAuthRefreshToken` declares property `accessTokenId` with `type: id`, `relationship.type: one-to-one`, `relationship.aggregateName: OAuthAccessToken`, `relationship.field: accessToken`, and NO `widget`
- **WHEN** the frontend module codegen runs for `OAuthRefreshToken`
- **THEN** the generated `<module>.graphql.ts` fragment `OAuthRefreshTokenFields` contains both `accessTokenId` (FK scalar) AND `accessToken { id rowId ... }` (navigation block)
- **AND** the navigation block follows the same subfield-selection rule as many-to-one

### Requirement: One-to-one column emission with null-safe accessor

The codegen SHALL emit a column entry in the `getXxxStandaloneColumns` array of `<module>.columns.ts` for every one-to-one property whose related aggregate has a resolved `front.displayField` (or default display field) and that is NOT carrying a `widget`. The target display-field MUST be resolved via `it.crossSchema.getTargetDisplayFieldInfo(modulePath)` and the column MUST branch on whether that display-field is embedded-i18n.

For a NON-embedded-i18n target, the column entry MUST use `accessorFn` with optional chaining against the navigation alias (no dot-path `accessorKey`), MUST set `id` to `<navAlias>.<name>`, MUST include a `relation: { association: '<navAlias>' }` hint so `getRelationIncludes` picks it up for join inclusion, and MUST mirror the many-to-one column's defaults for `size`, `minSize`, `label`, `sortable`, `filterable`, `exportable`, and `cell`.

For an EMBEDDED-i18n target, the column MUST use `accessorFn: (row) => resolveI18nValue(row.<navAlias>?.<i18nName> as Record<string, string> | undefined, translator?.getActiveLang(), row.<navAlias>?.translatedLocales)`, MUST set `id` to `<navAlias>.<searchTextName>`, MUST keep the `relation` hint and `sortable: true`, and MUST keep `searchable`/`filterable`/`exportable: true`.

#### Scenario: HasOne navigation column uses accessorFn and relation hint

- **GIVEN** an aggregate `OAuthAccessToken` declares property `refreshToken` (HasOne navigation to `OAuthRefreshToken`, `front.displayField: token` resolved on target, non-i18n)
- **WHEN** the frontend module codegen runs for `OAuthAccessToken`
- **THEN** the generated `<module>.columns.ts` contains a column entry whose `accessorFn` is `(row) => row.refreshToken?.token ?? ''`
- **AND** whose `id` is `'refreshToken.token'`
- **AND** whose `relation` is `{ association: 'refreshToken' }`
- **AND** that does NOT use `accessorKey` for this column

#### Scenario: BelongsTo one-to-one column reuses many-to-one branch behavior

- **GIVEN** an aggregate declares a one-to-one property with `relationship.field` set (BelongsTo FK-owning side) and the FK is `nullable: false`
- **WHEN** the frontend module codegen runs
- **THEN** the generated column for the navigation alias matches the many-to-one column emission exactly (same `accessorFn`/`id`, `relation` hint, sizing, and flags)

#### Scenario: HasOne navigation column to embedded-i18n target resolves the map

- **GIVEN** an aggregate declares a HasOne navigation `detail` to a target whose `front.displayField` is `label`, an `isI18n: true` field under embedded strategy
- **WHEN** the frontend module codegen runs
- **THEN** the emitted column's `accessorFn` calls `resolveI18nValue(row.detail?.labelI18n as Record<string, string> | undefined, translator?.getActiveLang(), row.detail?.translatedLocales)`
- **AND** its `id` is `'detail.labelI18nSearchText'`

### Requirement: HasOne navigation excluded from form group, BelongsTo retained

The codegen SHALL exclude HasOne navigation properties (one-to-one without `relationship.field`) from the `signalForm` `FormGroup` declaration in `<module>-form.component.ts`. BelongsTo one-to-one properties (with `relationship.field`) MUST continue to be emitted as FK form controls, identical to many-to-one's existing emission.

#### Scenario: HasOne navigation produces no FormGroup entry

- **GIVEN** an aggregate `OAuthAccessToken` declares property `refreshToken` (HasOne navigation, NO `relationship.field`, NO `widget`)
- **WHEN** the frontend module codegen runs for `OAuthAccessToken`
- **THEN** the generated `<module>-form.component.ts` `signalForm: FormGroup = this.fb.group({ ... })` declaration does NOT include a `refreshToken` key
- **AND** no input element bound to `formControlName="refreshToken"` is emitted in the form template

#### Scenario: BelongsTo one-to-one produces FK FormGroup entry

- **GIVEN** an aggregate `OAuthRefreshToken` declares property `accessTokenId` (BelongsTo, `type: id`, one-to-one, `relationship.field: accessToken`)
- **WHEN** the frontend module codegen runs for `OAuthRefreshToken`
- **THEN** the generated `signalForm` declaration includes `accessTokenId: [<default>]` (with validators if applicable)
- **AND** the emission matches what many-to-one produces today for an equivalent FK property

### Requirement: Boolean property cell dispatch

The `<mod>.columns.ts` template SHALL, for each property whose `type` equals `'boolean'` and is neither an ID property nor a relationship, emit a column entry that renders the value via the shared `BooleanCell` component instead of the default string-coercion cell.

The emitted column SHALL include:

- `accessorKey` and `id` set to the camelCase property name.
- `label: () => translator?.translate('<bcKebab>.<modKebab>.<PropertyPascal>') ?? '<PropertyPascal>'` (same i18n convention as other columns).
- `sortable: true`, `filterable: true`, `exportable: true`.
- `cell: () => auroraRenderComponent(BooleanCell, { inputs: {} })`. The empty `inputs` object is required by the render helper's typing (its `OptionalKeys` helper treats `input<T>(default)` declarations as still requiring an explicit options arg under TypeScript strict mode); the runtime applies the component-level defaults.
- NO `searchable` flag (text search over `"true"`/`"false"` is not useful).

The template SHALL add the import `BooleanCell` (from `@aurora`) via `it.gen.importManager()` ONLY when the aggregate contains at least one such property. `auroraRenderComponent` is also added when an enum or date property needs a component cell, so only an aggregate with no boolean, enum or date property imports neither name.

#### Scenario: Boolean property generates a BooleanCell column

- **WHEN** the codegen processes a property with `type: 'boolean'` (e.g. `isActive` in `iam/tenant.module.yaml`)
- **THEN** `<mod>.columns.ts` includes a column entry with `cell: () => auroraRenderComponent(BooleanCell, { inputs: {} })`
- **AND** the entry has `sortable: true`, `filterable: true`, `exportable: true` and NO `searchable` flag
- **AND** the file imports `auroraRenderComponent` and `BooleanCell` from `@aurora`

#### Scenario: Aggregate without booleans emits no BooleanCell import

- **WHEN** the aggregate has no property with `type: 'boolean'`, enum or date (or all booleans are filtered out by ID/relationship rules)
- **THEN** `<mod>.columns.ts` does NOT import `BooleanCell` or `auroraRenderComponent`

#### Scenario: Boolean property coexists with FK columns

- **WHEN** the aggregate has both a many-to-one relationship and a boolean property (e.g. `iam/tenant` has `parent` FK + `isActive`)
- **THEN** `<mod>.columns.ts` emits both the FK auto-include column (per SPEC-17) and the BooleanCell column
- **AND** the boolean column appears in the position the boolean property declares in the YAML, preserving the developer's declarative order

### Requirement: BooleanCell component contract

The Aurora frontend lib SHALL provide a `BooleanCell` component at `@aurora/components/data-table/cells/boolean-cell.component.ts` with the following contract:

- Generic over `T` (defaults to `unknown`); receives the cell value via `injectFlexRenderContext<CellContext<T, boolean>>()`.
- Selector `au-boolean-cell`, `ChangeDetectionStrategy.OnPush`.
- Exposes the cell value via a `get value(): boolean` getter (NOT a `computed()`); `context.getValue()` is a method on a Proxy, not a signal, so `computed()` would never re-evaluate and the cell would not update when the row's value changes.
- Renders an `<ng-icon>` whose `name` and `class` are bound to inputs based on the boolean value.
- Inputs (all optional with defaults):
  - `trueIcon: input<string>('lucideCheck')`
  - `falseIcon: input<string>('lucideMinus')`
  - `trueClass: input<string>('text-emerald-600')`
  - `falseClass: input<string>('text-muted-foreground/60')`
- Provides `lucideCheck` and `lucideMinus` via `provideIcons` at component level.
- The icon's `aria-label` SHALL be `'true'` or `'false'` based on the value, for accessibility.

The component SHALL be hand-authored (not generated by the CLI) and exported from `@aurora` via the barrel chain `@aurora` → `@aurora/components/data-table` → `cells/index.ts`.

#### Scenario: BooleanCell renders default check icon for true

- **WHEN** a row's value for the bound column is `true`
- **AND** the parent has not provided `trueIcon` or `trueClass` overrides
- **THEN** the cell renders `<ng-icon name="lucideCheck" class="text-emerald-600" hlm size="sm" aria-label="true" />`

#### Scenario: BooleanCell renders default minus icon for false

- **WHEN** a row's value for the bound column is `false`
- **AND** the parent has not provided `falseIcon` or `falseClass` overrides
- **THEN** the cell renders `<ng-icon name="lucideMinus" class="text-muted-foreground/60" hlm size="sm" aria-label="false" />`

#### Scenario: BooleanCell honors custom icon and class inputs

- **WHEN** a column is configured with `cell: () => flexRenderComponent(BooleanCell, { inputs: { trueIcon: 'lucideLock', trueClass: 'text-amber-600' } })`
- **AND** a row's value is `true`
- **THEN** the cell renders `<ng-icon name="lucideLock" class="text-amber-600" ... />`

### Requirement: Cells folder convention

The frontend lib SHALL distinguish two kinds of components under `@aurora/components/data-table/`:

- **`cells/`** — components inyected via `flexRenderComponent` whose role is **read-only data formatting/visualization**. They derive their render from a `CellContext` or `HeaderContext` value and have no side effects on table state.
- **`components/`** — components that compose the table chrome (toolbar pieces) or mutate table state (selection, visibility, ordering). They depend on the tanstack table mutation API (`Table<T>`, `setColumnVisibility`, `toggleAllRowsSelected`, etc.).

This SPEC formalizes the convention so future cell renderers (`DateCell`, `BadgeCell`, `CurrencyCell`, `EnumCell`, etc.) land in `cells/` rather than `components/`.

`row-selection.component.ts` and `head-selection.component.ts` REMAIN in `components/` because they mutate table selection state, not because they format data.

#### Scenario: New presentational cell renderer goes under cells/

- **WHEN** a contributor adds a new component that is inyected via `flexRenderComponent` and whose template is read-only (no `Table<T>` input, no state mutation)
- **THEN** the component SHALL live under `@aurora/components/data-table/cells/`
- **AND** SHALL be re-exported from `cells/index.ts` and from `data-table/index.ts`

#### Scenario: Interactive table chrome stays under components/

- **WHEN** a contributor adds a new component that mutates table state (selection toggle, column visibility, sort, pagination control, filter UI)
- **THEN** the component SHALL live under `@aurora/components/data-table/components/`
- **AND** SHALL NOT be moved to `cells/` even if it is technically inyected via `flexRenderComponent`

### Requirement: Migration for iam/tenant module

The `iam/tenant` aggregate SHALL be migrated from its per-module `tenant-list-active-cell.component.ts` to the shared `BooleanCell`:

- After the SPEC is applied, regenerating `iam/tenant` SHALL produce a diff in `tenant.columns.ts` replacing the import and cell factory of `TenantListActiveCell` with `BooleanCell`.
- The developer SHALL accept the `.origin` review and delete `aurora-catalyst/frontend/src/app/domains/admin/bounded-contexts/iam/tenant/features/tenant-list-active-cell.component.ts` manually.

#### Scenario: tenant.columns.ts regenerates with BooleanCell

- **WHEN** the developer runs the codegen on `iam/tenant` after this SPEC
- **THEN** `tenant.columns.ts` imports `BooleanCell` from `@aurora` (not `TenantListActiveCell` from `./features/...`)
- **AND** the `isActive` column entry uses `cell: () => flexRenderComponent(BooleanCell, { inputs: {} })`
- **AND** a `.origin` file is created for review (since the previous content was a manual customization tracked by the lockfile)

#### Scenario: Per-module cell file is deleted

- **WHEN** the developer accepts the `.origin` review and merges the new template output
- **THEN** `tenant-list-active-cell.component.ts` is no longer referenced by any file
- **AND** the developer deletes the file manually as part of the migration

### Requirement: Detail-component emits `NgIcon` import only when an icon is declared

The `<mod>-detail.component.ts` template SHALL gate the emission of the `NgIcon` import (in the runtime imports block AND in the `@Component.imports` array) on `front.outlineIcon` being a non-empty string. Modules without `front.outlineIcon` SHALL NOT import `NgIcon`.

The `provideIcons({...})` provider entry was already gated on `front.outlineIcon`; this requirement aligns the imports with the provider so that no NG8113 ("imported but not used") warning is emitted for icon-less modules.

#### Scenario: Module without outlineIcon does not import NgIcon

- **WHEN** the codegen processes an aggregate whose schema declares no `front.outlineIcon` (or declares it as an empty string)
- **THEN** the emitted `<mod>-detail.component.ts` does NOT contain `NgIcon` in either the import statement from `@ng-icons/core` or in the `@Component.imports` array
- **AND** Angular's compiler emits no NG8113 warning for that file

#### Scenario: Module with outlineIcon imports NgIcon

- **WHEN** the codegen processes an aggregate whose schema declares `front.outlineIcon: 'lucideTag'`
- **THEN** the emitted `<mod>-detail.component.ts` imports `NgIcon` from `@ng-icons/core`
- **AND** lists `NgIcon` in the `@Component.imports` array
- **AND** registers the icon via `provideIcons({ lucideTag })`

### Requirement: List-component imports relational target aggregate types whenever `hasRelational`

The `<mod>-list.component.ts` template SHALL emit `type Iam<TargetPascal>` (or equivalent) imports for every relational widget's target aggregate whenever the aggregate has at least one relational widget (`hasRelational === true`), regardless of `front.detailMode`. The template emits a `dataResolved` typed object that references these target types in `<rel>Options: Iam<TargetPascal>[]`; the corresponding type imports MUST be present.

The previous emission gated the imports on `dialogNeedsRelational = isDialog && hasRelational`, which caused view-mode modules with relational widgets (e.g., `account` with `tenantOptions`) to emit a `dataResolved` declaration that referenced unimported types, triggering TS2304 / TS2552 errors at compile time.

#### Scenario: View-mode module with relational widgets imports target types

- **WHEN** the codegen processes an aggregate with `front.detailMode: 'view'` (or unset, which defaults to `'view'`) AND at least one relational widget whose target is a different aggregate
- **THEN** the emitted `<mod>-list.component.ts` imports the target aggregate type from `@src/src/app/aurora.types`
- **AND** the file compiles cleanly under `tsc --noEmit`

#### Scenario: Dialog-mode module with relational widgets still imports target types

- **WHEN** the codegen processes an aggregate with `front.detailMode: 'dialog'` AND at least one relational widget
- **THEN** the emitted `<mod>-list.component.ts` imports the target aggregate type (same as before this change)

#### Scenario: Module without relational widgets does not import any target types

- **WHEN** the codegen processes an aggregate with no relational widgets
- **THEN** the emitted `<mod>-list.component.ts` only imports the own aggregate type, no other `Iam*` types

### Requirement: List-component sources table state from `usePaginatedDataTable`

The `<mod>-list.component.ts` template SHALL emit a component that delegates all server-paginated table state to the `usePaginatedDataTable<T>` composable preset from `@aurora`. The component SHALL NOT emit:

- A `searchValue` signal, a `columnFilters` signal, or a `pagination` signal for the table data.
- A call to `useDataTable({...})` with manual `onSortingChange` / `onPaginationChange` callbacks.
- A `private async fetchData(...)` method.
- Imports for `buildSortOrder`, `buildSearchWhere`, `buildFilterWhere`, `Operator`, or `type SortingState`.

The component SHALL emit a `paginated` field defined as:

```typescript
protected readonly paginated = usePaginatedDataTable<T>({
  paginate: (input) => /* this.shell.list.paginate(input) | this.list.paginate(input) */,
  columns: this.columns,
  searchableColumnIds: this.searchColumns,
  defaultPageSize: DEFAULT_PAGE_SIZE,
  // optional: constraint, relationIncludes (see modified requirement)
});
```

The HTML template SHALL bind `<au-table-search>`, `<au-table-pagination>`, `<au-column-toggle>`, and `<au-table-export>` against `paginated.table` (the TanStack `Table<T>` exposed by the composable) and `paginated.search.value()` (current search atom) — not against an internal `table` field of the component.

#### Scenario: List-component does not emit manual fetchData scaffolding

- **WHEN** the codegen processes any aggregate (with or without dialog mode, with or without relations)
- **THEN** the emitted `<mod>-list.component.ts` does NOT contain `private async fetchData`, `searchValue`, `columnFilters`, `useDataTable`, or imports of `buildSortOrder`, `buildSearchWhere`, `buildFilterWhere`, `Operator`, or `type SortingState`

#### Scenario: List-component declares paginated composable

- **WHEN** the codegen processes any aggregate
- **THEN** the emitted `<mod>-list.component.ts` imports `usePaginatedDataTable` from `@aurora` and declares `protected readonly paginated = usePaginatedDataTable<T>({ paginate, columns, searchableColumnIds, defaultPageSize: DEFAULT_PAGE_SIZE, ... })`
- **AND** the `paginate` callback delegates to `this.shell.list.paginate(input)` when `detailMode === 'dialog'` or to `this.list.paginate(input)` when `detailMode === 'view'`

#### Scenario: HTML toolbar binds to the composable surface

- **WHEN** the codegen emits the toolbar markup for the list
- **THEN** `<au-table-search>` declares `[value]="paginated.search.value()"` and `(search)="paginated.setSearch($event)"`
- **AND** `<au-table-filters>` declares `(filtersChange)="paginated.setFilters($event)"`
- **AND** `<au-column-toggle>`, `<au-table-export>`, and `<au-table-pagination>` consume `[table]="paginated.table"`

### Requirement: List-component resolver prefetch via `paginated.seed()`

The `<mod>-list.component.ts` template SHALL consume the route resolver's first page by calling `this.paginated.seed(seed)` from the component's `constructor()`, where `seed` is read from `this.route.snapshot.data['pagination']`. The component SHALL NOT initialize a `pagination` signal from the resolver data. The resolver SHALL fetch that first page with the working state parsed from the URL (search, sort, page, size, filter), or restored from the per-`tableId` stored copy, and SHALL fall back to page 0 with the default sort only when no valid state exists. The component SHALL hydrate `paginated` with the same state so the seeded page and the table state agree.

When the resolver returns a relational shape `{ pagination, <rel>Options }` (modules with relational widgets), only `pagination` SHALL be passed to `seed()`; `<rel>Options` SHALL continue to feed signal-backed inputs as before.

When the component runs in `embed` mode (and `supportsEmbed === true`), `paginated.seed()` SHALL NOT be called (the resolver is not consulted in embed); instead the component SHALL call `void this.paginated.refetch()` from `ngOnInit()`.

#### Scenario: Standalone list seeds first page from resolver

- **WHEN** a list component is rendered as a standalone route with a resolver-provided pagination
- **THEN** the constructor reads `route.snapshot.data['pagination']` and calls `this.paginated.seed(seed)` if defined

#### Scenario: Embed list refetches on init instead of seeding

- **WHEN** a list component runs with `mode() === 'embed'` (a host detail shell embeds it)
- **THEN** the constructor does NOT call `paginated.seed()` and `ngOnInit` invokes `void this.paginated.refetch()`

#### Scenario: Resolver with relational options seeds only pagination

- **WHEN** the aggregate has at least one relational widget and the resolver returns `{ pagination, <rel>Options }`
- **THEN** the constructor calls `paginated.seed(dataResolved.pagination)` and the `<rel>Options` signals are initialized from `dataResolved.<rel>Options`

#### Scenario: Resolver reads the URL state

- **WHEN** the route is opened as `/iam/tag?page=2&size=20&sort=-name`
- **THEN** the resolver fetches page 2 with 20 rows ordered by `name` descending and the seeded `paginated` state reports the same page, size and sort

#### Scenario: Resolver without URL state keeps the defaults

- **WHEN** the route is opened with no params and no stored copy for `iam.tag.list`
- **THEN** the resolver fetches page 0 with the default sort

#### Scenario: Invalid URL state falls back

- **WHEN** the route is opened with `?page=-1`
- **THEN** the resolver fetches page 0 and the invalid param is handled by the strict parser's drop-and-notify policy

### Requirement: Direct template bindings without handler methods

The `<mod>-list.component.ts` template SHALL NOT emit `onSearch(value)` or `onFiltersChange(filters)` methods on the component class. Search and filter state changes SHALL flow directly from the toolbar HTML bindings to the composable's mutators (`paginated.setSearch`, `paginated.setFilters`).

The component SHALL still emit business handlers that are NOT pure pass-throughs: `onNew()`, `onEdit(row)`, `onDelete(row)`, `onConfirmDelete()`, and (in dialog mode) `onDialogSave(value)`. These are unchanged from the pre-migration template except that any awaited refresh SHALL invoke `await this.paginated.refetch()` rather than `await this.fetchData()`.

#### Scenario: No onSearch / onFiltersChange methods are emitted

- **WHEN** the codegen processes any aggregate
- **THEN** the emitted class does NOT declare `onSearch` or `onFiltersChange`

#### Scenario: Business handlers refresh via paginated.refetch

- **WHEN** the codegen emits `onConfirmDelete()` or (in dialog mode) `onDialogSave()`
- **THEN** the body awaits `this.paginated.refetch()` after the mutation succeeds, NOT `this.fetchData()`

### Requirement: List-component layout container via `listContainerClass`

The `<mod>-list.component.ts` template SHALL declare a `containerClass` field populated via the `listContainerClass(mode)` helper imported from `@aurora`. The outer `<div>` of the template SHALL apply it via `[class]="containerClass"`.

For modules without `front.embedSupport`, the field SHALL be `protected readonly containerClass = listContainerClass('standalone');`.

For modules with `front.embedSupport === true`, the field SHALL be `protected readonly containerClass = computed(() => listContainerClass(this.mode()));`.

#### Scenario: Standalone-only list emits static containerClass

- **WHEN** the codegen processes a module without `front.embedSupport`
- **THEN** the class declares `protected readonly containerClass = listContainerClass('standalone')`
- **AND** the outer `<div>` uses `[class]="containerClass"`

#### Scenario: Embed-aware list emits computed containerClass

- **WHEN** the codegen processes a module with `front.embedSupport: true`
- **THEN** the class imports `computed` from `@angular/core` and declares `protected readonly containerClass = computed(() => listContainerClass(this.mode()))`

### Requirement: Embed-mode parent filter passes via composable `constraint` callback

When `front.embedSupport === true`, the list-component template SHALL pass the parent filter to the composable via the `constraint` config callback rather than merging it manually inside a `fetchData` method:

```typescript
constraint: () => {
  const pf = this.parentFilter();
  return pf ? { [pf.field]: pf.value } : null;
}
```

The component SHALL NOT compute `parentWhere` / `userWhere` AND-merge logic in its own code. The composable's internal `buildFetchInput` AND-merges the constraint with the user-supplied search and filter clauses.

#### Scenario: Embed list passes parentFilter via constraint callback

- **WHEN** the codegen processes a module with `front.embedSupport: true`
- **THEN** the `usePaginatedDataTable` config includes `constraint: () => parentFilter() ? { [pf.field]: pf.value } : null`
- **AND** the component does NOT contain manual `Operator.and` merge code

#### Scenario: Standalone-only list omits the constraint callback

- **WHEN** the codegen processes a module without `front.embedSupport`
- **THEN** the `usePaginatedDataTable` config does NOT include the `constraint` field

### Requirement: `widget.tab` rendering in `form-body.eta`

The generator SHALL emit a tabbed layout when ANY aggregate property in the
schema declares `widget.tab` (string identifier). The shared `form-body.eta`
partial SHALL detect tabs upstream and split rendering: when `hasTabs` is
true, fields are grouped by their `widget.tab` value into separate
`<hlm-tabs-content>` panels; when `hasTabs` is false, the partial keeps the
single-card layout used today.

Tab id matching is **exact and case-sensitive** — `personal-data` and
`PersonalData` are different tabs. Each unique tab id appearing in any
field's `widget.tab` produces one panel. Tabs are ordered by **first-field
appearance** in the YAML (the order in which the schema's
`aggregateProperties` introduces each tab id).

The default active tab is the first declared tab. There is no override
mechanism in this scope — a follow-up may add it.

#### Scenario: Module with no tabs renders single card

- **WHEN** a module's `aggregateProperties` declares no `widget.tab` values
- **THEN** `form-body.eta` renders the existing single-`<section hlmCard>` layout (zero regression)

#### Scenario: Module with tabs renders hlm-tabs wrapper

- **WHEN** a module has at least one property with `widget.tab: 'personal-data'`
- **THEN** the rendered output contains `<hlm-tabs>` wrapping `<hlm-tabs-list>` (with `<button hlmTabsTrigger>` per unique tab) and `<hlm-tabs-content>` panels per tab

#### Scenario: Tabs ordered by first-field appearance

- **WHEN** the YAML declares fields in the order `name (tab=personal)`, `password (tab=security)`, `email (tab=personal)`
- **THEN** the rendered tab list is `[personal, security]` (personal appears first because `name` is the first field with that tab; email reuses an existing tab without reordering)

#### Scenario: Tab id match is exact

- **WHEN** two fields declare `widget.tab: 'PersonalData'` and `widget.tab: 'personal-data'`
- **THEN** the rendered output produces TWO separate tabs (no case-folding, no kebab/pascal normalization)

### Requirement: Each tab renders its own `<section hlmCard>`

When tabs are emitted, the generator SHALL render each
`<hlm-tabs-content>` panel containing its own `<section hlmCard>` with
`<div hlmCardHeader>` (with `<h3 hlmCardTitle>` and `<p hlmCardDescription>`)
and `<div hlmCardContent>` (with the `<form [formGroup]="signalForm">` body
for that tab's fields).

The card title and description SHALL come from translation keys following
the convention:

- Title: `<bcKebab>.<modKebab>.<TabPascal>` (e.g. `iam.account.PersonalData`)
- Description: `<bcKebab>.<modKebab>.<TabPascal>Description` (e.g. `iam.account.PersonalDataDescription`)

The trigger label uses the SAME key as the title — one translation entry
covers both surfaces.

#### Scenario: Tab card uses translation keys

- **WHEN** a tab has id `personal-data` in module `iam.account`
- **THEN** the trigger label is `{{ t('iam.account.PersonalData') }}`, the card title is `{{ t('iam.account.PersonalData') }}`, and the card description is `{{ t('iam.account.PersonalDataDescription') }}`

#### Scenario: Each tab self-contained

- **WHEN** a module has two tabs `personal-data` and `security`
- **THEN** each `<hlm-tabs-content>` contains its own `<section hlmCard>` independent of the other; both cards have their own header + content + form body

### Requirement: `widget.detailSort` ordering

The generator SHALL order fields ascending by `widget.detailSort` within
their container. Default value is `Infinity` (effectively meaning "at the
end"). Fields with the same `detailSort` (including those without an
explicit value, all defaulting to `Infinity`) SHALL preserve their YAML
declaration order as tiebreaker.

The hierarchy of containers (deepest first):

1. Within a `widget.group`: ordered by `detailSort` asc.
2. Within a `widget.tab`: groups ordered by first-field appearance, then
   fields without group ordered by `detailSort` asc, then groups (already
   sorted internally) in order.
3. Across tabs: tabs ordered by first-field appearance (per the previous
   requirement).

#### Scenario: detailSort orders within group

- **WHEN** a group "general" contains fields with `detailSort: 3, 1, 2`
- **THEN** the rendered order is the field with `detailSort: 1`, then `2`, then `3`

#### Scenario: Default Infinity goes to tail with stable tiebreak

- **WHEN** group "general" has fields A (detailSort: 1), B (no detailSort), C (detailSort: 2), D (no detailSort)
- **THEN** the rendered order is A, C, B, D (B and D both default to Infinity, kept in YAML order)

#### Scenario: Ordering applies even without tabs

- **WHEN** a module has no `widget.tab` and uses only `widget.detailSort`
- **THEN** the form-body still respects detailSort ordering across the whole form (no tab is required to enable the feature)

### Requirement: `widget.isDetailHidden` filter

The generator SHALL exclude any aggregate property with
`widget.isDetailHidden: true` from the form body rendering. Hidden fields
are filtered BEFORE the groupBy/dispatch step, so they do NOT participate
in the layout in any way: no grid cell, no tab assignment, no group title,
no FormGroup control auto-emitted from the field set.

Crucially, hidden fields ALSO do NOT count toward the `fieldCount` used to
choose the grid tier (compact / medium / full). The tier is computed from
the count of fields that will actually render.

#### Scenario: Hidden field not rendered

- **WHEN** a property declares `widget.isDetailHidden: true`
- **THEN** the form-body does NOT include any markup for that property (no `<hlm-field>`, no input, no relationship dispatch)

#### Scenario: Hidden field excluded from fieldCount

- **WHEN** a module has 7 properties total but 3 declared `widget.isDetailHidden: true`
- **THEN** the grid tier is computed from `fieldCount = 4` (compact: ≤5), not 7

#### Scenario: Hidden field still in FormGroup if listed in formGroupFields

- **WHEN** a hidden property is also a member of `formGroupFields` (because it's a normal aggregate property the FormGroup tracks for create/update)
- **THEN** the FormGroup declaration retains its `[propName]: [...]` entry — the form holds the value invisibly for round-tripping

### Requirement: Per-tab grid tier calculation

When tabs are emitted, the generator SHALL compute the grid tier
(`compact` / `medium` / `full`) PER TAB, using the per-tab `fieldCount`
(after `isDetailHidden` filter). Each `<hlm-tabs-content>` panel emits
its own grid wrapper class with the appropriate tier.

When tabs are NOT emitted, the global `fieldCount` (after `isDetailHidden`
filter) drives the tier as today (zero regression).

#### Scenario: Per-tab tier with mixed sizes

- **WHEN** a module has tab `personal-data` with 4 visible fields and tab `permissions` with 12 visible fields
- **THEN** the `personal-data` panel uses `compact` (grid-2), the `permissions` panel uses `full` (grid-12)

#### Scenario: Hidden fields excluded from per-tab fieldCount

- **WHEN** a tab has 8 fields total but 3 are `widget.isDetailHidden: true`
- **THEN** the tab uses `compact` (≤5), based on the visible 5 fields

#### Scenario: No tabs preserves global tier

- **WHEN** a module has 7 visible fields and no tabs
- **THEN** the form uses the global tier `medium` (6–10 range)

### Requirement: New `view-frame-tabbed.eta` partial

The generator SHALL provide a new partial
`src/templates/codegen/partials/form/view-frame-tabbed.eta` for view-mode
detail shells that need tabs. The partial emits the `<hlm-tabs>` wrapper +
`<hlm-tabs-list>` (one trigger per tab with translation key + error badge
when present) + N `<hlm-tabs-content>` panels (each with its own card
wrapping the corresponding fields).

The existing `view-frame.eta` partial is **NOT modified** — it continues
to emit the single-card layout for forms without tabs.

The `*-detail.component.ts.eta` template SHALL include the appropriate
partial: `view-frame.eta` when no tabs declared, `view-frame-tabbed.eta`
when at least one field declares `widget.tab`.

#### Scenario: Detail template chooses correct frame

- **WHEN** the generator emits a detail component for a module without tabs
- **THEN** the template includes `<%~ include('/partials/form/view-frame', it) %>` (current behavior)

#### Scenario: Detail template includes tabbed frame

- **WHEN** the generator emits a detail component for a module with at least one `widget.tab`
- **THEN** the template includes `<%~ include('/partials/form/view-frame-tabbed', it) %>` instead

### Requirement: Form component gains `activeTab` signal and per-tab error computeds

When tabs are emitted, the generator SHALL declare on the form class:

- `readonly activeTab = signal<string>('<firstTabId>')` — initialized to the
  first tab in render order.
- `protected readonly <tabIdCamel>HasErrors = computed<boolean>(...)` —
  one per tab, each returning `true` when any FormControl belonging to
  fields of that tab has `invalid && touched` state.

The `<hlm-tabs>` wrapper SHALL bind `[tab]="activeTab()"` and
`(tabChange)="activeTab.set($event)"` so that user-driven tab switches
update the signal.

#### Scenario: Form declares activeTab signal initialized to first tab

- **WHEN** a module has tabs `[personal-data, security]`
- **THEN** the emitted form component declares `readonly activeTab = signal<string>('personal-data')`

#### Scenario: Form declares one HasErrors computed per tab

- **WHEN** a module has tabs `personal-data` (with fields name, email) and `security` (with field password)
- **THEN** the emitted form component declares `personalDataHasErrors = computed(...)` checking `name` and `email`, AND `securityHasErrors = computed(...)` checking `password`

#### Scenario: HasErrors only true when invalid AND touched

- **WHEN** a tab has a field with `invalid: true` but `touched: false` (user hasn't interacted)
- **THEN** the tab's `<X>HasErrors` returns `false` — the badge does NOT appear before user interaction

### Requirement: `submit()` jumps to first tab with errors

When tabs are emitted, the generator SHALL extend the form's `submit()`
method to detect the first tab (in render order) whose
`<tabIdCamel>HasErrors` returns `true`. If found, `submit()` SHALL set
`activeTab.set(thatTabId)` BEFORE calling `signalForm.markAllAsTouched()`.

The user is moved automatically to the tab containing the first error,
giving them visibility of the issue without manual navigation.

#### Scenario: Submit jumps to first tab with errors

- **WHEN** a user clicks Save with form invalid: errors in tab `security`, no errors in tab `personal-data`
- **THEN** `submit()` sets `activeTab.set('security')` then `markAllAsTouched()`; the user sees the error tab

#### Scenario: Submit does not navigate when valid

- **WHEN** the form is valid
- **THEN** `submit()` proceeds to emit `save` without touching `activeTab` (current tab stays active)

#### Scenario: Submit jumps to first tab in render order

- **WHEN** errors exist in BOTH tabs `personal-data` and `security`, with `personal-data` declared first
- **THEN** `submit()` jumps to `personal-data` (NOT to whichever tab was previously active)

### Requirement: Trigger badge for tabs with errors

The `<hlm-tabs-trigger>` SHALL render a visible error indicator next to
the label when the tab's `<X>HasErrors` returns `true`. The MVP uses
a `<span>` with `text-destructive` class (red) containing an exclamation
character or equivalent simple marker. Icon, count badge, or other
visual extras are out of scope.

#### Scenario: Error badge visible when tab has errors

- **WHEN** the tab `security` has `securityHasErrors() === true`
- **THEN** the rendered `<button hlmTabsTrigger="security">` contains the label text AND a `<span class="text-destructive">!</span>` (or equivalent)

#### Scenario: Error badge hidden when tab has no errors

- **WHEN** all fields in tab `personal-data` are valid (or untouched)
- **THEN** the rendered trigger contains only the label text, no badge span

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

### Requirement: Dialog mode + tabs declared = warning

The generator SHALL emit a console warning at codegen time when a module
has `front.detailMode === 'dialog'` AND at least one property declares
`widget.tab`. Example warning:
`[SPEC-12 warning] tabs declared on module <name> with detailMode: dialog
— tabs are ignored in dialog mode (space too limited). Render proceeds
without tabs.`

The dialog form continues rendering as today: a single dialog content
panel with all fields (no `<hlm-tabs>`). `widget.detailSort` and
`widget.isDetailHidden` ARE still respected — only the tab grouping is
ignored.

#### Scenario: Dialog mode warns about tabs

- **WHEN** a module has `front.detailMode: 'dialog'` AND `widget.tab` on any field
- **THEN** the generator emits a console warning naming the module and continues rendering without tabs

#### Scenario: Dialog mode honors detailSort and isDetailHidden

- **WHEN** a dialog-mode module has `widget.detailSort` and/or `widget.isDetailHidden` on its fields
- **THEN** the dialog form respects ordering and hidden filtering as in view mode

### Requirement: Schema — `front.displayField` attribute

Aggregate schemas SHALL accept an optional `front.displayField` attribute (string, default `'name'`). The attribute carries the aggregate's human-readable display label and accepts two shapes:

- **Identifier shape**: a bare JS identifier (matches `/^[a-zA-Z_$][a-zA-Z0-9_$]*$/`) naming a single property of the aggregate. Example: `displayField: 'email'`. The codegen resolves the value to a property reference for accessor-key emission, delete-toast property access, and any other consumer that needs a single-field accessor.
- **Template shape**: an interpolation template containing one or more placeholders. Example: `displayField: '{code} - {name}'`. Two placeholder forms exist:
  - a **flat placeholder** `{<identifier>}`, where `<identifier>` matches `[a-zA-Z_$][a-zA-Z0-9_$]*`, naming a property of the aggregate;
  - a **relation path placeholder** `{<relation>.<identifier>}`, where both segments match the same identifier pattern, naming a property of a to-one relation of the aggregate. Example: `displayField: '{tenant.name} ({tin})'`.

  The codegen substitutes each placeholder with the row's value at that path at emit or render time. Anything else inside the template — including non-identifier braces (`{}`, `{123invalid}`), paths of more than two segments, nested braces, and arbitrary literal text — SHALL be emitted verbatim.

A relation path placeholder IS the declaration that every selector labelled with this display field loads that relation; it is validated at generation time (see "Relation path placeholders are validated before any file is written").

The codegen MUST resolve `front.displayField` whenever a generated component needs to render the aggregate's display label — specifically: list-component delete confirmation toasts, FK column auto-include data accessors (when the FK targets this aggregate), FK column header rendering, and the option labels of relational selectors.

When `front.displayField` is unset, the codegen falls back to `'name'` (identifier shape). Aggregates that have no `name` property AND no `front.displayField` declaration produce code that references a missing property, which TypeScript's `tsc -p tsconfig.app.json` flags at compile time. Flat placeholders are not validated by a separate pass.

#### Scenario: Aggregate with explicit identifier-shape displayField references the named property

- **WHEN** the codegen processes an aggregate with `front.displayField: 'email'`
- **THEN** the emitted `<mod>-list.component.ts` delete confirmation reads `<modCamel>ToDelete()?.email` (NOT `?.name`)
- **AND** any FK column targeting this aggregate accesses `target.email` for its data
- **AND** the FK column header uses the `email`-based label

#### Scenario: Aggregate without explicit displayField defaults to 'name'

- **WHEN** the codegen processes an aggregate that has a `name` property and no `front.displayField` declaration
- **THEN** the emitted code references `<row>?.name`, `target.name`, etc., byte-equivalent to the pre-change output
- **AND** the regen produces zero diff for that aggregate

#### Scenario: Aggregate with template-shape displayField composes a multi-field label

- **WHEN** the codegen processes an aggregate with `front.displayField: '{code} - {name}'`
- **THEN** generated code that renders the aggregate's display label produces `${row.code} - ${row.name}` (template-string syntax)
- **AND** literal hyphens / spaces in the template are preserved verbatim

#### Scenario: Template with only flat placeholders is generated exactly as before

- **WHEN** the codegen processes an aggregate whose `front.displayField` template contains only flat placeholders
- **THEN** every generated file that consumes the display field is byte-identical to the output before relation path placeholders existed

#### Scenario: Template with non-identifier braces emits literal text

- **WHEN** an aggregate declares `front.displayField` containing `{}` or `{123invalid}` or `{a.b.c}`
- **THEN** those segments are emitted as literal text, NOT interpolated

#### Scenario: Relation path placeholder is recognised as a placeholder

- **WHEN** an aggregate declares `front.displayField: '{tenant.name} ({tin})'`
- **THEN** the codegen treats `{tenant.name}` as a relation path placeholder and `{tin}` as a flat placeholder
- **AND** the literal text ` (` and `)` is preserved verbatim

#### Scenario: Detection between identifier shape and template shape is automatic

- **WHEN** `front.displayField` value matches `/^[a-zA-Z_$][a-zA-Z0-9_$]*$/` (no `{` characters)
- **THEN** the codegen treats it as identifier shape — no interpolation
- **AND WHEN** `front.displayField` value contains at least one flat or relation path placeholder
- **THEN** the codegen treats it as template shape — performs placeholder substitution
- **AND WHEN** `front.displayField` value contains `{` or `}` characters but no valid placeholder
- **THEN** the codegen treats it as template shape; the entire value emits verbatim (graceful degradation, same as a template with only literal text)

### Requirement: List-component renders aggregate display label in delete confirmation toast

The `<mod>-list.component.ts` template SHALL render the deleted row's human-readable label in the delete confirmation toast using the aggregate's resolved `displayField` (default `'name'`). The toast content emits `<modCamel>ToDelete()?.[displayFieldName]` where `displayFieldName` is resolved at codegen time from the schema.

#### Scenario: List delete toast renders the displayField value

- **WHEN** an aggregate with `front.displayField: 'email'` regenerates
- **THEN** the emitted `<mod>-list.component.ts` contains `{{ t('DeleteConfirmation', { name: <modCamel>ToDelete()?.email }) }}`
- **AND** does NOT contain `?.name` for that aggregate

#### Scenario: List delete toast for default-name aggregate is unchanged

- **WHEN** an aggregate has a `name` property and no explicit `front.displayField`
- **THEN** the emitted `<mod>-list.component.ts` contains `?.name` (byte-equivalent to pre-change)

### Requirement: FK column auto-include uses target's `displayField` for data accessor

The `<mod>.columns.ts` template, when emitting an FK column for a many-to-one relationship, SHALL resolve the target aggregate's display-field via `it.crossSchema.getTargetDisplayFieldInfo(modulePath)` and branch on whether that display-field is embedded-i18n.

For a NON-embedded-i18n target (table-strategy or plain scalar), the column is emitted exactly as before: `accessorFn: (row) => row.<rel>?.<name> ?? ''`, `id: '<rel>.<name>'`, `relation: { association: '<rel>' }`, and the many-to-one defaults for `size`, `minSize`, `label`, `sortable`, `filterable`, `exportable`, and `cell`. Aggregates whose target has `name` and declares no explicit `displayField` produce byte-equivalent output to pre-change.

For an EMBEDDED-i18n target, the column MUST instead:

- use `accessorFn: (row) => resolveI18nValue(row.<rel>?.<i18nName> as Record<string, string> | undefined, translator?.getActiveLang(), row.<rel>?.translatedLocales)`, resolving the per-locale map of the related row via the shared helper;
- set `id` to `'<rel>.<searchTextName>'` (e.g. `'section.labelI18nSearchText'`), the physical derived search-text column the backend actually search/filter/sorts against — NOT the non-existent logical scalar;
- keep `sortable: true` (consistent with own embedded-i18n columns, which sort over their search-text column), plus `searchable`/`filterable`/`exportable: true`;
- keep the `relation: { association: '<rel>' }` hint and the translated `label`.

Resolution rules for the target's display-field name (identifier shape → bare identifier; template shape → first identifier left-to-right, flagged by a code comment; default unset → `'name'`) are unchanged and computed by `getTargetDisplayFieldInfo`.

#### Scenario: FK column to aggregate with identifier-shape email displayField

- **WHEN** an aggregate has a many-to-one FK to a target whose schema declares `front.displayField: 'email'` (non-i18n)
- **THEN** the emitted column entry's `accessorFn` is `(row) => row.<rel>?.email ?? ''` and its `id` is `'<rel>.email'`

#### Scenario: FK column to aggregate with template-shape displayField uses first identifier

- **WHEN** an aggregate has a many-to-one FK to a target whose schema declares `front.displayField: '{code} - {name}'`
- **THEN** the emitted column entry's `id` is `'<rel>.code'` (the first identifier in the template)
- **AND** a code comment flags that the accessor was resolved via the first-identifier rule

#### Scenario: FK column to aggregate with default name is unchanged

- **WHEN** an aggregate has a many-to-one FK to a target whose schema has a `name` property and no explicit `front.displayField`
- **THEN** the emitted column entry's `accessorFn` is `(row) => row.<rel>?.name ?? ''` and `id` is `'<rel>.name'` (byte-equivalent to pre-change)

#### Scenario: FK column to aggregate with embedded-i18n displayField resolves the map

- **WHEN** an aggregate has a many-to-one FK `section` to a target whose `front.displayField` is `label`, an `isI18n: true` field under embedded strategy
- **THEN** the emitted column's `accessorFn` calls `resolveI18nValue(row.section?.labelI18n as Record<string, string> | undefined, translator?.getActiveLang(), row.section?.translatedLocales)`
- **AND** its `id` is `'section.labelI18nSearchText'`
- **AND** it keeps `sortable: true`, `searchable`/`filterable`/`exportable: true`, and `relation: { association: 'section' }`

### Requirement: Pivot aggregates skip frontend UI emission

Pivot aggregates (auto-derived from many-to-many relationships in parent YAMLs) SHALL NOT receive frontend UI components (`<mod>-list.component.ts`, `<mod>-detail.component.ts`, `<mod>-form.component.ts`, `<mod>-form-embed.component.ts`, `<mod>-list-actions-cell.component.ts`, `<mod>.columns.ts`) nor a barrel `index.ts`. The codegen MUST extend the per-pivot `excludedFiles` list with these paths inside `front.handler.ts::generateModulePivotFiles`.

Pivot aggregates SHALL continue to receive their data-access (`<mod>.list-config.ts`, `<mod>.detail-config.ts`, `<mod>.graphql.ts`, `<mod>.resolvers.ts`) and their type entries in `aurora.types.ts`. These are consumed by the manager widget's orchestrator (`useRelationshipPivot`) per the umbrella architectural rule.

The Aurora architectural rule encoded by this requirement: pivots are NEVER first-class frontend subjects. They exist as backend storage for an m2m relationship; their UI representation is the widget on the m2m field on one or both parent aggregates. There is no schema flag to override this rule — it is structural.

#### Scenario: Pivot aggregate skips UI emission

- **WHEN** the codegen processes a parent aggregate with at least one many-to-many relationship that synthesizes a pivot (e.g. `iam/role` with `permissions` m2m → `iam/permission-role` pivot)
- **THEN** the codegen does NOT emit `permission-role-list.component.ts`, `permission-role-detail.component.ts`, `permission-role-form.component.ts`, `permission-role-form-embed.component.ts`, `permission-role-list-actions-cell.component.ts`, `permission-role.columns.ts`, or `index.ts` for the pivot
- **AND** the codegen DOES emit `permission-role.list-config.ts`, `permission-role.detail-config.ts`, `permission-role.graphql.ts`, `permission-role.resolvers.ts`, and includes the `IamPermissionRole` type in `aurora.types.ts`

#### Scenario: Non-pivot aggregate is unaffected

- **WHEN** the codegen processes a non-pivot aggregate (e.g. `iam/role`, `iam/account`)
- **THEN** the codegen emits the full set of frontend UI components AND data-access AND types as before

### Requirement: Codegen detects pivot aggregates structurally

The codegen SHALL provide a helper `isPivotAggregate(schema)` that returns `true` iff every non-system property of the schema is a `relationship.type === 'many-to-one'`. System properties are: `id`, `rowId`, `createdAt`, `updatedAt`, `deletedAt`. The detection rule does NOT require a schema flag and does NOT perform cross-schema lookups.

This helper is used by the orphan-warning emitter to identify which pre-existing files at the destination directory belong to pivot aggregates. It is NOT used to decide whether to emit a pivot in the first place — that decision is made by `generateModulePivotFiles` iterating m2m relationships in parent YAMLs.

#### Scenario: Aggregate with two many-to-one FKs is detected as a pivot

- **WHEN** the codegen evaluates a schema whose aggregate properties are `id`, `rowId`, `permissionId` (many-to-one), `roleId` (many-to-one), and standard timestamps
- **THEN** `isPivotAggregate(schema)` returns `true`

#### Scenario: Aggregate with mixed properties is NOT a pivot

- **WHEN** the codegen evaluates a schema whose aggregate properties include `name`, `defaultRedirection`, `isMaster`, plus FKs and m2m relationships
- **THEN** `isPivotAggregate(schema)` returns `false` (because `name`, `defaultRedirection`, `isMaster` are non-FK, non-system properties)

#### Scenario: Aggregate with only system properties (degenerate) is NOT a pivot

- **WHEN** the codegen evaluates a schema whose aggregate properties consist only of `id`, `rowId`, and timestamps (no FKs at all)
- **THEN** `isPivotAggregate(schema)` returns `false` (a pivot must have at least one FK)

### Requirement: Codegen emits `[ORPHAN PIVOT FILES]` warning for pre-existing pivot UI files

When the codegen finishes generating a pivot aggregate's frontend module, it SHALL scan the destination directory for files matching the now-excluded paths. For each such file present on disk, it SHALL print a `[ORPHAN PIVOT FILES]` warning in the always-visible category (red, not gated by `--verbose`).

The warning format MUST list each orphan file with a clear "safe to delete" marker and SHOULD list the kept files with a "KEEP" marker for completeness.

The codegen MUST NOT delete any file automatically — the developer reviews the warning and runs `rm` manually.

#### Scenario: Existing project regenerates a previously-emitted pivot

- **WHEN** the codegen processes a pivot aggregate AND the destination directory contains pre-existing files matching the excluded paths (e.g. from a regen prior to this change)
- **THEN** the codegen prints `[ORPHAN PIVOT FILES] <bc>/<pivot>/` followed by a list of files marked `✗` (safe to delete) and `✓` (keep — used by manager widget)
- **AND** does NOT delete any file
- **AND** the developer is expected to run `rm` on the listed orphan files

#### Scenario: Fresh pivot regen has no orphan files to warn about

- **WHEN** the codegen processes a pivot aggregate for the first time (destination directory contains only the data-access files about to be emitted)
- **THEN** no `[ORPHAN PIVOT FILES]` warning is printed (there are no pre-existing files matching the excluded paths)

### Requirement: Detail shell instantiates `useRelationshipPivot` per grid-multi widget

The detail shell template (`__module_name__-detail.component.ts.eta`) SHALL declare one decomposed orchestrator bundle per property with `widget.type: 'grid-select-multiple-elements'` on the aggregate. Naming: `<rel>Pivot` (e.g., `permissionPivot`). The bundle is composed of:

- `<rel>Membership = usePivotMembership(...)` — tracks which target IDs are linked to the parent
- `<rel>LinkedTable = usePaginatedDataTable<<TLinked>>(...)` — paginates the linked rows
- `<rel>CandidatesTable = usePaginatedDataTable<<TCandidate>>(...)` — paginates the candidate picker
- `<rel>Pivot` — a hand-rolled bundle exposing `{ linked, candidates, membership, link, unlink }`

The shell template's HTML SHALL bind the `<au-grid-select-multiple-elements>` element's inputs/outputs DIRECTLY to the orchestrator bundle, INSIDE the `<section hlmCard>` emitted by the shell. The form's `<au-<mod>-form>` tag SHALL NOT receive any grid-multi-related bindings — the form is a dumb leaf without per-widget I/O ports.

The shell SHALL declare the `<rel>LinkedColumns` and `<rel>CandidatesColumns` as static `DataTableColumnDef[]` arrays from the target aggregate's column factory `get<Target>StandaloneColumns({ translator })`.

The `init()` sequencing requirement (await membership.refresh() then linkedTable.refetch()) and the `relationIncludes` requirement remain unchanged from the prior change.

#### Scenario: Detail shell instantiates orchestrator and binds widget directly

- **WHEN** the codegen emits the detail shell for `iam/role` (which has `permissions` grid-multi widget)
- **THEN** the shell declares the decomposed bundle (`permissionMembership`, `permissionLinkedTable`, `permissionCandidatesTable`, `permissionPivot`)
- **AND** the `<au-grid-select-multiple-elements>` element inside the `<section hlmCard>` binds `[linkedData]="permissionPivot.linked.data()"` and the other 9 ports directly to the orchestrator
- **AND** the events `(linkRequested)` / `(unlinkRequested)` are wired to `permissionPivot.link / unlink`
- **AND** the `<au-role-form>` tag does NOT receive any `permission*` bindings

#### Scenario: Form tag in view-frame partials drops grid-multi bindings

- **WHEN** `view-frame.eta` or `view-frame-tabbed.eta` emits the `<au-<mod>-form>` tag for an aggregate with grid-multi widgets
- **THEN** the tag's binding list contains the bindings for `select`, `multiple-select`, search-select variants, grid-select-element, and async-search-select widgets
- **AND** does NOT contain any `<rel>LinkedData`, `<rel>LinkedColumns`, `<rel>CandidatesData`, `<rel>CandidatesColumns`, `<rel>LinkedIds`, `<rel>Loading`, `<rel>LinkRequested`, `<rel>UnlinkRequested` for any grid-multi `<rel>`

### Requirement: `partials/relationships/grid-select-multiple-elements.eta` emits the manager-pattern element

The partial SHALL emit `<au-grid-select-multiple-elements>` (an Angular component, NOT a stub) with the 6 input bindings + 4 output re-emissions per Decision 1 of the design. The bindings reference the form component's input signals (passed in by the shell) and the events re-emit via the form's output signals (back up to the shell).

The partial SHALL NOT use `signalForm.controls['<prop>']` access (the property is excluded from the FormGroup). The partial does not interact with the form's reactive forms model.

The partial's emission is gated by the form template's `@if (mode() === 'edit')` wrapper.

#### Scenario: Partial emits the manager element with bindings

- **WHEN** the form-body dispatches a property with `widget.type: 'grid-select-multiple-elements'` to this partial
- **THEN** the rendered output contains `<au-grid-select-multiple-elements>` with bindings to `<rel>LinkedData()`, `<rel>LinkedColumns()`, `<rel>CandidatesData()`, etc.
- **AND** does NOT contain any reference to `signalForm.controls`

### Requirement: Manager-pattern `init()` refreshes membership before refetching the linked table

The detail shell's emitted manager-pattern bundle SHALL run `<rel>Membership.refresh()` and AWAIT its completion BEFORE invoking `<rel>LinkedTable.refetch()`. The two operations MUST run sequentially, not in parallel via `Promise.all`. Reason: the linked table's `constraint()` callback reads `membership.linkedIds()`; if refetch runs before refresh has populated that Set, the query emits `{ id: '__none__' }` and returns 0 rows.

The emitted `init()` body:

```typescript
init: async (): Promise<void> => {
  await this.<rel>Membership.refresh();
  await this.<rel>LinkedTable.refetch();
}
```

#### Scenario: First render in edit mode loads the linked rows

- **WHEN** a detail shell is rendered with `mode='edit'` AND the aggregate has at least one grid-multi widget AND the parent has assigned membership
- **THEN** the emitted `init()` invokes `<rel>Membership.refresh()` first, then `<rel>LinkedTable.refetch()` after that completes
- **AND** the linked table's first paginate query receives a populated `id IN [...]` constraint (not `id: '__none__'`)
- **AND** the user sees the assigned membership rendered in the linked table

#### Scenario: First render in new mode is a no-op

- **WHEN** a detail shell is rendered with `mode='new'` AND `parentId()` returns null
- **THEN** `<rel>Membership.refresh()` resets `linkedIds` to an empty Set (per the runtime contract)
- **AND** `<rel>LinkedTable.refetch()` queries with `id: '__none__'` and returns 0 rows (correct — no membership when parent does not exist)

### Requirement: Manager-pattern tables receive `relationIncludes` from the target columns

The detail shell SHALL declare a per-widget `<rel>RelationIncludes` field computed via `getRelationIncludes(<rel>LinkedColumns)` (linked and candidates use the same target columns factory; the include tree is identical). Both `<rel>LinkedTable` and `<rel>CandidatesTable` `usePaginatedDataTable` configs SHALL receive a `relationIncludes` callback that returns the field's value (or an empty array if the include tree is empty).

The emitted code per widget:

```typescript
private readonly <rel>RelationIncludes = getRelationIncludes(this.<rel>LinkedColumns);

private readonly <rel>LinkedTable = usePaginatedDataTable<<Target>>({
  // ...
  relationIncludes: () =>
    this.<rel>RelationIncludes.length > 0 ? this.<rel>RelationIncludes : [],
});

private readonly <rel>CandidatesTable = usePaginatedDataTable<<Target>>({
  // ...
  relationIncludes: () =>
    this.<rel>RelationIncludes.length > 0 ? this.<rel>RelationIncludes : [],
});
```

The shell imports `getRelationIncludes` from `@aurora` whenever the aggregate has any grid-multi widget.

#### Scenario: FK column data renders in the linked table

- **WHEN** the target aggregate's `getStandaloneColumns` factory declares a FK column (e.g. `boundedContext.name` for `iam/permission`)
- **THEN** the emitted detail shell passes a `relationIncludes` array containing that FK to both the linked and candidates table configs
- **AND** the GraphQL query returned to the manager widget includes the nested FK object
- **AND** the cell renderer for the FK column displays the resolved value (e.g. `ProductionPlanning`) instead of `undefined`

#### Scenario: Aggregate without FK columns emits an empty include array

- **WHEN** the target aggregate has NO FK columns in its standalone columns factory
- **THEN** `<rel>RelationIncludes` is an empty array
- **AND** the `relationIncludes` callback returns `[]`
- **AND** the GraphQL query is identical to the pre-relationIncludes baseline (no `include` field)

#### Scenario: Aggregate without grid-multi widgets is unaffected

- **WHEN** the codegen processes an aggregate with no grid-multi widget
- **THEN** the emitted detail shell does NOT import `getRelationIncludes`
- **AND** does NOT declare any `<rel>RelationIncludes` field
- **AND** the regen produces byte-equivalent output to pre-change

### Requirement: Detail shell emits `<section hlmCard>` per grid-multi widget

For each property with `widget.type: 'grid-select-multiple-elements'` on an aggregate with `front.detailMode: 'view'` (or unset), the detail shell template (`__module_name__-detail.component.ts.eta`) SHALL emit, AFTER the `view-frame.eta` / `view-frame-tabbed.eta` include, an `@if (mode() === 'edit')` block that wraps a `<section hlmCard>` containing:

- `<div hlmCardHeader>` with an `<h3 hlmCardTitle>` whose i18n key is `<bcKebab>.<modKebab>.<RelPascal>` (the relationship's singular name in PascalCase, e.g. `iam.role.Permissions`).
- `<div hlmCardContent>` containing the `<au-grid-select-multiple-elements>` element directly bound to the shell's orchestrator (`<rel>Pivot.linked.data()`, `<rel>Pivot.candidates.data()`, `<rel>Pivot.membership.linkedIds()`, etc.) — NOT through the form's I/O ports.

The section SHALL receive `class="mt-4"` to space it from the form card above. It SHALL NOT inherit the form card's `max-w-3xl` width constraint — the section uses the shell's container width.

The pattern mirrors the existing `grid-elements-manager` emission (SPEC-15) so the two manager widgets render identically as separate full-width cards below the form.

#### Scenario: Detail shell emits a separate section card for the manager widget

- **WHEN** the codegen processes `iam/role` (which has `permissions` declared with `widget.type: 'grid-select-multiple-elements'`) AND `front.detailMode` is `'view'` (the default)
- **THEN** the emitted `role-detail.component.ts` HTML body contains, AFTER the `view-frame.eta` include, an `@if (mode() === 'edit')` block
- **AND** the block contains a `<section hlmCard class="mt-4">` with header + content
- **AND** the section content has `<au-grid-select-multiple-elements>` with `[linkedData]="permissionPivot.linked.data()"` and the other 9 ports bound to `permissionPivot.*` directly
- **AND** the section is NOT inside the form's `<au-<mod>-form>` tag

#### Scenario: New mode hides the section

- **WHEN** a detail shell is rendered with `mode() === 'new'`
- **THEN** the rendered HTML does NOT contain the `<section hlmCard>` for the grid-multi widget (the `@if` evaluates false)
- **AND** the form card above renders normally with no manager widget either

#### Scenario: Aggregate without grid-multi widgets emits no section

- **WHEN** the codegen processes an aggregate with no property declaring `widget.type: 'grid-select-multiple-elements'`
- **THEN** the emitted detail shell does NOT contain the `<section hlmCard>` for any grid-multi widget
- **AND** the regen produces byte-equivalent output to a version where this requirement did not exist

### Requirement: Form-body filter unconditionally skips `grid-select-multiple-elements`

The `partials/form/form-body.eta::isRenderableField` filter SHALL skip any property with `widget.type: 'grid-select-multiple-elements'` regardless of `front.detailMode`. The widget is rendered by the detail shell in `view` mode and warned-and-skipped in `dialog` mode (per the dialog-mode warning requirement) — in neither case does the form-body emit the widget.

This makes the `partials/relationships/grid-select-multiple-elements.eta` partial unreachable from the dispatch path. The partial remains on disk as a defensive stub for any direct caller, but is never invoked by the form-body emission.

#### Scenario: Form-body skips grid-multi widget in view mode

- **WHEN** the form-body is rendered for an aggregate with `front.detailMode: 'view'` (or unset) AND a property with `widget.type: 'grid-select-multiple-elements'`
- **THEN** the form-body's `isRenderableField` returns `false` for that property
- **AND** no relational dispatch is performed for it
- **AND** the form-body's emitted HTML does NOT contain the grid-select-multiple-elements partial output

#### Scenario: Form-body skips grid-multi widget in dialog mode

- **WHEN** the form-body is rendered for an aggregate with `front.detailMode: 'dialog'` AND a property with `widget.type: 'grid-select-multiple-elements'`
- **THEN** the form-body's `isRenderableField` returns `false` for that property
- **AND** the dialog-mode warning fires per the existing `front.handler.ts` precedent (separate from the form-body filter)

### Requirement: List-component emits `<au-data-table>` instead of inline table markup

The `<mod>-list.component.ts` template SHALL emit `<au-data-table>` (the runtime component at `@aurora/components/data-table`) for the table presentation, instead of inline `<table hlmTable>` markup. The emitted line:

```html
<au-data-table
  [table]="paginated.table"
  [loading]="paginated.loading()"
  [emptyMessage]="t('<bcKebab>.<modKebab>.No<modNamesPascal>Found')"
/>
```

The component template SHALL NOT emit:

- A wrapping `<div class="max-h-[700px] w-full overflow-auto rounded-md border">` block.
- A `<div hlmTableContainer>` wrapper.
- An inline `<table hlmTable>` element with `<thead>` / `<tbody>` content.
- The `@for (headerGroup of paginated.table.getHeaderGroups(); track headerGroup.id)` loop in the header.
- The `@for (row of paginated.table.getRowModel().rows; track row.id)` loop in the body.
- The `@empty` fallback `<tr>` with the "No X found" message.

All of the above moves into `<au-data-table>`. The list template's emission shrinks from ~50 lines of inline table markup to a single `<au-data-table>` element.

The component's `auroraImports` array SHALL include `'DataTableComponent'`. The `componentImports` array (passed to `@Component.imports`) SHALL also include `'DataTableComponent'`. `HlmTableImports` is no longer required at the list-component level (it moves into `<au-data-table>`).

#### Scenario: Standalone list emits `<au-data-table>` reference

- **WHEN** the codegen processes any aggregate
- **THEN** the emitted `<mod>-list.component.ts` HTML template contains `<au-data-table [table]="paginated.table" [loading]="paginated.loading()" [emptyMessage]="t('...No...Found')" />`
- **AND** does NOT contain `<table hlmTable>`, `<div hlmTableContainer>`, or `class="max-h-[700px] w-full overflow-auto rounded-md border"` at the list level
- **AND** the imports include `DataTableComponent` from `@aurora`

#### Scenario: List-component does not import HlmTableImports

- **WHEN** the codegen processes any aggregate
- **THEN** the emitted `<mod>-list.component.ts` does NOT import `HlmTableImports` from `@spartan-ng/helm/table`
- **AND** does NOT include `HlmTableImports` in the `@Component.imports` array

#### Scenario: Embed-mode list inherits the new component

- **WHEN** the codegen processes an aggregate with `supportsEmbed === true` (e.g. `iam/permission` for the `bounded-context` parent)
- **THEN** the emitted list-component renders `<au-data-table>` regardless of `mode === 'standalone' | 'embed'`
- **AND** the embed mode in the parent's detail shell (`<au-permission-list mode="embed">` inside the `grid-elements-manager` partial) renders the same `<au-data-table>` instance — no separate code path

### Requirement: `<au-data-table>` component lives in `@aurora/components/data-table`

The runtime component file SHALL exist at `aurora-catalyst/frontend/src/@aurora/components/data-table/data-table.component.ts` and export `DataTableComponent<T>`. The component SHALL be exported from the `@aurora/components` public API barrel so consumers can import it as `import { DataTableComponent } from '@aurora'`.

The component SHALL accept the following inputs:

- `table: Table<T>` (required) — the TanStack table instance.
- `loading: boolean` (default `false`) — whether to show a spinner inside the empty state.
- `emptyMessage: string` (default `'No items'`) — the message to render when there are zero rows and `loading === false`.
- `rowClickable: (row: Row<T>) => boolean` (default `() => false`) — predicate that determines whether a row gets `cursor-pointer hover:bg-muted` styling and a click handler.

The component SHALL emit one output:

- `rowClick: T` — fires only when `rowClickable(row) === true` and the user clicks the row. The emitted value is `row.original`.

The component's template SHALL render:

- A scroll wrapper with classes `max-h-[700px] w-full overflow-auto rounded-md border`.
- A `<table hlmTable>` directly inside the wrapper (NO `<div hlmTableContainer>` intermediate).
- A sticky `<thead class="bg-muted sticky top-0 z-10" hlmTHead>` with one `<tr>` per header group, rendering each header via `*flexRender="header.column.columnDef.header; props: header.getContext()"`.
- A `<tbody hlmTBody>` rendering rows via `@for (row of table().getRowModel().rows; track row.id)`. Each row is a `<tr hlmTr>` with conditional `cursor-pointer` + `hover:bg-muted` classes when `rowClickable(row) === true`. Each cell is a `<td class="py-2 pr-0 pl-2" hlmTd>` rendering via `*flexRender="cell.column.columnDef.cell; props: cell.getContext()"`.
- An `@empty` fallback `<tr>` with a single `<td class="h-24 text-center" [attr.colspan]="columnCount()">` that shows `<hlm-spinner class="text-sm" />` when `loading() === true`, otherwise `{{ emptyMessage() }}`.

The `@empty` branch — and ONLY the `@empty` branch — is where the loading spinner appears. During refetch with existing rows, the OLD rows remain visible until new rows arrive (no row replacement with a spinner). This matches the standalone `<au-X-list>` pre-extraction behavior and prevents the "TBODY collapse during refetch" class of bugs documented in the `grid-multi-render-as-shell-section` archive memo.

#### Scenario: `<au-data-table>` renders rows from a non-empty table

- **WHEN** a host renders `<au-data-table [table]="t">` where `t.getRowModel().rows.length > 0`
- **THEN** the rendered HTML contains one `<tr hlmTr>` per row
- **AND** does NOT contain a spinner row
- **AND** does NOT contain the empty-message text

#### Scenario: `<au-data-table>` shows spinner during initial load with no rows

- **WHEN** a host renders `<au-data-table [table]="t" [loading]="true">` where `t.getRowModel().rows.length === 0`
- **THEN** the rendered HTML contains `<hlm-spinner>` inside the `@empty` `<td>`
- **AND** does NOT contain the empty-message text

#### Scenario: `<au-data-table>` shows empty message when not loading and no rows

- **WHEN** a host renders `<au-data-table [table]="t" [loading]="false" [emptyMessage]="'No items'">` where `t.getRowModel().rows.length === 0`
- **THEN** the rendered HTML contains the text `No items` inside the `@empty` `<td>`
- **AND** does NOT contain `<hlm-spinner>`

#### Scenario: `<au-data-table>` keeps old rows visible during refetch

- **WHEN** the host's table data signal swaps from one set of rows to another (paginate, search, sort) — i.e. `loading()` toggles to `true` then back to `false` while `table().getRowModel().rows` is briefly the SAME old rows, then becomes the new rows
- **THEN** the rendered DOM does NOT briefly show a single spinner row replacing the table
- **AND** the TBODY contains the previous rows continuously until the new rows arrive
- **AND** consequently the `<table>`'s rendered height does NOT collapse to a single-row height during the swap

#### Scenario: `<au-data-table>` opt-in row-click

- **WHEN** a host renders `<au-data-table [table]="t" [rowClickable]="canPick" (rowClick)="onPick($event)">` and the user clicks a row R where `canPick(R) === true`
- **THEN** the row R has classes `cursor-pointer` and `hover:bg-muted`
- **AND** `(rowClick)` fires with `R.original` as payload

- **WHEN** the user clicks a row R where `canPick(R) === false`
- **THEN** the row R does NOT have `cursor-pointer` or `hover:bg-muted` classes
- **AND** `(rowClick)` does NOT fire

### Requirement: Column width emission via rigid/elastic heuristic by YAML type

The `<mod>.columns.ts` template SHALL emit a `size` (rigid columns) or `size + minSize` (elastic columns) pair for every column it generates — every scalar property column AND every FK relation column. The values are derived from the YAML property `type` via a closed heuristic table maintained in `src/generator/domain/column-width.ts` and exposed to templates as `it.filters.getColumnSizingForProperty(property, options?)`.

The heuristic table (keys reference Aurora's `PropertyType` union from `src/generator/domain/model.ts`):

| Aurora `property.type` | Classification | `size` | `minSize` |
|---|---|---|---|
| `boolean` | rigid | 100 | — |
| `date`, `timestamp` | rigid | 140 | — |
| `enum` | rigid | 120 | — |
| `int`, `bigint`, `smallint`, `decimal`, `float` | rigid | 100 | — |
| `id` | rigid | 280 | — |
| `varchar`, `char` with `(maxLength ?? length) > 100` | elastic | 300 | 160 |
| `varchar`, `char` with `(maxLength ?? length) ≤ 100` or absent | elastic | 200 | 120 |
| `text` | elastic | 300 | 160 |
| `password` | elastic | 200 | 120 |
| FK relation label (regardless of underlying type) | elastic | 220 | 140 |
| Any other / unmatched | elastic | 200 | 120 |

The string-length precedence is `property.maxLength ?? property.length` — the same precedence already used by `src/generator/domain/property-width.ts::getDefaultSpan` for `varchar` form span detection. Email and URI variants are NOT specialized at this iteration because Aurora's YAML schema does not carry a `format` discriminator; if `front.formatHint` (or equivalent) is added later, the helper can be extended without breaking existing call sites.

The helper signature:

```ts
export interface ColumnSizing {
  size: number;
  minSize?: number;
}

export function getColumnSizingForProperty(
  property: AuroraProperty,
  options?: { isFkLabel?: boolean },
): ColumnSizing;
```

When `options.isFkLabel === true`, the FK-label row of the table applies regardless of `property.type`. When `false` or absent, the dispatch is by `property.type` (and `property.maxLength ?? property.length` for `varchar`/`char` strings).

The template SHALL spread the helper return value into the column entry:

```eta
<%_ const sizing = it.filters.getColumnSizingForProperty(property, { isFkLabel: false }); _%>
{
  accessorKey: '...',
  id: '...',
  size: <%= sizing.size %>,
<% if (sizing.minSize !== undefined) { -%>
  minSize: <%= sizing.minSize %>,
<% } -%>
  ...
}
```

Rationale: `<au-data-table>` distinguishes rigid (`isRigidColumn`) from elastic (`isElasticColumn`) columns by `minSize > TANSTACK_DEFAULT_MIN_SIZE` (= 20). Rigid columns lock to `size`; elastic columns absorb remaining space down to `minSize`. Without explicit values, TanStack injects `size: 150, minSize: 20`, which collapses every column into the elastic-no-minimum bucket and causes width jitter between pages.

#### Scenario: scalar boolean property emits rigid sizing

- **WHEN** the YAML declares a property with `type: 'boolean'` (and not an ID, not a relationship)
- **THEN** the emitted column entry contains `size: 100` and NO `minSize` key
- **AND** the column registers as rigid in `isRigidColumn` (no `minSize` greater than `TANSTACK_DEFAULT_MIN_SIZE`)

#### Scenario: scalar varchar property with explicit length emits elastic short-form sizing

- **WHEN** the YAML declares a property with `type: 'varchar'` and `maxLength: 80` (or `length: 80`)
- **THEN** the emitted column entry contains `size: 200` and `minSize: 120`
- **AND** the column registers as elastic in `isElasticColumn`

#### Scenario: scalar varchar property with long length emits elastic long-form sizing

- **WHEN** the YAML declares a property with `type: 'varchar'` and `maxLength: 500` (or `length: 500`)
- **THEN** the emitted column entry contains `size: 300` and `minSize: 160`

#### Scenario: text property emits elastic long-form sizing

- **WHEN** the YAML declares a property with `type: 'text'`
- **THEN** the emitted column entry contains `size: 300` and `minSize: 160`
- **AND** length attributes are NOT inspected (text is unconditionally long-form)

#### Scenario: id property emits rigid uuid-style sizing

- **WHEN** a property with `type: 'id'` reaches the column emission path (defensive — the existing template filter usually excludes ID properties)
- **THEN** the emitted column entry contains `size: 280` and NO `minSize` key

#### Scenario: numeric property emits rigid numeric sizing

- **WHEN** the YAML declares a property with `type: 'int'` (or `'bigint'`, `'smallint'`, `'decimal'`, `'float'`)
- **THEN** the emitted column entry contains `size: 100` and NO `minSize` key

#### Scenario: FK column emits elastic FK-label sizing regardless of underlying type

- **WHEN** the codegen emits an FK auto-include column for a many-to-one relationship (per the existing FK auto-include requirement)
- **AND** the helper is called with `{ isFkLabel: true }`
- **THEN** the emitted column entry contains `size: 220` and `minSize: 140`
- **AND** the underlying property type (`id`) does NOT influence the sizing

#### Scenario: scalar varchar property without length defaults to short-form

- **WHEN** the YAML declares a property with `type: 'varchar'` and no `length` or `maxLength` attribute
- **THEN** the emitted column entry contains `size: 200` and `minSize: 120`

#### Scenario: unmatched property type defaults to elastic short-form

- **WHEN** the YAML declares a property with a `type` not enumerated in the heuristic table (e.g. `'json'`, `'jsonb'`, `'array'`)
- **THEN** the helper returns `{ size: 200, minSize: 120 }` rather than throwing
- **AND** the column registers as elastic in `isElasticColumn`

### Requirement: Sticky pinning emission for `actions` and `select` runtime columns

The `<mod>-list.component.ts` template SHALL emit `sticky: 'left'` on the runtime-composed `actions` (size 50) and `select` (size 40) column entries inside the `columns` array literal that is passed to `usePaginatedDataTable`. The `select` column is unconditional. The `actions` column is emitted only when the aggregate has at least one row action: `deleteById` available in the `ui` layer, or `updateById` available together with `findById`. No schema attribute disables the sticky flag itself.

This is the property the consumer-side `<au-data-table>` reads to anchor the column to the left edge under horizontal scroll, with cumulative offsets computed from preceding sticky columns on the same edge.

#### Scenario: actions column is emitted sticky-left

- **WHEN** the codegen emits `<mod>-list.component.ts` for an aggregate with at least one row action
- **THEN** the `actions` column entry inside `protected readonly columns` contains `sticky: 'left'`
- **AND** the entry retains `size: 50`, `enableHiding: false`, `enableSorting: false`

#### Scenario: no actions column when the aggregate has no row action

- **WHEN** `deleteById` is excluded from the `ui` layer and `updateById` is excluded too, or `updateById` is declared but `findById` is excluded
- **THEN** `<mod>-list.component.ts` has no `actions` column entry and no list-actions-cell import
- **AND** `<mod>-list-actions-cell.component.ts` is not emitted and the features barrel does not export it
- **AND** the `select` column is still emitted

#### Scenario: select column is emitted sticky-left

- **WHEN** the codegen emits `<mod>-list.component.ts` for any aggregate
- **THEN** the `select` column entry inside `protected readonly columns` contains `sticky: 'left'`
- **AND** the entry retains `size: 40`, `enableHiding: false`, `enableSorting: false`

#### Scenario: data columns spread from baseColumns do NOT receive sticky

- **WHEN** the codegen emits `<mod>-list.component.ts` for any aggregate
- **THEN** the `...this.baseColumns` spread is unchanged (no per-column sticky transformation)
- **AND** any `sticky` flag on a data column would have to come from `<mod>.columns.ts`, which this requirement does NOT introduce

### Requirement: Nullish fallback in scalar non-boolean cell renderer

The `<mod>.columns.ts` template SHALL emit `cell: (info) => \`${info.getValue<string>() ?? ''}\`` for every column whose property is a scalar non-boolean non-ID — i.e. every column that uses the default string-coercion cell. This matches the FK requirement at the existing FK auto-include requirement (`?? ''` on FK relation cells) and closes the bug where `null` field values render as the literal string `"null"`.

`BooleanCell` columns are unaffected because they render via `flexRenderComponent(BooleanCell, { inputs: {} })`, not via the string-coercion cell.

#### Scenario: scalar string column with null value renders empty

- **WHEN** a generated `<mod>.columns.ts` emits a scalar string column
- **THEN** the cell function expression is exactly `(info) => \`${info.getValue<string>() ?? ''}\``
- **AND** at runtime, a row with `null` for that field renders an empty cell, not the text `"null"`

#### Scenario: scalar number column with null value renders empty

- **WHEN** a generated `<mod>.columns.ts` emits a scalar number column
- **THEN** the cell function expression includes the `?? ''` nullish fallback
- **AND** at runtime, a row with `null` for that field renders an empty cell

#### Scenario: BooleanCell column is unaffected

- **WHEN** a generated `<mod>.columns.ts` emits a boolean column via `BooleanCell`
- **THEN** the cell function expression is `() => flexRenderComponent(BooleanCell, { inputs: {} })`
- **AND** the `?? ''` fallback does NOT appear on this column entry

### Requirement: Per-bounded-context icons aggregator file emission

The codegen SHALL emit a per-bounded-context aggregator file `<bc>-icons.providers.ts` under the same directory as `<bc>.navigation.ts` (`frontend/src/app/domains/admin/bounded-contexts/<bc>/`). The file is fully rewritten on every frontend module regen and is marked `@aurora-catalyst-generated`. Hand-modifications are not preserved.

The file's shape:

```ts
/**
 * @aurora-catalyst-generated
 * @source frontend/src/app/domains/admin/bounded-contexts/<bcKebab>/<bcKebab>.navigation.ts
 */
import { lucideXxx, lucideYyy /* alphabetical */ } from '@ng-icons/lucide';

export const <bcCamel>Icons = {
  lucideXxx,
  lucideYyy,
};
```

The icon set is derived from the `icon` fields of every `NavItem` and `NavSubItem` in the corresponding `<bc>.navigation.ts` (root + nested `items[]`), deduplicated and sorted alphabetically. Both the `import` list and the object literal preserve alphabetical order.

When the navigation file declares zero icons, the aggregator file SHALL still be emitted, with an empty object literal:

```ts
export const <bcCamel>Icons = {};
```

This guarantees `nav-main.ts` can spread `...<bcCamel>Icons` unconditionally without runtime errors.

The helper that performs the emission lives at `src/generator/engine/code-writer/code-writer.ts` (or a dedicated helper module under `code-writer/`) and is exposed as `generateFrontIconsProviders(srcDir, boundedContextName)`. It is invoked from `front.handler.ts` after the existing `generateFrontNavigation` call.

#### Scenario: aggregator emitted with sorted icon set

- **WHEN** `<bc>.navigation.ts` declares NavItems with icons `lucideShield` (root), `lucideTag` (sub), `lucideUsers` (sub)
- **THEN** the codegen writes `<bc>-icons.providers.ts` containing:
  - exactly one import statement from `@ng-icons/lucide`
  - listing identifiers in alphabetical order: `lucideShield`, `lucideTag`, `lucideUsers`
  - exporting `<bcCamel>Icons` whose object literal contains the same three keys in the same order

#### Scenario: aggregator emitted empty when no icons declared

- **WHEN** `<bc>.navigation.ts` declares NavItems with no `icon` fields
- **THEN** the codegen writes `<bc>-icons.providers.ts` with no `@ng-icons/lucide` import
- **AND** the exported `<bcCamel>Icons` is an empty object literal `{}`

#### Scenario: aggregator deduplicates icons used in multiple NavItems

- **WHEN** `<bc>.navigation.ts` declares two NavItems both using `icon: 'lucideShield'`
- **THEN** the emitted aggregator imports `lucideShield` exactly once
- **AND** the exported object literal contains `lucideShield` exactly once

#### Scenario: aggregator regenerates after icon is removed from navigation

- **GIVEN** `<bc>-icons.providers.ts` was previously emitted with icons `[A, B, C]`
- **WHEN** the developer removes a NavItem (and its icon `B`) from `<bc>.navigation.ts` and triggers a regen
- **THEN** the next emission of `<bc>-icons.providers.ts` contains only icons `[A, C]`
- **AND** there is NO incremental-prune logic — the aggregator is fully rewritten from the current navigation file

#### Scenario: hand-modifications to the aggregator are not preserved

- **GIVEN** a developer hand-edited `<bc>-icons.providers.ts` to add a manual icon import not present in the navigation file
- **WHEN** the next regen runs
- **THEN** the manual icon is removed from the aggregator (full rewrite)
- **AND** the developer is expected to add the icon to `<bc>.navigation.ts` instead

### Requirement: One-shot bootstrap of `nav-main.ts` to consume per-BC aggregators

When the codegen regenerates a frontend module, it SHALL ensure that `nav-main.ts` (under `frontend/src/app/domains/admin/layout/sidebar/`) imports the bounded context's aggregator and spreads it into the `provideIcons({...})` argument object. The bootstrap is idempotent — re-running on a `nav-main.ts` already wired up is a no-op.

The expected post-bootstrap shape of `nav-main.ts`:

```ts
// (existing imports preserved)
import { <bcCamel>Icons } from '../../bounded-contexts/<bcKebab>/<bcKebab>-icons.providers';

@Component({
  providers: [
    provideIcons({
      // framework icons (hand-maintained — sidebar chrome)
      lucideSquareTerminal,
      // ... any other framework icons preserved verbatim
      ...<bcCamel>Icons,
      // ... other BC aggregators in alphabetical order by BC name
    }),
  ],
  // (rest of @Component metadata preserved)
})
```

The bootstrap operates exclusively on:

- The top-level `import` list — adding a new `import { <bcCamel>Icons } from '...'` if absent. Insertion position: after the last existing import statement (preserves the developer's import sort order; perfectionist may resort on save, which is fine).
- The object literal passed to `provideIcons(...)` — adding a new `...<bcCamel>Icons` spread element if absent. Insertion position: after the last existing spread element; or at the end of the object literal if no spread exists yet.

The bootstrap MUST NOT:

- Reorder, rename, or remove existing imports.
- Reorder, rename, or remove existing icon entries (framework or BC).
- Modify any other `@Component` metadata (`imports`, `template`, `selector`, etc.).

The helper exposed as `registerBcAggregatorInNavMain(srcDir, boundedContextName)` lives in `code-writer.ts`, is invoked from `front.handler.ts` immediately after `generateFrontIconsProviders`.

#### Scenario: first module regen for a BC adds the import and spread

- **GIVEN** `nav-main.ts` has no reference to `iamIcons`
- **WHEN** the codegen runs `registerBcAggregatorInNavMain(srcDir, 'iam')`
- **THEN** `nav-main.ts` gains an `import { iamIcons } from '../../bounded-contexts/iam/iam-icons.providers'` statement
- **AND** the `provideIcons({...})` argument gains a `...iamIcons` spread element
- **AND** existing framework icons remain in their original order

#### Scenario: subsequent regens are no-ops

- **GIVEN** `nav-main.ts` already imports `iamIcons` and spreads `...iamIcons`
- **WHEN** the codegen runs `registerBcAggregatorInNavMain(srcDir, 'iam')` again
- **THEN** `nav-main.ts` is unchanged byte-for-byte

#### Scenario: registering a new BC does not affect existing BC wiring

- **GIVEN** `nav-main.ts` already imports `iamIcons` and spreads it
- **WHEN** the codegen runs `registerBcAggregatorInNavMain(srcDir, 'commerce')` for a new BC `commerce`
- **THEN** `nav-main.ts` gains `import { commerceIcons } from '../../bounded-contexts/commerce/commerce-icons.providers'`
- **AND** the `provideIcons({...})` argument gains `...commerceIcons` after `...iamIcons`
- **AND** the existing `iamIcons` import and spread remain unchanged

#### Scenario: developer-customized provideIcons argument falls back to no-op + warning

- **GIVEN** `nav-main.ts` invokes `provideIcons(allIcons)` where `allIcons` is a developer-defined variable, not an inline object literal
- **WHEN** the bootstrap runs
- **THEN** the bootstrap does NOT mutate `nav-main.ts`
- **AND** the codegen logs a `[NAV-MAIN BOOTSTRAP SKIPPED]` warning indicating the file shape is non-canonical
- **AND** the aggregator file is still emitted normally (the developer can wire it up by hand)

### Requirement: Scaffold template `nav-main.ts` separates framework icons from BC aggregators

The application-template `nav-main.ts` at `src/templates/frontend/application/src/app/domains/admin/layout/sidebar/nav-main.ts` SHALL declare ONLY framework-level icons inline (sidebar chrome icons such as `lucideSquareTerminal`, `lucideBot`, `lucideBookOpen`, `lucideSettings2`, `lucideLayoutDashboard`, `lucideChevronRight`). It SHALL NOT declare any BC-specific icons inline; those are added by the bootstrap as BCs are scaffolded.

Newly-scaffolded projects (via `aurora init` or equivalent) start with framework icons only and grow per-BC aggregators automatically as `aurora load front module ...` runs.

#### Scenario: fresh scaffold contains only framework icons

- **WHEN** a new Aurora project is scaffolded from the application template
- **THEN** the resulting `nav-main.ts` imports framework icons (e.g., `lucideSquareTerminal`, `lucideChevronRight`) inline
- **AND** the `provideIcons({...})` argument contains those framework icons only
- **AND** there are no `import { *Icons } from '../../bounded-contexts/...'` statements yet
- **AND** there are no `...*Icons` spread entries yet

#### Scenario: scaffold template removes BC-specific icons that previously lived inline

- **WHEN** the scaffold template is updated to enforce the framework-icons-only invariant
- **THEN** any previously-inline BC-specific icon (e.g., `lucideShield` if used by `iam`'s navigation) is removed from the template
- **AND** the migration plan documented in the design covers manual cleanup of existing apps' `nav-main.ts`

### Requirement: Empty-list translation key seeded by `generateFrontTranslations`

The `generateFrontTranslations(properties, langCode)` helper SHALL seed a `No<PluralPascal>Found` key inside `frontend/public/i18n/<bcKebab>/<langCode>.json`'s module sub-object on every invocation, applying an idempotent default-only policy: write the key only when it is currently `undefined` in the existing JSON. Existing values (manually edited or previously seeded) are NOT overwritten.

The seeded default value is **language-aware**:

| `langCode` | Default value |
|---|---|
| `en` | `No <pluralLower> found.` |
| `es` | `No se encontraron <pluralLower>.` |
| Any other / fallback | `No <pluralLower> found.` (English form) |

`pluralLower` is derived from `this.moduleNames` (kebab-case plural form) by replacing `-` with space — same precedent as `singularLower` already used for `<Singular>DetailsDescription`.

`pluralPascal` is `toPascalCase(this.moduleNames)` — same precedent as `Title`.

The block is placed in the helper after the existing `<Singular>DetailsDescription` block. The helper SHALL NOT re-sort the module sub-object: keys are mutated in place, add-if-missing, so the existing order is preserved and a genuinely new key is appended at the end — exactly where a hand edit would put it. The previous `sortObjectByKeys` step is REMOVED: a file whose keys were not already alphabetical (the common case — keys are appended as modules are added, not maintained sorted by hand) differed from disk on EVERY run even when the module's own key was already present, logging a spurious mutation forever and destroying the signal the patch counter exists to give.

#### Scenario: new module gains the key on first emission (English)

- **WHEN** the codegen runs `generateFrontTranslations(properties, 'en')` for module `iam/role` (with `moduleNames: 'roles'`) for the first time
- **THEN** `frontend/public/i18n/iam/en.json` contains `"role"` → `"NoRolesFound": "No roles found."`

#### Scenario: new module gains the key on first emission (Spanish)

- **WHEN** the codegen runs `generateFrontTranslations(properties, 'es')` for module `iam/role` (with `moduleNames: 'roles'`) for the first time
- **THEN** `frontend/public/i18n/iam/es.json` contains `"role"` → `"NoRolesFound": "No se encontraron roles."`

#### Scenario: kebab-case plural becomes space-separated in the message

- **WHEN** the codegen runs `generateFrontTranslations(properties, 'en')` for module `iam/bounded-context` (with `moduleNames: 'bounded-contexts'`)
- **THEN** the seeded value is `"No bounded contexts found."` (the dash in `bounded-contexts` is replaced with a space)
- **AND** the key is `"NoBoundedContextsFound"` (plural Pascal form, no dash)

#### Scenario: existing key is not overwritten

- **GIVEN** `frontend/public/i18n/iam/en.json` already contains `"role"` → `"NoRolesFound": "Custom message."`
- **WHEN** the codegen runs `generateFrontTranslations(properties, 'en')` for `iam/role`
- **THEN** the existing value `"Custom message."` is preserved verbatim
- **AND** no new write occurs for that key

#### Scenario: unknown langCode falls back to English form

- **WHEN** the codegen runs `generateFrontTranslations(properties, 'fr')` for module `iam/tag` (no `'fr'` entry in the language dispatch)
- **THEN** the seeded value is the English form `"No tags found."`
- **AND** no error is thrown — the helper completes normally

#### Scenario: regen of a module that already has other translations preserves them

- **GIVEN** `frontend/public/i18n/iam/en.json` already contains the `"tag"` sub-object with `Title`, `Tag`, `TagDetails`, `TagDetailsDescription`, `Name`, `RowId`, but NOT `NoTagsFound`
- **WHEN** the codegen runs `generateFrontTranslations(properties, 'en')` for `iam/tag`
- **THEN** the existing keys are unchanged
- **AND** the new key `NoTagsFound` is added with default `"No tags found."`
- **AND** the existing key ORDER is preserved — the sub-object is not re-sorted, and `NoTagsFound` lands at the end

#### Scenario: a second run over an unsorted file writes nothing

- **GIVEN** `frontend/public/i18n/iam/en.json` whose keys are NOT in alphabetical order and already contains every key this module seeds
- **WHEN** the codegen runs `generateFrontTranslations(properties, 'en')` for that module
- **THEN** the file is left byte-identical
- **AND** no in-place mutation is logged or counted for it

### Requirement: Centralized field-label partial for all form widgets

The generator SHALL emit form labels through a single reusable Eta partial at `src/templates/codegen/partials/form/field-label.eta`. Every field partial under `src/templates/codegen/partials/fields/` (except `boolean-field.eta`) and every active relationship partial under `src/templates/codegen/partials/relationships/` SHALL delegate label emission to this partial.

The partial SHALL accept the same `it` context object that the host partial receives (carrying `it.property`, `it.propCamel`, `it.propLabel`, and `it.colSpan` or equivalent), and SHALL emit the opening `<label hlmLabel for="...">...</label>` block ready to be placed before the field control.

Aurora wrapper relationship partials (`search-select.eta`, `multiple-search-select.eta`, `async-search-select.eta`, `async-multiple-search-select.eta`, `grid-select-element.eta`) SHALL wrap their wrapper element inside `<hlm-field>` and emit the centralized label partial BEFORE the wrapper element, replacing the previous "placeholder doubles as label" pattern. The wrapper's `[placeholder]` SHALL be set to a generic localized string (e.g. `t('Select')`) — no longer the field name — because the `<label>` above conveys the field identity.

#### Scenario: Field partial delegates to the centralized partial

- **WHEN** the generator renders `varchar-field.eta` (or any other non-boolean field partial)
- **THEN** the partial SHALL include `partials/form/field-label.eta` with the current `it` context
- **AND** the partial SHALL NOT emit its own inline `<label hlmLabel>` block

#### Scenario: Aurora wrapper relationship partial wraps the wrapper in <hlm-field>

- **WHEN** the generator renders `search-select.eta` (or any other Aurora wrapper relationship partial)
- **THEN** the emitted output SHALL begin with `<hlm-field class="<colSpan>">` and end with `</hlm-field>`
- **AND** the centralized label partial SHALL appear inside `<hlm-field>` and BEFORE the wrapper element (`<au-search-select>`, `<au-multiple-search-select>`, `<au-async-search-select>`, `<au-async-multiple-search-select>`, `<au-grid-select-element>`)
- **AND** the wrapper's `[placeholder]` SHALL bind to a generic localized string (NOT the field name)

#### Scenario: Boolean field is exempt from delegation

- **WHEN** the generator renders `boolean-field.eta`
- **THEN** the partial MAY keep its existing inline `<label>` that wraps the `<hlm-switch>` element
- **AND** the partial SHALL NOT receive a required marker, consistent with the validator-emission rule that skips `Validators.required` for boolean properties

### Requirement: Visual required marker on labels

The `field-label.eta` partial SHALL append a visible asterisk after the translated label text when the host property satisfies `property.nullable === false && property.type !== 'boolean' && !property.readonly`.

The `!property.readonly` term keeps this predicate in lockstep with the validator predicate, which excludes readonly properties (see `readonly-property-semantics`). In practice a readonly property never reaches a label at all, because it is filtered out of the form field set before dispatch; the term is stated here so the three copies of the predicate (validators, asterisk, `aria-required`) cannot drift apart.

The asterisk SHALL be the ASCII character `*` (U+002A) wrapped in a `<span>` element. The span SHALL carry the class string `text-muted-foreground/70 align-top text-xs` to render the asterisk in the muted foreground color at 70% opacity, raised to the top of the line height, in a smaller font size.

The span SHALL carry the attribute `aria-hidden="true"` so assistive technologies do not announce the literal character.

#### Scenario: Required non-boolean field gets the asterisk

- **WHEN** the generator renders a field whose property has `nullable: false` and `type: varchar`
- **THEN** the emitted `<label>` SHALL contain the translated label text followed by `<span aria-hidden="true" class="text-muted-foreground/70 align-top text-xs">*</span>`

#### Scenario: Required Aurora wrapper field gets the asterisk in its <hlm-field> label

- **WHEN** the generator renders `search-select.eta` for a property with `nullable: false`
- **THEN** the emitted `<hlm-field>` SHALL contain a `<label>` carrying the translated label text followed by the styled asterisk span

#### Scenario: Optional field does NOT get the asterisk

- **WHEN** the generator renders a field whose property has `nullable: true`
- **THEN** the emitted `<label>` SHALL contain only the translated label text with no asterisk span

#### Scenario: Boolean property does NOT get the asterisk even when non-nullable

- **WHEN** the generator renders a field whose property has `nullable: false` and `type: boolean`
- **THEN** the emitted output SHALL NOT contain an asterisk span
- **AND** the boolean label SHALL keep wrapping its `<hlm-switch>`; the only markup `boolean-field.eta` adds is the hint row and trigger of a property that declares `widget.hint`

#### Scenario: Readonly property does NOT get the asterisk even when non-nullable

- **WHEN** the label partial is rendered for a property with `nullable: false` and `readonly: true`
- **THEN** the emitted output SHALL NOT contain an asterisk span

### Requirement: Aurora wrapper partials pass `[inputId]` to connect label and focusable input

The Aurora wrapper relationship partials SHALL emit `[inputId]="'<propCamel>'"` on the wrapper element so the wrapper can forward the id to the internal Spartan `<hlm-combobox-input>` (which already accepts an external `inputId` input). The centralized label partial emits `<label for="<propCamel>">`, so `for=` and `id=` match and click-on-label focuses the combobox input.

This binding SHALL be emitted unconditionally (for both required and optional properties) — the connection between label and input is independent of requiredness.

If the Aurora wrapper does not yet expose `inputId` (companion change pending in `aurora-catalyst` repo), Angular SHALL log a benign "unknown input" warning at runtime; the generated form remains functional and the asterisk + visual label are still emitted. The warning disappears once the wrapper PR ships.

#### Scenario: Required search-select binds [inputId]

- **WHEN** the generator renders `search-select.eta` for a property with `propCamel: 'roleId'`
- **THEN** the emitted `<au-search-select>` SHALL carry `[inputId]="'roleId'"`
- **AND** the preceding `<label>` SHALL carry `for="roleId"`

#### Scenario: Optional search-select also binds [inputId]

- **WHEN** the generator renders `search-select.eta` for an optional property
- **THEN** the emitted `<au-search-select>` SHALL still carry `[inputId]="'<propCamel>'"`
- **AND** the binding behavior SHALL NOT depend on the property's `nullable` flag

### Requirement: `datetime-field` partial for `dateTime` properties

The generator SHALL emit a `datetime-field.eta` partial that renders a date-and-time-capable picker for `dateTime` properties, modeled on the existing `date-field.eta` but bound to a datetime-capable control. The `form-body.eta` dispatch SHALL route `dateTime` to `datetime-field` and SHALL continue routing `date` to the date-only `date-field`.

The picker component consumed by `datetime-field.eta` (a datetime-capable control in the `@aurora` library) is provided by the consumer repository; the CLI references it from the partial and SHALL NOT emit the component itself, consistent with how `date-field.eta` references `<au-date-picker>`.

#### Scenario: dateTime property renders datetime-field

- **WHEN** `form-body.eta` dispatches a property with `type: dateTime`
- **THEN** the generated form SHALL include the `datetime-field` partial
- **AND** the rendered control SHALL be a date+time picker bound to the property's `string | null` signal form field

#### Scenario: date property still renders date-only date-field

- **WHEN** `form-body.eta` dispatches a property with `type: date`
- **THEN** the generated form SHALL include the date-only `date-field` partial

### Requirement: Form component detects date and dateTime fields for picker imports

The `hasDateField` detection in both `*-form.component.ts` and `*-form-embed.component.ts` templates SHALL be `true` when the rendered fields include a property of type `date` OR `dateTime`, so the appropriate picker import is added. When only `dateTime` fields are present, the datetime-capable picker import SHALL be added.

#### Scenario: dateTime field triggers picker import

- **WHEN** a form component is generated for a module whose only date-like field is `type: dateTime`
- **THEN** `hasDateField` SHALL be `true`
- **AND** the datetime-capable picker SHALL be imported into the component

#### Scenario: date field still triggers picker import

- **WHEN** a form component is generated for a module with a `type: date` field
- **THEN** `hasDateField` SHALL be `true`
- **AND** the date picker SHALL be imported into the component

### Requirement: ARIA semantics for required form controls

For each form field whose property satisfies `property.nullable === false && property.type !== 'boolean' && !property.readonly`, the generator SHALL emit the attribute `aria-required="true"` on the underlying form control.

The control receiving the attribute SHALL be:

- the native `<input>` or `<textarea>` for `varchar-field`, `text-field`, `number-field`, `password-field`;
- the date-picker element for `date-field`;
- the datetime-picker element for `datetime-field`;
- the `<hlm-select-trigger>` element for single-value `enum-field` and the relationship `select` partial;
- the `<hlm-select-trigger>` inside `<hlm-select-multiple>` for multi-value `enum-field` and the relationship `multiple-select` partial;
- the Aurora wrapper host element (`<au-search-select>`, `<au-multiple-search-select>`, `<au-async-search-select>`, `<au-async-multiple-search-select>`, `<au-grid-select-element>`) for the corresponding relationship partials.

The ARIA attribute SHALL NOT be emitted on boolean fields (`<hlm-switch>`), and SHALL NOT be emitted for a property declaring `readonly: true` (which, per `readonly-property-semantics`, is not rendered at all and carries no validators).

#### Scenario: Required text input declares ARIA semantics

- **WHEN** the generator renders a `varchar-field.eta` for a property with `nullable: false`
- **THEN** the emitted `<input>` element SHALL carry `aria-required="true"`

#### Scenario: Required datetime field declares ARIA semantics

- **WHEN** the generator renders a `datetime-field.eta` for a property with `nullable: false`
- **THEN** the emitted datetime-picker control SHALL carry `aria-required="true"`

#### Scenario: Required select declares ARIA semantics on the trigger

- **WHEN** the generator renders a relationship `select.eta` partial for a property with `nullable: false`
- **THEN** the emitted `<hlm-select-trigger>` element SHALL carry `aria-required="true"`

#### Scenario: Required Aurora wrapper declares ARIA semantics on the host

- **WHEN** the generator renders `search-select.eta` for a property with `nullable: false`
- **THEN** the emitted `<au-search-select>` host element SHALL carry `aria-required="true"`

#### Scenario: Optional field omits the ARIA attribute

- **WHEN** the generator renders a field whose property has `nullable: true`
- **THEN** the emitted control SHALL NOT carry `aria-required="true"`

#### Scenario: Boolean field omits the ARIA attribute

- **WHEN** the generator renders `boolean-field.eta` regardless of the `nullable` value
- **THEN** the emitted `<hlm-switch>` element SHALL NOT carry `aria-required="true"`

#### Scenario: Readonly field omits the ARIA attribute

- **WHEN** the `enum-field.eta` partial is rendered for a property with `nullable: false` and `readonly: true`
- **THEN** the emitted output SHALL NOT carry `aria-required="true"`

### Requirement: Required-marker predicate mirrors the validator predicate

The visual marker and the ARIA attribute SHALL be governed by the same predicate used by `src/generator/domain/property-validators.ts::getValidators` when deciding whether to emit `Validators.required`: namely, `property.nullable === false && property.type !== 'boolean' && !property.readonly` (and, by inheritance from that helper, primary-key ids without a widget remain excluded because they never reach the form).

The `!property.readonly` term entered the predicate with `readonly-property-semantics`, which removes readonly properties from the form model and therefore from validator emission. Whenever that helper's predicate changes, the asterisk partial and the `aria-required` emission MUST change with it: three copies of one predicate is the standing debt this requirement guards.

#### Scenario: Predicate stays in lockstep with the validator

- **WHEN** a property is rendered with `Validators.required` in its FormGroup definition
- **THEN** the corresponding label SHALL carry the styled asterisk span
- **AND** the corresponding control SHALL receive `aria-required="true"`

#### Scenario: Predicate excludes primary-key ids without a widget

- **WHEN** a property is `type: id` with no `widget` declaration
- **THEN** the property SHALL NOT appear in the form at all (existing behavior)
- **AND** therefore SHALL NOT receive the required marker

#### Scenario: Predicate excludes readonly properties in all three copies

- **WHEN** a property declares `nullable: false` and `readonly: true`
- **THEN** no `required` validator SHALL be emitted for it
- **AND** no asterisk span SHALL be emitted for it
- **AND** no `aria-required="true"` SHALL be emitted for it

### Requirement: Stub partial for disabled `grid-select-multiple-elements` widget remains unchanged

The disabled stub `grid-select-multiple-elements.eta` is unreachable from the form-body dispatch path (the predicate `isRenderableField` skips this widget type). This change SHALL NOT modify its behavior. The partial MAY receive a one-line comment referencing `partials/form/field-label.eta` for future re-enable work, but no functional change is required.

#### Scenario: Stub partial behavior is preserved

- **WHEN** the generator encounters a property with `widget.type: 'grid-select-multiple-elements'`
- **THEN** the partial SHALL continue to emit only an HTML comment placeholder, unchanged from the pre-change behavior
- **AND** the partial SHALL NOT include `field-label.eta`
- **AND** the partial SHALL NOT emit `aria-required` or any other ARIA attribute

### Requirement: Cross-module references are emitted as barrel imports

Generated frontend code SHALL reference symbols of OTHER modules exclusively through the target module's barrel (`../../<targetMod>` same-BC, `../../../<targetBc>/<targetMod>` cross-BC) or through a public sub-barrel of the target module — never through a deep path to an implementation file. This applies to every cross-module emission site: the resolver's target list-config imports and the detail component's target columns, list-config, and embedded child list component imports. The embedded child list component SHALL be imported as a NAMED import (`import { <Mod>ListComponent } from '../../<childMod>/features'`), NOT as a default import — the target's `features` sub-barrel re-exports the component's default export under that named binding (see "Every module emits a `features/index.ts` embeddable-surface barrel"). Imports of the module's OWN files keep their current relative form (same-unit imports are not governed).

#### Scenario: resolver imports the target list-config via the module barrel

- **WHEN** a module with a relational property targeting `iam/permission` (same BC) generates its resolvers file
- **THEN** the emitted import is `import { PERMISSION_LIST_CONFIG } from '../../permission';` and no `data-access/` segment appears in any cross-module specifier

#### Scenario: cross-BC target resolves to the cross-BC barrel

- **WHEN** a module in BC `iam` has a relational property targeting `o-auth/client`
- **THEN** the emitted import specifier is `../../../o-auth/client`

#### Scenario: detail component imports target columns and list-config via the module barrel

- **WHEN** a detail component emits a grid widget for a relational property targeting `iam/permission`
- **THEN** the emitted imports for `getPermissionStandaloneColumns` and `PERMISSION_LIST_CONFIG` use the specifier `../../permission`

#### Scenario: two relational properties targeting the same module share one import

- **WHEN** a module has two relational properties both targeting `iam/permission`
- **THEN** the resolvers file emits a single import statement from `../../permission` carrying both named symbols

#### Scenario: detail component embeds a child list as a NAMED import

- **WHEN** a detail component embeds the child list of a `grid-elements-manager` relation targeting `iam/tag` (same BC)
- **THEN** the emitted import is `import { TagListComponent } from '../../tag/features';` (named, NOT `import TagListComponent from '../../tag/features';`)
- **AND** the cross-BC variant uses the specifier `../../../<childBc>/<childMod>/features`

### Requirement: Module barrel exports the list-config

The generated module barrel (`index.ts`) SHALL compose the module's leaf barrels rather than reaching into implementation files. It SHALL emit `export * from './data-access';`, `export * from './features';`, and `export * from './<mod>.columns';`, so every public symbol of the data-access layer (graphql, list-config, detail-config, resolvers), the feature layer (list/detail/form/embed/cell components), and the columns surfaces through the single module barrel. The barrel MUST NOT `export *` directly from a data-access implementation file (`./data-access/<mod>.graphql`, `./data-access/<mod>.list-config`, `./data-access/<mod>.resolvers`); those are composed by the `data-access` leaf barrel.

The generator SHALL emit a `data-access/index.ts` leaf barrel that `export *`s the data-access files the module emits (`<mod>.graphql`, `<mod>.list-config`, `<mod>.detail-config`, `<mod>.resolvers`). Pivot modules — which do not emit the module `index.ts` nor the `resolvers` file — MUST exclude `data-access/index.ts` from emission to avoid a dangling re-export (TS2307).

#### Scenario: module barrel composes the leaf barrels

- **WHEN** a module generates its `index.ts`
- **THEN** it contains `export * from './data-access';`, `export * from './features';`, and `export * from './<mod>.columns';`
- **AND** it does NOT contain a direct `export * from './data-access/<mod>.graphql'` (or `.list-config` / `.resolvers`)

#### Scenario: data-access leaf barrel content

- **WHEN** a (non-pivot) module generates its `data-access/index.ts`
- **THEN** it contains `export * from './<mod>.graphql';`, `export * from './<mod>.list-config';`, `export * from './<mod>.detail-config';`, and `export * from './<mod>.resolvers';`

#### Scenario: pivot modules exclude the data-access leaf barrel

- **WHEN** a pivot module is generated (which excludes the module `index.ts`, `<mod>.columns.ts`, and `<mod>.resolvers.ts`)
- **THEN** `data-access/index.ts` is NOT emitted (it would `export *` a non-emitted `resolvers` file and dangle)

### Requirement: Every module emits a `features/index.ts` embeddable-surface barrel

The generator SHALL emit `features/index.ts` for every module, in every `detailMode` cell. Because the list and detail components are `export default class` (route targets consumed by the route writer's lazy `import()`), and `export *` does NOT re-export a default binding, the barrel SHALL re-export those defaults AS NAMED so upstream `export *` aggregation (the module barrel) composes them: `export { default as <Mod>ListComponent } from './<mod>-list.component';`, and — only in `view` detailMode, where the detail component is emitted — `export { default as <Mod>DetailComponent } from './<mod>-detail.component';`. The barrel SHALL ALSO `export *` the genuinely named feature components that exist for the module (the form component always; the form-embed component when `embedSupport: true`; the list-actions-cell component). The components keep their own `export default` / `export class` at their files unchanged — the default lives at the file for lazy routing, the barrel re-exposes it under a named binding for composition. The file is generated and fully rewritten per regen (no preservation regions).

#### Scenario: features barrel re-exports route targets as named (view mode)

- **WHEN** a module generates in `view` detailMode
- **THEN** `features/index.ts` contains `export { default as <Mod>ListComponent } from './<mod>-list.component';` and `export { default as <Mod>DetailComponent } from './<mod>-detail.component';`
- **AND** it does NOT contain `export * from './<mod>-list.component';` (which would forward no binding)

#### Scenario: features barrel omits the detail re-export in dialog mode

- **WHEN** a module generates in `dialog` detailMode (the detail component is not emitted)
- **THEN** `features/index.ts` re-exports `<Mod>ListComponent` as named but does NOT export `<Mod>DetailComponent` (no dangling re-export)

#### Scenario: features barrel exports the named feature components

- **WHEN** a module with `embedSupport: true` generates its `features/index.ts`
- **THEN** it `export *`s the form and form-embed components, and the list-actions-cell component when the aggregate has a row action, alongside the named-re-exported list (and detail in view mode)

#### Scenario: lazy route imports and component export style are unaffected

- **WHEN** the route writer generates `<bc>.routes.ts`
- **THEN** `loadComponent` keeps its deep lazy `import('./<mod>/features/<mod>-list.component')` form, resolving the component's `export default` (the file-level default export is unchanged; out of this requirement's scope)

### Requirement: Frontend barrel exports are gated by the module's excludedFiles

Frontend barrel emission SHALL omit the re-export of any generated file whose name is present in the module's `excludedFiles` list, so a barrel never forwards a binding to a file the generator did not write. This mirrors the backend barrels, where every export line is already gated against `excludedFiles` via `it.filters.isAllowPath(...)`. The file-write gate already skips excluded files; this requirement extends the same exclusion to the barrels that re-export them, closing the drift that otherwise produces a dangling import to a non-existent module (TS2307: `Cannot find module`).

The `features/index.ts` barrel SHALL gate each of its export lines — the named re-export of the list component, the named re-export of the detail component, and the `export *` of the form, form-embed, and list-actions-cell components — by the module's `excludedFiles`, in addition to the existing `detailMode` (`isDialog`) and `embedSupport` (`supportsEmbed`) shape flags. An export line whose corresponding `<mod>-<feature>.component.ts` is in `excludedFiles` MUST NOT be emitted.

The module barrel (`index.ts`) SHALL gate its `export * from './<mod>.columns'` line by the module's `excludedFiles`. When `<mod>.columns.ts` is in `excludedFiles`, that line MUST NOT be emitted. The `export * from './data-access'` and `export * from './features'` directory re-exports are OUT of scope for this gate: an empty directory barrel (all members excluded) is valid TypeScript and does not break the build, so those lines remain unconditional.

Matching between a barrel's bare file name (e.g. `user-detail.component.ts`, known inside the `.eta` template) and an `excludedFiles` entry (a repo-relative full path, e.g. `src/app/domains/admin/bounded-contexts/iam/user/features/user-detail.component.ts`) SHALL use suffix (`endsWith`) semantics — the same matching the file-write gate `isFilePathAllowed` already uses — exposed to templates as a template-callable helper on `it.filters`. The existing exact-match gate `isAllowPath` (and the backend barrels that depend on its exact semantics) MUST NOT be altered.

#### Scenario: features barrel omits an excluded feature component

- **WHEN** a module generates its `features/index.ts` and `<mod>-detail.component.ts` is in the module's `excludedFiles`
- **THEN** the barrel does NOT contain `export { default as <Mod>DetailComponent } from './<mod>-detail.component';`
- **AND** it still emits the export lines for the feature components that are NOT excluded

#### Scenario: features barrel omits an excluded list-actions-cell component

- **WHEN** a module generates its `features/index.ts` and `<mod>-list-actions-cell.component.ts` is in `excludedFiles`
- **THEN** the barrel does NOT contain `export * from './<mod>-list-actions-cell.component';`

#### Scenario: module barrel omits the columns re-export when columns are excluded

- **WHEN** a module generates its `index.ts` and `<mod>.columns.ts` is in `excludedFiles`
- **THEN** the barrel does NOT contain `export * from './<mod>.columns';`
- **AND** it still contains `export * from './data-access';` and `export * from './features';`

#### Scenario: a module with no excludedFiles emits every barrel export unchanged

- **WHEN** a module with an empty (or absent) `excludedFiles` list generates its barrels
- **THEN** `features/index.ts` and `index.ts` emit exactly the same export lines they emit today (gated only by the `detailMode` / `embedSupport` shape flags), with no line omitted by the excludedFiles gate

#### Scenario: directory re-exports are not gated by excludedFiles

- **WHEN** a module generates its `index.ts` and every feature and data-access member is in `excludedFiles`
- **THEN** the barrel STILL emits `export * from './features';` and `export * from './data-access';` (an empty directory barrel is valid TypeScript and is out of scope for this gate)

#### Scenario: bare file name matches a full excludedFiles path by suffix

- **WHEN** the barrel checks whether to emit `<mod>-detail.component.ts` and `excludedFiles` contains the repo-relative path `.../iam/user/features/user-detail.component.ts`
- **THEN** the suffix-matching helper resolves the bare name against the full path and the export is omitted
- **AND** a bare name that is only a textual suffix of an unrelated entry (e.g. `list.component.ts` vs an excluded `user-list.component.ts`) is NOT treated as excluded

#### Scenario: features barrel emits export {}; when every feature component is excluded

- **WHEN** every exportable feature component (`<mod>-list.component.ts`, `<mod>-detail.component.ts`, `<mod>-form.component.ts`, `<mod>-form-embed.component.ts`, `<mod>-list-actions-cell.component.ts`) of a module is present in `excludedFiles` (accounting for shape flags: `isDialog` suppresses `detail`, `supportsEmbed` controls `form-embed`)
- **THEN** `features/index.ts` SHALL emit `export {};` as its sole export statement so the file remains a valid ES module under `isolatedModules` (TypeScript strict mode)
- **AND** the file MUST NOT emit any `export { ... } from` or `export * from` lines for the excluded components
- **Note**: a `.ts` file with no `import` or `export` statement is treated as a global script by TypeScript (`isolatedModules` TS1208), which causes `export * from './features'` in the parent module barrel to fail. `export {};` is the canonical ES-module marker that resolves this.

### Requirement: Password field emits the shared `<aurora-password-input>` component

The codegen SHALL emit, for every property whose `type` is `password`, the shared Aurora component `<aurora-password-input>` instead of a bare `<input type="password" hlmInput>`. The component is pre-built in `@aurora/components/password-input/` and is NOT scaffolded by the CLI, following the `grid-select-element` precedent.

The emitted tag SHALL bind the property's Signal Forms field via `[formField]="signalForm.<propCamel>"`, set `[inputId]="'<propCamel>'"` so the externally-emitted `<label for="<propCamel>">` associates correctly, and pass the three accessibility chrome labels as inputs.

The component SHALL NOT own the field label, the required asterisk, or the validation errors — those remain emitted by `field-label.eta` and `field-errors.eta` inside the `<hlm-field>` wrapper, exactly as for every other Family A field widget.

#### Scenario: Password property in a generated form

- **WHEN** an aggregate declares a property with `type: password` and the form-component is generated
- **THEN** the form template emits `<aurora-password-input [inputId]="'<propCamel>'" [formField]="signalForm.<propCamel>" [showPasswordLabel]="t('ShowPassword')" [hidePasswordLabel]="t('HidePassword')" [generatePasswordLabel]="t('GeneratePassword')" />` inside the `<hlm-field>`
- **AND** the `<hlm-field>` still includes the centralized `field-label.eta` (label + asterisk when `nullable === false`)
- **AND** the `<hlm-field>` still includes `field-errors.eta` for `<hlm-field-error>` rendering

#### Scenario: Password field does not own its label

- **WHEN** the password field is emitted
- **THEN** the `<aurora-password-input>` tag carries no label text and no asterisk markup
- **AND** the required indicator (when `nullable === false`) comes solely from `field-label.eta`

### Requirement: Form-component template gates the password component import with `hasPasswordField`

The form-component template (`__module_name__-form.component.ts.eta`) SHALL detect the presence of at least one `type: password` field via a boolean `hasPasswordField` and, when true, push the component's export name to both `auroraImports` (the `@aurora` import group) and `componentImports` (the `@Component.imports` array), mirroring the `hasGridSelectElementField` gate.

The template SHALL keep the password component self-contained: its icon registration (`provideIcons`) lives inside the component's own `providers`, so the generated form requires exactly ONE gate and no propagated icon imports.

The `hasNonBooleanField` gate (which governs `ValidationMessagePipe` and `HlmLabelImports`) SHALL continue to count password fields, because the external label and validation errors are still emitted for them. The `hasInputField` gate SHALL no longer count `password` as a reason to import `HlmInputImports`, because the bare `hlmInput` is no longer emitted for password fields — the component encapsulates its own input directive.

#### Scenario: Single password field is the only non-relational field

- **WHEN** an aggregate's only non-relational, non-PK field is a `type: password` property
- **THEN** the generated form imports the password component export from `@aurora`
- **AND** the generated form does NOT import `HlmInputImports` for that password field
- **AND** the generated form still imports `HlmLabelImports` and `ValidationMessagePipe` (label + errors are external)

#### Scenario: Form mixes a password field with other input fields

- **WHEN** an aggregate has a `type: password` field alongside a `type: varchar` field
- **THEN** `hasPasswordField` and `hasInputField` are both true
- **AND** the form imports both the password component (for the password) and `HlmInputImports` (for the varchar)

#### Scenario: No password field present

- **WHEN** an aggregate has no `type: password` property
- **THEN** `hasPasswordField` is false
- **AND** the password component is not imported

### Requirement: Codegen emits an optional password-strength meter as a sibling element

The codegen SHALL emit the existing `<au-hlm-password-strength>` meter as a SEPARATE sibling element adjacent to the password field, NOT folded inside `<aurora-password-input>`. The meter is bound to the password field's current value and rendered in its own grid cell, preserving the present hand-authored layout pattern.

#### Scenario: Strength meter emitted next to a password field

- **WHEN** a `type: password` field is generated
- **THEN** the form emits a sibling element binding `<au-hlm-password-strength [password]="<password field value expression>" [rules]="<default rules>" />`
- **AND** the meter sits in its own grid cell, OUTSIDE the password field's `<hlm-field>`
- **AND** the meter is a distinct element from `<aurora-password-input>` (not an internal part of it)

### Requirement: Shared `<aurora-password-input>` component contract

The Aurora frontend library SHALL provide a component `<aurora-password-input>` at `@aurora/components/password-input/`, exported from `@aurora/components/index.ts`, that wraps a Signal Forms password input and places the show/hide (eye) and generate icons INSIDE the input.

The component SHALL accept the password field via a required `formField` input (Signal Forms `FieldTree<string>`), wrapping it internally the way `grid-select-element` wraps its field — NOT via `model<string>` or two-way binding.

The component SHALL style the input and its inline icons with Spartan semantic tokens (`border-input`, `bg-input/30`, `ring-ring/50`, `ring-destructive/20`, `text-muted-foreground`) and SHALL NOT use `zinc-*` or any raw palette classes.

The component SHALL reuse the existing composables: `usePasswordToggle()` for the eye, and `usePasswordGenerator()` (delegating to `createPassword`) for generation. It SHALL NOT reimplement password generation inline.

The component SHALL register its icons (`lucideEye`, `lucideEyeOff`, `lucideRefreshCw`) via `provideIcons` in its own `providers`, so consumers need no icon wiring.

The component SHALL expose accessibility chrome labels as string inputs (`showPasswordLabel`, `hidePasswordLabel`, `generatePasswordLabel`) with sensible English defaults, and SHALL apply the correct one as the `aria-label` of each icon button.

#### Scenario: Toggle visibility

- **WHEN** the user clicks the eye icon
- **THEN** the input `type` toggles between `password` and `text` via `usePasswordToggle`
- **AND** the eye button's `aria-label` switches between `hidePasswordLabel()` and `showPasswordLabel()`
- **AND** the icon switches between `lucideEyeOff` and `lucideEye`

#### Scenario: Generate a password

- **WHEN** the user clicks the generate icon
- **THEN** the component calls `usePasswordGenerator(...).generate(...)` (backed by `createPassword`)
- **AND** writes the generated value into the bound `formField`
- **AND** the generate button's `aria-label` is `generatePasswordLabel()`

#### Scenario: Generate button can be hidden

- **WHEN** the consumer sets `[showGenerate]="false"`
- **THEN** the generate icon is not rendered
- **AND** the eye icon remains

#### Scenario: Default labels without translation context

- **WHEN** the component is used without translated label inputs
- **THEN** the eye and generate buttons fall back to English defaults (`Show password` / `Hide password` / `Generate password`)

#### Scenario: Accessibility

- **WHEN** the component renders
- **THEN** both icon buttons are `type="button"` (never submit), keyboard-focusable, and each carries an `aria-label`
- **AND** the input remains associated with the external `<label for>` via the `inputId` input

### Requirement: Global i18n chrome keys for password actions

The Aurora frontend SHALL define the password chrome accessibility labels in the GLOBAL root i18n namespace (`public/i18n/en.json` and `public/i18n/es.json`), NOT in any per-bounded-context scope, because they are cross-cutting chrome like `Cancel` / `Select`.

The keys SHALL be `ShowPassword`, `HidePassword`, and `GeneratePassword`, resolvable via `t('ShowPassword')` etc. from any form-component whose `*transloco` block already loads the eager global scope.

When the CLI seeds these keys, it SHALL be idempotent (it SHALL NOT overwrite values edited by hand).

#### Scenario: Keys present in the global namespace

- **WHEN** the global i18n files are inspected after this change
- **THEN** `en.json` contains `ShowPassword: "Show password"`, `HidePassword: "Hide password"`, `GeneratePassword: "Generate password"`
- **AND** `es.json` contains `ShowPassword: "Mostrar contraseña"`, `HidePassword: "Ocultar contraseña"`, `GeneratePassword: "Generar contraseña"`

#### Scenario: Form resolves global keys without scope prefix

- **WHEN** a generated form binds `[showPasswordLabel]="t('ShowPassword')"` inside its `*transloco="let t; scope: '<bc>'"` block
- **THEN** the key resolves against the eager global scope (same path as the existing `t('Select')`)
- **AND** no per-BC i18n file is required to carry the password chrome keys

#### Scenario: Seeding does not clobber edits

- **WHEN** a global i18n key already exists with a hand-edited value
- **THEN** re-running the CLI seeding leaves that value untouched

### Requirement: Account form migrated to consume `<aurora-password-input>`

The hand-authored `account-form.component.ts` (an `excludedFiles` file that does NOT regenerate) SHALL be migrated to consume `<aurora-password-input>` for the user password field, replacing the manual block of `<input>` plus two `<button hlmBtn>` (eye + generate) currently emitted outside the input.

The migration SHALL preserve the password-strength meter as a separate sibling element, and SHALL preserve the existing behavior of mirroring a generated password into `repeatPassword`.

#### Scenario: Account form renders the new component

- **WHEN** the account form is opened for a `USER`-type account
- **THEN** the password field renders via `<aurora-password-input [formField]="signalForm.user.password" [inputId]="'user-password'" />` with the chrome labels bound to `t('ShowPassword')` etc.
- **AND** the manual `<button hlmBtn>` eye/generate pair is removed
- **AND** the `<au-hlm-password-strength>` sibling meter is still present

#### Scenario: Generating mirrors to repeatPassword

- **WHEN** the user generates a password from the new component in the account form
- **THEN** the generated value is written to `password`
- **AND** the same value is mirrored to `repeatPassword` (via the component's `generated` output handled by the host)

### Requirement: Codegen fails fast when grid-multi is declared on a dialog-mode aggregate

When an aggregate declares `front.detailMode: 'dialog'` AND has a property with `widget.type: 'grid-select-multiple-elements'`, the codegen SHALL abort generation with an error, instead of printing a warning and silently skipping the widget. The grid-multi widget is a `view`-mode-only manager (`<section hlmCard>` in the detail shell); dialog-mode emits no detail shell, so there is no place to render it. Silently dropping a widget the schema declares would substitute the developer's declared intent — this change fails fast instead (schema-first: the YAML is honored or the generation errors, never quietly rewritten).

The error message MUST be actionable, naming the offending `<bc>/<module>.<property>`, stating that `grid-select-multiple-elements` requires `front.detailMode: 'view'`, and listing the two remedies: use one of the many-to-many form widgets (`multiple-select`, `multiple-search-select`, `async-multiple-search-select`) for the relation, or change the aggregate's `front.detailMode` to `view`. The error mirrors the existing `[SPEC-15 ERROR]` fail-fast precedent in `front.handler.ts`. The `form-body.eta` `isRenderableField` filter continues to exclude `GRID_SELECT_MULTIPLE_ELEMENTS` unconditionally (the widget never renders through the form dispatch in any mode); this requirement only replaces the dialog-mode warn-and-skip with a hard error before any file is written.

#### Scenario: Dialog-mode aggregate with grid-multi widget aborts generation

- **WHEN** the codegen processes an aggregate with `front.detailMode: 'dialog'` and a property with `widget.type: 'grid-select-multiple-elements'`
- **THEN** the codegen throws an error naming `<bc>/<module>.<property>` and listing the two remedies (use a many-to-many form widget, or set `front.detailMode: view`)
- **AND** no files at all are written for that aggregate (not module files, not translation files, not pivot files) — the validation runs before every emission step in `generateFrontModule`

#### Scenario: View-mode aggregate with grid-multi widget renders the manager section

- **WHEN** the codegen processes an aggregate with `front.detailMode: 'view'` (or unset, defaulting to `'view'`) and a grid-multi widget
- **THEN** no error is thrown and no warning is printed
- **AND** the widget renders as a `<section hlmCard>` manager in the detail shell (unchanged), and the `form-body.eta` filter skips the widget in the form

### Requirement: Many-to-many form widgets render in both detail modes

The generator SHALL render each of the three many-to-many form widgets — `multiple-select`, `multiple-search-select`, and `async-multiple-search-select` — as a form field in BOTH `view` and `dialog` detail modes, honoring the `widget.type` declared in the YAML (schema-first). The detail mode selects the shell (view detail shell vs. dialog list shell), not the widget; the widget is chosen exclusively by the schema.

Each of the three widgets reuses the existing many-to-many write contract regardless of detail mode: the FormControl is `<singularName>Ids: string[]` (via `getPropertyName`), the model projection null-guards the `init.<rel>` objects to ids (`flatMap((item) => item?.id ? [item.id] : [])`), non-nullable relations carry the Signal Forms `required` + `minLength(path, 1)` rules, and the form declares one `<rel>Options` input per relation. In dialog mode the list shell forwards the relation options to the embedded form (and, for the async variant, `[<rel>Loading]` / `(<rel>Search)` / `(<rel>LoadMore)` sourced from `useAsyncSearchList`). No gate keyed on the detail mode excludes these widgets — only the `grid-select-multiple-elements` and `grid-elements-manager` widgets are excluded from the form dispatch.

#### Scenario: multiple-select many-to-many renders in a dialog-mode form

- **WHEN** the codegen emits the form and list for an aggregate with `front.detailMode: 'dialog'` and a `many-to-many` property with `widget.type: 'multiple-select'`
- **THEN** the form renders the multiple-select bound to the `<singularName>Ids` FormControl, declares the `<rel>Options` input, and applies `required` + `minLength(path, 1)` when the relation is non-nullable
- **AND** the dialog list shell forwards `[<rel>Options]` to the embedded form

#### Scenario: async-multiple-search-select many-to-many renders in a dialog-mode form

- **WHEN** the codegen emits the form and list for an aggregate with `front.detailMode: 'dialog'` and a `many-to-many` property with `widget.type: 'async-multiple-search-select'`
- **THEN** the form renders `au-async-multiple-search-select` bound to the `<singularName>Ids` FormControl, and the dialog list shell instantiates `useAsyncSearchList` and forwards `[<rel>Options]` / `[<rel>Loading]` / `(<rel>Search)` / `(<rel>LoadMore)` to the form

### Requirement: Many-to-many relationship list column

The standalone columns factory in `__module_name__.columns.ts` SHALL emit one column per `many-to-many` relationship property of the aggregate, so the relation is visible, searchable, filterable, and exportable in the list — regardless of `front.detailMode` and regardless of the property's `widget.type`. The target display-field MUST be resolved via `it.crossSchema.getTargetDisplayFieldInfo(modulePath)` and the column MUST branch on whether that display-field is embedded-i18n.

For a NON-embedded-i18n target, the emitted column MUST use an `accessorFn` that joins the target display-field of each related row with `', '`, null-guarding the array and each element (`(row.<rel> ?? []).map((x) => x?.<name>).filter(Boolean).join(', ')`); MUST set `id` to `'<rel>.<name>'` and `relation: { association: '<rel>' }`; MUST set `searchable`, `filterable`, and `exportable` to `true`; MUST NOT set `sortable` (the backend rejects ordering by a to-many relation); and MUST declare an explicit `header` (the same translated label as `label`), because the sort-header synthesis only generates a header for `sortable` columns.

For an EMBEDDED-i18n target, the column MUST instead use an `accessorFn` that joins per-row resolved values via the shared helper, casting each row's map the same way the own-column and FK/HasOne branches do (`(row.<rel> ?? []).map((x) => resolveI18nValue(x?.<i18nName> as Record<string, string> | undefined, translator?.getActiveLang(), x?.translatedLocales)).filter(Boolean).join(', ')`) and MUST set `id` to `'<rel>.<searchTextName>'`. All other attributes are unchanged: `relation` hint, explicit `header`, `searchable`/`filterable`/`exportable: true`, and NO `sortable`.

#### Scenario: many-to-many relationship emits a joined, non-sortable list column

- **WHEN** the codegen emits `columns.ts` for an aggregate with a `many-to-many` property `processes` (singularName `process`, target display-field `name`, non-i18n)
- **THEN** the standalone columns factory contains a column with `id: 'processes.name'`, `relation: { association: 'processes' }`, an `accessorFn` that joins `row.processes` display-fields with `', '`, an explicit `header`, `searchable`/`filterable`/`exportable: true`, and NO `sortable` key

#### Scenario: many-to-many relationship to embedded-i18n target resolves each row's map

- **WHEN** the codegen emits `columns.ts` for an aggregate with a `many-to-many` property `sections` (singularName `section`, target display-field `label` embedded-i18n)
- **THEN** the column's `accessorFn` joins `(row.sections ?? []).map((section) => resolveI18nValue(section?.labelI18n as Record<string, string> | undefined, translator?.getActiveLang(), section?.translatedLocales)).filter(Boolean).join(', ')`
- **AND** its `id` is `'sections.labelI18nSearchText'`
- **AND** it still declares an explicit `header`, `searchable`/`filterable`/`exportable: true`, and NO `sortable` key

### Requirement: Pivot frontend files are not emitted in dialog mode

The codegen SHALL NOT emit any frontend files for a many-to-many pivot module when the owning aggregate declares `front.detailMode: 'dialog'`. The pivot's frontend data-access files (list-config / detail-config / graphql / resolvers) exist only to feed the `grid-select-multiple-elements` manager widget, which renders exclusively in `view` mode (and whose declaration on a dialog-mode aggregate is now a generation error); in `dialog` mode a many-to-many relation is edited through one of the select-family form widgets bound to the TARGET aggregate's data-access, so the pivot frontend files are dead code. In `view` mode the pivot frontend emission is unchanged.

#### Scenario: dialog-mode aggregate emits no pivot frontend files

- **WHEN** `generateModulePivotFiles` runs for an aggregate with `front.detailMode: 'dialog'` and a many-to-many pivot relation
- **THEN** no frontend files are written for the pivot module

#### Scenario: view-mode aggregate still emits pivot frontend data-access

- **WHEN** `generateModulePivotFiles` runs for an aggregate with `front.detailMode: 'view'` and a many-to-many pivot relation
- **THEN** the pivot's frontend data-access files are emitted as before (list-config / detail-config / graphql / resolvers), excluding the pivot UI components

### Requirement: Columna y celda de traducciones para módulos i18n

Para un módulo con al menos un campo `isI18n: true`, el generador SHALL emitir en `<mod>-list.component.ts` una columna sticky `translations` (izquierda, no ocultable, no ordenable) que flex-renderiza un componente de celda dedicado `<mod>-list-translations-cell.component.ts`, y SHALL excluir ese fichero de celda (`excludedFiles`) para los módulos sin ningún campo `isI18n`. La celda recorre `langService.panel()`, marca en `text-destructive` los idiomas cuyo `iso6392` NO está en `translatedLocales` de la fila, y ofrece por idioma la acción crear/editar la traducción.

#### Scenario: columna y celda emitidas para módulo i18n

- **WHEN** un aggregate declara al menos un campo `isI18n: true`
- **THEN** `<mod>-list.component.ts` incluye una columna `translations` (`sticky: 'left'`, `enableHiding: false`, `enableSorting: false`) que flex-renderiza `<mod>ListTranslationsCell`, y el fichero `<mod>-list-translations-cell.component.ts` se emite

#### Scenario: celda no emitida para módulo sin campos i18n

- **WHEN** un aggregate no tiene ningún campo `isI18n: true`
- **THEN** el fichero `<mod>-list-translations-cell.component.ts` NO se emite (excluido vía `excludedFiles`) y `<mod>-list.component.ts` no declara la columna `translations`

#### Scenario: la celda marca los idiomas sin traducir

- **WHEN** una fila tiene `translatedLocales = ['es']` y `langService.panel()` incluye `es` y `en`
- **THEN** la entrada de `en` en el dropdown se marca en `text-destructive` (traducción faltante) y la de `es` no

### Requirement: Exposición de translatedLocales en la ruta de LECTURA

El campo `translated_locales` (columna base gestionada por el servidor, presente en ambas estrategias) SHALL exponerse en la ruta de lectura para que la celda de traducciones sepa qué locales ya tienen traducción. Para un módulo con al menos un campo `isI18n: true`, el generador SHALL emitir `translatedLocales: [GraphQLString!]` en el `type <Aggregate>` de lectura del SDL GraphQL y SHALL seleccionar `translatedLocales` en el `fields` del `.graphql.ts` frontend; y SHALL NO emitirlo en ningún input de escritura (create/update). Para un módulo sin campos `isI18n` no se emite en ninguna de las dos superficies.

#### Scenario: read type e input para módulo i18n

- **WHEN** un aggregate declara al menos un campo `isI18n: true` (cualquier estrategia)
- **THEN** el `type <Aggregate>` del SDL incluye `translatedLocales: [GraphQLString!]`, el `fields` del `.graphql.ts` lo selecciona, y ninguno de los tres inputs (`Create`/`UpdateById`/`Update`) lo declara

#### Scenario: módulo no-i18n no lo expone

- **WHEN** un aggregate no tiene ningún campo `isI18n: true`
- **THEN** ni el SDL ni el `fields` frontend emiten `translatedLocales`

### Requirement: Navegación de la celda por código iso6392

La celda de traducciones SHALL navegar usando el código `iso6392` del idioma (no su UUID) como segmento `:langId` de la ruta, en modo `new` cuando el idioma no está traducido y `edit` cuando sí.

#### Scenario: navegar a crear una traducción usa iso6392

- **WHEN** el usuario elige en el dropdown un idioma con `iso6392: 'en'` no presente en `translatedLocales`
- **THEN** la celda navega a `['/<bc>/<mod>', 'new', <rowId>, 'en']` (el código `iso6392`, NUNCA el UUID `lang.id`)

#### Scenario: navegar a editar una traducción existente usa iso6392

- **WHEN** el usuario elige un idioma con `iso6392: 'es'` presente en `translatedLocales`
- **THEN** la celda navega a `['/<bc>/<mod>', 'edit', <rowId>, 'es']`

### Requirement: Ruta new/:id/:langId para editar una traducción

El code-writer de rutas SHALL emitir, solo para módulos i18n, una ruta `<mod>/new/:id/:langId` que carga el `<mod>-detail.component` en modo `new` con el `<mod>NewResolver`, además de la ruta `<mod>/new` estándar. Para módulos no-i18n esa ruta NO se emite.

#### Scenario: ruta de traducción emitida para módulo i18n

- **WHEN** el módulo es i18n
- **THEN** se emite la ruta `<mod>/new/:id/:langId` (`data: { mode: 'new' }`, `resolve: { init: <mod>NewResolver }`) junto a `<mod>/new`

#### Scenario: sin ruta de traducción para módulo no-i18n

- **WHEN** el módulo no es i18n
- **THEN** no se emite ninguna ruta `<mod>/new/:id/:langId`

### Requirement: Rutas de edición — la base y la de traducción coexisten

El code-writer de rutas SHALL emitir, para módulos i18n en modo view, AMBAS rutas de edición — `<mod>/edit/:id` (edición base) Y `<mod>/edit/:id/:langId` (edición de traducción) — con el mismo componente, `data: { mode: 'edit' }` y `<mod>DetailResolver`; la ruta de traducción NUNCA sustituye a la base, porque la columna de acciones del listado navega a `['/<bc>/<mod>/edit', id]` (2 segmentos) y sin la ruta base ese clic queda muerto. En la ruta base (sin `:langId`) el `DetailResolver` no fija `Content-Language` y el servidor resuelve `APP_FALLBACK_LANG` (contrato de lecturas con fallback). Para módulos no-i18n SHALL emitirse solo `<mod>/edit/:id`.

#### Scenario: módulo i18n emite ambas rutas de edición

- **WHEN** el módulo es i18n (modo view)
- **THEN** se emiten `<mod>/edit/:id` Y `<mod>/edit/:id/:langId`, ambas con `data: { mode: 'edit' }` y `resolve: { item: <mod>DetailResolver }`

#### Scenario: el Edit de la columna de acciones funciona en módulos i18n

- **WHEN** el usuario pulsa Edit en la columna de acciones (navega a `['/<bc>/<mod>/edit', id]`, sin `:langId`)
- **THEN** la ruta base `<mod>/edit/:id` resuelve; el fetch va sin `Content-Language` y el servidor devuelve el idioma `APP_FALLBACK_LANG`

#### Scenario: módulo no-i18n solo emite la ruta base

- **WHEN** el módulo no es i18n
- **THEN** se emite `<mod>/edit/:id` y ninguna variante `<mod>/edit/:id/:langId`

### Requirement: Resolvers i18n-aware — guía base al CREAR, locale destino al EDITAR

El `<mod>NewResolver` generado para un módulo i18n SHALL, cuando la ruta trae `:id` y `:langId` (crear la traducción de una fila existente), poner el idioma BASE (`environment.lang.base`) en el header `Content-Language` del fetch y cargar así el registro en el idioma base como GUÍA de los textos a traducir (el usuario ve el texto original mientras traduce a `:langId`); cuando la ruta no trae `:id`+`:langId` (crear la fila base) SHALL conservar el comportamiento no-i18n. El `<mod>DetailResolver` generado para un módulo i18n SHALL, cuando la ruta trae `:langId` (editar una traducción existente vía `edit/:id/:langId`), poner ese `:langId` (iso6392) DESTINO en el header `Content-Language` del fetch, cargando la traducción que se está editando (NO la base). Los resolvers de módulos no-i18n no cambian.

Fundamento: el backend resuelve la traducción de la companion ÚNICAMENTE a partir del header `Content-Language` del fetch (no hay una segunda palanca "lee este idioma pero devuélveme la guía de aquel otro"), así que el idioma que se ve depende del header, y las dos rutas de traducción lo fijan a valores DISTINTOS.

Alcance del "texto base como guía": esta promesa (el usuario VE el texto base mientras traduce) SHALL cumplirse para AMBAS estrategias, aunque por mecanismos distintos. Para `i18nStrategy: 'table'`, el header `Content-Language` del `NewResolver` selecciona qué fila companion devuelve el backend — el registro llega YA en el idioma base. Para `i18nStrategy: 'embedded'` el backend NO tiene companion — la fila embedded devuelve SIEMPRE el mapa completo (todos los locales) en una sola lectura, así que fijar `Content-Language` al idioma base en el fetch del `NewResolver` no cambia lo que se recibe (el mapa completo YA incluye el idioma base); la guía se resuelve en cambio en el FORMULARIO: el model init de cada campo `isI18n` cae al slice del idioma base cuando el slice de `editLang()` (el locale destino) está ausente — `<field>Map[editLang()] ?? <field>Map[environment.lang.base] ?? <default>` — mostrando el texto original como valor editable de partida, sin involucrar `Content-Language` en absoluto.

#### Scenario: crear una traducción carga el registro BASE como guía (table strategy)

- **WHEN** se navega a `<mod>/new/:id/:langId` con `:langId = 'en'` en un módulo `i18nStrategy: 'table'`
- **THEN** el `NewResolver` hace `queryFindById` del registro con `Content-Language: <environment.lang.base>` (el idioma base, NO `en`) y muestra el texto base como guía de lo que hay que traducir a `en` (espejo del `countryNewResolver` legacy)

#### Scenario: crear una traducción de un módulo embedded precarga el texto base como guía editable

- **WHEN** se navega a `<mod>/new/:id/:langId` en un módulo con `i18nStrategy: 'embedded'`, y el mapa `<field>I18n` del registro NO tiene aún una entrada para el locale destino
- **THEN** el formulario inicializa el control `<field>` con `<field>Map[environment.lang.base]` (el texto base), NO vacío; al guardar, ese valor (editado o no) se fusiona bajo la clave `editLang()` en una copia del mapa completo — el `Content-Language` del `NewResolver` es irrelevante aquí, la guía es puramente client-side

#### Scenario: editar una traducción carga el locale DESTINO

- **WHEN** se navega a `<mod>/edit/:id/:langId` con `:langId = 'en'`
- **THEN** el `DetailResolver` hace `queryFindById` con `Content-Language: en` (el `:langId` destino, NO la base), cargando la traducción `en` existente que el usuario va a editar

#### Scenario: crear la fila base no altera el resolver

- **WHEN** se navega a `<mod>/new` (sin `:id`/`:langId`)
- **THEN** el `NewResolver` mantiene su comportamiento actual (opciones relacionales o `true`), sin header `Content-Language` de traducción

#### Scenario: módulo no-i18n conserva sus resolvers

- **WHEN** el módulo no tiene campos `isI18n`
- **THEN** el `<mod>NewResolver` y el `<mod>DetailResolver` emitidos son idénticos a los de antes de este change (sin header `Content-Language`)

### Requirement: Bloqueo de campos no traducibles al editar una traducción no base

El formulario/detalle generado para un módulo i18n SHALL deshabilitar los campos NO traducibles cuando se edita una traducción cuyo idioma no es el base, dejando editables solo los campos `isI18n`, y SHALL seguir enviando los valores de los campos base en el submit. El split entre campos editables y bloqueados SHALL derivarse de los helpers existentes `getI18nProperties` / `getNotI18nProperties`, sin introducir helpers nuevos.

#### Scenario: editar una traducción no base bloquea los campos base

- **WHEN** se edita una fila en un idioma distinto del base
- **THEN** los campos devueltos por `getNotI18nProperties` se emiten deshabilitados y solo los de `getI18nProperties` quedan editables; el submit sigue incluyendo los valores de los campos base

#### Scenario: editar en el idioma base deja todo editable

- **WHEN** se edita una fila en el idioma base
- **THEN** ningún campo se bloquea por la regla de traducción (formulario completo editable)

#### Scenario: el split reutiliza los helpers existentes

- **WHEN** el generador decide qué campos bloquear
- **THEN** usa `getNotI18nProperties`/`getI18nProperties` de `src/generator/domain/property-filters.ts`, sin definir un helper nuevo equivalente

### Requirement: Botón "Borrar traducción" en el detail shell (ambas estrategias)

Para un módulo con al menos un campo `isI18n: true`, el detail shell generado SHALL emitir un botón destructivo "Borrar traducción" en el toolbar (junto al botón de Guardar/Actualizar), visible únicamente cuando `mode() === 'edit'` y la traducción editada NO es la del idioma base — gate IDÉNTICO para ambas estrategias. Solo el TRANSPORTE de la confirmación difiere, porque el modelo de persistencia es distinto:

- **`i18nStrategy: 'table'`**: gated en que la operación `deleteById` no esté excluida (`excludedOperations`). Al confirmar, SHALL invocar `shell.list.deleteById(id, { 'Content-Language': langId })`, eliminando SOLO la fila companion de ese idioma, nunca la fila base.
- **`i18nStrategy: 'embedded'`** (default): gated en que la operación `updateById` no esté excluida — NUNCA en `deleteById`, porque el borrado embedded NO pasa por esa mutación. Al confirmar, SHALL, para CADA campo `isI18n` del aggregate, construir una copia del mapa `<field>I18n` leído de `shell.initial()` y borrar la clave `:langId` de esa copia; luego SHALL invocar `shell.save({ id, ...mapasPodados }, 'edit')` — una actualización parcial (id + los mapas podados únicamente) que el handler de update-by-id persiste de forma atómica, recalculando `searchText`/`translatedLocales` a partir del mapa ya podado.

Para un módulo sin campos `isI18n`, o que excluye la operación relevante de su estrategia (`deleteById` en table, `updateById` en embedded), el botón NO SHALL emitirse.

#### Scenario: el botón aparece al editar una traducción no base (ambas estrategias)

- **WHEN** un módulo con campos `isI18n` (cualquier `i18nStrategy`) está en modo `edit` y la ruta trae un `:langId` distinto del idioma base
- **THEN** el detail shell emite un botón destructivo "Borrar traducción" junto al botón de Guardar

#### Scenario: confirmar el borrado en table usa el Content-Language del langId destino

- **WHEN** el usuario confirma el borrado de la traducción `:langId` en un módulo `table`
- **THEN** se invoca `shell.list.deleteById(id, { 'Content-Language': langId })`, eliminando solo la companion de ese idioma

#### Scenario: confirmar el borrado en embedded poda el mapa y guarda vía UPDATE

- **WHEN** el usuario confirma el borrado de la traducción `:langId` en un módulo `embedded`
- **THEN** por cada campo `isI18n` se construye `<field>I18n` como copia de `shell.initial()?.<field>I18n` y se borra la clave `:langId`; se invoca `shell.save({ id, ...mapasPodados }, 'edit')` — nunca `shell.list.deleteById`, nunca un header `Content-Language`

#### Scenario: no aparece en modo new, ni editando el idioma base

- **WHEN** el detail shell está en modo `new`, o está en modo `edit` sin `:langId`, o `:langId` es el idioma base
- **THEN** el botón "Borrar traducción" no se emite (en ninguna estrategia)

#### Scenario: no aparece sin i18n, ni con la operación de su estrategia excluida

- **WHEN** el módulo no tiene campos `isI18n`, o es `table` y excluye `deleteById`, o es `embedded` y excluye `updateById`
- **THEN** el botón "Borrar traducción" no se emite en ningún caso

#### Scenario: embedded ignora la exclusión de deleteById

- **WHEN** un módulo `embedded` con campos `isI18n` excluye la operación `deleteById` (pero NO `updateById`)
- **THEN** el botón SIGUE emitiéndose — `deleteById` es irrelevante para el transporte embedded

### Requirement: Semántica de idioma activo en el disparador de la celda de traducciones

El indicador rojo/azul del disparador de la celda de traducciones (`hasMissingTranslation()`) SHALL considerar únicamente los idiomas cuyo `isActive` es `true` dentro de `langService.panel()`: el disparador se marca en `text-destructive` (rojo) cuando al menos un idioma ACTIVO no está traducido, y permanece neutro (azul/normal) cuando todos los idiomas activos están traducidos, sin importar los idiomas listados-pero-inactivos. El propio dropdown (el `@for` que itera `langService.panel()`) SHALL seguir ofreciendo todos los idiomas del panel sin este filtro, y el indicador `text-destructive` por-idioma dentro del dropdown tampoco cambia.

#### Scenario: idioma inactivo con traducción faltante no marca el disparador en rojo

- **WHEN** `langService.panel()` incluye un idioma con `isActive: false` que no está en `translatedLocales`, y todos los idiomas `isActive: true` SÍ lo están
- **THEN** `hasMissingTranslation()` devuelve `false` (disparador neutro)

#### Scenario: idioma activo con traducción faltante marca el disparador en rojo

- **WHEN** al menos un idioma con `isActive: true` en `langService.panel()` no está en `translatedLocales`
- **THEN** `hasMissingTranslation()` devuelve `true` (disparador en `text-destructive`)

#### Scenario: el dropdown sigue mostrando todos los idiomas del panel

- **WHEN** se abre el dropdown de la celda
- **THEN** itera `langService.panel()` sin el filtro `isActive` (idiomas inactivos-pero-listados siguen apareciendo como opción)

### Requirement: El scaffold LangService emite el computed panel

El scaffold generado del `LangService` (`@aurora/modules/lang/lang.service.ts`) SHALL emitir un computed `panel` que resuelve `environment.lang.langs` contra el catálogo de idiomas por `iso6392`, preservando el orden del environment y sin aplicar el gate `isActive`, de modo que un proyecto recién generado compile la celda de traducciones (que consume `langService.panel()`) sin edición manual. El computed `active` existente SHALL conservarse (semántica server-side / data-locale).

#### Scenario: panel resuelve environment.lang.langs por iso6392

- **WHEN** se genera un proyecto nuevo y `environment.lang.langs = ['es', 'en']`
- **THEN** el `LangService` scaffold expone `panel` que devuelve las entradas del catálogo cuyo `iso6392` está en `environment.lang.langs`, en ese orden, sin filtrar por `isActive`

#### Scenario: la celda compila contra el scaffold recién generado

- **WHEN** un módulo i18n emite `<mod>-list-translations-cell.component.ts` (que llama a `langService.panel()`)
- **THEN** el TS emitido typechea contra el `LangService` scaffold (el miembro `panel` existe), sin editar el scaffold a mano

#### Scenario: active se mantiene

- **WHEN** se genera el `LangService` scaffold
- **THEN** el computed `active` (filtrado por `isActive`, orden por `sort`) sigue presente, no se sustituye por `panel`

### Requirement: Generator helper `getTargetDisplayFieldInfo`

The generator SHALL expose `getTargetDisplayFieldInfo(modulePath: string, cwd?: string): TargetDisplayFieldInfo` (sister to the existing `getTargetDisplayField`), resolving in a SINGLE load of the target schema everything the columns template needs to emit a relation column whose target display-field may be an embedded-i18n field. The returned shape MUST be:

```ts
interface TargetDisplayFieldInfo {
  name: string;              // first identifier of the target's front.displayField
  isEmbeddedI18n: boolean;   // true iff `name` is an isI18n property AND the target is NOT table-strategy
  i18nName?: string;         // '<base>I18n' — present only when isEmbeddedI18n
  searchTextName?: string;   // '<base>I18nSearchText' — present only when isEmbeddedI18n
}
```

`name` MUST be computed exactly as `getTargetDisplayField` does today (first identifier of `front.displayField`, default `'name'`). `isEmbeddedI18n` MUST be derived by locating the property named `name` in the target aggregate and applying `isEmbeddedI18n(Boolean(prop?.isI18n), targetSchema.i18nStrategy)`. When `isEmbeddedI18n` is true, `i18nName`/`searchTextName` MUST come from `buildI18nEmbeddedColumns(name)`; when false they MUST be absent. The existing `getTargetDisplayField` SHALL remain unchanged and continue to power the search-select pipe args and delete-toast property access.

#### Scenario: Target with embedded-i18n displayField reports the derived names

- **WHEN** `getTargetDisplayFieldInfo('iam/section')` runs for a target whose `front.displayField` is `label`, an `isI18n: true` field under the default (embedded) strategy
- **THEN** it returns `{ name: 'label', isEmbeddedI18n: true, i18nName: 'labelI18n', searchTextName: 'labelI18nSearchText' }`

#### Scenario: Target with table-strategy i18n displayField is not embedded

- **WHEN** `getTargetDisplayFieldInfo('iam/section-table')` runs for a target whose `front.displayField` is `label`, an `isI18n: true` field under `i18nStrategy: 'table'`
- **THEN** it returns `{ name: 'label', isEmbeddedI18n: false }` (no `i18nName`/`searchTextName`) — the scalar IS the read-path contract

#### Scenario: Target with plain scalar displayField is not embedded

- **WHEN** `getTargetDisplayFieldInfo('iam/widget')` runs for a target whose `front.displayField` is `name`, a non-i18n scalar
- **THEN** it returns `{ name: 'name', isEmbeddedI18n: false }`

### Requirement: Shared runtime helper `resolveI18nValue` for embedded-i18n column display

The `<mod>.columns.ts` template SHALL resolve the display value of every embedded-i18n column — BOTH the aggregate's OWN `isI18n` columns AND relation columns whose target display-field is embedded-i18n — by emitting a CALL to a single shared runtime helper `resolveI18nValue`, never a per-field closure. The two patterns MUST NOT coexist: the pre-existing own-column emission (the per-field `resolve<Field>` closures) SHALL be refactored to call the same helper.

`resolveI18nValue` is hand-authored in the consumer's `@aurora` library (like `useAggregateShell` and `ToOptionsPipe`) and is NOT emitted by the CLI. Its contract MUST be `resolveI18nValue(map, activeLang, translatedLocales?)` with `activeLang: string | undefined`, applying the fallback chain `map[activeLang] ?? map[environment.lang.base] ?? map[translatedLocales?.[0]] ?? ''` (the helper resolves an `undefined` `activeLang` internally via its own `environment` import — the CALLER never needs to fall back to `environment.lang.base` itself). The generator SHALL import it from the `@aurora` barrel (`path: '@aurora'`, alongside `DataTableColumnDef`/`BooleanCell`/`EnumCell`), adding `resolveI18nValue` to the import list whenever any own OR relation embedded-i18n column is emitted. The generator SHALL NOT import `environment` in this template at all — the call site passes only `translator?.getActiveLang()` as the active-language argument, and `environment` has no other reference in `columns.ts`.

#### Scenario: Own embedded-i18n column emits a helper call, not a closure

- **WHEN** the codegen emits `columns.ts` for an aggregate with an own `label` field marked `isI18n: true` under embedded strategy
- **THEN** the column's `accessorFn` calls `resolveI18nValue(row.labelI18n as Record<string, string> | undefined, translator?.getActiveLang(), row.translatedLocales)`
- **AND** the file does NOT emit a per-field `resolveLabel` closure

#### Scenario: The helper is imported from the @aurora barrel

- **WHEN** the codegen emits `columns.ts` for any aggregate that has at least one own or relation embedded-i18n column
- **THEN** the import manager imports `resolveI18nValue` from `@aurora`
- **AND** it does NOT import `environment` from `environments/environment`

#### Scenario: No embedded-i18n column emits no helper import

- **WHEN** the codegen emits `columns.ts` for an aggregate with no own i18n fields and no relation to an embedded-i18n target
- **THEN** the file imports neither `resolveI18nValue` nor `environment` and the output is byte-equivalent to pre-change

### Requirement: `secret`- and `password`-typed properties are excluded from list columns; ONLY `secret` is excluded from form fields

The generated list-column file (`<module>.columns.ts`) MUST NOT emit a column for a `secret`-typed OR a `password`-typed property. The generated detail/create form (`<module>-form.component.ts` and its `-form-embed` variant) MUST NOT emit a control for a `secret`-typed property, but MUST continue to emit a control for a `password`-typed property. Columns use the masked-read guard (`isMaskedReadProperty`: `secret` OR `password`) applied to the column-field filter; forms use the narrower `isSecretProperty` guard applied to the form-field filters (`getFormDetailFieldsProperties` / `getFormGroupFieldsProperties`). This asymmetry is deliberate (design.md D10, user-approved scope extension): a `password` is a write-collected field — the create/edit form is exactly where a human supplies it — so excluding it from forms would break account/credential creation, while a `secret` never needs a human-facing input. The guards are scoped to these frontend surfaces and do not alter backend emission.

#### Scenario: no column for a secret property

- **WHEN** the columns file is emitted for an aggregate with a `secret` property
- **THEN** the emitted `DataTableColumnDef` list SHALL NOT include an entry for that field

#### Scenario: no column for a password property

- **WHEN** the columns file is emitted for an aggregate with a `password` property
- **THEN** the emitted `DataTableColumnDef` list SHALL NOT include an entry for that field

#### Scenario: no form control for a secret property

- **WHEN** the detail/create form component is emitted for an aggregate with a `secret` property
- **THEN** the emitted form SHALL NOT include a control, label, or widget for that field
- **AND** the `-form-embed` dialog variant SHALL likewise omit it

#### Scenario: a password property's form control is NOT excluded (the asymmetry)

- **WHEN** the detail/create form component is emitted for an aggregate with a `password` property
- **THEN** the emitted form SHALL still include the control, label, and widget for that field, unchanged from pre-existing behavior
- **AND** the `-form-embed` dialog variant SHALL likewise keep it

#### Scenario: non-secret, non-password properties are unaffected

- **WHEN** an aggregate mixes `secret`, `password`, and other-typed properties
- **THEN** every other-typed property SHALL be emitted into columns and the form exactly as before
- **AND** only `secret` and `password` properties SHALL be omitted from columns
- **AND** only `secret` properties SHALL be omitted from the form

### Requirement: A template partial never emits a character that terminates the literal it renders into

No emission template or partial SHALL output a character sequence that terminates the host literal its output lands inside — in particular, a partial rendered into an Angular component's `template: \`…\`` SHALL NOT emit a bare backtick, a `${` interpolation opener, or an unescaped backslash, in generated code OR in a comment. `boolean-field.eta` currently emits an HTML comment containing two literal backticks; the first one closes the component's template literal, so the emitted `*-form.component.ts` is a `SyntaxError` and generation aborts with exit 1 mid-run, leaving everything queued after the crash point silently un-regenerated. Measured on 2026-09-02: `catalyst generate front module --force` failed for both `o-auth/access-token` and `o-auth/refresh-token`, each of which declares a `boolean` property, and their form components had to be written by hand.

The pin for this requirement SHALL assert that the emitted file PARSES, not that it lacks a specific character — an assertion on the backtick alone would pass a template that emits `${` instead, and the failure class is the terminated host literal, not one punctuation mark. The convention SHALL also be recorded in the `eta-templating` skill beside its existing rule for quotes inside `//` comments in Eta JS blocks: that rule governs the template's own source, this one governs what the template outputs into a host literal, and a reader who learns only one will write the other bug.

#### Scenario: A module with a boolean property emits a parsing form component

- **GIVEN** an aggregate declaring a `boolean` property
- **WHEN** the frontend module codegen runs
- **THEN** generation completes with exit code 0
- **AND** the emitted `*-form.component.ts` parses as valid TypeScript

#### Scenario: A module without a boolean property is unaffected

- **GIVEN** an aggregate declaring no `boolean` property
- **WHEN** the frontend module codegen runs
- **THEN** the emitted `*-form.component.ts` parses as valid TypeScript

#### Scenario: The whole queued emission completes

- **GIVEN** an aggregate declaring a `boolean` property
- **WHEN** the frontend module codegen runs
- **THEN** every file the run was going to emit after the form component is emitted

### Requirement: A foreign-key relation column is always filterable and searchable only over a text target

A relation column SHALL be emitted with `searchable` only when the target aggregate's `displayField` resolves to a text-shaped column — `varchar`, `text`, `char`, `enum` (the Drizzle mapping emits a Postgres `varchar` for it, so `iLike` works exactly as on any other varchar), or a masked-on-read text clone (`secret`, `password`). A foreign-key relation column (many-to-one, or BelongsTo one-to-one, a one-to-one with a `field`) is always emitted `filterable` with the `relation` filter type, whatever its display field is, because it filters by its foreign key and not by the display text. A HasOne (one-to-one without a `field`) or many-to-many column is emitted `filterable` only under the same text-shaped condition. The search box always builds an `iLike` predicate, and Postgres has no `iLike` operator against a non-text column: issuing the paginate query the search box builds for `access-token.columns.ts`'s `refreshToken.id` column — `where: { refreshToken: { id: { iLike: '%a%' } } }` — raises `operator does not exist: uuid ~~* unknown` (Postgres `42883`) against the real database. That column's target `displayField` is a `uuid` because `mask-oauth-token-columns` moved `refresh-token`'s `front.displayField` off its now-masked `token`, which is the common way a relation ends up labelled by an `id`.

The three relation branches — FK owner, HasOne navigation, and many-to-many — apply the `searchable` rule. Nothing else about the column changes: it SHALL still be emitted, labelled, `exportable`, and `sortable` wherever it is today. The target's declared type is already resolved per relation by the template's display-field lookup, so no new schema vocabulary is required and `aurora-2.0.json` is untouched. The embedded-i18n branch is out of scope: its search column is a derived text column by construction.

#### Scenario: A relation labelled by a uuid drops both flags

- **GIVEN** an aggregate with a HasOne or many-to-many relation whose target `displayField` resolves to a `uuid` column
- **WHEN** the frontend module codegen runs
- **THEN** that relation's column in `<module>.columns.ts` declares neither `searchable` nor `filterable`
- **AND** it is still emitted, labelled and `exportable`

#### Scenario: A relation labelled by a varchar keeps both flags

- **GIVEN** an aggregate with a relation whose target `displayField` resolves to a `varchar` column
- **WHEN** the frontend module codegen runs
- **THEN** that relation's column declares `searchable: true` and `filterable: true`, and a foreign-key relation also declares the `relation` filter type

#### Scenario: The rule applies to every relation branch

- **GIVEN** an aggregate declaring a many-to-one, a BelongsTo one-to-one, a HasOne and a many-to-many relation, each labelled by a non-text column
- **WHEN** the frontend module codegen runs
- **THEN** the many-to-one and BelongsTo one-to-one columns declare `filterable: true` with the `relation` filter type and no `searchable`
- **AND** the HasOne and many-to-many columns declare neither `searchable` nor `filterable`

#### Scenario: A foreign-key relation over a non-text target is filterable but not searchable

- **GIVEN** a many-to-one relation whose target `displayField` resolves to a `uuid` column
- **WHEN** the frontend module codegen runs
- **THEN** its column declares `filterable: true` with the `relation` filter type and no `searchable`, and is still emitted, labelled, `sortable` and `exportable`

### Requirement: Form model projects m2m read shape to FormControl write shape on edit

The form component's model SHALL be a `linkedSignal<{...}>(() => { ... })` whose computation derives the model value from `initial()`, replacing the prior `signal<{...}>({ ...defaults })` declaration plus the `constructor() { effect(() => { ... this.model.set(...); }) }` hydration block. The `linkedSignal` is a `WritableSignal`, so `form(this.model, ...)` consumes it unchanged with no cast.

The computation SHALL read `const init = this.initial();` and return a single object literal containing one entry per emitted control. Because `linkedSignal` has no early return, the computation runs even when `initial()` is `null`; every entry therefore coalesces the SOURCE itself (`init?.<field>`), falling back to the control default when `init` is `null`:

- For every scalar control, the entry SHALL be `<name>: init?.<name> ?? <default>` where `<default>` is the literal from `getPickModelDefault`. This form admits NO exception for a date-like type: `date`, `dateTime` and `timestamp` all take it. A `date` reads back as a bare `YYYY-MM-DD`, which is already the write-side contract shape; a `timestamp` reads back as an epoch number rather than a date string; and a `dateTime` reads back as the driver's raw offset-bearing text (`2026-08-19 22:22:57.995+00`), which BOTH of its consumers parse correctly as it stands — the datetime picker on the way in, and the server's `dateTime` write handler on the way out. Wrapping any of the three would reshape a value nothing downstream needs reshaped.
- For every scalar-`array` control carrying a relational widget but no relationship, the entry SHALL null-filter element-wise: `<name>: (init?.<name> ?? []).flatMap((v) => (v != null ? [v] : []))`.
- For every many-to-many property with a widget (primary form template only), the entry SHALL project the denormalized read `init.<plural>: TargetAggregate[]` to the normalized write `<singularName>Ids: string[]` by mapping each element to its `id`: `<singularName>Ids: (init?.<plural> ?? []).flatMap((item) => (item?.id ? [item.id] : []))`.

The form component SHALL NOT declare a `constructor()` solely for model hydration, SHALL NOT import `effect` from `@angular/core`, and SHALL import `linkedSignal` from `@angular/core`. The `signal` import SHALL be present ONLY when the form uses tabs (for `activeTab = signal<string>(...)`); a form without tabs SHALL NOT import `signal`.

The emitted `*-form.component.ts` and `*-form-embed.component.ts` SHALL import NO wire normaliser for a date-like field, under any condition: no such symbol enters the model seed, so no import gate for one exists — and none SHALL be added, for `date` or for `dateTime`. Picker imports (`DatePicker`, `DateTimePicker`) are gated independently, on the RENDERED body rather than on the model, and are unaffected.

Seeding a date-like field directly preserves the value's provenance unchanged — it still comes from the edited record and from nothing else.

The model TYPE block (`linkedSignal<{ <name>: <valueType>; ... }>`) SHALL stay in lockstep with the `form()` schema and the emitted validators — one type line per emitted control, using the `getControlValueType` mapping. Properties NOT covered by an m2m widget pass through unchanged (`init?.<name> ?? <default>`); the embed form template carries no m2m branch (`allowManyToManyRelationShip: false`).

#### Scenario: Edit mode hydrates m2m control from the denormalized aggregate

- **WHEN** the shell passes `initial: { ..., applications: [{ id: 'uuid-1', name: 'Foo' }, { id: 'uuid-2', name: 'Bar' }] }` and `mode: 'edit'`
- **THEN** the `linkedSignal` computation returns `{ ..., applicationIds: ['uuid-1', 'uuid-2'] }`
- **AND** the rendered m2m widget (`multiple-select` / `multiple-search-select` / `async-multiple-search-select`) reflects the two selected items

#### Scenario: New mode (null source) falls back to defaults

- **WHEN** `initial()` is `null` (new mode)
- **THEN** the `linkedSignal` computation returns every entry at its control default — `''` for string-backed fields, `null` for numeric/date/enum/id fields, `false` for boolean, `[]` for array and m2m `Ids` controls
- **AND** a `dateTime` entry also yields `null`, from the same generic `?? null` coalescing as every other date-like field
- **AND** no `constructor()` runs and no `model.set(...)` is emitted

#### Scenario: Edit mode with null m2m falls back to empty array

- **WHEN** the shell passes `initial: { ..., applications: null }` and `mode: 'edit'`
- **THEN** the `linkedSignal` computation returns `{ ..., applicationIds: [] }`

#### Scenario: Aggregate without m2m widget projects scalars only

- **WHEN** an aggregate has no m2m property with a widget
- **THEN** the `linkedSignal` computation returns one `init?.<name> ?? <default>` entry per scalar control (plus the scalar-array `flatMap` entry, where applicable), with no m2m projection branch

#### Scenario: Imports drop `effect`, conditionalize `signal`, add `linkedSignal`

- **WHEN** a form component is emitted with NO tabs
- **THEN** the `@angular/core` import contains `linkedSignal` and does NOT contain `effect` or `signal`

#### Scenario: Tabs mode retains `signal` for `activeTab`

- **WHEN** a form component is emitted WITH tabs (`useFormTabs` true)
- **THEN** the `@angular/core` import contains `linkedSignal`, `computed`, and `signal` (the latter for `activeTab = signal<string>(...)`) and does NOT contain `effect`

#### Scenario: A date field is seeded directly

- **WHEN** a form component is generated for a module with a property of type `date` named `startDate`
- **THEN** the emitted model seeds it as `startDate: init?.startDate ?? null`

#### Scenario: A dateTime field is seeded directly

- **WHEN** a form component is generated for a module with a property of type `dateTime` named `issuedAt`
- **THEN** the emitted model seeds it as `issuedAt: init?.issuedAt ?? null`
- **AND** the emitted component imports no wire normaliser on account of that property

#### Scenario: A timestamp field stays raw

- **WHEN** a form component is generated for a module with a property of type `timestamp`
- **THEN** the emitted model seeds it from the read value with no normaliser applied

#### Scenario: No module imports a wire normaliser for a date-like field

- **WHEN** a form component is generated for a module carrying any combination of `date`, `dateTime` and `timestamp` properties
- **THEN** the emitted component imports no wire-normalising symbol from `@aurora`
- **AND** it still imports the picker each rendered date-like field needs, because picker imports are gated independently of the model seed

#### Scenario: An untouched dateTime control round-trips the read value unchanged

- **WHEN** an edit form seeded from a stored `dateTime` is submitted WITHOUT the user touching the datetime control
- **THEN** the mutation carries the driver's raw text exactly as the read returned it
- **AND** the persisted instant is unchanged to the millisecond, because the server's `dateTime` write handler normalises the offset-bearing text it receives

#### Scenario: A touched dateTime control submits the picker's own canonical shape

- **WHEN** the user edits the datetime control of such a form and submits
- **THEN** the mutation carries the UTC ISO timestamp the picker's `commit()` produces
- **AND** the persisted instant is the one the user picked, read back in the viewer's timezone as that same wall-clock time

### Requirement: Relation list column over a table-i18n display field is sortable, searchable and filterable

When the display field of a many-to-one relation, or of a one-to-one relation with an owned foreign
key column, targets an `isI18n` field under the target's `i18nStrategy: table`, the generated list
column for that relation SHALL show that field (`id: '<relation>.<field>'`, value read from the
related record) and SHALL be emitted like a relation column over a plain text display field:
sortable, and searchable and filterable when the field is text-shaped. The backend resolves the
dot-path against the target's translation in the request language. The column SHALL NOT carry the
display-only reason comment or an explicit `header`. Relation columns over any other display field
SHALL be identical to the output before this change.

#### Scenario: country column is sortable and searchable again

- **WHEN** the frontend of `common/administrative-area-level-1` is generated, and its `country`
  relation targets `common/country` (`i18nStrategy: table`, display field `name`)
- **THEN** the list column has `id: 'country.name'`, reads `row.country?.name`, and declares
  `sortable`, `searchable` and `filterable`

#### Scenario: same shape as a plain text target

- **WHEN** a relation's target display field is a plain `varchar` column
- **THEN** the emitted column has the same capability flags as the `table`-i18n case, and is
  byte-identical to the output before this change

### Requirement: A hasCustomFields form compiles and is covered in every tab shape

The generator SHALL keep the generated form and form-embed of a `hasCustomFields` module compiling in each of the three shapes: view mode without `widget.tab`, view mode with `widget.tab`, and dialog mode. Each shape SHALL be covered by a generator test that renders the template and typechecks the output, and each template change of this capability SHALL be asserted by at least one generator test.

#### Scenario: The three shapes typecheck

- **WHEN** the generator test suite renders the form of a `hasCustomFields` module without tabs, with YAML tabs, and in dialog mode
- **THEN** each rendered form typechecks with no diagnostics

#### Scenario: The generator suite stays green

- **WHEN** `pnpm cli:test` runs after the template changes
- **THEN** every test passes, including the pre-existing form, tab and custom-field tests

### Requirement: `number-field.eta` emits a `step` matching the property's declared scale

An `<input type="number">` only accepts values that are exact multiples of its `step` attribute. The
generated `number-field.eta` partial SHALL therefore compute `step` from the property, not hardcode
it:

- For `type: 'decimal'` with a declared `decimals: [precision, scale]`, `step` SHALL be `10^-scale`,
  written as a plain decimal string — never exponential notation (`String(10 ** -7)` is `"1e-7"`,
  which the browser rejects as a `step` value). `scale === 0` SHALL emit `step="1"`.
- A `decimal` property with no declared `decimals`, and every `float` property, SHALL keep
  `step="0.01"`.
- Every other numeric type routed through `number-field.eta` SHALL keep `step="1"`.

#### Scenario: Decimal with decimals [9, 7] emits a matching step

- **WHEN** the generator renders `number-field.eta` for a property with `type: 'decimal'` and
  `decimals: [9, 7]`
- **THEN** the emitted `<input>` carries `step="0.0000001"`

#### Scenario: Decimal with decimals [10, 4] emits a matching step

- **WHEN** the generator renders `number-field.eta` for a property with `type: 'decimal'` and
  `decimals: [10, 4]`
- **THEN** the emitted `<input>` carries `step="0.0001"`

#### Scenario: Decimal with decimals [5, 2] keeps the coarse step

- **WHEN** the generator renders `number-field.eta` for a property with `type: 'decimal'` and
  `decimals: [5, 2]`
- **THEN** the emitted `<input>` carries `step="0.01"`

#### Scenario: Decimal without declared decimals keeps the coarse step

- **WHEN** the generator renders `number-field.eta` for a property with `type: 'decimal'` and no
  `decimals`
- **THEN** the emitted `<input>` carries `step="0.01"`

#### Scenario: Float keeps the coarse step

- **WHEN** the generator renders `number-field.eta` for a property with `type: 'float'`
- **THEN** the emitted `<input>` carries `step="0.01"`

#### Scenario: Integer types keep step 1

- **WHEN** the generator renders `number-field.eta` for a property with `type: 'int'`
- **THEN** the emitted `<input>` carries `step="1"`

### Requirement: The generator recognises the string-list widget tokens

The generator's widget vocabulary SHALL include `dialog-string-list` and `inline-string-list`,
available to every template as `it.widgetType.DIALOG_STRING_LIST` and
`it.widgetType.INLINE_STRING_LIST`. The YAML declares the mode only through the widget type; no
`widget.mode` key exists.

#### Scenario: Both tokens resolve to their strings

- **WHEN** the generator builds template data
- **THEN** `widgetType.DIALOG_STRING_LIST` is `'dialog-string-list'` and
  `widgetType.INLINE_STRING_LIST` is `'inline-string-list'`

### Requirement: A string-list widget on a varchar array emits `au-string-list`

When a property with `type: array` and `arrayOptions.type: varchar` declares `widget.type:
dialog-string-list` or `inline-string-list`, the form body SHALL emit, inside `<hlm-field>` with the
standard label and field-errors blocks, an `<au-string-list>` with `mode="dialog"` or
`mode="inline"` respectively, `inputId` set to the field's camelCase name, `[formField]` bound to the
field, `[label]` set to the field's translated label, and `[translations]` built in the template
from the root i18n keys `StringList.*` (count-bearing texts choose a `One`/`Other` key). The
same markup SHALL be emitted in the standalone form and in the embedded (dialog-mode) form, and both
components SHALL import the control from `@aurora` (per HR-BARRELS-004) only when such a field is
rendered.

#### Scenario: dialog-string-list renders the dialog mode

- **WHEN** a module declares `redirectUris: { type: array, arrayOptions: { type: varchar },
  widget: { type: dialog-string-list } }` and its front module is generated
- **THEN** the form template contains `<au-string-list` with `mode="dialog"`,
  `inputId="redirectUris"` and `[formField]="signalForm.redirectUris"`, and its `[translations]`
  object references `StringList.` keys

#### Scenario: inline-string-list renders the inline mode

- **WHEN** the same property declares `widget: { type: inline-string-list }`
- **THEN** the emitted element carries `mode="inline"` and the rest of the bindings are identical

#### Scenario: The entry-length validator follows the effective column length

- **WHEN** a string-list property declares `arrayOptions.maxLength: 64`
- **THEN** the emitted element carries a `[validator]` that rejects an entry longer than 64
  characters with the translated `StringList.EntryTooLong` message (`{ max: 64 }`)
- **AND WHEN** the property declares no `arrayOptions.maxLength`
- **THEN** the validator uses the varchar default length the element column falls back to
  (`DEFAULT_TYPE_LENGTH.varchar`), so no entry the UI accepts can overflow the column

#### Scenario: The import is gated per form

- **WHEN** a generated form renders at least one string-list field
- **THEN** its component imports the string-list control from `@aurora` and lists it in
  `@Component.imports`; a form without such a field imports neither

#### Scenario: A dialog-mode module wires the embedded form too

- **WHEN** a module with `front.detailMode: dialog` declares a string-list widget
- **THEN** the generated `*-form-embed.component.ts` renders the field and imports the control

#### Scenario: A varchar array without a widget is still not rendered

- **WHEN** a `varchar[]` property declares no widget
- **THEN** the form emits no markup for it, exactly as before this change

#### Scenario: The generated template compiles

- **WHEN** a generated form with both string-list widgets is type-checked by the Angular compiler
- **THEN** compilation succeeds, including the single-expression arrow functions in
  `[translations]`

### Requirement: A string-list widget on any other type fails generation before writing

The front-module generation SHALL validate every property declaring `dialog-string-list` or
`inline-string-list` before emitting any file. A property whose `type` is not `array`, or whose
`arrayOptions.type` is not `varchar`, SHALL abort the generation with an error naming the bounded
context, module, property, the declared widget, the actual type, and the valid declaration; no file
— translation files included — SHALL be written for that module.

#### Scenario: The widget on a scalar varchar aborts

- **WHEN** a `varchar` property (not an array) declares `widget: { type: dialog-string-list }`
- **THEN** generation throws an error naming the property and stating that the widget requires
  `type: array` with `arrayOptions.type: varchar`, and no file is written

#### Scenario: The widget on an enum array aborts

- **WHEN** an `array` property with `arrayOptions.type: enum` declares `widget: { type:
  inline-string-list }`
- **THEN** generation throws the same kind of error, and no file is written

#### Scenario: A valid declaration passes validation

- **WHEN** every string-list widget sits on `type: array` with `arrayOptions.type: varchar`
- **THEN** validation does not throw and generation proceeds

### Requirement: Generated resolvers and routes follow the frontend exclusion of the reads
The frontend module resolvers and the routes the generator inserts SHALL reference only the artifacts the same YAML emits. When `paginate` is excluded for the `ui` layer (plain string or a layer-qualified entry whose `layers` include `ui`), the module SHALL emit no list resolver and the generator SHALL insert no list route, and the module SHALL emit no list component. When `findById` is excluded for the `ui` layer, the module SHALL emit no detail resolver and no detail component, and the generator SHALL insert no detail route at all (`/new`, `/edit/:id` and their i18n variants), because every detail route loads the detail component; an i18n new resolver that would read the row by id falls back to the plain new resolver. The list component SHALL offer no New or Edit affordance when `findById` is excluded for `ui`, and in dialog mode it SHALL then use the plain list composable instead of the aggregate shell and the module SHALL emit no form component. The generator SHALL remove, on regeneration, a list route it owns (one that loads this module's list component) when `paginate` becomes excluded for `ui`, and every detail route it owns when `findById` becomes excluded; a hand-written route at the same path SHALL stay. When the module's columns file is excluded through `excludedFiles`, the resolvers SHALL neither import it nor reference what it exports. The new resolver and the `/new` route keep following `create` as well, as before.

#### Scenario: paginate excluded from the frontend
- **WHEN** a module declares `{ operation: paginate, layers: [rest, graphql, ui] }` in view mode with `create` allowed
- **THEN** its resolvers file exports no list resolver, the module emits no list component and its features barrel exports none, the routes contain no list route for the module and no import of a list resolver, and the `/new` route is still inserted

#### Scenario: findById excluded from the frontend
- **WHEN** a module in view mode declares `findById` excluded for the `ui` layer
- **THEN** its resolvers file exports no detail resolver, the module emits no detail component, and the routes contain none of `/new`, `/new/:id/:langId`, `/edit/:id` and `/edit/:id/:langId` for the module
- **AND** its list component renders no New button and no edit action

#### Scenario: findById excluded in dialog mode
- **WHEN** a module in dialog mode declares `findById` excluded for the `ui` layer and keeps `paginate`
- **THEN** its list component is emitted over the plain list composable, with no aggregate shell, no detail config, no New button and no edit action
- **AND** the module emits no form component and its features barrel exports none

#### Scenario: findById excluded from rest only
- **WHEN** a module declares `{ operation: findById, layers: [rest] }`
- **THEN** the detail component, its routes and the dialog aggregate shell are emitted as before

#### Scenario: paginate becomes excluded on an already generated module
- **GIVEN** a routes file from an earlier generation that holds this module's list route, loading its list component, and its list resolver import
- **WHEN** the module is regenerated with `paginate` excluded for `ui`
- **THEN** that list route and the list resolver import are removed and the detail routes stay

#### Scenario: A hand-written route at the list path stays
- **GIVEN** a routes file holding a route at the module's list path whose `loadComponent` is not this module's list component
- **WHEN** the module is regenerated with `paginate` excluded for `ui`
- **THEN** that route is untouched

#### Scenario: findById becomes excluded on an already generated module
- **GIVEN** a routes file from an earlier generation that holds this module's `/new` and `/edit/:id` routes
- **WHEN** the module is regenerated with `findById` excluded for `ui`
- **THEN** both routes and the detail resolver import are removed

#### Scenario: Columns file excluded
- **WHEN** a module with a many-to-one relationship lists its `<module>.columns.ts` in `excludedFiles`
- **THEN** the generated resolvers import nothing from that file and contain no reference to its exports

#### Scenario: Every read excluded from the frontend
- **WHEN** a module excludes `paginate` and `findById` from `[rest, graphql, ui]` and keeps `create`
- **THEN** the resolvers file exports only the new resolver, with no dangling import

### Requirement: The official grammar accepts `widget.hint` in the latest version

`widget.hint` SHALL be part of `widgetDefinition` in `aurora-2.0.json` of the `aurora-json-schema`
repository. The key is backward-compatible (every YAML valid today stays valid), so it goes into the
latest version and earns no new grammar version. `hint` SHALL be an object with a required
non-empty string `text`, an optional non-empty string `example`, and no additional properties. The
schema SHALL keep passing Ajv strict mode. The grammar SHALL ship with a positive fixture that
declares a hint with and without `example`, and negative fixtures for a hint without `text` and for
a hint with an unknown key.

#### Scenario: A hint with text and example validates

- **GIVEN** `aurora-2.0.json` and a fixture property declaring `widget: { hint: { text: 'SAP OData service.', example: 'API_BUSINESS_PARTNER' } }`
- **WHEN** the fixture is validated against `aurora-2.0.json`
- **THEN** validation succeeds

#### Scenario: A hint with text only validates

- **WHEN** a fixture property declares `widget: { hint: { text: 'Enables the periodic extraction.' } }`
- **THEN** validation against `aurora-2.0.json` succeeds

#### Scenario: A hint without text is rejected

- **WHEN** a fixture property declares `widget: { hint: { example: '500' } }`
- **THEN** validation against `aurora-2.0.json` fails on the missing `text`

#### Scenario: A hint with an unknown key is rejected

- **WHEN** a fixture property declares `widget: { hint: { text: 'Records per request.', tooltip: 'x' } }`
- **THEN** validation against `aurora-2.0.json` fails on the additional property

### Requirement: A declared hint renders an info trigger beside the field label

When a rendered form field declares `widget.hint`, the form SHALL emit, inside the field's
`<hlm-field>` and in place of the bare label, a row `<div class="flex items-center gap-1">` whose
children are, in this order: the field's `<label hlmFieldLabel>` with exactly the content it has
without a hint (translated label, required asterisk or its encrypted-mode condition, and for a
boolean the wrapped `<hlm-switch>`); an `<ng-template #<field>Help>` holding the translated hint
`<bc>.<module>.<Field>Hint`; and a trigger `<span tabindex="0" role="button" class="text-muted-foreground
inline-flex cursor-help">` bound with `[attr.aria-label]` to the translated hint and with
`[hlmTooltip]` to that template, wrapping `<ng-icon name="lucideInfo"
class="text-[length:--spacing(3.5)]" />`. `<field>` is the field's camelCase name and `<Field>` its
PascalCase name — the same name the form label key uses, so a many-to-many field uses
`<singularName>Ids` (e.g. `TagIdsHint`); the key prefix `<bc>.<module>.` is the same one the field
label uses.

When the hint declares `example`, the template SHALL also contain `<span class="block">` with the
translated module key `<bc>.<module>.Example`, a colon, and the translated
`<bc>.<module>.<Field>Example`. Without `example`, that line SHALL NOT be emitted.

The trigger SHALL be a sibling of the label, never inside it: a click inside a `<label>` activates
its control, and a boolean label wraps its switch. The YAML texts SHALL NOT appear in the template;
the template references only translation keys. The property-level `description` and `example` SHALL
NOT produce a hint. The same markup SHALL be emitted in the standalone form and in the embedded
(dialog-mode) form, for every field partial that renders a label through the centralized
field-label partial and for the boolean field partial. `grid-select-multiple-elements` renders no
form label and is not covered.

#### Scenario: A varchar field with text and example

- **WHEN** module `sap-integration/sap-pull-source` declares `service: { type: varchar, nullable: false, widget: { hint: { text: 'SAP OData service.', example: 'API_BUSINESS_PARTNER' } } }` and its front module is generated
- **THEN** the form contains `<div class="flex items-center gap-1">` holding, in order, the `<label hlmFieldLabel>` with `t('sap-integration.sap-pull-source.Service')` and the required asterisk, `<ng-template #serviceHelp>` with `t('sap-integration.sap-pull-source.ServiceHint')` and a `<span class="block">` with `t('sap-integration.sap-pull-source.Example')` and `t('sap-integration.sap-pull-source.ServiceExample')`, and the trigger with `role="button"`, `[attr.aria-label]="t('sap-integration.sap-pull-source.ServiceHint')"`, `[hlmTooltip]="serviceHelp"` and the `lucideInfo` icon
- **AND** the strings `SAP OData service.` and `API_BUSINESS_PARTNER` do not appear in the form component

#### Scenario: A hint without example omits the example line

- **WHEN** a field declares `widget: { hint: { text: 'Minutes between two extractions.' } }`
- **THEN** its `<ng-template>` contains only the `<Field>Hint` translation and no `<span class="block">`

#### Scenario: A boolean field keeps its switch inside the label and the trigger outside

- **WHEN** a `boolean` property `isActive` declares `widget: { hint: { text: 'Enables the periodic extraction.' } }`
- **THEN** the `<label hlmFieldLabel>` still wraps `<hlm-switch inputId="isActive">` and the translated label
- **AND** the label and the trigger with `[hlmTooltip]="isActiveHelp"` are siblings inside `<div class="flex items-center gap-1">`, and the trigger is not a descendant of the label

#### Scenario: A relationship select with a hint

- **WHEN** a foreign-key property with `widget: { type: select, hint: { text: 'Owning legal entity.' } }` is generated
- **THEN** its `<hlm-field>` carries the same label row and trigger before the select control

#### Scenario: An encrypted field keeps its mode-dependent asterisk

- **WHEN** a non-nullable `encrypted` property declares a hint
- **THEN** the label inside the row keeps the `@if ((transportMode() ?? mode()) !== 'edit')` asterisk exactly as without a hint

#### Scenario: Property description and example do not produce a hint

- **WHEN** a property declares `description` and `example` but no `widget.hint`
- **THEN** its label is emitted bare, with no row, template or trigger

#### Scenario: The embedded form renders the hint

- **WHEN** a module with `front.detailMode: dialog` declares a field with `widget.hint`
- **THEN** the generated `*-form-embed.component.ts` renders the same row, template and trigger for that field

#### Scenario: The generated component parses

- **WHEN** a form with hinted fields of every covered family is rendered
- **THEN** the emitted `.ts` file transpiles without diagnostics

### Requirement: Tooltip imports are emitted only when a rendered field declares a hint

The standalone form and the embedded form SHALL import `HlmTooltipImports` from
`@spartan-ng/helm/tooltip`, `NgIcon` and `provideIcons` from `@ng-icons/core`, and `lucideInfo` from
`@ng-icons/lucide`; SHALL list `HlmTooltipImports` and `NgIcon` in `@Component.imports`; and SHALL
add `provideIcons({ lucideInfo })` to `providers` after `provideTranslocoScope('<bc>')` — all only
when at least one field the form renders declares `widget.hint`. A hint on a property the form does
not render (hidden from the detail form, or not a form field) SHALL NOT trigger these imports.

#### Scenario: A form with a hinted field imports the tooltip pieces

- **WHEN** a generated form renders at least one field with `widget.hint`
- **THEN** the component imports `HlmTooltipImports`, `NgIcon`, `provideIcons` and `lucideInfo`, lists `HlmTooltipImports` and `NgIcon` in `@Component.imports`, and declares `providers: [provideTranslocoScope('<bc>'), provideIcons({ lucideInfo })]`

#### Scenario: A hint on a hidden field imports nothing

- **WHEN** the only property declaring `widget.hint` also declares `widget.isDetailHidden: true`
- **THEN** the form imports none of the tooltip pieces and its `providers` stay `[provideTranslocoScope('<bc>')]`

### Requirement: A module without hints generates exactly as today

A module in which no property declares `widget.hint` SHALL generate a standalone form, an embedded
form and translation files byte-identical to the output before this change.

#### Scenario: Existing goldens and baselines stay unchanged

- **WHEN** the generator test suite renders the existing golden and baseline fixtures, none of which declares a hint
- **THEN** every rendered form, embedded form and translation file equals its stored golden or baseline with no fixture update

### Requirement: Hint translation keys are seeded add-if-missing

For every property that declares `widget.hint`, the front translation seeding SHALL add to the
module object of `frontend/public/i18n/<bc>/<lang>.json`, for each generated language (`en` and
`es`): `<Field>Hint` with the YAML `text` as value, and, when the hint declares `example`,
`<Field>Example` with the YAML `example` as value. When at least one property of the module declares
a hint with `example`, it SHALL also add the module key `Example` with the value `Example`. The
values are seeds written verbatim in every language: a key already present SHALL keep its value, so
a later edit of the YAML text does not reach an existing translation, and a hand translation is
never overwritten. A property without a hint SHALL seed no hint key.

#### Scenario: A new hint seeds both languages

- **WHEN** `service` declares `widget: { hint: { text: 'SAP OData service.', example: 'API_BUSINESS_PARTNER' } }` and the front module is generated for the first time
- **THEN** `en.json` and `es.json` of the bounded context contain, in the module object, `"ServiceHint": "SAP OData service."`, `"ServiceExample": "API_BUSINESS_PARTNER"` and `"Example": "Example"`

#### Scenario: A hint without example seeds only the hint key

- **WHEN** the only hinted property declares `widget: { hint: { text: 'Enables the periodic extraction.' } }`
- **THEN** the module object gains `<Field>Hint` and neither `<Field>Example` nor `Example`

#### Scenario: An existing translation is preserved

- **GIVEN** `es.json` already contains `"ServiceHint": "Servicio OData de SAP."` and `"Example": "Ejemplo"`
- **WHEN** the YAML hint text of `service` is changed and the module is regenerated
- **THEN** both values in `es.json` stay unchanged and no write is logged for them

### Requirement: Many-to-many search-select partials bind the labels of the initial relation objects

For every aggregate property with `relationship.type: many-to-many` and a `relationship.modulePath`,
whose `widget.type` is `multiple-search-select` or `async-multiple-search-select`, the relationship
partial SHALL emit on the wrapper element a `[selected]` binding. It projects the form's initial
relation objects through `ToOptionsPipe`, with the same display-field template as the `[options]`
binding: `[selected]="initial()?.<relationCamel> | toOptions:'<displayFieldExpr>'"`, where
`<relationCamel>` is the camelCase property name (the same key the model projection reads for
`<singularName>Ids`). The binding SHALL be emitted identically in the `*-form` and the `*-form-embed`
components, in both `front.detailMode` values. A property without a `relationship` (a scalar array
that declares one of these widgets) SHALL NOT receive `[selected]`: it has no relation objects, and
its labels come from its own options. The partial SHALL emit no `[selected]` for any other widget
type. The generator adds no new form input and no new import for this binding: `initial` and
`ToOptionsPipe` are already present whenever the binding is emitted.

#### Scenario: Async m2m partial emits the selected binding

- **WHEN** the codegen emits the form for an aggregate with a `many-to-many` property `permissions` (singular `permission`) with `widget.type: 'async-multiple-search-select'` whose target display field resolves to `{name}`
- **THEN** the `<au-async-multiple-search-select>` element carries `[selected]="initial()?.permissions | toOptions:'{name}'"`
- **AND** it still carries `[options]="permissionOptions() | toOptions:'{name}'"`

#### Scenario: Sync m2m partial emits the selected binding

- **WHEN** the codegen emits the form for an aggregate with a `many-to-many` property `roles` (singular `role`) with `widget.type: 'multiple-search-select'`
- **THEN** the `<au-multiple-search-select>` element carries `[selected]="initial()?.roles | toOptions:'<displayFieldExpr>'"`

#### Scenario: Scalar array with a multi widget gets no selected binding

- **WHEN** the codegen renders `multiple-search-select.eta` or `async-multiple-search-select.eta` for a scalar `array` property `scopeOptions` without `relationship`
- **THEN** the output contains no `[selected]` binding and no `toOptions`

#### Scenario: The rendered form still parses

- **WHEN** the form with the `[selected]` binding is rendered
- **THEN** the emitted component source transpiles with no syntax diagnostics

### Requirement: Generated page headers carry the help action

The frontend templates SHALL emit, in the page header of every generated list and detail screen, a
help action bound to the route of that screen. The action SHALL render only when the compiled manual
has a chapter for that route and the user may read it, and SHALL open the contextual help panel of
that chapter.

#### Scenario: A generated screen with a chapter shows help

- **WHEN** the `iam` account list is generated and the manual has a chapter for its route
- **THEN** its page header shows the help action

#### Scenario: A generated screen without a chapter hides help

- **WHEN** a generated screen has no chapter in the compiled manual
- **THEN** its page header shows no help action

### Requirement: Generated screens carry stable `data-tour` targets

The frontend templates SHALL emit a `data-tour` attribute on the stable elements of every generated
screen: the page header, the help action, the main action of the header, the list filter, the data
table, and the form's save action. The value SHALL be derived from the bounded context, the module
and the element role (`<bc>.<module>.<role>`), so a guided tour targets it without depending on CSS
classes or the DOM structure. Existing generated files SHALL receive the attributes through the
`.origin` reconciliation of a regeneration, with no parallel module (HR-CODEGEN-001).

#### Scenario: A generated list exposes its targets

- **WHEN** the `iam` account module is generated
- **THEN** its list screen contains elements with `data-tour="iam.account.header"`,
  `data-tour="iam.account.filter"` and `data-tour="iam.account.table"`

#### Scenario: A generated form exposes its save target

- **WHEN** the `iam` account module is generated
- **THEN** its form contains an element with `data-tour="iam.account.save"`

### Requirement: List-component template emits the `tableId`

The `<mod>-list.component.ts` template SHALL emit a `tableId` with the format `<bc>.<module>.list`, built from the module's bounded context and module name in the YAML (camelCase segments), and SHALL pass it to `au-column-toggle`. A list that supports embedding SHALL use `<bc>.<module>.embed` instead while it runs with `mode() === 'embed'`, because its embedded columns differ from the standalone ones and the persisted layout must not leak between the two. The route-owning list SHALL also bind its working state to the URL; a list in `mode="embed"` SHALL keep its working state in memory.

#### Scenario: Id emitted from the YAML

- **WHEN** the codegen processes module `tag` of bounded context `iam`
- **THEN** the emitted `tag-list.component.ts` declares `tableId` equal to `iam.tag.list` and binds it to `<au-column-toggle>`

#### Scenario: Multi-word segments keep camelCase

- **WHEN** the codegen processes module `businessPartner` of bounded context `businessPartnerPortal`
- **THEN** the emitted `tableId` is `businessPartnerPortal.businessPartner.list`

#### Scenario: Embedded instance has its own id

- **WHEN** the emitted list of an embed-capable module runs with `mode() === 'embed'`
- **THEN** its column toggle receives `<bc>.<module>.embed`, and in standalone mode `<bc>.<module>.list`

#### Scenario: Embed mode does not bind the URL

- **WHEN** the emitted list runs with `mode() === 'embed'`
- **THEN** the component does not read or write the URL query params and holds its working state in memory

### Requirement: The columns template emits the filter type of each filterable column

For every filterable column, `<mod>.columns.ts` SHALL declare its filter type as plain data, derived from the YAML `type` (the types are listed in `data-table-filters`). Columns of type json, jsonb, blob, password, secret, encrypted, timestamp, id, and arrays whose element type is neither enum nor varchar SHALL NOT be filterable. `columns.ts` MUST NOT import any other module to do this.

#### Scenario: Type per YAML type

- **GIVEN** an aggregate with an `int`, a `decimal`, a `date`, a `dateTime`, a `boolean`, an `enum` and a `varchar` property
- **WHEN** the frontend module codegen runs
- **THEN** their columns declare the filter types `number`, `number`, `date`, `dateTime`, `boolean`, `enum` and `text`

#### Scenario: Text-shaped types and relations with a text display field

- **GIVEN** `char` and `text` properties, an embedded-i18n property, and a many-to-many or HasOne relation with a text display field
- **WHEN** the codegen runs
- **THEN** each of their columns declares the `text` filter type

#### Scenario: Non-filterable types

- **GIVEN** an aggregate with a `jsonb`, a `password` and an array-of-`id` property
- **WHEN** the codegen runs
- **THEN** none of their columns is filterable

#### Scenario: Enum options are emitted

- **GIVEN** an `enum` property and an `array` property whose `arrayOptions.type` is `enum`
- **WHEN** the codegen runs
- **THEN** each column declares the options of its enum, so the filter can offer them without a request

#### Scenario: Array element type picks the filter

- **GIVEN** an `array` property with `arrayOptions.type: varchar` and another with `arrayOptions.type: enum`
- **WHEN** the codegen runs
- **THEN** the first declares the array-of-varchar filter type and the second the array-of-enum type

#### Scenario: A foreign-key column carries its FK field

- **GIVEN** a many-to-one property `legalEntityId` (a BelongsTo one-to-one with a `field` behaves the same)
- **WHEN** the codegen runs
- **THEN** the `legalEntity.name` column declares the `relation` filter type and the FK field name `legalEntityId`, and `columns.ts` imports nothing from the target module

### Requirement: The list component creates one data source per relation filter and mounts the side-panel builder

The `<mod>-list.component.ts` template SHALL, for each column with the `relation` filter type, create one asynchronous search data source over the target aggregate (through `useRelationFilterSource`, one per foreign-key relation) and pass the sources to the filter builder, which it mounts as a side panel. A module with no relation filter creates no data source.

#### Scenario: One data source per foreign-key relation

- **GIVEN** an aggregate with one many-to-one and one BelongsTo one-to-one relation
- **WHEN** the codegen runs
- **THEN** the emitted list component creates two data sources, one over each target, and passes both to the filter builder

#### Scenario: No relation, no data source

- **GIVEN** an aggregate with no foreign-key relation
- **WHEN** the codegen runs
- **THEN** the emitted list component creates no relation data source

#### Scenario: Builder opens in a side panel

- **WHEN** the codegen emits the list toolbar
- **THEN** the filter control opens the builder in a side panel and not in a popover

### Requirement: The resolvers template compiles the filter tree

The `<mod>.resolvers.ts` template SHALL build the `where` of the first page from the filter tree parsed from the URL or restored from the stored copy, with the same compiler the list uses. When the tree holds a relation leaf, whose ids cannot be checked without the relation sources of the list component, the resolver SHALL NOT fetch the first page and SHALL leave that fetch to the list component.

#### Scenario: Resolver compiles a typed tree

- **WHEN** the route is opened with a filter tree that holds a date range and an enum `in` leaf
- **THEN** the list resolver fetches the first page with the where compiled from that tree

#### Scenario: Resolver does not fetch while a relation leaf is pending

- **WHEN** the route is opened with a filter that holds a relation leaf
- **THEN** the resolver issues no fetch for the first page, and the list component resolves the ids with its relation sources and then runs the one first fetch, filtered if every id exists or unfiltered with a notice if the whole filter is discarded

### Requirement: The list template mounts the views manager in standalone mode

The `<mod>-list.component.ts` template SHALL emit the views manager next to the search box of the toolbar, bound to the list's `tableId`, its working-state binding, its column toggle and its filterable columns. A list that supports embedding SHALL render it only while `mode() === 'standalone'`. The template SHALL NOT decide whether views exist: the manager shows nothing when the application binds no views store.

#### Scenario: Standalone list

- **WHEN** the codegen processes module `tag` of bounded context `iam`
- **THEN** the emitted `tag-list.component.ts` renders the views manager beside `<au-table-search>`, bound to `iam.tag.list`

#### Scenario: Embed-capable list in embed mode

- **WHEN** the emitted list of an embed-capable module runs with `mode() === 'embed'`
- **THEN** no views manager is rendered

### Requirement: The list template shows the loading state while the working state is pending

The `<mod>-list.component.ts` template SHALL bind the table's loading state to the paginated table's loading OR the working-state binding's pending flag, for every module, so a first fetch that waits for the active view, a deferred filter or a deferred search shows the loading state instead of an empty table.

#### Scenario: Module without custom fields

- **WHEN** the codegen processes a module with no custom fields
- **THEN** the emitted `<au-data-table>` receives `[loading]` from both the paginated table and the binding's pending flag

#### Scenario: First fetch waits for the active view

- **WHEN** an emitted list is entered with no params in a new session of an application with `tools`
- **THEN** the table shows its loading state until the active view is applied and fetched

### Requirement: Generated resolvers import list-configs without closing a barrel cycle

A generated `<module>.resolvers.ts` SHALL import the `<X>_LIST_CONFIG` of a relationship's target module from that module's `data-access` sub-barrel when the target is ANOTHER module (HR-BARRELS-005 case 2), never from its root barrel. When the target is the resolver's OWN module (a self-referential relationship), the resolver SHALL import the list-config through the relative intra-module path `./<module>.list-config` (HR-BARRELS-005 case 6), never through a barrel that re-exports the resolver itself. A list-config symbol SHALL be imported once, whatever the number of relationships or resolvers that use it.

#### Scenario: Relationship to another module uses its data-access sub-barrel
- **WHEN** the resolver of `iam/account` has a relationship to `iam/tenant`
- **THEN** it imports `TENANT_LIST_CONFIG` from `'../../tenant/data-access'`

#### Scenario: Self-referential relationship uses the intra-module path
- **WHEN** the resolver of `iam/tenant` has the relationship `parentId` to `iam/tenant`
- **THEN** it imports `TENANT_LIST_CONFIG` from `'./tenant.list-config'`
- **AND** no import specifier of the file resolves to `tenant/data-access/index.ts` or `tenant/index.ts`

#### Scenario: Own list-config imported once
- **WHEN** the resolver of a self-referential module also emits its list resolver
- **THEN** the file holds exactly one import of its own `<X>_LIST_CONFIG`

### Requirement: Relation path placeholders are validated before any file is written

`catalyst generate` SHALL fail at the schema load step, before writing any file, naming the module, the template and the offending placeholder, when a relation path placeholder's first segment is not a to-one relation of the aggregate (many-to-one with `field`, or one-to-one), or when the template holds a relation path placeholder but no flat placeholder.

#### Scenario: Unknown relation fails generation

- **WHEN** an aggregate declares `front.displayField: '{vendor.name} ({tin})'` and has no relation named `vendor`
- **THEN** generation fails before any file is written, naming the module, the template and `vendor`

#### Scenario: To-many relation fails generation

- **WHEN** an aggregate declares `front.displayField: '{contacts.email} ({tin})'` and `contacts` is a one-to-many relation
- **THEN** generation fails before any file is written, stating that a label path must cross a to-one relation

#### Scenario: Template without a flat placeholder fails generation

- **WHEN** an aggregate declares `front.displayField: '{product.name}'`
- **THEN** generation fails before any file is written, stating that a template with a relation path needs at least one flat placeholder

#### Scenario: Valid relation path loads without error

- **WHEN** an aggregate with a many-to-one `productId` (`relationship.field: product`) declares `front.displayField: '{code} — {product.name}'`
- **THEN** the schema loads and generation proceeds

### Requirement: A relation path on a tenant-scoped aggregate requires a traversable relation

When an aggregate declares `hasTenant: true`, `catalyst generate` SHALL fail before writing any file if a relation path placeholder of its `front.displayField` crosses a relation that does not declare `relationship.traversableInTenantScope: true`. The generator SHALL NOT add the flag nor drop the placeholder: the YAML declares it or generation fails visibly.

#### Scenario: Non-traversable relation on a tenant-scoped target fails generation

- **WHEN** an aggregate with `hasTenant: true` declares `front.displayField: '{code} — {product.name}'` and its `product` relation does not declare `traversableInTenantScope: true`
- **THEN** generation fails before any file is written, naming the relation and the missing `traversableInTenantScope: true`

#### Scenario: Traversable relation on a tenant-scoped target is accepted

- **WHEN** the same aggregate's `product` relation declares `traversableInTenantScope: true`
- **THEN** the schema loads and generation proceeds

#### Scenario: Aggregate without tenant scope needs no flag

- **WHEN** an aggregate with `hasTenant: false` declares `front.displayField: '{tenant.name} ({tin})'` and its `tenant` relation declares no `traversableInTenantScope`
- **THEN** the schema loads and generation proceeds

### Requirement: Option loaders load the relations the target's display field declares

For every relational property whose target's `front.displayField` holds relation path placeholders, every generated option query SHALL send a DSL `relations` node with one `<relation>: true` entry per distinct relation of those paths. This covers the resolver seed of sync and async widgets. A target without relation paths SHALL get the option query it gets today.

#### Scenario: Sync widget seed loads the relation

- **WHEN** a module has a `search-select` property targeting an aggregate whose `front.displayField` is `'{tenant.name} ({tin})'`
- **THEN** the generated resolver's option query for that property sends `relations: { tenant: true }` together with its `order`

#### Scenario: Async widget first page loads the relation

- **WHEN** a module has an `async-search-select` property targeting the same aggregate
- **THEN** the generated resolver's first-page option query sends `relations: { tenant: true }` together with `offset`, `limit` and `order`

#### Scenario: Two placeholders over one relation produce one entry

- **WHEN** the target's `front.displayField` is `'{product.code} {product.name} ({code})'`
- **THEN** the generated option query sends `relations: { product: true }` once

#### Scenario: Target without relation paths is unchanged

- **WHEN** the target's `front.displayField` is `'{code} - {name}'`
- **THEN** the generated option query is byte-identical to the pre-change output and sends no `relations`

### Requirement: Async widgets load the declared relations on every search and load-more page

For an `async-search-select` or `async-multiple-search-select` property whose target's display field holds relation path placeholders, the generated detail component SHALL pass the derived `relations` node to the async search list, so every search and load-more request loads the relations. Without relation paths it SHALL pass none.

#### Scenario: Async search list receives the relations

- **WHEN** the codegen emits the detail component for a module with an `async-search-select` property targeting an aggregate whose display field is `'{tenant.name} ({tin})'`
- **THEN** the async search list of that property is created with `relations: { tenant: true }`

#### Scenario: Async search list without relation paths is unchanged

- **WHEN** the target's display field holds only flat placeholders
- **THEN** the async search list is created exactly as before, with no `relations`

### Requirement: The record's linked values are reloaded from the target with the relations their label needs

When a property's target label holds relation paths and its widget labels a selected value from the record (`async-search-select`, `grid-select-element`, or a many-to-many `multiple-search-select` / `async-multiple-search-select`), each generated record read that seeds a form SHALL reload those linked values from the TARGET by id with the derived `relations`, through that property's option loader (`queryPaginate` for `grid-select-element`, which has no option pre-load). The reload SHALL change labels only, never linked ids. The detail constraint SHALL nest no `relations`.

#### Scenario: Async many-to-one linked value is reloaded by id

- **WHEN** the codegen emits the resolvers of a module whose `async-search-select` property `targetId` (relation `target`) targets an aggregate with display field `'{tenant.name} ({code})'`, and the record links target `t1`
- **THEN** the record read by the detail resolver triggers a target query with `where: { id: { in: ['t1'] } }`, `relations: { tenant: true }` and `limit: 1`
- **AND** the record's `target` is replaced by the returned row, so its label reads `Acme SL (B123)`

#### Scenario: The record query loads the grid-select-element relation

- **WHEN** a module declares `widget.type: grid-select-element` on the many-to-one `gridItem`, in `detailMode: view` or `detailMode: dialog`
- **THEN** the detail and i18n-new resolvers and the dialog-mode `fetchForEdit` send `constraint.relations` with `gridItem: true` beside the many-to-many keys
- **AND** with a flat target display field no `with<Mod>LinkedLabels` reload is emitted for it

#### Scenario: grid-select-element linked value is reloaded by id

- **WHEN** a module's `grid-select-element` property `targetId` (relation `target`) targets the same aggregate and the record links target `t1`
- **THEN** the detail resolver triggers a `queryPaginate` target query with `where: { id: { in: ['t1'] } }`, `relations: { tenant: true }` and `limit: 1`
- **AND** the `[selected]` entity of the widget reads `Acme SL (B123)`

#### Scenario: Many-to-many linked values are reloaded by id

- **WHEN** a many-to-many property `partners` with widget `multiple-search-select` or `async-multiple-search-select` targets the same aggregate and the record links `t1` and `t2`
- **THEN** one target query is sent with `where: { id: { in: ['t1', 't2'] } }` and `relations: { tenant: true }`
- **AND** the `[selected]` labels of `partners` read `Acme SL (B123)` and `Beta SA (C456)`

#### Scenario: Sync widget reloads through queryGet

- **WHEN** the many-to-many `partners` uses the sync `multiple-search-select`, and its target excludes `paginate` but keeps `get`
- **THEN** the reload uses `<TARGET>_LIST_CONFIG.queryGet` and `getKey`, references no `queryPagination`, and the labels still read `Acme SL (B123)`
- **AND WHEN** the widget is async
- **THEN** the reload uses `queryPaginate` with `limit` equal to the number of ids

#### Scenario: Reload never changes which ids are linked

- **WHEN** the record links `t1`, `null` and `t2` in `partners`, links `t2` as `target`, and the target query returns only `t1`
- **THEN** `partners` is `[<reloaded t1>, null, <original t2>]` and `target` keeps its original value

#### Scenario: Dialog-mode edit reloads the values the dialog labels from the record

- **WHEN** a module with `front.detailMode: dialog` has a qualifying many-to-many, a qualifying `grid-select-element` and a qualifying async to-one, and the user opens a record for edit from the list
- **THEN** the fetched record is reloaded for the many-to-many and the `grid-select-element` only (`keys: ['partners', 'target']`) before it seeds the dialog form

#### Scenario: Dialog-mode edit reloads only the many-to-many values

- **WHEN** a module with `front.detailMode: dialog` has a qualifying many-to-many and a qualifying async to-one, and the user opens a record for edit from the list
- **THEN** the fetched record is reloaded for the many-to-many only (`keys: ['partners']`) before it seeds the dialog form
- **AND WHEN** the only qualifying property is the async to-one
- **THEN** the dialog edit sends no reload and is generated as before

#### Scenario: Empty link sends no query

- **WHEN** the record links no value for such a property
- **THEN** no target query is sent for it, and the link stays empty

#### Scenario: Widgets labelled from their option list are not reloaded

- **WHEN** the property's widget is `select`, `search-select`, or `multiple-select`, or its target's display field holds only flat placeholders
- **THEN** no reload is emitted for it

#### Scenario: Tenant-scoped consumer reads its record without a nested relation node

- **WHEN** the consumer module declares `hasTenant: true` and has such a property
- **THEN** the detail resolver's `constraint.relations` holds no nested `relations` key, and the label relation travels only in the one-hop query to the target

#### Scenario: Module without such a property is unchanged

- **WHEN** no relational property of the module qualifies
- **THEN** the resolvers file and the list component are byte-identical to the pre-change output

### Requirement: Select and multiple-select render relation paths null-safely

The `select` and `multiple-select` partials SHALL render a relation path placeholder as a typed Angular interpolation that reads the relation with optional chaining (`{{ option.tenant?.name }}`), so a missing relation renders an empty segment and a field missing on the relation's aggregate fails strict template type-checking.

#### Scenario: Relation path becomes an optional-chained interpolation

- **WHEN** the target's display field is `'{tenant.name} ({tin})'` and the property's widget is `select`
- **THEN** the option template is `{{ option.tenant?.name }} ({{ option.tin }})`

#### Scenario: Trigger label uses the same template

- **WHEN** the same property renders its selected value
- **THEN** the trigger label is resolved from the same template `'{tenant.name} ({tin})'` and shows the same text as the option

### Requirement: Display-field expansion resolves relation paths at runtime

The runtime display-field expansion shared by `ToOptionsPipe`, `itemLabelOf` and the relation filter source SHALL resolve a relation path placeholder to the nested value of the item, render an empty string when any segment is `null` or `undefined`, and keep flat placeholder behavior unchanged.

#### Scenario: Relation path resolves the nested value

- **WHEN** the template `'{tenant.name} ({tin})'` is expanded against `{ id: 'a', tin: 'B123', tenant: { name: 'Acme SL' } }`
- **THEN** the label is `Acme SL (B123)`

#### Scenario: Null relation renders an empty segment

- **WHEN** the same template is expanded against `{ id: 'a', tin: 'B123', tenant: null }`
- **THEN** the label is ` (B123)`

#### Scenario: Flat placeholders are unchanged

- **WHEN** the template `'{code} - {name}'` is expanded against `{ code: 'AB', name: 'Foo' }`
- **THEN** the label is `AB - Foo`

### Requirement: Relation filter sources load the declared relations

For each relation filter column whose target display field holds relation path placeholders, the generated list component SHALL create its data source with the derived `relations` node, and the source SHALL send it on every search, load-more and by-id lookup, so chips and options show the full label.

#### Scenario: Filter data source receives the relations

- **WHEN** the codegen emits the list component of a module with a many-to-one relation filter targeting an aggregate whose display field is `'{tenant.name} ({tin})'`
- **THEN** that relation's data source is created with `relations: { tenant: true }`

#### Scenario: By-id lookup restores the full label

- **WHEN** a filter restored from the URL looks up its ids through that data source
- **THEN** the lookup query sends `relations: { tenant: true }` and the chip label reads `Acme SL (B123)`

### Requirement: Single-field display-field consumers use the first flat placeholder

Every generated consumer that needs ONE field of the display field — the FK list column accessor and its id, the delete confirmation toast, the free-text search column, and the embedded-i18n and text-shape detection — SHALL use the first FLAT placeholder of the template and SHALL ignore relation path placeholders.

#### Scenario: FK column reads the first flat field

- **WHEN** a module has a many-to-one `businessPartnerId` whose target display field is `'{tenant.name} ({tin})'`
- **THEN** the emitted FK column has id `businessPartner.tin` and its accessor reads the target's `tin`, exactly as it would for `displayField: tin`

#### Scenario: Delete toast reads the first flat field

- **WHEN** the list component of an aggregate with display field `'{tenant.name} ({tin})'` emits its delete confirmation
- **THEN** the toast label reads the row's `tin`, not `tenant.name`

### Requirement: The `grid-select-element.eta` partial emits the server-paginated picker

The partial `partials/relationships/grid-select-element.eta` SHALL emit `<au-grid-select-element>` bound to the Signal Forms field `signalForm.<propCamel>`, to the form's picker inputs (`<rel>Data`, `<rel>Loading`, `<rel>Columns`), to the record's linked entity as `[selected]`, to the `<rel>DisplayWith` label function, and re-emitting `(stateChange)` through `<rel>StateChange`. It SHALL bind no `[options]`.

#### Scenario: grid-select-element partial emits au-grid-select-element

- **WHEN** a partial is included for a many-to-one with `widget.type: 'grid-select-element'` and relation `permission`
- **THEN** the rendered output contains `<au-grid-select-element>` with `[data]="permissionData()"`, `[loading]="permissionLoading()"`, `[columns]="permissionColumns()"`, `[selected]="initial()?.permission"`, `[displayWith]="permissionDisplayWith"` and `(stateChange)="permissionStateChange.emit($event)"`
- **AND** it does NOT contain `aurora-grid-select-element` nor an `[options]` binding

#### Scenario: grid-select-element partial binds the Signal Forms field

- **WHEN** a form template includes the `grid-select-element.eta` partial for a many-to-one widget on property `permissionId`
- **THEN** the rendered HTML contains `[formField]="signalForm.permissionId"`

#### Scenario: The trigger label expands the target display field

- **WHEN** the target's `front.displayField` is `'{code} - {name}'`
- **THEN** the form declares `permissionDisplayWith` as a function that expands `'{code} - {name}'` against the entity, so the trigger reads `AB - Foo` and never the raw id

#### Scenario: A nullable relation gets the clear control

- **WHEN** the property does not declare `nullable: false`
- **THEN** the rendered `<au-grid-select-element>` carries the `showClear` attribute

#### Scenario: A required relation gets no clear control

- **WHEN** the property declares `nullable: false`
- **THEN** the rendered `<au-grid-select-element>` carries no `showClear` attribute

### Requirement: Form component receives the picker contract of each grid-select-element property

For each property with `widget.type: 'grid-select-element'`, the emitted form and form-embed SHALL declare the inputs `<rel>Data` (`DataTableData<Target>`), `<rel>Loading` (`boolean`) and `<rel>Columns` (`DataTableColumnDef<Target>[]`), the output `<rel>StateChange` (`ServerTableState`), and the `<rel>DisplayWith` label function. The form stays dumb: it fetches nothing.

#### Scenario: Form declares the picker inputs and output

- **WHEN** an aggregate has an FK `permissionId` (relation `permission`, target `IamPermission`) with `widget.type: 'grid-select-element'`
- **THEN** the form declares `permissionData`, `permissionLoading`, `permissionColumns` as inputs and `permissionStateChange` as an output
- **AND** the form-embed of an embeddable module declares the same members

### Requirement: The form's owner wires one server-paginated picker per grid-select-element property

Per `grid-select-element` property, the component that owns the form's data SHALL create a server-paginated table over the target's `LIST_CONFIG` and standalone columns, with in-memory state (no URL binding) and page size `DEFAULT_PAGE_SIZE`, and bind it to the form. The owner is the detail shell in `detailMode: view` and the list component in `detailMode: dialog` (standalone and embed form). Each `stateChange` SHALL set sort, page and search and refetch once.

#### Scenario: View mode wires the picker in the detail shell

- **WHEN** a `detailMode: view` module has `permissionId` with `widget.type: 'grid-select-element'`
- **THEN** the detail shell creates the paginated table over `PERMISSION_LIST_CONFIG` with `getPermissionStandaloneColumns`, and the view frame binds `[permissionData]`, `[permissionLoading]`, `[permissionColumns]` and `(permissionStateChange)` on the form

#### Scenario: Dialog mode wires the picker in the list component

- **WHEN** the same property belongs to a `detailMode: dialog` module with `front.embedSupport: true`
- **THEN** the list component creates the paginated table, and both the standalone form and the form-embed inside the dialog frame receive the same bindings
- **AND** the embed branch issues no option query for that property on init

#### Scenario: A state change refetches the requested page

- **WHEN** the form emits `permissionStateChange` with `pagination: { pageIndex: 1, pageSize: 10 }` and search `ab`
- **THEN** the owner sends one paginate query with `offset: 10`, `limit: 10` and a `where` holding the search over the target's searchable columns

#### Scenario: The query loads the relations the columns and the label need

- **WHEN** the target's standalone columns show a relation and its `front.displayField` reads `{tenant.name}`
- **THEN** every paginate query of the picker sends a `relations` node holding the columns' relations and `tenant: true`

### Requirement: The YAML declaration of grid-select-element is the widget type and the relationship

A `grid-select-element` property SHALL be declared with `widget.type: 'grid-select-element'` and its `relationship` only; the generator SHALL read no other widget key for it. The dialog's columns and searchable columns SHALL be exactly what the target module declares in its standalone columns, relation columns included; the dialog SHALL offer no column filters; the trigger label SHALL be the target's `front.displayField`.

#### Scenario: Target declarations drive the dialog

- **WHEN** the target module marks `code` and `name` searchable, and its FK column `boundedContext.name` is searchable because the bounded context's display field is text
- **THEN** the picker searches over `code`, `name` and `boundedContext.name`, the last one nested as `{ boundedContext: { name: { iLike } } }`, with no key added to the consumer YAML

### Requirement: Generated frontend modules reach the table engine only through `@aurora`

Every file the frontend module templates emit (columns, list component, actions cell, translations
cell) SHALL import its table rendering helpers and cell context types from `@aurora` and SHALL NOT
import `@tanstack/angular-table`. A generated cell component SHALL read its row through the
facade's render-context helper typed with the facade's cell context alias.

#### Scenario: Generating a module with every table cell kind

- **WHEN** the codegen generates a frontend module whose list has row actions, row selection, a
  translations menu, and boolean, enum and date columns
- **THEN** none of the emitted files contains the string `@tanstack/angular-table`
- **AND** the emitted actions cell and translations cell import the render-context helper and the
  cell context alias from `@aurora`

#### Scenario: Regenerated modules of this repository

- **WHEN** every generated frontend module of this repository is regenerated with the changed
  templates
- **THEN** no file under `frontend/src/app` carrying the `@aurora-catalyst-generated` header
  imports `@tanstack/angular-table`
