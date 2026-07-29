## ADDED Requirements

### Requirement: Column width emission via rigid/elastic heuristic by YAML type

The `<mod>.columns.ts` template SHALL emit a `size` (rigid columns) or `size + minSize` (elastic columns) pair for every column it generates — every scalar property column AND every FK relation column. The values are derived from the YAML property `type` via a closed heuristic table maintained in `src/generator/domain/column-width.ts` and exposed to templates as `it.filters.getColumnSizingForProperty(property, options?)`.

The heuristic table (keys reference Aurora's `PropertyType` union from `src/generator/domain/model.ts`):

| Aurora `property.type` | Classification | `size` | `minSize` |
|---|---|---|---|
| `boolean` | rigid | 100 | — |
| `date`, `timestamp` | rigid | 140 | — |
| `enum` | rigid | 120 | — |
| `int`, `bigint`, `smallint`, `decimal`, `float` | rigid | 100 | — |
| `id` | rigid | 280 | — |
| `varchar`, `char` with `(maxLength ?? length) > 100` | elastic | 300 | 160 |
| `varchar`, `char` with `(maxLength ?? length) ≤ 100` or absent | elastic | 200 | 120 |
| `text` | elastic | 300 | 160 |
| `password` | elastic | 200 | 120 |
| FK relation label (regardless of underlying type) | elastic | 220 | 140 |
| Any other / unmatched | elastic | 200 | 120 |

The string-length precedence is `property.maxLength ?? property.length` — the same precedence already used by `src/generator/domain/property-width.ts::getDefaultSpan` for `varchar` form span detection. Email and URI variants are NOT specialized at this iteration because Aurora's YAML schema does not carry a `format` discriminator; if `front.formatHint` (or equivalent) is added later, the helper can be extended without breaking existing call sites.

The helper signature:

```ts
export interface ColumnSizing {
  size: number;
  minSize?: number;
}

export function getColumnSizingForProperty(
  property: AuroraProperty,
  options?: { isFkLabel?: boolean },
): ColumnSizing;
```

When `options.isFkLabel === true`, the FK-label row of the table applies regardless of `property.type`. When `false` or absent, the dispatch is by `property.type` (and `property.maxLength ?? property.length` for `varchar`/`char` strings).

The template SHALL spread the helper return value into the column entry:

```eta
<%_ const sizing = it.filters.getColumnSizingForProperty(property, { isFkLabel: false }); _%>
{
  accessorKey: '...',
  id: '...',
  size: <%= sizing.size %>,
<% if (sizing.minSize !== undefined) { -%>
  minSize: <%= sizing.minSize %>,
<% } -%>
  ...
}
```

Rationale: `<au-data-table>` distinguishes rigid (`isRigidColumn`) from elastic (`isElasticColumn`) columns by `minSize > TANSTACK_DEFAULT_MIN_SIZE` (= 20). Rigid columns lock to `size`; elastic columns absorb remaining space down to `minSize`. Without explicit values, TanStack injects `size: 150, minSize: 20`, which collapses every column into the elastic-no-minimum bucket and causes width jitter between pages.

#### Scenario: scalar boolean property emits rigid sizing

- **WHEN** the YAML declares a property with `type: 'boolean'` (and not an ID, not a relationship)
- **THEN** the emitted column entry contains `size: 100` and NO `minSize` key
- **AND** the column registers as rigid in `isRigidColumn` (no `minSize` greater than `TANSTACK_DEFAULT_MIN_SIZE`)

#### Scenario: scalar varchar property with explicit length emits elastic short-form sizing

- **WHEN** the YAML declares a property with `type: 'varchar'` and `maxLength: 80` (or `length: 80`)
- **THEN** the emitted column entry contains `size: 200` and `minSize: 120`
- **AND** the column registers as elastic in `isElasticColumn`

#### Scenario: scalar varchar property with long length emits elastic long-form sizing

- **WHEN** the YAML declares a property with `type: 'varchar'` and `maxLength: 500` (or `length: 500`)
- **THEN** the emitted column entry contains `size: 300` and `minSize: 160`

#### Scenario: text property emits elastic long-form sizing

- **WHEN** the YAML declares a property with `type: 'text'`
- **THEN** the emitted column entry contains `size: 300` and `minSize: 160`
- **AND** length attributes are NOT inspected (text is unconditionally long-form)

#### Scenario: id property emits rigid uuid-style sizing

- **WHEN** a property with `type: 'id'` reaches the column emission path (defensive — the existing template filter usually excludes ID properties)
- **THEN** the emitted column entry contains `size: 280` and NO `minSize` key

#### Scenario: numeric property emits rigid numeric sizing

- **WHEN** the YAML declares a property with `type: 'int'` (or `'bigint'`, `'smallint'`, `'decimal'`, `'float'`)
- **THEN** the emitted column entry contains `size: 100` and NO `minSize` key

#### Scenario: FK column emits elastic FK-label sizing regardless of underlying type

- **WHEN** the codegen emits an FK auto-include column for a many-to-one relationship (per the existing FK auto-include requirement)
- **AND** the helper is called with `{ isFkLabel: true }`
- **THEN** the emitted column entry contains `size: 220` and `minSize: 140`
- **AND** the underlying property type (`id`) does NOT influence the sizing

#### Scenario: scalar varchar property without length defaults to short-form

- **WHEN** the YAML declares a property with `type: 'varchar'` and no `length` or `maxLength` attribute
- **THEN** the emitted column entry contains `size: 200` and `minSize: 120`

#### Scenario: unmatched property type defaults to elastic short-form

- **WHEN** the YAML declares a property with a `type` not enumerated in the heuristic table (e.g. `'json'`, `'jsonb'`, `'array'`)
- **THEN** the helper returns `{ size: 200, minSize: 120 }` rather than throwing
- **AND** the column registers as elastic in `isElasticColumn`

### Requirement: Sticky pinning emission for `actions` and `select` runtime columns

The `<mod>-list.component.ts` template SHALL emit `sticky: 'left'` on the runtime-composed `actions` (size 50) and `select` (size 40) column entries inside the `columns` array literal that is passed to `usePaginatedDataTable`. The flag is unconditional — there is no schema attribute that disables it.

This is the property the consumer-side `<au-data-table>` reads to anchor the column to the left edge under horizontal scroll, with cumulative offsets computed from preceding sticky columns on the same edge.

#### Scenario: actions column is emitted sticky-left

- **WHEN** the codegen emits `<mod>-list.component.ts` for any aggregate
- **THEN** the `actions` column entry inside `protected readonly columns` contains `sticky: 'left'`
- **AND** the entry retains `size: 50`, `enableHiding: false`, `enableSorting: false`

#### Scenario: select column is emitted sticky-left

- **WHEN** the codegen emits `<mod>-list.component.ts` for any aggregate
- **THEN** the `select` column entry inside `protected readonly columns` contains `sticky: 'left'`
- **AND** the entry retains `size: 40`, `enableHiding: false`, `enableSorting: false`

#### Scenario: data columns spread from baseColumns do NOT receive sticky

- **WHEN** the codegen emits `<mod>-list.component.ts` for any aggregate
- **THEN** the `...this.baseColumns` spread is unchanged (no per-column sticky transformation)
- **AND** any `sticky` flag on a data column would have to come from `<mod>.columns.ts`, which this requirement does NOT introduce

### Requirement: Nullish fallback in scalar non-boolean cell renderer

The `<mod>.columns.ts` template SHALL emit `cell: (info) => \`${info.getValue<string>() ?? ''}\`` for every column whose property is a scalar non-boolean non-ID — i.e. every column that uses the default string-coercion cell. This matches the FK requirement at the existing FK auto-include requirement (`?? ''` on FK relation cells) and closes the bug where `null` field values render as the literal string `"null"`.

`BooleanCell` columns are unaffected because they render via `flexRenderComponent(BooleanCell, { inputs: {} })`, not via the string-coercion cell.

#### Scenario: scalar string column with null value renders empty

- **WHEN** a generated `<mod>.columns.ts` emits a scalar string column
- **THEN** the cell function expression is exactly `(info) => \`${info.getValue<string>() ?? ''}\``
- **AND** at runtime, a row with `null` for that field renders an empty cell, not the text `"null"`

#### Scenario: scalar number column with null value renders empty

- **WHEN** a generated `<mod>.columns.ts` emits a scalar number column
- **THEN** the cell function expression includes the `?? ''` nullish fallback
- **AND** at runtime, a row with `null` for that field renders an empty cell

#### Scenario: BooleanCell column is unaffected

- **WHEN** a generated `<mod>.columns.ts` emits a boolean column via `BooleanCell`
- **THEN** the cell function expression is `() => flexRenderComponent(BooleanCell, { inputs: {} })`
- **AND** the `?? ''` fallback does NOT appear on this column entry
