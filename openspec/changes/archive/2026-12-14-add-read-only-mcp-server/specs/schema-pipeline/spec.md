# Spec Delta

## ADDED Requirements

### Requirement: A scalar field schema entry may carry a description

`FieldSchemaScalar` SHALL accept an optional `description: string`. It is ADDITIVE: an entry without it is
exactly today's entry. It is metadata for readers of the schema (the MCP server); no type handler,
`sanitizeRecord` or `formatRecord` SHALL read it. `FieldSchemaRelation` SHALL NOT gain it.

#### Scenario: Described scalar entry type-checks
- **WHEN** a scalar entry declares `description: 'Retail price before taxes.'`
- **THEN** it compiles as a `FieldSchemaScalar`

#### Scenario: Existing schemas compile unchanged
- **WHEN** every `*.field-schema.ts` emitted before this change is compiled
- **THEN** it compiles with no change
