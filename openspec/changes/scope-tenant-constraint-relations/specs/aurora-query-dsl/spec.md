## ADDED Requirements

### Requirement: A statement cannot combine a non-empty relations block with aggregation

The DSL validator SHALL reject a statement that carries a non-empty `relations` block together with an `aggregation` block, on every read and for every caller, tenant-scoped or not. An aggregated row has no row identity, so shaping relations onto it is meaningless, and the caller-chosen `as` alias would decide the id the relations are loaded from. The rule applies to the statement the validator sees, that is, after the query and the client `constraint` are merged. An empty `relations: {}` shapes nothing and SHALL be accepted. The rejection SHALL use the validator's existing error (`QueryDslError`) located at `$.relations`.

#### Scenario: Aggregation with a relations block is rejected

- **WHEN** a statement carries `aggregation: { fields: [{ fn: 'max', field: 'notes', as: 'id' }] }` and `relations: { account: true }`
- **THEN** the validator SHALL reject it at `$.relations`
- **AND** no query SHALL be executed

#### Scenario: Relations arriving from the constraint are rejected too

- **GIVEN** a query that carries `aggregation` and a client constraint that carries `relations`
- **WHEN** the two are merged and the merged statement is validated
- **THEN** the statement SHALL be rejected

#### Scenario: An empty relations block with aggregation is accepted

- **WHEN** a statement carries `aggregation` and `relations: {}`
- **THEN** the validator SHALL accept it

#### Scenario: Either block alone is accepted

- **WHEN** a statement carries only `relations`, or only `aggregation`
- **THEN** the validator SHALL accept it
