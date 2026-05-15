## ADDED Requirements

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
- **AND** the centralized label partial SHALL appear inside `<hlm-field>` and BEFORE the wrapper element (`<au-search-select>`, `<au-multiple-search-select>`, `<au-async-search-select>`, `<au-async-multiple-search-select>`, `<aurora-grid-select-element>`)
- **AND** the wrapper's `[placeholder]` SHALL bind to a generic localized string (NOT the field name)

#### Scenario: Boolean field is exempt from delegation

- **WHEN** the generator renders `boolean-field.eta`
- **THEN** the partial MAY keep its existing inline `<label>` that wraps the `<hlm-switch>` element
- **AND** the partial SHALL NOT receive a required marker, consistent with the validator-emission rule that skips `Validators.required` for boolean properties

### Requirement: Visual required marker on labels

The `field-label.eta` partial SHALL append a visible asterisk after the translated label text when the host property satisfies `property.nullable === false && property.type !== 'boolean'`.

The asterisk SHALL be the ASCII character `*` (U+002A) wrapped in a `<span>` element. The span SHALL carry the class string `text-muted-foreground/70 text-xs align-top ml-0.5` to render the asterisk in the muted foreground color at 70% opacity, in a smaller font size, raised to the top of the line height, with a minimal left margin separating it from the label text.

The span SHALL carry the attribute `aria-hidden="true"` so assistive technologies do not announce the literal character.

#### Scenario: Required non-boolean field gets the asterisk

- **WHEN** the generator renders a field whose property has `nullable: false` and `type: varchar`
- **THEN** the emitted `<label>` SHALL contain the translated label text followed by `<span aria-hidden="true" class="text-muted-foreground/70 text-xs align-top ml-0.5">*</span>`

#### Scenario: Required Aurora wrapper field gets the asterisk in its <hlm-field> label

- **WHEN** the generator renders `search-select.eta` for a property with `nullable: false`
- **THEN** the emitted `<hlm-field>` SHALL contain a `<label>` carrying the translated label text followed by the styled asterisk span

#### Scenario: Optional field does NOT get the asterisk

- **WHEN** the generator renders a field whose property has `nullable: true`
- **THEN** the emitted `<label>` SHALL contain only the translated label text with no asterisk span

#### Scenario: Boolean property does NOT get the asterisk even when non-nullable

- **WHEN** the generator renders a field whose property has `nullable: false` and `type: boolean`
- **THEN** the emitted output SHALL NOT contain an asterisk span
- **AND** the existing `boolean-field.eta` template SHALL remain unchanged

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

### Requirement: ARIA semantics for required form controls

For each form field whose property satisfies `property.nullable === false && property.type !== 'boolean'`, the generator SHALL emit the attribute `aria-required="true"` on the underlying form control.

The control receiving the attribute SHALL be:

- the native `<input>` or `<textarea>` for `varchar-field`, `text-field`, `number-field`, `password-field`;
- the `<hlm-date-picker>` element for `date-field`;
- the `<hlm-select-trigger>` element for single-value `enum-field` and the relationship `select` partial;
- the `<hlm-select-trigger>` inside `<hlm-select-multiple>` for multi-value `enum-field` and the relationship `multiple-select` partial;
- the Aurora wrapper host element (`<au-search-select>`, `<au-multiple-search-select>`, `<au-async-search-select>`, `<au-async-multiple-search-select>`, `<aurora-grid-select-element>`) for the corresponding relationship partials.

The ARIA attribute SHALL NOT be emitted on boolean fields (`<hlm-switch>`).

#### Scenario: Required text input declares ARIA semantics

- **WHEN** the generator renders a `varchar-field.eta` for a property with `nullable: false`
- **THEN** the emitted `<input>` element SHALL carry `aria-required="true"`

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

### Requirement: Required-marker predicate mirrors the validator predicate

The visual marker and the ARIA attribute SHALL be governed by the same predicate used by `src/generator/domain/property-validators.ts::getValidators` when deciding whether to emit `Validators.required`: namely, `property.nullable === false && property.type !== 'boolean'` (and, by inheritance from that helper, primary-key ids without a widget remain excluded because they never reach the form).

#### Scenario: Predicate stays in lockstep with the validator

- **WHEN** a property is rendered with `Validators.required` in its FormGroup definition
- **THEN** the corresponding label SHALL carry the styled asterisk span
- **AND** the corresponding control SHALL receive `aria-required="true"`

#### Scenario: Predicate excludes primary-key ids without a widget

- **WHEN** a property is `type: id` with no `widget` declaration
- **THEN** the property SHALL NOT appear in the form at all (existing behavior)
- **AND** therefore SHALL NOT receive the required marker

### Requirement: Stub partial for disabled `grid-select-multiple-elements` widget remains unchanged

The disabled stub `grid-select-multiple-elements.eta` is unreachable from the form-body dispatch path (the predicate `isRenderableField` skips this widget type). This change SHALL NOT modify its behavior. The partial MAY receive a one-line comment referencing `partials/form/field-label.eta` for future re-enable work, but no functional change is required.

#### Scenario: Stub partial behavior is preserved

- **WHEN** the generator encounters a property with `widget.type: 'grid-select-multiple-elements'`
- **THEN** the partial SHALL continue to emit only an HTML comment placeholder, unchanged from the pre-change behavior
- **AND** the partial SHALL NOT include `field-label.eta`
- **AND** the partial SHALL NOT emit `aria-required` or any other ARIA attribute
