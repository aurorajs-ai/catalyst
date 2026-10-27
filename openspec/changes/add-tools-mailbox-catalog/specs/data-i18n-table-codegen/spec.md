## MODIFIED Requirements

### Requirement: Search and sort through a relation into a table-i18n target

For every relation covered by the requirement "Read handlers translate a table-i18n relation only
when it is requested", the generated `find`, `get` and `paginate` read paths SHALL accept a `where`
predicate under the relation key (`where: { country: { name: {…} } }`) and a top-level `order` clause
on the dot-path (`country.name`), for every non-masked `isI18n` field of the target. Both SHALL use
the target's translation in the request language, with the same rules as the aggregate's own search
and sort. The search SHALL NOT need the relation to be requested and SHALL NOT load it. The sort
SHALL order by the translation the response shows, so it SHALL require the relation to be requested
in the query or the constraint; without it the request SHALL fail with an error that names the order
field, never with a silent order. Cross-BC relations SHALL keep using the declarative persistence
relations only, with no new cross-BC import (per HR-BRIDGES-003).

#### Scenario: search a relation's translated field

- **WHEN** a client paginates `administrative-area-level-1` with
  `where: { country: { name: { iLike: '%Germ%' } } }` and `Content-Language: en`
- **THEN** only the areas of the country whose `en` name matches are returned

#### Scenario: search without requesting the relation

- **WHEN** the same request carries no `country` in its relations
- **THEN** the same areas are returned, and `country` is not loaded

#### Scenario: sort by a relation's translated field

- **WHEN** a client paginates `administrative-area-level-1` with `relations: { country: true }` and
  `order: [{ field: 'country.name', dir: 'asc' }]`
- **THEN** the areas come back ordered by the country name in the request language, each area once

#### Scenario: sort without requesting the relation fails loudly

- **WHEN** a client sorts by `country.name` with no `country` in its relations
- **THEN** the request fails with an error that names the order field

#### Scenario: cross-BC relation

- **WHEN** a client paginates `business-partner-portal/legal-entity` with `relations: { country: true }`,
  `Content-Language: en`, a `where` on `country.name` and an `order` on `country.name`
- **THEN** the filter and the order use the `en` country name

### Requirement: The related sub-record exposes the translated fields as scalars before formatting

In every generated read path covered above, the translated fields of the related record SHALL be
exposed as top-level scalars of that sub-record (`country.name`), not nested under the companion
relation. The companion relation key SHALL NOT appear in the response. This SHALL happen before the
output formatting step, so the target's field schema formats and masks the translated fields, and the
host's masking rules for its own masked-on-read fields (`password`, `secret`, `encrypted`) still apply
to the final shape. A null or absent related record SHALL be returned unchanged.

#### Scenario: companion key removed and fields flattened

- **WHEN** a requested `country` is loaded with its `en` companion row
- **THEN** the response's `country` has `name` and `slug` and has no `countryI18n` key

#### Scenario: host masking still applies

- **WHEN** a host aggregate with a persisted masked-on-read field is read with a translated relation requested
- **THEN** the masked field is `undefined` and the related record's translated fields are present

#### Scenario: null relation untouched

- **WHEN** a row's related country is `null`
- **THEN** the row's `country` is `null` and the read does not fail
