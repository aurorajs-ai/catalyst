# backend-drizzle-handwritten-port Specification

## Purpose

Roughly 44 hand-written files across the consumer backend — handlers, services, and cross-BC bridge adapters — construct Sequelize-shaped queries and transactions directly, and those semantics must be ported to the Drizzle engine's vocabulary alongside the generated-module regeneration. `constraint`/`queryStatement` values using `include: [{ association }]` are rewritten to Aurora Query DSL nodes, respecting F1's separation between shaping children (the `relations` block) and filtering parents by a child (a relation key inside `where`, EXISTS-style) — the observable result of every ported handler/service/adapter MUST be preserved. Code that opens Sequelize transactions is ported to Drizzle's callback-scoped `db.transaction(async tx => …)`, threading the `tx` handle through `repositoryOptions.transaction`; atomicity MUST stay identical to the incumbent, and cross-BC adapters stay in place under `@bridges/` (HR-BRIDGES-001 COMPLY). Raw-SQL consumers — the `tools` BC's `pg_proc` introspection, `token-retention.service` and `northwind-stock.scheduler`'s advisory locks, and the report-engine's own Sequelize-backed pool (`report-db-pool.provider`) and `sequelize.query` call sites — move to the `pg` client, preserving the report-engine's fail-closed production behavior, its tenant scoping (`BR-REPORT-001`), and its cube whitelist validation (`BR-REPORT-002`). Finally, every `instance.dataValues`/`_previousDataValues` access (Sequelize internals) is replaced by plain access to the row `.returning()` gives back from the Drizzle engine. When reshaping a query result to the aggregate's canonical type, the port imports the type from `@api/graphql` and narrows with a localized assertion — no `as unknown as` double cast (HR-ACL-002 COMPLY).

## Requirements

### Requirement: Port de los `include` de Sequelize a nodos del Aurora Query DSL

El código hand-written SHALL reescribir todo `constraint`/`queryStatement` que use `include: [{ association }]` de Sequelize a la forma del Aurora Query DSL, respetando la separación de F1 entre dar-forma-a-hijos (bloque `relations`) y filtrar-padres-por-hijo (clave de relación dentro de `where`, EXISTS). MUST preservar el resultado observable de cada handler/service/adapter portado.

#### Scenario: Cargar hijos usa el bloque relations

- **WHEN** un handler cargaba una relación con `include: [{ association: 'role' }]`
- **THEN** el port usa el bloque `relations` del DSL para dar forma a los hijos sin filtrar los padres

#### Scenario: Filtrar padres por hijo usa una clave de relación en where

- **WHEN** un handler filtraba padres por un campo de una relación
- **THEN** el port usa una clave de relación dentro de `where` (filtro EXISTS), no un `include` con `required`

#### Scenario: El port no reintroduce tipos falsos ni double cast

- **WHEN** se reforma el resultado de una consulta al tipo del agregado
- **THEN** se importa el tipo canónico desde `@api/graphql` y se estrecha con una assertion localizada, sin ningún `as unknown as` (HR-ACL-002 COMPLY)

### Requirement: Port de las transacciones Sequelize al handle `tx` callback-scoped

El código que abre transacciones SHALL envolver su trabajo en el callback `db.transaction(async tx => …)` de Drizzle y enhebrar el handle `tx` por `repositoryOptions.transaction`, sustituyendo el objeto `Transaction` de Sequelize. La atomicidad MUST mantenerse idéntica a la del incumbente. Los adapters cross-BC portados permanecen bajo `@bridges/` (HR-BRIDGES-001 COMPLY).

#### Scenario: La provisión OAuth atómica se preserva bajo el tx de Drizzle

- **WHEN** el provisioner de o-auth registra un HubApp (siete escrituras)
- **THEN** todas corren dentro del mismo callback de transacción de Drizzle y son atómicas, preservando `BR-HUB-APP-014`

#### Scenario: La deprovisión atómica se preserva bajo el tx de Drizzle

- **WHEN** se borra un HubApp
- **THEN** la deprovisión ampliada corre atómica bajo el `tx` de Drizzle, preservando `BR-HUB-APP-015`

#### Scenario: El consumo del código de autorización sigue siendo atómico

- **WHEN** se canjea un código de autorización de un solo uso
- **THEN** el consumo es atómico bajo el `tx` de Drizzle, preservando `BR-OAUTH-AUTHCODE-001`

### Requirement: Port del SQL crudo de Sequelize al cliente `pg`

Los consumidores de SQL crudo SHALL portarse del `@InjectConnection`/`sequelize.query`/`QueryTypes` de Sequelize a un cliente `pg`. El pool propio del report-engine (`report-db-pool.provider`, hoy un `Sequelize`) MUST pasar a `pg.Pool` preservando su fail-closed en producción; los servicios del BC `tools`, `token-retention.service` y `northwind-stock.scheduler` portan su SQL a `pg`.

#### Scenario: El pool read-only del report-engine pasa a pg.Pool

- **WHEN** se resuelve el `REPORT_DB_POOL`
- **THEN** se construye un `pg.Pool` (no un `Sequelize`) con las mismas variables de entorno y el mismo fallo-cerrado en producción cuando falta `REPORTS_DATABASE_USER`

#### Scenario: El report-engine preserva el scope por tenant y la whitelist

- **WHEN** `report-query.builder`/`report-preflight` ejecutan una consulta de reporte vía cliente `pg`
- **THEN** cada tabla del cubo sigue scopeada por tenant (`BR-REPORT-001`) y la selección sigue validada contra la whitelist del cubo (`BR-REPORT-002`)

#### Scenario: El advisory-lock del scheduler de northwind preserva la exclusión mutua

- **WHEN** `northwind-stock.scheduler` toma su advisory-lock vía cliente `pg`
- **THEN** la exclusión mutua del scheduler se mantiene idéntica a la del SQL crudo Sequelize

#### Scenario: La introspección pg_proc de tools sigue funcionando

- **WHEN** los servicios de `procedure`/`migration` de `tools` introspeccionan `pg_proc` para instalar/versionar funciones
- **THEN** la introspección corre vía cliente `pg` con el mismo resultado que con `@InjectConnection` de Sequelize

### Requirement: Limpieza de idioms `dataValues` de Sequelize

El código hand-written SHALL sustituir todo acceso a `instance.dataValues`/`_previousDataValues` (internos de Sequelize) por el acceso plano a la fila que devuelve `.returning()` del motor Drizzle.

#### Scenario: Un handler deja de leer dataValues

- **WHEN** un handler leía `instance.dataValues` de una entidad Sequelize
- **THEN** el port lee la fila plana devuelta por el write/read del motor Drizzle, sin referenciar internos de Sequelize
