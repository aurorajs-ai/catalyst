# Spec Delta

## MODIFIED Requirements

### Requirement: Schema — `front.displayField` attribute

Aggregate schemas SHALL accept an optional `front.displayField` attribute (string, default `'name'`). The attribute carries the aggregate's human-readable display label and accepts two shapes:

- **Identifier shape**: a bare JS identifier (matches `/^[a-zA-Z_$][a-zA-Z0-9_$]*$/`) naming a single property of the aggregate. Example: `displayField: 'email'`. The codegen resolves the value to a property reference for accessor-key emission, delete-toast property access, and any other consumer that needs a single-field accessor.
- **Template shape**: an interpolation template containing one or more placeholders. Example: `displayField: '{code} - {name}'`. Two placeholder forms exist:
  - a **flat placeholder** `{<identifier>}`, where `<identifier>` matches `[a-zA-Z_$][a-zA-Z0-9_$]*`, naming a property of the aggregate;
  - a **relation path placeholder** `{<relation>.<identifier>}`, where both segments match the same identifier pattern, naming a property of a to-one relation of the aggregate. Example: `displayField: '{tenant.name} ({tin})'`.

  The codegen substitutes each placeholder with the row's value at that path at emit or render time. Anything else inside the template — including non-identifier braces (`{}`, `{123invalid}`), paths of more than two segments, nested braces, and arbitrary literal text — SHALL be emitted verbatim.

A relation path placeholder IS the declaration that every selector labelled with this display field loads that relation; it is validated at generation time (see "Relation path placeholders are validated before any file is written").

The codegen MUST resolve `front.displayField` whenever a generated component needs to render the aggregate's display label — specifically: list-component delete confirmation toasts, FK column auto-include data accessors (when the FK targets this aggregate), FK column header rendering, and the option labels of relational selectors.

When `front.displayField` is unset, the codegen falls back to `'name'` (identifier shape). Aggregates that have no `name` property AND no `front.displayField` declaration produce code that references a missing property, which TypeScript's `tsc -p tsconfig.app.json` flags at compile time. Flat placeholders are not validated by a separate pass.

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

#### Scenario: Template with only flat placeholders is generated exactly as before

- **WHEN** the codegen processes an aggregate whose `front.displayField` template contains only flat placeholders
- **THEN** every generated file that consumes the display field is byte-identical to the output before relation path placeholders existed

#### Scenario: Template with non-identifier braces emits literal text

- **WHEN** an aggregate declares `front.displayField` containing `{}` or `{123invalid}` or `{a.b.c}`
- **THEN** those segments are emitted as literal text, NOT interpolated

#### Scenario: Relation path placeholder is recognised as a placeholder

- **WHEN** an aggregate declares `front.displayField: '{tenant.name} ({tin})'`
- **THEN** the codegen treats `{tenant.name}` as a relation path placeholder and `{tin}` as a flat placeholder
- **AND** the literal text ` (` and `)` is preserved verbatim

#### Scenario: Detection between identifier shape and template shape is automatic

- **WHEN** `front.displayField` value matches `/^[a-zA-Z_$][a-zA-Z0-9_$]*$/` (no `{` characters)
- **THEN** the codegen treats it as identifier shape — no interpolation
- **AND WHEN** `front.displayField` value contains at least one flat or relation path placeholder
- **THEN** the codegen treats it as template shape — performs placeholder substitution
- **AND WHEN** `front.displayField` value contains `{` or `}` characters but no valid placeholder
- **THEN** the codegen treats it as template shape; the entire value emits verbatim (graceful degradation, same as a template with only literal text)

## ADDED Requirements

### Requirement: Relation path placeholders are validated before any file is written

`catalyst generate` SHALL fail at the schema load step, before writing any file, naming the module, the template and the offending placeholder, when a relation path placeholder's first segment is not a to-one relation of the aggregate (many-to-one with `field`, or one-to-one), or when the template holds a relation path placeholder but no flat placeholder.

#### Scenario: Unknown relation fails generation

- **WHEN** an aggregate declares `front.displayField: '{vendor.name} ({tin})'` and has no relation named `vendor`
- **THEN** generation fails before any file is written, naming the module, the template and `vendor`

#### Scenario: To-many relation fails generation

- **WHEN** an aggregate declares `front.displayField: '{contacts.email} ({tin})'` and `contacts` is a one-to-many relation
- **THEN** generation fails before any file is written, stating that a label path must cross a to-one relation

#### Scenario: Template without a flat placeholder fails generation

- **WHEN** an aggregate declares `front.displayField: '{product.name}'`
- **THEN** generation fails before any file is written, stating that a template with a relation path needs at least one flat placeholder

#### Scenario: Valid relation path loads without error

- **WHEN** an aggregate with a many-to-one `productId` (`relationship.field: product`) declares `front.displayField: '{code} — {product.name}'`
- **THEN** the schema loads and generation proceeds

### Requirement: A relation path on a tenant-scoped aggregate requires a traversable relation

