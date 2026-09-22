## ADDED Requirements

### Requirement: Relation list column over a table-i18n display field is display-only

When the display field of a many-to-one or one-to-one relation's TARGET aggregate is an `isI18n`
field under `i18nStrategy: table`, the generated list column for that relation SHALL show that field
(`id: '<relation>.<field>'`, value read from the related record). It SHALL NOT be sortable,
searchable or filterable, because the value is translated server-side and has no column on the
target's table. The column SHALL stay exportable and SHALL carry a one-line comment that states this
reason. Relation columns over any other display field SHALL be identical to the output before this
change.

#### Scenario: country column restored as display-only

- **WHEN** the frontend of `common/administrative-area-level-1` is generated, and its `country`
  relation targets `common/country` (`i18nStrategy: table`, display field `name`)
- **THEN** the list column has `id: 'country.name'`, reads `row.country?.name`, and declares none of
  `sortable`, `searchable` or `filterable`

#### Scenario: non table-i18n target unchanged

- **WHEN** a relation's target display field is a plain column or an embedded-i18n field
- **THEN** the emitted column is byte-identical to the output before this change
