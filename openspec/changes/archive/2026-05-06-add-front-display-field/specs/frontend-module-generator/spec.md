## ADDED Requirements

### Requirement: Schema — `front.displayField` attribute

Aggregate schemas SHALL accept an optional `front.displayField` attribute (string, default `'name'`). The attribute names a single property of the aggregate that holds its human-readable label. The codegen MUST resolve `displayField` to a property reference whenever a generated component needs to render the aggregate's display label — specifically: list-component delete confirmation toasts, FK column auto-include data accessors (when the FK targets this aggregate), and FK column header rendering (when no `templateDisplayField` is declared).

When `front.displayField` is unset, the codegen falls back to `'name'`. Aggregates that have no `name` property AND no `front.displayField` declaration produce code that references a missing property, which TypeScript's `tsc -p tsconfig.app.json` flags at compile time. The codegen does NOT perform a separate validation pass.

#### Scenario: Aggregate with explicit displayField references the named property

- **WHEN** the codegen processes an aggregate with `front.displayField: 'email'`
- **THEN** the emitted `<mod>-list.component.ts` delete confirmation reads `<modCamel>ToDelete()?.email` (NOT `?.name`)
- **AND** any FK column targeting this aggregate accesses `target.email` for its data
- **AND** the FK column header uses the `email`-based label (when no template is declared)

#### Scenario: Aggregate without explicit displayField defaults to 'name'

- **WHEN** the codegen processes an aggregate that has a `name` property and no `front.displayField` declaration
- **THEN** the emitted code references `<row>?.name`, `target.name`, etc., byte-equivalent to the pre-change output
- **AND** the regen produces zero diff for that aggregate

### Requirement: Schema — `front.templateDisplayField` attribute

Aggregate schemas SHALL accept an optional `front.templateDisplayField` attribute (string, default falls back to `front.displayField`). The attribute is an interpolation template using `{fieldName}` placeholders that codegen substitutes with `<row>.<fieldName>` at emit time.

The template grammar: `{<identifier>}` where `<identifier>` matches `[a-zA-Z_$][a-zA-Z0-9_$]*` (valid JS identifier). Anything else inside the template is literal text and SHALL be emitted verbatim. Nested braces, unescaped braces in literal text, and non-identifier names inside braces SHALL be left as literal text.

When `front.templateDisplayField` is unset, the codegen renders display labels via `displayField` directly — no template interpolation, just the named property's value.

#### Scenario: Aggregate with templateDisplayField composes a multi-field label

- **WHEN** the codegen processes an aggregate with `front.templateDisplayField: '{code} - {name}'`
- **THEN** generated code that renders the aggregate's display label produces `${row.code} - ${row.name}` (template-string syntax)
- **AND** literal hyphens / spaces in the template are preserved verbatim

#### Scenario: Template with non-identifier braces emits literal text

- **WHEN** the template contains `{not.a.field}` or `{}` or `{123invalid}`
- **THEN** those segments are emitted as literal text, NOT interpolated

#### Scenario: Aggregate without templateDisplayField uses displayField directly

- **WHEN** the codegen processes an aggregate with `front.displayField: 'email'` and no `front.templateDisplayField`
- **THEN** generated code that renders the aggregate's display label outputs the value of `email` directly, with no template interpolation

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

The `<mod>.columns.ts` template, when emitting an FK column for a many-to-one relationship, SHALL resolve the target aggregate's `front.displayField` (default `'name'`) and use it for the data accessor (`accessorKey: '<rel>.<displayField>'`). The cross-schema lookup loads the target schema via `it.crossSchema.getTargetDisplayField(modulePath)`.

The pre-change behavior hardcoded `'name'`; this requirement makes the field reference dynamic per target aggregate. Aggregates whose target has `name` and declares no explicit `displayField` produce byte-equivalent output to pre-change.

#### Scenario: FK column to aggregate with email displayField

- **WHEN** an aggregate has a many-to-one FK to a target whose schema declares `front.displayField: 'email'`
- **THEN** the emitted column entry's `accessorKey` is `'<rel>.email'` (NOT `'<rel>.name'`)
- **AND** the column id is `'<rel>.email'`

#### Scenario: FK column to aggregate with default name is unchanged

- **WHEN** an aggregate has a many-to-one FK to a target whose schema has a `name` property and no explicit `front.displayField`
- **THEN** the emitted column entry's `accessorKey` is `'<rel>.name'` (byte-equivalent to pre-change)
