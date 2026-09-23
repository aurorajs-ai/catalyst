## ADDED Requirements

### Requirement: An encrypted custom field is never a search, filter or sort target

An ENCRYPTED definition SHALL NOT take part in the general search, in a column filter or in sorting, whatever its `searchable` and `filterable` flags say. The generated list SHALL still show one column for it, like any other active definition; that column SHALL be non-searchable, non-filterable and non-sortable, and its cells SHALL render empty, because no read returns the value. No frontend code SHALL emit a predicate on `valueEncrypted`.

On the backend, the masked-property query guard SHALL reject any reference to `valueEncrypted` in a query statement — a predicate nested under `customFieldValues` in `where`, an `order` field, or an `aggregation` field — with the same error it returns for any other masked property. A predicate on an encrypted column would otherwise be an oracle over the stored value.

#### Scenario: A searchable, filterable encrypted definition is neither searched nor filtered

- **WHEN** an ENCRYPTED definition has `searchable: true` and `filterable: true`, and a user opens the generated list
- **THEN** its column is not offered as a filter, the general search emits no predicate for it, and the column is not sortable

#### Scenario: The encrypted column renders empty

- **WHEN** a row holds a stored value for an ENCRYPTED definition
- **THEN** that row's cell in the ENCRYPTED column is empty

#### Scenario: A where predicate on valueEncrypted is rejected

- **WHEN** a client calls the generated paginate with a `where` that nests `definitionId eq D` and `valueEncrypted eq '<any>'` under `customFieldValues`
- **THEN** the request is rejected with the masked-property error and no row is returned

#### Scenario: Ordering by valueEncrypted is rejected

- **WHEN** a client calls the generated get or paginate with an `order` field or an `aggregation` field whose dot-path is `customFieldValues.valueEncrypted`
- **THEN** the request is rejected with the masked-property error
