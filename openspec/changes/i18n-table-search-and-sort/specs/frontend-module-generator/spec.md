## ADDED Requirements

### Requirement: Relation list column over a table-i18n display field is sortable, searchable and filterable

When the display field of a many-to-one relation, or of a one-to-one relation with an owned foreign
key column, targets an `isI18n` field under the target's `i18nStrategy: table`, the generated list
column for that relation SHALL show that field (`id: '<relation>.<field>'`, value read from the
related record) and SHALL be emitted like a relation column over a plain text display field:
sortable, and searchable and filterable when the field is text-shaped. The backend resolves the
dot-path against the target's translation in the request language. The column SHALL NOT carry the
display-only reason comment or an explicit `header`. Relation columns over any other display field
SHALL be identical to the output before this change.

#### Scenario: country column is sortable and searchable again

- **WHEN** the frontend of `common/administrative-area-level-1` is generated, and its `country`
  relation targets `common/country` (`i18nStrategy: table`, display field `name`)
- **THEN** the list column has `id: 'country.name'`, reads `row.country?.name`, and declares
  `sortable`, `searchable` and `filterable`

#### Scenario: same shape as a plain text target

- **WHEN** a relation's target display field is a plain `varchar` column
- **THEN** the emitted column has the same capability flags as the `table`-i18n case, and is
  byte-identical to the output before this change

## REMOVED Requirements

### Requirement: Relation list column over a table-i18n display field is display-only

**Reason**: The backend now searches and sorts by a `table`-i18n field in the request language,
through the relation (`data-i18n-table-codegen`, "Search and sort through a relation into a
table-i18n target"). The display-only treatment existed only because both failed. Superseded by the
ADDED requirement above.

**Migration**: Regenerate the frontend of every module with a relation into a `table`-i18n target
(`common/administrative-area-level-1`, `-2`, `-3`, `business-partner-portal/legal-entity`). The
column gains `sortable`, `searchable` and `filterable` and loses its explicit `header` and reason
comment. The backend of the same modules and of the target must be regenerated in the same change,
or the restored sort and search fail as before T-182.
