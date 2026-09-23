## ADDED Requirements

### Requirement: Search by a table-i18n field in the request language

The generated `find`, `get` and `paginate` read paths of an aggregate with `i18nStrategy: table`
SHALL accept a `where` predicate on any of its non-masked `isI18n` fields under the field's own name
(the name the client reads after the flatten). The predicate SHALL match against the companion row of
the request language: the language of the `Content-Language` value, else `APP_FALLBACK_LANG`, using
the stable language identifier of the langs catalog (per BR-COMMON-LANG-001 and BR-COMMON-LANG-002).
With `Content-Language: *` it SHALL match against any translation row. The predicate SHALL filter
parent rows only: it SHALL NOT change which rows or which translation the response loads, and it SHALL
NOT multiply parent rows. It SHALL work at any position of the `where` tree, including inside `and`,
`or` and `not`, in both the query and the constraint, and several translated fields in the same node
SHALL be matched against the same translation row. The pagination `count` SHALL agree with the rows
returned.

#### Scenario: match in the request language

- **WHEN** a country has the translations `es` "Alemania" and `en` "Germany", and a client paginates
  countries with `where: { name: { iLike: '%Germ%' } }` and `Content-Language: en`
- **THEN** the country is returned, and `count` counts it once

#### Scenario: no match through another language

- **WHEN** the same request is sent with `Content-Language: es`
- **THEN** the country is not returned, because its `es` translation does not match

#### Scenario: no header falls back to APP_FALLBACK_LANG

- **WHEN** the request `where: { name: { iLike: '%Alem%' } }` is sent without `Content-Language`
- **THEN** the country is returned through its translation in the `APP_FALLBACK_LANG` language

#### Scenario: all languages

- **WHEN** the request `where: { name: { iLike: '%Germ%' } }` is sent with `Content-Language: *`
- **THEN** the country is returned once, whichever translation matched

#### Scenario: inside a logical connector, next to a real column

- **WHEN** a client sends `where: { or: [{ name: { iLike: '%Germ%' } }, { iso3166Alpha2: { eq: 'ZZ' } }] }`
- **THEN** the rows that match either branch are returned, and no error is raised

#### Scenario: a masked field is not rewritten

- **WHEN** a `table`-i18n aggregate declares an `isI18n` field of a masked type and a client filters
  by it
- **THEN** the request is rejected by the masked-property query guard, exactly as for a masked field
  that is not translated (per BR-IAM-USER-002 and BR-OAUTH-ACCESSTOKEN-002)

### Requirement: Sort by a table-i18n field in the request language

The generated `find`, `get` and `paginate` read paths of an aggregate with `i18nStrategy: table`
SHALL accept a top-level `order` clause on any of its non-masked `isI18n` fields under the field's
own name. The rows SHALL be ordered by the value of the translation the response shows: the
companion row of the request language, resolved as for search. A row with no translation in that
language SHALL sort as a null value. Ordering SHALL NOT duplicate parent rows, and `count` and the
number of rows SHALL be the same as for the same request without the `order` clause. The clause SHALL
combine with other clauses of the same `order` list, including the fallback clause the frontend list
appends. With `Content-Language: *` there is no single displayed translation, so a sort by a
translated field SHALL fail with an error that names the field, not with a silent arbitrary order.

#### Scenario: order follows the request language

- **WHEN** three countries sort as A, B, C by their `es` names and as C, B, A by their `en` names,
  and a client paginates them with `order: [{ field: 'name', dir: 'asc' }]`
- **THEN** with `Content-Language: es` the order is A, B, C, and with `Content-Language: en` it is
  C, B, A

#### Scenario: descending order

- **WHEN** the same request uses `dir: 'desc'` with `Content-Language: en`
- **THEN** the order is A, B, C

#### Scenario: several languages loaded, no duplicate rows

- **WHEN** every seeded country has translations in two languages and the list is sorted by `name`
- **THEN** each country appears exactly once, and `count` equals the number of seeded countries

#### Scenario: combined with the fallback clause

- **WHEN** a client sends `order: [{ field: 'name', dir: 'asc' }, { field: 'rowId', dir: 'desc' }]`
- **THEN** the rows are ordered by the translated name, then by `rowId`, and no error is raised

#### Scenario: sort under all languages fails loudly

- **WHEN** a client sorts by `name` with `Content-Language: *`
- **THEN** the request fails with an error that names the field, and no rows are returned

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
relations only, with no new cross-BC import (per HR-BRIDGES-002).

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
- **THEN** the filter and the order use the `en` country name, and `mailboxCredentials` is still
  absent from every row (per BR-BPP-LEGAL-ENTITY-002)

### Requirement: The read handlers state the translated fields; the framework rewrites the references

The generated `find`, `get` and `paginate` handlers SHALL pass to the framework's i18n service, for
the aggregate itself when it is `table`-i18n and for each covered relation, the companion relation
path and the list of the target's `isI18n` field names, taken from the YAML. The list SHALL exclude
fields of a masked-on-read type (`password`, `secret`). The handlers SHALL NOT contain the rewrite
logic itself, and the persistence layer SHALL NOT learn which fields are translated. The `find-by-id`
handler and the write handlers SHALL NOT gain the call. A module that is not `table`-i18n and has no
covered relation SHALL be generated exactly as before this change.

#### Scenario: root and relation lists come from the YAML

- **WHEN** the backend of `common/country` and of `common/administrative-area-level-1` is generated
- **THEN** the country handlers pass `countryI18n` with `name`, `slug`, `administrativeAreaLevel1`,
  `administrativeAreaLevel2`, `administrativeAreaLevel3`, and the area handlers pass
  `country.countryI18n` with the same names

#### Scenario: masked translated field left out

- **WHEN** a `table`-i18n fixture declares an `isI18n` field of type `password`
- **THEN** that field is absent from the generated list

#### Scenario: unrelated module unchanged

- **WHEN** a module has no `table`-i18n strategy and no relation into a `table`-i18n target
- **THEN** its read handlers are identical to the output before this change
