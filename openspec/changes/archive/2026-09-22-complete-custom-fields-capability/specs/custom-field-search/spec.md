## ADDED Requirements

### Requirement: The generated list of a custom-field entity filters by a value end to end

For a `hasCustomFields` module, the generated paginate/get query SHALL accept a `where` that nests a predicate under the `customFieldValues` relation key: `{ customFieldValues: { and: [{ definitionId: { eq } }, { <valueColumn>: <leaf> }] } }`, where `<valueColumn>` is the one typed column the definition's `type` routes to (`valueText`, `valueOptionId`, `valueOptionIds`, ...). This relies on the existing relation-key-in-`where` translation, with no custom-field-specific backend code.

The paginated total (`count`) SHALL apply the same predicate as the returned rows, so the pagination is consistent. The frontend SHALL emit exactly this shape through the existing data-table custom-field filter resolution (`nestCustomFieldWhere`/`resolveCustomFieldFilter`), using this operator vocabulary per type: `eq`/`in` on `valueOptionId` (SELECT), `contains`/`overlap` on `valueOptionIds` (MULTISELECT), `iLike` on `valueText` (TEXT, including the general free-text search column).

#### Scenario: Filtering by a select value returns only matching parents

- **WHEN** two parent rows exist, one with option O1 and one with option O2 for the same SELECT definition, and the generated paginate is called with a `where` that nests `definitionId eq D` and `valueOptionId eq O1` under `customFieldValues`
- **THEN** only the parent with O1 is returned, and the paginated `count` is `1`

#### Scenario: Filtering by a text value returns only matching parents

- **WHEN** the generated paginate is called with a `where` that nests `definitionId eq D` and `valueText iLike '%abc%'` under `customFieldValues`
- **THEN** only parents whose value for D contains `abc` are returned

#### Scenario: The child entity filters the same way

- **WHEN** the same filter shape is applied to the generated paginate of a `hasCustomFields` child entity
- **THEN** only the children with a matching value row are returned
