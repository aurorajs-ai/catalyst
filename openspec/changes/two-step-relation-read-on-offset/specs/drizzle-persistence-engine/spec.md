## ADDED Requirements

### Requirement: Offset reads load relations only for the returned page

When a multi-row read (`paginate`, `get`) served by the RQB v2 path carries an `offset` greater than
zero and requests at least one relation, the engine SHALL resolve the relations only for the parent rows that the page returns, not
for the rows the `offset` skips. The engine SHALL first select the page's parent rows with the same
filter, order, `limit` and `offset`, and then load the requested relations for those rows only. The
result SHALL keep the order of the page and SHALL have the same shape as a single-query read: every
parent column, and every requested relation under its relation name. A read without an `offset`, or
with an `offset` of zero, or without relations, SHALL keep running as one query. Reads routed to the
core select builder SHALL keep their current behavior.

#### Scenario: Deep page resolves relations for the page rows only

- **WHEN** a paginated read with `offset` 60 511, `limit` 10 and two relations runs over 60 521
  parent rows
- **THEN** the engine resolves the relations for the 10 returned parent rows only, and returns those
  10 rows in the requested order with both relations attached

#### Scenario: Page order is preserved across the two steps

- **WHEN** an offset read with relations orders the parent rows by a column in descending order
- **THEN** the returned rows keep that descending order, each with its own relations

#### Scenario: A read without offset keeps one query

- **WHEN** a read requests relations and has no `offset`, or an `offset` of zero
- **THEN** the engine runs one query that loads the parent rows and their relations together

#### Scenario: An offset read without relations keeps one query

- **WHEN** a read has an `offset` greater than zero and requests no relation
- **THEN** the engine runs one query, as before this change

#### Scenario: A parent row removed between the two steps

- **WHEN** a parent row returned by the first step no longer exists when the relations are loaded,
  and the caller did not pass a transaction
- **THEN** the engine returns that row with its parent columns and without the relation properties,
  the same outcome the core select builder path gives today
