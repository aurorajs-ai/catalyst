## Purpose

This capability adds `color-picker` as a first-class Aurora YAML widget type, wiring it end-to-end
from schema validation through code generation. It lets a schema author declare
`widget: { type: color-picker }` on a varchar/char property and have the generated Angular form render
the `<au-color-picker>` component bound to the Signal Form, instead of the default plain text input,
without any hand-written follow-up. The capability exists as its own unit because adding a widget
requires coordinated, in-lockstep changes across three layers — the JSON schema's `widget.type` enum,
the generator's shared `WidgetType` vocabulary, and the front-module form template — and each of those
changes is meaningless without the other two.

## Requirements

### Requirement: Schema accepts the `color-picker` widget type

The Aurora YAML schema SHALL accept `color-picker` as a valid value of `widget.type` for a property, so that a field declaring `widget: { type: color-picker }` passes schema validation without error.

#### Scenario: A field declares the color-picker widget

- **WHEN** a `*.aurora.yaml` property declares `widget:` with `type: color-picker` and is validated against `aurora-1.4.json`
- **THEN** validation succeeds and the editor (yaml-language-server) offers `color-picker` among the autocomplete options for `widget.type`

#### Scenario: An unknown widget type is still rejected

- **WHEN** a property declares `widget: { type: not-a-real-widget }`
- **THEN** schema validation fails, confirming the enum remains closed and only the documented widgets (including the newly added `color-picker`) are accepted

### Requirement: Generator recognizes the `color-picker` widget token

The generator SHALL expose `color-picker` as a member of its `WidgetType` vocabulary (the single source of truth consumed by the templates), so templates can branch on it via the injected `widgetType` token rather than a hard-coded string literal.

#### Scenario: WidgetType exposes COLOR_PICKER

- **WHEN** the generator builds template data
- **THEN** `widgetType.COLOR_PICKER` resolves to the string `'color-picker'` and is available inside every `.eta` template as `it.widgetType.COLOR_PICKER`

### Requirement: Front-module generator emits the color picker component for a color-picker field

When a scalar (`varchar`/`char`) property declares `widget: { type: color-picker }`, the front-module form generator SHALL emit an `<au-color-picker>` element bound to the Signal Form via `[formField]`, instead of the default plain text input.

#### Scenario: A varchar field with the color-picker widget renders the component

- **WHEN** the `hub/app` front module is regenerated and its `color` property declares `widget: { type: color-picker }`
- **THEN** the generated `*-form.component.html` contains an `<au-color-picker>` element wrapped in `<hlm-field>`, with `inputId` set to the field's camelCase name and `[formField]="signalForm.color"`

#### Scenario: The component import is wired into the form component

- **WHEN** the form module emits at least one `color-picker` field
- **THEN** the generated `*-form.component.ts` imports `ColorPickerImports` from `@aurora` and includes it in the component's `imports` array; per HR-BARRELS-001 the import targets the public `@aurora` barrel, not a deep path

#### Scenario: No color-picker field leaves the form untouched

- **WHEN** a regenerated form module declares no `color-picker` field
- **THEN** the generated form neither imports `ColorPickerImports` nor references `<au-color-picker>`, proving the wiring is gated by a per-field predicate and existing modules are unaffected

#### Scenario: A plain varchar without a widget still renders a text input

- **WHEN** a `varchar` property declares no `widget` (or a different widget)
- **THEN** the color-picker branch is not taken and the field renders through its existing partial (the default `<input hlmInput>` for a bare varchar), confirming the change is purely additive