When an aggregate declares `hasTenant: true`, `catalyst generate` SHALL fail before writing any file if a relation path placeholder of its `front.displayField` crosses a relation that does not declare `relationship.traversableInTenantScope: true`. The generator SHALL NOT add the flag nor drop the placeholder: the YAML declares it or generation fails visibly.

#### Scenario: Non-traversable relation on a tenant-scoped target fails generation

- **WHEN** an aggregate with `hasTenant: true` declares `front.displayField: '{code} — {product.name}'` and its `product` relation does not declare `traversableInTenantScope: true`
- **THEN** generation fails before any file is written, naming the relation and the missing `traversableInTenantScope: true`

#### Scenario: Traversable relation on a tenant-scoped target is accepted

- **WHEN** the same aggregate's `product` relation declares `traversableInTenantScope: true`
- **THEN** the schema loads and generation proceeds

#### Scenario: Aggregate without tenant scope needs no flag

- **WHEN** an aggregate with `hasTenant: false` declares `front.displayField: '{tenant.name} ({tin})'` and its `tenant` relation declares no `traversableInTenantScope`
- **THEN** the schema loads and generation proceeds

### Requirement: Option loaders load the relations the target's display field declares

For every relational property whose target's `front.displayField` holds relation path placeholders, every generated option query SHALL send a DSL `relations` node with one `<relation>: true` entry per distinct relation of those paths. This covers the resolver seed of sync and async widgets. A target without relation paths SHALL get the option query it gets today.

#### Scenario: Sync widget seed loads the relation

- **WHEN** a module has a `search-select` property targeting an aggregate whose `front.displayField` is `'{tenant.name} ({tin})'`
- **THEN** the generated resolver's option query for that property sends `relations: { tenant: true }` together with its `order`

#### Scenario: Async widget first page loads the relation

- **WHEN** a module has an `async-search-select` property targeting the same aggregate
- **THEN** the generated resolver's first-page option query sends `relations: { tenant: true }` together with `offset`, `limit` and `order`

#### Scenario: Two placeholders over one relation produce one entry

- **WHEN** the target's `front.displayField` is `'{product.code} {product.name} ({code})'`
- **THEN** the generated option query sends `relations: { product: true }` once

#### Scenario: Target without relation paths is unchanged

- **WHEN** the target's `front.displayField` is `'{code} - {name}'`
- **THEN** the generated option query is byte-identical to the pre-change output and sends no `relations`

### Requirement: Async widgets load the declared relations on every search and load-more page

For an `async-search-select` or `async-multiple-search-select` property whose target's display field holds relation path placeholders, the generated detail component SHALL pass the derived `relations` node to the async search list, so every search and load-more request loads the relations. Without relation paths it SHALL pass none.

#### Scenario: Async search list receives the relations

- **WHEN** the codegen emits the detail component for a module with an `async-search-select` property targeting an aggregate whose display field is `'{tenant.name} ({tin})'`
- **THEN** the async search list of that property is created with `relations: { tenant: true }`

#### Scenario: Async search list without relation paths is unchanged

- **WHEN** the target's display field holds only flat placeholders
- **THEN** the async search list is created exactly as before, with no `relations`

### Requirement: The record's linked values are reloaded from the target with the relations their label needs

When a property's target label holds relation paths and its widget labels a selected value from the record (`async-search-select`, or a many-to-many `multiple-search-select` / `async-multiple-search-select`), each generated record read that seeds a form SHALL reload those linked values from the TARGET by id with the derived `relations`, through that property's option loader. The reload SHALL change labels only, never linked ids. The detail constraint SHALL nest no `relations`.

#### Scenario: Async many-to-one linked value is reloaded by id

- **WHEN** the codegen emits the resolvers of a module whose `async-search-select` property `targetId` (relation `target`) targets an aggregate with display field `'{tenant.name} ({code})'`, and the record links target `t1`
- **THEN** the record read by the detail resolver triggers a target query with `where: { id: { in: ['t1'] } }`, `relations: { tenant: true }` and `limit: 1`
- **AND** the record's `target` is replaced by the returned row, so its label reads `Acme SL (B123)`

#### Scenario: Many-to-many linked values are reloaded by id

- **WHEN** a many-to-many property `partners` with widget `multiple-search-select` or `async-multiple-search-select` targets the same aggregate and the record links `t1` and `t2`
- **THEN** one target query is sent with `where: { id: { in: ['t1', 't2'] } }` and `relations: { tenant: true }`
- **AND** the `[selected]` labels of `partners` read `Acme SL (B123)` and `Beta SA (C456)`

#### Scenario: Sync widget reloads through queryGet

- **WHEN** the many-to-many `partners` uses the sync `multiple-search-select`, and its target excludes `paginate` but keeps `get`
- **THEN** the reload uses `<TARGET>_LIST_CONFIG.queryGet` and `getKey`, references no `queryPagination`, and the labels still read `Acme SL (B123)`
- **AND WHEN** the widget is async
- **THEN** the reload uses `queryPaginate` with `limit` equal to the number of ids

