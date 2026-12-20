# Spec Delta

## MODIFIED Requirements

### Requirement: Boolean property cell dispatch

The `<mod>.columns.ts` template SHALL, for each property whose `type` equals `'boolean'` and is neither an ID property nor a relationship, emit a column entry that renders the value via the shared `BooleanCell` component instead of the default string-coercion cell.

The emitted column SHALL include:

- `accessorKey` and `id` set to the camelCase property name.
- `label: () => translator?.translate('<bcKebab>.<modKebab>.<PropertyPascal>') ?? '<PropertyPascal>'` (same i18n convention as other columns).
- `sortable: true`, `filterable: true`, `exportable: true`.
- `cell: () => auroraRenderComponent(BooleanCell, { inputs: {} })`. The empty `inputs` object is required by the render helper's typing (its `OptionalKeys` helper treats `input<T>(default)` declarations as still requiring an explicit options arg under TypeScript strict mode); the runtime applies the component-level defaults.
- NO `searchable` flag (text search over `"true"`/`"false"` is not useful).

The template SHALL add the imports `auroraRenderComponent` and `BooleanCell` (both from `@aurora`) via `it.gen.importManager()` ONLY when the aggregate contains at least one such property; aggregates without boolean properties regenerate byte-identical to the pre-SPEC-18 baseline.

#### Scenario: Boolean property generates a BooleanCell column

- **WHEN** the codegen processes a property with `type: 'boolean'` (e.g. `isActive` in `iam/tenant.module.yaml`)
- **THEN** `<mod>.columns.ts` includes a column entry with `cell: () => auroraRenderComponent(BooleanCell, { inputs: {} })`
- **AND** the entry has `sortable: true`, `filterable: true`, `exportable: true` and NO `searchable` flag
- **AND** the file imports `auroraRenderComponent` and `BooleanCell` from `@aurora`

#### Scenario: Aggregate without booleans emits no BooleanCell import

- **WHEN** the aggregate has no property with `type: 'boolean'` (or all booleans are filtered out by ID/relationship rules)
- **THEN** `<mod>.columns.ts` does NOT import `BooleanCell` or `auroraRenderComponent`
- **AND** the file is byte-identical to the pre-SPEC-18 baseline for that aggregate

#### Scenario: Boolean property coexists with FK columns

- **WHEN** the aggregate has both a many-to-one relationship and a boolean property (e.g. `iam/tenant` has `parent` FK + `isActive`)
- **THEN** `<mod>.columns.ts` emits both the FK auto-include column (per SPEC-17) and the BooleanCell column
- **AND** the boolean column appears in the position the boolean property declares in the YAML, preserving the developer's declarative order

## ADDED Requirements

### Requirement: Generated frontend modules reach the table engine only through `@aurora`

Every file the frontend module templates emit (columns, list component, actions cell, translations
cell) SHALL import its table rendering helpers and cell context types from `@aurora` and SHALL NOT
import `@tanstack/angular-table`. A generated cell component SHALL read its row through the
facade's render-context helper typed with the facade's cell context alias.

#### Scenario: Generating a module with every table cell kind

- **WHEN** the codegen generates a frontend module whose list has row actions, row selection, a
  translations menu, and boolean, enum and date columns
- **THEN** none of the emitted files contains the string `@tanstack/angular-table`
- **AND** the emitted actions cell and translations cell import the render-context helper and the
  cell context alias from `@aurora`

#### Scenario: Regenerated modules of this repository

- **WHEN** every generated frontend module of this repository is regenerated with the changed
  templates
- **THEN** no file under `frontend/src/app` carrying the `@aurora-catalyst-generated` header
  imports `@tanstack/angular-table`
