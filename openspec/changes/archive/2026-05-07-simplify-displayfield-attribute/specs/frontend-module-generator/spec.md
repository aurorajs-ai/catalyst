## MODIFIED Requirements

### Requirement: Schema — `front.displayField` attribute

Aggregate schemas SHALL accept an optional `front.displayField` attribute (string, default `'name'`). The attribute carries the aggregate's human-readable display label and accepts two shapes:

- **Identifier shape**: a bare JS identifier (matches `/^[a-zA-Z_$][a-zA-Z0-9_$]*$/`) naming a single property of the aggregate. Example: `displayField: 'email'`. The codegen resolves the value to a property reference for accessor-key emission, delete-toast property access, and any other consumer that needs a single-field accessor.
- **Template shape**: an interpolation template containing one or more `{<identifier>}` placeholders. Example: `displayField: '{code} - {name}'`. The codegen substitutes each placeholder with `<row>.<identifier>` at emit time. The template grammar is: `{<identifier>}` where `<identifier>` matches `[a-zA-Z_$][a-zA-Z0-9_$]*` (valid JS identifier). Anything else inside the template — including non-identifier braces (`{}`, `{not.a.field}`, `{123invalid}`), nested braces, and arbitrary literal text — SHALL be emitted verbatim.

The codegen MUST resolve `front.displayField` whenever a generated component needs to render the aggregate's display label — specifically: list-component delete confirmation toasts, FK column auto-include data accessors (when the FK targets this aggregate), and FK column header rendering.

When `front.displayField` is unset, the codegen falls back to `'name'` (identifier shape). Aggregates that have no `name` property AND no `front.displayField` declaration produce code that references a missing property, which TypeScript's `tsc -p tsconfig.app.json` flags at compile time. The codegen does NOT perform a separate validation pass.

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

#### Scenario: Template with non-identifier braces emits literal text

- **WHEN** an aggregate declares `front.displayField` containing `{not.a.field}` or `{}` or `{123invalid}`
- **THEN** those segments are emitted as literal text, NOT interpolated

#### Scenario: Detection between identifier shape and template shape is automatic

- **WHEN** `front.displayField` value matches `/^[a-zA-Z_$][a-zA-Z0-9_$]*$/` (no `{` characters)
- **THEN** the codegen treats it as identifier shape — no interpolation
- **AND WHEN** `front.displayField` value contains at least one `{<identifier>}` placeholder
- **THEN** the codegen treats it as template shape — performs placeholder substitution
- **AND WHEN** `front.displayField` value contains `{` or `}` characters but no valid `{<identifier>}` placeholder
- **THEN** the codegen treats it as template shape; the entire value emits verbatim (graceful degradation, same as a template with only literal text)

### Requirement: FK column auto-include uses target's `displayField` for data accessor

The `<mod>.columns.ts` template, when emitting an FK column for a many-to-one relationship, SHALL resolve the target aggregate's `front.displayField` (default `'name'`) and use it for the data accessor (`accessorKey: '<rel>.<resolvedField>'`). The cross-schema lookup loads the target schema via `it.crossSchema.getTargetDisplayField(modulePath)`.

Resolution rules for the target's `displayField`:

- **Identifier shape**: `getTargetDisplayField` returns the bare identifier. The accessor-key emits `'<rel>.<identifier>'` (e.g. `'rel.email'`).
- **Template shape**: `getTargetDisplayField` returns the **first identifier** found in the template (left-to-right scan with the placeholder regex). The accessor-key emits `'<rel>.<firstIdentifier>'` (e.g. `'{code} - {name}'` → `'rel.code'`). FK columns with template-shape targets emit a code comment flagging the heuristic so a downstream maintainer can spot it.
- **Default (unset)**: returns `'name'`.

Aggregates whose target has `name` and declares no explicit `displayField` produce byte-equivalent output to pre-change.

#### Scenario: FK column to aggregate with identifier-shape email displayField

- **WHEN** an aggregate has a many-to-one FK to a target whose schema declares `front.displayField: 'email'`
- **THEN** the emitted column entry's `accessorKey` is `'<rel>.email'` (NOT `'<rel>.name'`)
- **AND** the column id is `'<rel>.email'`

#### Scenario: FK column to aggregate with template-shape displayField uses first identifier

- **WHEN** an aggregate has a many-to-one FK to a target whose schema declares `front.displayField: '{code} - {name}'`
- **THEN** the emitted column entry's `accessorKey` is `'<rel>.code'` (the first identifier in the template)
- **AND** a code comment flags that the accessor was resolved via the first-identifier rule

#### Scenario: FK column to aggregate with default name is unchanged

- **WHEN** an aggregate has a many-to-one FK to a target whose schema has a `name` property and no explicit `front.displayField`
- **THEN** the emitted column entry's `accessorKey` is `'<rel>.name'` (byte-equivalent to pre-change)

## REMOVED Requirements

### Requirement: Schema — `front.templateDisplayField` attribute

**Reason**: Collapsed into `front.displayField` to remove a redundant schema attribute. The template shape (`'{code} - {name}'`) is now expressed by giving `displayField` a value containing `{<identifier>}` placeholders, with detection performed automatically by the codegen. The original `templateDisplayField` was registered in the schema and tested but never invoked by any `.eta` template — it was dead production code preserved by tests alone (see `openspec/changes/archive/2026-05-07-pivot-and-displayfield-emission-strategy/archive-memo.md:48`).

**Migration**: For any YAML that declared `front.templateDisplayField: '{X} - {Y}'`, move the value into `front.displayField: '{X} - {Y}'` and remove the original `templateDisplayField` line. If the YAML also declared a separate identifier-shape `displayField`, drop that line in favor of the template (the codegen no longer needs both). The `aurora-catalyst` monorepo has zero usages of `templateDisplayField` today, so no schema files require migration in practice.
