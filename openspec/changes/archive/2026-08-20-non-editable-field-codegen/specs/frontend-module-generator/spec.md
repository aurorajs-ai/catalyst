## MODIFIED Requirements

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
- **AND** the existing `boolean-field.eta` template SHALL remain unchanged

#### Scenario: Readonly property does NOT get the asterisk even when non-nullable

- **WHEN** the label partial is rendered for a property with `nullable: false` and `readonly: true`
- **THEN** the emitted output SHALL NOT contain an asterisk span

### Requirement: ARIA semantics for required form controls

For each form field whose property satisfies `property.nullable === false && property.type !== 'boolean' && !property.readonly`, the generator SHALL emit the attribute `aria-required="true"` on the underlying form control.

The control receiving the attribute SHALL be:

- the native `<input>` or `<textarea>` for `varchar-field`, `text-field`, `number-field`, `password-field`;
- the date-picker element for `date-field`;
- the datetime-picker element for `datetime-field`;
- the `<hlm-select-trigger>` element for single-value `enum-field` and the relationship `select` partial;
- the `<hlm-select-trigger>` inside `<hlm-select-multiple>` for multi-value `enum-field` and the relationship `multiple-select` partial;
- the Aurora wrapper host element (`<au-search-select>`, `<au-multiple-search-select>`, `<au-async-search-select>`, `<au-async-multiple-search-select>`, `<aurora-grid-select-element>`) for the corresponding relationship partials.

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
