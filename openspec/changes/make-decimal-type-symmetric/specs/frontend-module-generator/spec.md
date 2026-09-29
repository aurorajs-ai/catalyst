## ADDED Requirements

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
