# backend-drizzle-wire-and-di-cutover Specification

## Purpose

Once every module is regenerated and every hand-written file is ported, the backend's dependency-injection binding and GraphQL wire contract flip from Sequelize to Drizzle in one coordinated step. `SequelizeConfigModule` is replaced by `DrizzleConfigModule.forRoot(...)` in `@aurora/core.module.ts`, and the `@Global` `ICriteria` binding turns from `SequelizeCriteria` to `DrizzleCriteria` in `criteria-config.module.ts`, activating the `DrizzleCriteriaConfigModule` that F1 shipped dormant. This flip MUST happen only once regeneration and the handwritten port are complete for every BC, because `ICriteria` is a single global binding — there is no partial-cutover state. The scaffold `core.graphql` swaps its `QueryStatement` input SDL for `QueryStatementInput` (the Aurora Query DSL input fixed in F2), and its ~380-line Sequelize-oriented doc-comment is rewritten to document the DSL vocabulary (`where`/`relations`/`order`/aggregation) instead of Sequelize `FindOptions`. This wire change is BREAKING for the frontend until F4 ships its DSL builder and `Operator` replacement — which is why F3 lives on a feature branch merged only in coordination with F4. The backend's own `@api/graphql` types are regenerated against the new input; frontend type regeneration is explicitly out of scope for F3.

## Requirements

### Requirement: Giro del binding DI de Sequelize a Drizzle

El backend SHALL sustituir `SequelizeConfigModule` por `DrizzleConfigModule.forRoot(...)` en `@aurora/core.module.ts` y girar el binding `@Global` de `ICriteria` de `SequelizeCriteria` a `DrizzleCriteria` en `criteria-config.module.ts`, activando el `DrizzleCriteriaConfigModule` dormido de F1. El flip MUST hacerse solo cuando la regen+port de todos los BCs está completa, porque `ICriteria` es un binding global único.

#### Scenario: El módulo de configuración monta Drizzle

- **WHEN** el backend arranca tras el cutover
- **THEN** `DrizzleConfigModule` provee la conexión con los esquemas + `defineRelations` por BC ensamblados, y `SequelizeConfigModule` ya no está importado

#### Scenario: El binding ICriteria resuelve a DrizzleCriteria

- **WHEN** un repositorio resuelve el puerto `ICriteria`
- **THEN** obtiene `DrizzleCriteria`, no `SequelizeCriteria`

### Requirement: Swap del contrato de wire en `core.graphql`

El scaffold `core.graphql` SHALL cambiar el input SDL `QueryStatement` por `QueryStatementInput` (el input del Aurora Query DSL fijado en F2), y su doc-comment de opciones Sequelize MUST reescribirse para documentar el Aurora Query DSL (`where`/`relations`/`order`/agregación). Este cambio es BREAKING para el frontend hasta F4.

#### Scenario: El input SDL pasa a QueryStatementInput

- **WHEN** se inspecciona `core.graphql` tras el cutover
- **THEN** el input de los args `query`/`constraint` es `QueryStatementInput` y no queda ninguna definición del `QueryStatement` Sequelize-shaped

#### Scenario: El doc-comment documenta el Aurora Query DSL

- **WHEN** se lee el doc-comment del contrato de wire
- **THEN** describe el vocabulario del Aurora Query DSL (operadores, `relations`, `where` con EXISTS, `order`, agregación), no las opciones de `FindOptions` de Sequelize

### Requirement: Regeneración de los tipos GraphQL del backend

El backend SHALL regenerar sus tipos `@api/graphql` tras el swap del input SDL, de forma que `QueryStatementInput` produzca sus tipos TypeScript. La regeneración de los tipos del frontend queda fuera de F3 (es F4).

#### Scenario: Los tipos del backend reflejan el nuevo input

- **WHEN** se regeneran los tipos con `graphql:types`
- **THEN** los tipos TS de `@api/graphql` incluyen el input del Aurora Query DSL y compilan contra los resolvers/controllers regenerados
