## ADDED Requirements

### Requirement: An i18n-table aggregate declares its companion relation

For an aggregate with `i18nStrategy: table` and at least one `isI18n: true` property, the generator
SHALL emit, in the aggregate's `FieldSchema`, a relation entry named after the companion relation
label (`<module>I18n`, the same label the Drizzle relations entry and the read handlers use), with
`cardinality: 'many'` and a target thunk that returns the companion's own `FieldSchema`. The
generator SHALL emit that target in the SAME file as `<AggregateName>I18nFieldSchema`, with one
scalar entry per companion column (`id`, `rowId`, the parent foreign key, `langId`, each translated
property with its declared YAML type and constraints, and the auditing timestamps). The companion's
relation back to its parent SHALL NOT be declared, and neither SHALL any other relation without a
consumer. An aggregate without `i18nStrategy: table`, or without `isI18n` properties, SHALL keep its
`FieldSchema` byte for byte.

#### Scenario: A table-i18n aggregate emits the companion relation and target

- **WHEN** the generator renders the `FieldSchema` of `common/country` (`i18nStrategy: table`, translated `name`, `slug` and administrative-area labels)
- **THEN** `CommonCountryFieldSchema` SHALL contain `{ name: 'countryI18n', type: 'relation', cardinality: 'many', target: () => CommonCountryI18nFieldSchema }`
- **AND** the same file SHALL export `CommonCountryI18nFieldSchema` with scalar entries for `id`, `rowId`, `countryId`, `langId`, every translated property and `createdAt` / `updatedAt` / `deletedAt`

#### Scenario: The companion target declares no back-relation

- **WHEN** `CommonCountryI18nFieldSchema` is inspected
- **THEN** it SHALL contain no relation entry

#### Scenario: A translated property keeps its declared type in the companion target

- **WHEN** a translated property is declared `{ name: 'name', type: 'varchar', maxLength: 128, nullable: false }`
- **THEN** its entry in the companion target SHALL be `{ name: 'name', type: 'varchar', nullable: false, maxLength: 128, rules: { minLength: 1 } }`

#### Scenario: Non-table aggregates are unchanged

- **WHEN** the generator renders the `FieldSchema` of an aggregate with `i18nStrategy: embedded`, or with no `isI18n` property
- **THEN** the output SHALL contain no `<module>I18n` entry and no `<AggregateName>I18nFieldSchema` export

### Requirement: Custom-field value targets declare no back-relation

For an aggregate with `hasCustomFields: true`, the generated `<AggregateName>CustomFieldValueFieldSchema`
SHALL keep declaring only the value table's columns. The value table's relation back to its parent
SHALL NOT be declared, so the repository rejects any query that traverses it.

#### Scenario: The custom-field value target has no relation entries

- **WHEN** the generator renders the `FieldSchema` of an aggregate with `hasCustomFields: true`
- **THEN** `<AggregateName>CustomFieldValueFieldSchema` SHALL contain no relation entry
