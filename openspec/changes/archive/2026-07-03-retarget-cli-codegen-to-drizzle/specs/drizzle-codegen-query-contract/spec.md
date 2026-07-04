## ADDED Requirements

### Requirement: Query args target the Aurora Query DSL input type

The CLI SHALL emit the GraphQL and REST query args pointing at the Aurora Query DSL input type (`AuroraQueryStatementInput`), replacing the Sequelize-shaped `QueryStatement` type. The arg names `query`/`constraint` MUST be preserved so the F3 cutover changes only the type, not the signature.

#### Scenario: GraphQL fields declare the DSL input type

- **WHEN** a module's GraphQL SDL is emitted
- **THEN** the `query`/`constraint` args declare the Aurora Query DSL input type, keeping the `query`/`constraint` arg names

#### Scenario: REST controllers declare the DSL input type

- **WHEN** a module's REST controller is emitted
- **THEN** the `query`/`constraint` body args target the Aurora Query DSL input type, not the Sequelize-shaped `QueryStatement`

### Requirement: Module-level input definition swap is deferred to F3

F2 SHALL NOT swap the module-level GraphQL input definition in the consumer's `core.graphql` scaffold; that swap is the F3 cutover, coordinated with F4. The sandbox verification MUST supply a minimal DSL input definition so the emitted module compiles end-to-end without touching the real `core.graphql`.

#### Scenario: The consumer core.graphql is untouched in F2

- **WHEN** F2 lands
- **THEN** the module-level input definition in `core.graphql` is unchanged, and the emitted templates reference the new input name whose definition F3 activates

#### Scenario: The sandbox supplies a minimal DSL input

- **WHEN** the sandbox verification compiles the emitted module
- **THEN** a minimal Aurora Query DSL input definition is provided locally so the module type-checks end-to-end against the F1 engine
