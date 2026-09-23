# data-i18n-table-codegen Specification

## Purpose
TBD - created by archiving change add-i18n-table-codegen. Update Purpose after archive.

## Requirements

### Requirement: Emisión de la tabla companion i18n

Para un aggregate con `i18nStrategy: table` y al menos un campo `isI18n: true`, el generador SHALL emitir un schema Drizzle para una tabla companion `<bc>_<module>_i18n` con: `id` (uuid PK), `rowId` (bigint autoincrement, unique), `<module>Id` (uuid, FK lógica al padre SIN constraint de BD), `langId` (uuid, FK lógica a `CommonLang` SIN constraint), una columna por cada campo `isI18n` (con su tipo escalar), timestamps (`createdAt`/`updatedAt`/`deletedAt`), y un índice unique compuesto `(<module>Id, langId)`. Los campos `isI18n` NO SHALL aparecer como columnas en la tabla principal (ya excluidos por la estrategia). Cuando `i18nStrategy !== 'table'` o no hay campos `isI18n`, la companion NO SHALL emitirse.

#### Scenario: companion emitida en table con campos i18n

- **WHEN** un aggregate `country` (bc `common`) declara `i18nStrategy: table` con campos `isI18n` `name` y `slug`
- **THEN** se emite el schema Drizzle de `common_country_i18n` con `id`, `row_id`, `country_id`, `lang_id`, `name`, `slug`, timestamps y un unique compuesto `(country_id, lang_id)`

#### Scenario: FK sin constraint de BD

- **WHEN** se emite la companion
- **THEN** las columnas `country_id` y `lang_id` NO llevan `.references(...)` (constraint gestionada en aplicación, no en BD — coherente con soft-delete)

#### Scenario: no se emite fuera de table

- **WHEN** un aggregate usa `i18nStrategy: embedded` (o no la declara) o no tiene campos `isI18n`
- **THEN** no se emite ninguna tabla `<...>_i18n`

### Requirement: Handlers CRUD i18n-aware por Content-Language

Para un aggregate `table` con campos i18n, los handlers `create`/`update`/`delete` generados SHALL resolver el idioma de la operación del header `Content-Language` (nunca del payload) y repartir la escritura entre la tabla base y la companion. Un `create` sobre una fila base ya existente SHALL añadir la traducción (nueva fila companion) en vez de recrear la base.

#### Scenario: create de la fila base (idioma base)

- **WHEN** se hace `create` con `Content-Language: es` y no existe la fila base
- **THEN** el handler crea la fila base con `translated_locales = ['es']` y una fila companion para `es`

#### Scenario: create de una traducción adicional reutiliza el mismo endpoint

- **WHEN** se hace `create` con `Content-Language: en` y la fila base ya existe
- **THEN** el handler NO recrea la base; añade `en` a `translated_locales` y crea la fila companion para `en`

#### Scenario: update escribe la fila companion por (id, lang)

- **WHEN** se hace `update` con `Content-Language: en`
- **THEN** el handler actualiza la fila companion identificada por `(<module>Id, langId=en)` (y opcionalmente los campos base)

#### Scenario: langId nunca proviene del payload

- **WHEN** un payload de create/update incluye un `langId`
- **THEN** el handler lo ignora y usa el idioma del header `Content-Language`

### Requirement: Borrado con cascada aplicativa y semántica de idioma base

El handler `delete` generado para un aggregate `table` SHALL, cuando el idioma del header es el idioma base, borrar la fila principal Y todas sus filas companion (cascada aplicativa por `<module>Id`, sin `ON DELETE CASCADE` de BD); cuando el idioma NO es el base, borrar solo la fila companion de ese idioma y quitar el locale de `translated_locales`.

#### Scenario: borrar el idioma base elimina el aggregate completo

- **WHEN** se hace `delete` con el idioma base
- **THEN** el handler borra la fila principal y todas las filas companion asociadas (por `<module>Id`), sin depender de un constraint de BD

