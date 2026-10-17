## ADDED Requirements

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