#### Scenario: Reload never changes which ids are linked

- **WHEN** the record links `t1`, `null` and `t2` in `partners`, links `t2` as `target`, and the target query returns only `t1`
- **THEN** `partners` is `[<reloaded t1>, null, <original t2>]` and `target` keeps its original value

#### Scenario: Dialog-mode edit reloads only the many-to-many values

- **WHEN** a module with `front.detailMode: dialog` has a qualifying many-to-many and a qualifying async to-one, and the user opens a record for edit from the list
- **THEN** the fetched record is reloaded for the many-to-many only (`keys: ['partners']`) before it seeds the dialog form
- **AND WHEN** the only qualifying property is the async to-one
- **THEN** the dialog edit sends no reload and is generated as before

#### Scenario: Empty link sends no query

- **WHEN** the record links no value for such a property
- **THEN** no target query is sent for it, and the link stays empty

#### Scenario: Widgets labelled from their option list are not reloaded

- **WHEN** the property's widget is `select`, `search-select`, or `multiple-select`, or its target's display field holds only flat placeholders
- **THEN** no reload is emitted for it

#### Scenario: Tenant-scoped consumer reads its record without a nested relation node

- **WHEN** the consumer module declares `hasTenant: true` and has such a property
- **THEN** the detail resolver's `constraint.relations` holds no nested `relations` key, and the label relation travels only in the one-hop query to the target

#### Scenario: Module without such a property is unchanged

- **WHEN** no relational property of the module qualifies
- **THEN** the resolvers file and the list component are byte-identical to the pre-change output

### Requirement: Select and multiple-select render relation paths null-safely

The `select` and `multiple-select` partials SHALL render a relation path placeholder as a typed Angular interpolation that reads the relation with optional chaining (`{{ option.tenant?.name }}`), so a missing relation renders an empty segment and a field missing on the relation's aggregate fails strict template type-checking.

#### Scenario: Relation path becomes an optional-chained interpolation

- **WHEN** the target's display field is `'{tenant.name} ({tin})'` and the property's widget is `select`
- **THEN** the option template is `{{ option.tenant?.name }} ({{ option.tin }})`

#### Scenario: Trigger label uses the same template

- **WHEN** the same property renders its selected value
- **THEN** the trigger label is resolved from the same template `'{tenant.name} ({tin})'` and shows the same text as the option

### Requirement: Display-field expansion resolves relation paths at runtime

The runtime display-field expansion shared by `ToOptionsPipe`, `itemLabelOf` and the relation filter source SHALL resolve a relation path placeholder to the nested value of the item, render an empty string when any segment is `null` or `undefined`, and keep flat placeholder behavior unchanged.

#### Scenario: Relation path resolves the nested value

- **WHEN** the template `'{tenant.name} ({tin})'` is expanded against `{ id: 'a', tin: 'B123', tenant: { name: 'Acme SL' } }`
- **THEN** the label is `Acme SL (B123)`

#### Scenario: Null relation renders an empty segment

- **WHEN** the same template is expanded against `{ id: 'a', tin: 'B123', tenant: null }`
- **THEN** the label is ` (B123)`

#### Scenario: Flat placeholders are unchanged

- **WHEN** the template `'{code} - {name}'` is expanded against `{ code: 'AB', name: 'Foo' }`
- **THEN** the label is `AB - Foo`

### Requirement: Relation filter sources load the declared relations

For each relation filter column whose target display field holds relation path placeholders, the generated list component SHALL create its data source with the derived `relations` node, and the source SHALL send it on every search, load-more and by-id lookup, so chips and options show the full label.

#### Scenario: Filter data source receives the relations

- **WHEN** the codegen emits the list component of a module with a many-to-one relation filter targeting an aggregate whose display field is `'{tenant.name} ({tin})'`
- **THEN** that relation's data source is created with `relations: { tenant: true }`

#### Scenario: By-id lookup restores the full label

- **WHEN** a filter restored from the URL looks up its ids through that data source
- **THEN** the lookup query sends `relations: { tenant: true }` and the chip label reads `Acme SL (B123)`

### Requirement: Single-field display-field consumers use the first flat placeholder

Every generated consumer that needs ONE field of the display field — the FK list column accessor and its id, the delete confirmation toast, the free-text search column, and the embedded-i18n and text-shape detection — SHALL use the first FLAT placeholder of the template and SHALL ignore relation path placeholders.

#### Scenario: FK column reads the first flat field

- **WHEN** a module has a many-to-one `businessPartnerId` whose target display field is `'{tenant.name} ({tin})'`
- **THEN** the emitted FK column has id `businessPartner.tin` and its accessor reads the target's `tin`, exactly as it would for `displayField: tin`

#### Scenario: Delete toast reads the first flat field

- **WHEN** the list component of an aggregate with display field `'{tenant.name} ({tin})'` emits its delete confirmation
- **THEN** the toast label reads the row's `tin`, not `tenant.name`
