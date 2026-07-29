## ADDED Requirements

### Requirement: Uniform 12-column grid for `form-body.eta`

The generator SHALL emit a single uniform grid wrapper class for every form,
group, and tab panel:

```
class="grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-5"
```

The previous tier-based system (`compact` / `medium` / `full` keyed by
`fieldCount` and `isDialog`) is REMOVED. There is exactly one grid
configuration in the entire codegen.

#### Scenario: Form with one field uses 12-column grid

- **WHEN** a module has a single visible aggregate property (e.g. `tag` with
  only `name`)
- **THEN** the rendered `<form>` carries class `grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-5`

#### Scenario: Form with many fields uses the same grid

- **WHEN** a module has 12+ visible aggregate properties
- **THEN** the rendered `<form>` carries the SAME class — no jump from
  `grid-cols-2` to `grid-cols-6` to `grid-cols-12` based on count

#### Scenario: Tabs reuse the same grid per panel

- **WHEN** a module declares `widget.tab` and renders multiple
  `<hlm-tabs-content>` panels
- **THEN** each panel emits its own grid wrapper using the SAME 12-col class

#### Scenario: Dialog mode uses the same grid (no capping)

- **WHEN** a module has `front.detailMode: dialog`
- **THEN** the dialog form-body wrapper uses the same
  `grid-cols-1 md:grid-cols-12` class — the modal CSS `max-width` controls
  rendered width, not the template

### Requirement: `widget.span` YAML override

The schema SHALL accept an optional `span` integer field inside `widget` for
each aggregate property. Allowed range: `1` to `12` inclusive. Out-of-range
values are a schema validation error.

When `widget.span` is declared, the generator SHALL emit the corresponding
`md:col-span-<N>` class on the field's `<hlm-field>` wrapper, overriding the
default span.

#### Scenario: Span override emitted verbatim

- **WHEN** a property declares `widget.span: 8`
- **THEN** the rendered `<hlm-field>` carries class `col-span-12 md:col-span-8`

#### Scenario: Span override prevails over the type default

- **WHEN** a `boolean` property (default span 3) declares `widget.span: 12`
- **THEN** the rendered field uses `md:col-span-12`, NOT the `md:col-span-3`
  the type default would emit

#### Scenario: Schema rejects out-of-range span

- **WHEN** a property declares `widget.span: 13` or `widget.span: 0`
- **THEN** the JSON schema validation rejects the YAML before generation
  starts

#### Scenario: Missing widget.span uses the default

- **WHEN** a property declares `widget` without `span`
- **THEN** the generator computes the default span via `getDefaultSpan(property)`
  and emits the corresponding `md:col-span-<N>` class

### Requirement: Default span table by type

When `widget.span` is NOT declared, the generator SHALL pick a default
according to this table (`maxLength` is consulted ONLY for `varchar`):

| Property shape | Default span |
| -------------- | ------------ |
| `boolean` | 3 |
| `date` / `time` | 3 |
| `enum` with ≤ 5 options | 3 |
| `enum` with > 5 options | 4 |
| `int` / `smallint` / `bigint` / `decimal` / `float` | 4 |
| `id` with relational widget (`select` / `multiple-select`) | 4 |
| `id` with `async-search-select` widget | 6 |
| `password` | 6 |
| `varchar` with `maxLength` ≤ 30 | 4 |
| `varchar` with `maxLength` 31–80 | 6 |
| `varchar` with `maxLength` > 80 or undefined | 12 |
| `text` | 12 |
| relational widget `grid-select-element` / `grid-select-multiple-elements` | 12 |

The previous heuristics — `lengthToProportion(length)` for `char`,
`lengthToProportion(maxLength)` for `varchar`/`int`/`smallint`/`bigint`,
`spans.third` blanket for `boolean`/`date`/`enum` — are REMOVED.

#### Scenario: Boolean default

- **WHEN** a `boolean` property has no `widget.span`
- **THEN** the default span is 3 (rendered as `md:col-span-3`)

#### Scenario: varchar default by maxLength

- **WHEN** a `varchar` has `maxLength: 64` and no `widget.span`
- **THEN** the default span is 6 (range 31–80) → `md:col-span-6`

#### Scenario: varchar without maxLength defaults to full

- **WHEN** a `varchar` declares no `maxLength`
- **THEN** the default span is 12 → `md:col-span-12`

#### Scenario: Number default

- **WHEN** an `int` (or any numeric scalar) has no `widget.span`
- **THEN** the default span is 4 → `md:col-span-4`

#### Scenario: Grid relational widget default

- **WHEN** a property has `widget.type: 'grid-select-element'` and no
  `widget.span`
- **THEN** the default span is 12 → `md:col-span-12`

#### Scenario: maxLength is ignored for non-varchar types

- **WHEN** an `int` has `maxLength: 5` (validation hint) and no `widget.span`
- **THEN** the default span is 4 (from the int row), NOT influenced by
  `maxLength`

### Requirement: Auto-expand of last field in incomplete row

The generator SHALL run a single-pass auto-expand algorithm when emitting
fields for a container (the entire form, a `widget.group`, or a
`<hlm-tabs-content>` panel):

1. Walk the visible+sorted fields in render order.
2. Maintain a row accumulator (resets to 0 when a field would overflow 12).
3. For each field, the resolved span is `widget.span ?? getDefaultSpan(property)`.
4. If a field would overflow the current row (`acc + span > 12`), wrap to a
   fresh row before emitting it.