#### Scenario: borrar una traducción no base solo elimina esa fila

- **WHEN** se hace `delete` con un idioma distinto del base
- **THEN** el handler borra solo la fila companion de ese idioma y quita ese locale de `translated_locales`

### Requirement: Columna translated_locales denormalizada (unificada con embedded)

El generador SHALL emitir en la tabla base una columna `translated_locales` que lista los locales en los que la fila está traducida, mantenida por los handlers de escritura, con el MISMO nombre y semántica de valor (`iso6392`) que la estrategia embedded. El autor NO la declara en el YAML.

#### Scenario: translated_locales refleja las traducciones existentes

- **WHEN** una fila `country` tiene traducciones en `es` y `en`
- **THEN** su columna `translated_locales` es `['es', 'en']` (códigos iso6392, no langId)

#### Scenario: el autor no declara translated_locales

- **WHEN** el YAML de un aggregate `table` no declara ninguna columna `translated_locales` ni `availableLangs`
- **THEN** el generador emite `translated_locales` igualmente (derivada)

### Requirement: Lectura con join i18n filtrado por idioma

Los handlers `paginate`/`get`/`find` generados para un aggregate `table` SHALL exigir `Content-Language` e inyectar el join a la companion filtrado por el idioma resuelto, vía la maquinaria i18n del core-back (`CoreAddI18nConstraintService`).

#### Scenario: lectura trae la traducción del idioma pedido

- **WHEN** se hace `paginate` con `Content-Language: en`
- **THEN** la query une la companion filtrando por `langId` del idioma `en` y devuelve los campos traducibles en `en`

### Requirement: Contrato de entrada consistente por estrategia

DTO, GraphQL (type + inputs) y la lógica `isAllowProperty` SHALL respetar `i18nStrategy`, no solo `isI18n`. Bajo `table`, un campo traducible SHALL exponerse/escribirse con su tipo escalar (columna de la companion, gobernada por `Content-Language`), NO como el mapa jsonb del contrato embedded. `translated_locales` SHALL NOT aparecer en ningún input de cliente.

#### Scenario: table no expone el mapa jsonb embedded

- **WHEN** se genera el DTO/GraphQL input de un aggregate `table` con campo `isI18n` `name`
- **THEN** `name` se tipa como escalar (String), NO como `nameI18n: JSON`

#### Scenario: embedded conserva su contrato jsonb (no regresión)

- **WHEN** se genera el DTO/GraphQL de un aggregate `embedded` con campo `isI18n` `label`
- **THEN** `labelI18n` sigue tipado como `JSON` (mapa por-locale), sin cambios respecto al comportamiento actual

### Requirement: Lectura nullable de campos i18n bajo table

Dado que el join i18n del core-back es LEFT (RQB v2 no soporta INNER), un campo `isI18n` bajo `table` PUEDE no tener traducción en el idioma leído. Por tanto el contrato de SALIDA (tipo agregado / GraphQL `type` de lectura) SHALL emitir los campos i18n como NULLABLE bajo `table`, independientemente de su `nullable` en el YAML. El contrato de ENTRADA (inputs create/update) SHALL conservar la nullability declarada en el YAML (escribir una traducción exige el campo si es requerido).

#### Scenario: campo i18n requerido se lee nullable bajo table

- **WHEN** un aggregate `table` declara `name` con `isI18n: true` y `nullable: false`, y se genera su tipo GraphQL de lectura
- **THEN** `name` se emite como `String` (nullable) en el tipo de salida, y como requerido en el input de create/update

#### Scenario: el flatten compila contra el tipo de salida nullable

- **WHEN** el service de lectura aplana la fila companion (`row.<rel>?.[0] ?? {}`) a los escalares del padre
- **THEN** el TS emitido typechea (el campo `string | undefined` es asignable al campo de salida nullable), sin `any` ni casts sucios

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
