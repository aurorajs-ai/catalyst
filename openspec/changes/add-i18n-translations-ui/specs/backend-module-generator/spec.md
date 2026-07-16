# backend-module-generator

## ADDED Requirements

### Requirement: Batch create splits base and companion rows under table strategy

For an aggregate with `i18nStrategy: 'table'` and at least one `isI18n: true` property, the batch/plural create service (`-create-__module_names__.service.ts.eta`) SHALL split each payload item into base-row fields and companion-only (`isI18n`) fields, resolve the operation language once from the `Content-Language` header, and per item: create or update the base row seeding/unioning `translatedLocales` with the resolved locale, then create the companion row for that (parent, language) pair. For aggregates without `i18nStrategy: 'table'` (embedded or plain), the batch create service SHALL keep inserting the raw payload array unchanged.

#### Scenario: batch create under table strategy splits and unions translatedLocales

- **WHEN** a batch create request targets an `i18nStrategy: 'table'` aggregate with `isI18n` fields
- **THEN** the generated batch create service resolves `lang` from `Content-Language`, and for each payload item creates/updates the base row with `translatedLocales` and creates the companion row via the injected `<Bc>Drizzle<Mod>I18nRepository`

#### Scenario: embedded and plain aggregates keep the flat batch insert

- **WHEN** a batch create request targets an `embedded` or non-i18n aggregate
- **THEN** the generated batch create service performs the unchanged flat `this.repository.insert(payload, ...)` call, with no companion repository injected

### Requirement: Companion where-clauses use the Query DSL WhereLeaf shape

Every `where` clause the generated create and delete-by-id services build against the `<agg>_i18n` companion table (under `i18nStrategy: 'table'`) SHALL express each field as a Query DSL `WhereLeaf` operator object (e.g. `{ eq: value }`, `{ in: [values] }`), never as a raw scalar value.

#### Scenario: create service's companion finder uses { eq: ... }

- **WHEN** the singular or batch create service (table strategy) builds the `finderQueryStatement` for the companion row it just created
- **THEN** each field of `where` is a `WhereLeaf` object (`{ eq: <value> }`), not a bare scalar

#### Scenario: delete-by-id service's companion queries use { eq: ... }

- **WHEN** the delete-by-id service (table strategy) deletes the companion row(s) — either the cascade branch (base language) or the single-locale branch
- **THEN** every field of the `where` clause is a `WhereLeaf` object (`{ eq: <value> }`), not a bare scalar

### Requirement: Base-table index excludes isI18n columns under table strategy

For an aggregate with `i18nStrategy: 'table'`, the base Drizzle schema template's table-level index list SHALL exclude any property with `isI18n: true`, since those columns exist only on the `<agg>_i18n` companion table. A non-i18n indexed property SHALL still produce a base-table index.

#### Scenario: an isI18n indexed property is not indexed on the base table

- **WHEN** an aggregate declares `isI18n: true` on a property that also declares `index: 'index'` or `index: 'unique'` (e.g. `name`/`slug` on `country`)
- **THEN** the base table's index block does not reference that column

#### Scenario: a non-i18n indexed property is still indexed on the base table

- **WHEN** an aggregate declares `index: 'index'` or `index: 'unique'` on a property without `isI18n`
- **THEN** the base table's index block references that column, unchanged
