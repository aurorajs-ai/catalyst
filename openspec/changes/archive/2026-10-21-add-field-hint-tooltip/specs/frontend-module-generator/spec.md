## ADDED Requirements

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

## MODIFIED Requirements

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
