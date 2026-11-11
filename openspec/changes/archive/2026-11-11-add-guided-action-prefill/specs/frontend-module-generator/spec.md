## MODIFIED Requirements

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