5. **If the field is the last in the container AND `acc + span < 12`**,
   override its span to `12 - acc` so the field fills the remaining row.
6. Otherwise, emit the resolved span and update `acc = (acc + span) % 12`.

The existing `containerSize === 1` short-circuit is preserved as a special
case of this algorithm: a container with one field always emits span 12.

#### Scenario: Single-field container fills the row

- **WHEN** a form/group/tab has exactly one field with default span 6
- **THEN** that field is emitted with `md:col-span-12` (auto-expanded from 6)

#### Scenario: Two short fields auto-fill the row

- **WHEN** a form has two `varchar(20)` fields (each default span 4)
- **THEN** the first emits `md:col-span-4`; the SECOND auto-expands to
  `md:col-span-8` so the row reaches 12

#### Scenario: Auto-expand respects multi-row layouts

- **WHEN** a form has fields with spans `[6, 6, 4]`
- **THEN** the first row holds the two 6-span fields (acc 12, wrap), and the
  third field (the last) auto-expands from 4 to 12 in its own row

#### Scenario: Auto-expand does NOT touch full-width fields

- **WHEN** a form has fields with spans `[6, 6, 12]`
- **THEN** the third field is already 12 — no expansion happens, output is
  exactly `[6, 6, 12]`

#### Scenario: Auto-expand applies per group independently

- **WHEN** a form has two `widget.group`s, each with one field of span 4
- **THEN** EACH group's single field auto-expands to 12 (each group is its
  own container)

#### Scenario: Auto-expand applies per tab independently

- **WHEN** a tabbed form has tab `personal-data` with one field (span 6) and
  tab `security` with two fields (spans 6+4)
- **THEN** the `personal-data` field expands to 12; in `security` the second
  field auto-expands from 4 to 6 (12 - 6)

### Requirement: Mobile baseline span

The generator SHALL emit a baseline `col-span-12` (without `md:` prefix) for
every field's wrapper, paired with the `md:col-span-<N>` for desktop:

```html
<hlm-field class="col-span-12 md:col-span-6">...</hlm-field>
```

The mobile baseline ensures every field stacks vertically on small screens
(below the `md` breakpoint, 768px), regardless of its desktop span. This is
required by the grid wrapper using `grid-cols-1` at the base breakpoint.

#### Scenario: Mobile baseline is always 12

- **WHEN** a field has any desktop span N (1–12)
- **THEN** the rendered class is `col-span-12 md:col-span-<N>`

#### Scenario: Mobile baseline is not duplicated when N is 12

- **WHEN** a field has desktop span 12
- **THEN** the rendered class is `col-span-12 md:col-span-12` (the redundancy
  is acceptable for codegen simplicity; equivalent to a single `col-span-12`)

### Requirement: Removal of legacy width helpers from `form-body.eta`

The generator SHALL NOT reference any of the legacy width-calculation
constructs in `form-body.eta` after this change. The following constructs
are removed:

- `SPAN_TABLE` constant
- `pickGridMode(count)` function and the `gridMode` derivation
- `lengthToProportion(length)` function
- `gridClasses` map (compact / medium / full strings)
- `formGridClass` and per-tab `tab.gridClass` resolution
- `calculateFieldColSpan(property, gridMode)` function
- The `containerSize === 1 ? 'col-span-full' : calculateFieldColSpan(...)`
  override inside `fieldCtx` (replaced by the auto-expand algorithm)

They are replaced by:

- `getDefaultSpan(property)` — exported from a new generator-side helper.
- `resolveFieldSpan(property)` — wrapper that returns
  `property.widget?.span ?? getDefaultSpan(property)`.
- A single-pass `applyAutoExpand(fields)` helper that returns the final
  per-field span.

#### Scenario: Template no longer references SPAN_TABLE

- **WHEN** the SPEC-14 implementation lands
- **THEN** `form-body.eta` does NOT contain the strings `SPAN_TABLE`,
  `pickGridMode`, `lengthToProportion`, `gridClasses`, or
  `calculateFieldColSpan`

#### Scenario: Generator helper exposes getDefaultSpan and resolveFieldSpan

- **WHEN** a developer imports from the generator domain layer
- **THEN** `getDefaultSpan(property)` and `resolveFieldSpan(property)` are
  available as named exports

### Requirement: Schema — `widget` properties

The schema SHALL support these `widget` object properties (consolidating
existing per-feature additions + the SPEC-14 `span`):

- `type` (existing) — relational widget type discriminator.
- `tab` (existing, SPEC-12) — tab id.
- `group` (existing) — group id within a tab/form.
- `detailSort` (existing, SPEC-12) — ordering within container.
- `isDetailHidden` (existing, SPEC-12) — visibility filter.
- **`span`** (NEW, SPEC-14) — integer 1–12, optional. Per-property override
  of the desktop column span. When undefined, the default is computed via
  `getDefaultSpan(property)`.

#### Scenario: widget.span accepted in YAML

- **WHEN** a YAML declares `widget.span: 8` on a property
- **THEN** the loader accepts the value, stores it on `Property.widget.span`,
  and the codegen emits `md:col-span-8` for that field

#### Scenario: widget.span out of range rejected

- **WHEN** a YAML declares `widget.span: 0` or `widget.span: 13`
- **THEN** the JSON schema validation produces an error before generation

#### Scenario: widget.span coexists with other widget keys

- **WHEN** a property declares `widget.type: 'select'`, `widget.tab: 'main'`,
  AND `widget.span: 4`
- **THEN** all three are honored: select dispatch + tab assignment + span 4
