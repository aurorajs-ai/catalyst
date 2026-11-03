# declared-relation-query-guard Specification

## Purpose

Guarantees that a query statement can only traverse relations the aggregate's `FieldSchema` declares,
so that no relation the ORM accepts can carry rows past the response formatting pipeline or the
masked-property query guard.

## Requirements

### Requirement: A relation the FieldSchema does not declare is rejected

The repository MUST reject a query statement that references a relation the aggregate's
`FieldSchema` does not declare as a relation entry, at any depth. The check follows the declared
relations from the queried aggregate's `FieldSchema` into each relation's target `FieldSchema`. A
relation reference is any of:

- a key of the `relations` block, or of a nested `relations` block inside a relation node;
- a key of `where` (at the root, under `and` / `or` / `not`, inside a declared relation's nested
  predicate, or inside a relation node's own `where`) that names a relation of the table it applies
  to;
- every segment but the last of a dot-path in `order` or in `aggregation` (`fields[].field`,
  `groupBy[]`).

A key of `where` that names no relation (a column, a logical connector) is not a relation reference
and is left to the existing translation. This closes the vector where rows loaded through an
undeclared relation are returned unformatted and filtered or sorted without the masked-property
guard seeing them (restores `BR-TOOLS-CUSTOM-FIELD-007`; complements `BR-IAM-USER-016`).

#### Scenario: A back-relation in the relations block is rejected

- **WHEN** a client paginates an aggregate with custom fields passing `relations: { customFieldValues: { relations: { <parent>: true } } }`, where `<parent>` is the custom-field value's back-relation to its parent
- **THEN** the request SHALL be rejected with HTTP 400
- **AND** no row SHALL be returned

#### Scenario: A masked field reached through a back-relation is not returned

- **WHEN** a client requests `relations: { customFieldValues: { relations: { <parent>: { relations: { customFieldValues: true } } } } }` on an aggregate whose custom-field values include an `ENCRYPTED` definition
- **THEN** the request SHALL be rejected with HTTP 400
- **AND** the response SHALL NOT contain any stored `valueEncrypted` value

#### Scenario: A where filter through a back-relation is rejected

- **WHEN** a client filters with `where: { customFieldValues: { <parent>: { customFieldValues: { valueEncrypted: { isNull: false } } } } }`
- **THEN** the request SHALL be rejected with HTTP 400

#### Scenario: A relation key nested under a logical connector is rejected

- **WHEN** a client filters with `where: { or: [{ customFieldValues: { <parent>: { id: { isNull: false } } } }] }`
- **THEN** the request SHALL be rejected with HTTP 400

#### Scenario: An order dot-path through an undeclared relation is rejected

- **WHEN** a client sorts with `order: [{ field: '<undeclaredRelation>.<column>', dir: 'asc' }]`
- **THEN** the request SHALL be rejected with HTTP 400

#### Scenario: An aggregation dot-path through an undeclared relation is rejected

- **WHEN** a client aggregates with `aggregation: { fields: [{ fn: 'count', field: 'id' }], groupBy: ['<undeclaredRelation>.<column>'] }`
- **THEN** the request SHALL be rejected with HTTP 400

#### Scenario: A misspelled relation name is a client error

- **WHEN** a client requests `relations: { <name that is not a relation>: true }` on an aggregate with a registered `FieldSchema`
- **THEN** the request SHALL be rejected with HTTP 400, not with a 500

#### Scenario: Declared relations keep working

- **WHEN** a client requests, filters or sorts only through relations the `FieldSchema` declares (for example `relations: { customFieldValues: true }`, or `where: { customFieldValues: { definitionId: { eq: '…' } } }`)
- **THEN** the request SHALL execute as before

#### Scenario: A column key in where is not treated as a relation

- **WHEN** a client filters by a column of the table that the `FieldSchema` does not list (for example the internal `rowId`)
- **THEN** this check SHALL NOT reject the request

### Requirement: The check covers every statement that reaches SQL, on both statements

The check MUST run on the statement that actually executes, for every repository operation that
turns a query statement into SQL: the reads (`paginate`, `find`, `findById`, `get`, `count`, and the
aggregate reads `max` / `min` / `sum`) and the writes that accept a query statement or a constraint
(update, update-and-increment, delete, by id and in bulk). The statement that executes is the merge of
the client `queryStatement` and the `constraint` (and, for the paginate total, the `constraint`
alone), so a relation sent in either one is covered. A relation the server adds before the
repository runs is subject to the same check, and therefore MUST be declared in the `FieldSchema`.
The check MUST NOT be bypassable by a repository subclass that overrides a statement hook.

#### Scenario: A relation sent in the constraint is rejected

- **WHEN** a REST client sends the undeclared relation in the `constraint` body field instead of `query`
- **THEN** the request SHALL be rejected with HTTP 400

#### Scenario: The paginate total is covered

- **WHEN** a client paginates with an undeclared relation key inside `constraint.where`
- **THEN** the request SHALL be rejected with HTTP 400 before any count runs

#### Scenario: A write with an undeclared relation in its where is rejected

- **WHEN** a bulk update or delete receives a `where` whose relation key is not declared in the `FieldSchema`
- **THEN** the operation SHALL be rejected with HTTP 400 and no row SHALL change

#### Scenario: A server-added i18n companion relation is accepted

- **WHEN** a read handler of an `i18nStrategy: table` aggregate (or of an aggregate related to one) adds the i18n companion relation to the constraint and rewrites a translated field reference into it
- **THEN** the request SHALL execute and return the translated fields as before

### Requirement: The rejection is a translated client error

A rejection MUST reach the caller as HTTP 400 carrying `translation: 'Errors.RelationNotQueryable'`
and `params` naming the rejected relation path as the client sent it and the aggregate whose
`FieldSchema` was checked. It MUST NOT surface as the generic 500 of the ORM or of the criteria
translation, and its message MUST NOT carry any stored value or SQL text. Both locale files of the
frontend MUST define the key.

#### Scenario: REST rejection carries the translation key

- **WHEN** a REST read is rejected by this check
- **THEN** the response status SHALL be 400
- **AND** the body SHALL carry `translation: 'Errors.RelationNotQueryable'` and `params` with the relation path and the aggregate name

#### Scenario: GraphQL rejection carries the translation key

- **WHEN** a GraphQL read is rejected by this check
- **THEN** `extensions.originalError` SHALL carry `statusCode: 400` and `translation: 'Errors.RelationNotQueryable'`

#### Scenario: The locale files define the key

- **WHEN** `frontend/public/i18n/en.json` and `frontend/public/i18n/es.json` are inspected
- **THEN** both SHALL define `Errors.RelationNotQueryable` with the relation and aggregate interpolated

### Requirement: An aggregate without a registered FieldSchema cannot traverse relations

When the queried aggregate has no registered `FieldSchema`, a statement that references any
relation MUST fail with HTTP 500 naming the aggregate, because there is no declaration to check the
relation against and the omission is a wiring defect of the application, never the caller's fault. A
statement that references no relation MUST execute unchanged on such an aggregate.

#### Scenario: An unregistered aggregate requesting a relation fails loudly

- **WHEN** a repository whose aggregate has no registered `FieldSchema` receives a statement with a non-empty `relations` block
- **THEN** the operation SHALL fail with HTTP 500 naming the aggregate
- **AND** no query SHALL run

#### Scenario: An unregistered aggregate with a plain statement is unaffected

- **WHEN** the same repository receives a statement with only column predicates and no relation reference
- **THEN** the operation SHALL execute as before

### Requirement: A malformed statement is left to the DSL validator

The check MUST NOT raise its own error for a statement whose shape diverges from the DSL (a block of
the wrong type, a non-string `order.field`, a nesting deeper than the DSL maximum). It skips what it
cannot walk, so the DSL validator's own path-annotated error reaches the caller. The one exception is
the relation name itself: an undeclared name is rejected with this check's error whatever the shape
of its node (`relations: { <undeclared>: null }`), because the name is known before the node is
inspected. Its work MUST stay bounded by the DSL nesting maximum, never by the length of a dot-path.

#### Scenario: A malformed relations block reaches the validator

- **WHEN** a client sends `relations: 'customFieldValues'` (a string, not an object)
- **THEN** the caller SHALL receive the DSL validator's error for that path, not this check's

#### Scenario: A very long dot-path does not exhaust the check

- **WHEN** a client sorts by a dot-path that repeats a declared self-referential relation thousands of times
- **THEN** the check SHALL complete without a stack-exhaustion error and with work bounded by the nesting maximum
