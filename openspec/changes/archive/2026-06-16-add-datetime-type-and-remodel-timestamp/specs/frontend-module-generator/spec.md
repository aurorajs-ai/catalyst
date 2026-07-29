## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: ARIA semantics for required form controls

For each form field whose property satisfies `property.nullable === false && property.type !== 'boolean'`, the generator SHALL emit the attribute `aria-required="true"` on the underlying form control.

The control receiving the attribute SHALL be:

- the native `<input>` or `<textarea>` for `varchar-field`, `text-field`, `number-field`, `password-field`;
- the date-picker element for `date-field`;
- the datetime-picker element for `datetime-field`;
- the `<hlm-select-trigger>` element for single-value `enum-field` and the relationship `select` partial;
- the `<hlm-select-trigger>` inside `<hlm-select-multiple>` for multi-value `enum-field` and the relationship `multiple-select` partial;
- the Aurora wrapper host element (`<au-search-select>`, `<au-multiple-search-select>`, `<au-async-search-select>`, `<au-async-multiple-search-select>`, `<aurora-grid-select-element>`) for the corresponding relationship partials.

The ARIA attribute SHALL NOT be emitted on boolean fields (`<hlm-switch>`).

#### Scenario: Required text input declares ARIA semantics

- **WHEN** the generator renders a `varchar-field.eta` for a property with `nullable: false`
- **THEN** the emitted `<input>` element SHALL carry `aria-required="true"`

#### Scenario: Required datetime field declares ARIA semantics

- **WHEN** the generator renders a `datetime-field.eta` for a property with `nullable: false`
- **THEN** the emitted datetime-picker control SHALL carry `aria-required="true"`
