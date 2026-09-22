## ADDED Requirements

### Requirement: Language-filtered companion load through a relation path

The framework's i18n constraint service SHALL accept, as the companion relation argument, either a
root relation key or a dotted relation path (`<relation>.<companionRelation>`). For a dotted path it
SHALL place the language-filtered companion node under the named relation node of the constraint's
`relations`, and it SHALL create the relation node when it is missing. It SHALL turn a relation node
given as `true` into an object node, and it SHALL keep every key of a relation node given as an
object. It SHALL NOT overwrite a companion node that is already present. The language value SHALL
follow the same rules as the root case: the language of the `Content-Language` value, else
`APP_FALLBACK_LANG`, and every translation row for `*`. A root key with no dot SHALL behave exactly as
before this change.

#### Scenario: nested path on an empty constraint

- **WHEN** the service receives an empty constraint, the path `country.countryI18n` and the language
  `en`
- **THEN** the constraint's relations contain `country`, whose relations contain `countryI18n`
  filtered by the `langId` of `en`

#### Scenario: client relation given as true is kept as a load

- **WHEN** the constraint already has `relations: { country: true }` and the path is
  `country.countryI18n`
- **THEN** `country` becomes an object node that still loads the country and carries the filtered
  `countryI18n` node

#### Scenario: explicit client node is extended, never replaced

- **WHEN** the constraint already has `country` with its own `where` and the path is
  `country.countryI18n`
- **THEN** the `where` of `country` is unchanged and the filtered `countryI18n` node is added
  beside it

#### Scenario: existing companion node is not overwritten

- **WHEN** the constraint already has a `countryI18n` node under `country`
- **THEN** that node is left exactly as it was

#### Scenario: all languages

- **WHEN** the language value is `*` and the path is `country.countryI18n`
- **THEN** the `countryI18n` node under `country` loads every translation row

#### Scenario: root key unchanged

- **WHEN** the service receives the root key `countryI18n`
- **THEN** the resulting constraint is identical to the one produced before this change

### Requirement: Read handlers translate a table-i18n relation only when it is requested

For every many-to-one relation, or one-to-one relation WITH AN OWNED FOREIGN KEY COLUMN
(BelongsTo — the property carries `relationship.field`), whose TARGET aggregate declares
`i18nStrategy: table` with at least one `isI18n` field, the generated `find`, `find-by-id`, `get`
and `paginate` read paths SHALL request that target's language-filtered companion rows under the
relation. They SHALL do so only when the client's query or constraint already requests that
relation. They SHALL NOT make any relation load that the client did not request. The consumer's
YAML SHALL NOT need any new declaration: the relation declares the load, and the target declares
that it is `table`-i18n. No code SHALL be emitted for relations into a target that is not
`table`-i18n, for to-many relations, for an inverse one-to-one relation with no owned foreign key
column (HasOne — no physical column on this side to key the load from), or for relations more than
one hop deep. Cross-BC relations SHALL keep using the declarative persistence relations only, with
no new cross-BC import (per HR-BRIDGES-002).

#### Scenario: requested relation comes back translated in the request language

- **WHEN** a client paginates `administrative-area-level-1` with `relations: { country: true }` and
  `Content-Language: en`, and the country has translations in `es` and `en`
- **THEN** each row's `country.name` and `country.slug` are the `en` translation, and
  `country.iso3166Alpha2` is the value of the country row

#### Scenario: no header falls back to APP_FALLBACK_LANG

- **WHEN** the same request is sent without `Content-Language`
- **THEN** `country.name` is the translation in the `APP_FALLBACK_LANG` language

#### Scenario: relation not requested is not loaded

- **WHEN** a client paginates `administrative-area-level-1` without `country` in its query or
  constraint relations
- **THEN** the query loads neither `country` nor its companion rows

#### Scenario: find-by-id through a requested relation

- **WHEN** a client finds an `administrative-area-level-1` by id with `country` in its constraint
  relations
- **THEN** `country.name` is the translation of the request language

#### Scenario: cross-BC relation

- **WHEN** a client paginates `business-partner-portal/legal-entity` with `relations: { country: true }`
  and `Content-Language: en`
- **THEN** `country.name` is the `en` translation

#### Scenario: missing translation reads as null

- **WHEN** the requested language has no translation row for the related country
- **THEN** `country.name` is `null`, consistent with the nullable read contract of `table` fields,
  and the request does not fail

#### Scenario: target without table strategy emits nothing new

- **WHEN** a module's relation targets an aggregate with `embedded` or no i18n strategy
- **THEN** the generated read handlers and services are identical to the output before this change

#### Scenario: inverse one-to-one relation is a non-goal

- **WHEN** a module has an inverse one-to-one (HasOne) navigation into a `table`-i18n target, with no
  owned foreign key column on this side
- **THEN** no `add`/flatten code is emitted for that relation, and the frontend list column over its
  display field keeps its pre-existing sortable/searchable/filterable behaviour (no display-only
  treatment) — the read-through-relation mechanism covers only the FK-owning side

### Requirement: The related sub-record exposes the translated fields as scalars before formatting

In every generated read path covered above, the translated fields of the related record SHALL be
exposed as top-level scalars of that sub-record (`country.name`), not nested under the companion
relation. The companion relation key SHALL NOT appear in the response. This SHALL happen before the
output formatting step, so the target's field schema formats and masks the translated fields, and the
host's masking rules (e.g. BR-BPP-LEGAL-ENTITY-002) still apply to the final shape. A null or absent
related record SHALL be returned unchanged.

#### Scenario: companion key removed and fields flattened

- **WHEN** a requested `country` is loaded with its `en` companion row
- **THEN** the response's `country` has `name` and `slug` and has no `countryI18n` key

#### Scenario: host masking still applies

- **WHEN** a `legal-entity` with persisted `mailboxCredentials` is read with `country` requested
- **THEN** `mailboxCredentials` is `undefined` and `country.name` is translated

#### Scenario: null relation untouched

- **WHEN** a row's related country is `null`
- **THEN** the row's `country` is `null` and the read does not fail

### Requirement: Consumer read endpoints forward Content-Language

The generated `find`, `find-by-id`, `get` and `paginate` GraphQL resolvers and REST controllers SHALL
read the `Content-Language` header and pass it to the handler in the handler metadata, under
`contentLanguage`. They SHALL do so whenever the module is itself `table`-i18n or has at least one
relation covered by the requirement above. A module with neither SHALL NOT gain the parameter.
Existing parameter positions (including tenant constraint indices) SHALL NOT change.

#### Scenario: REST and GraphQL both forward the header

- **WHEN** `administrative-area-level-1` is regenerated
- **THEN** its four read resolvers and four read controllers pass `contentLanguage` from the header
  into the handler metadata

#### Scenario: unrelated module unchanged

- **WHEN** a module has no `table`-i18n strategy and no relation into a `table`-i18n target
- **THEN** its read resolvers and controllers do not read `Content-Language`
