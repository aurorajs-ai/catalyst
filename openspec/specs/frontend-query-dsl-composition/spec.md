# frontend-query-dsl-composition Specification

## Purpose

Above the builder library sits a composition layer — `usePaginatedDataTable`, `usePivotMembership`, `useAsyncSearchList` in `@aurora/composables/` and `@aurora/lib/` — plus a handful of hand-written production components and widgets (`role-detail`, `iam.widgets`, `hub-launchpad`, `o-auth.widgets`) that build queries directly rather than through a generated data-table. Both layers combined Sequelize-shaped fragments with bracketed logical operators (`{ [Operator.and]: [...] }`, `{ [Operator.or]: [...] }`), which broke the same way the builders did once the backend stopped accepting that wire shape. This capability ports that composition to the Aurora Query DSL's bare logical keys (`and`, `or`) and bare comparison keys (`eq`, `in`, …), while preserving every piece of composition semantics that existing behavior depends on — AND-composing search/filter/constraint, resetting pagination on search/filter changes, deduping `link` calls, and keeping the exact rows that business rule `BR-HUB-APP-016` (launchpad visibility) is built on. The port is 1:1 in observable result: same rows in, same rows out, different wire shape.

## Requirements

### Requirement: Port de la composición de `where` en `usePaginatedDataTable` a claves desnudas

`usePaginatedDataTable` SHALL componer los `where` de search, filter y constraint usando la clave lógica **desnuda** `{ and: [...] }` del Aurora Query DSL en lugar de `{ [Operator.and]: [...] }`, y MUST preservar la semántica de composición existente: search+filter+constraint se combinan con AND, y en cambios de search/filter la paginación se resetea a `pageIndex: 0` antes del refetch.

#### Scenario: Search y filter se combinan con `and` desnudo

- **WHEN** hay a la vez un `where` de búsqueda y uno de filtros
- **THEN** el input de fetch los combina como `{ and: [searchWhere, filterWhere] }` con la clave `and` desnuda

#### Scenario: El constraint externo se ANDea con el `where` de usuario

- **WHEN** el composable recibe un `constraint()` y además hay `where` de usuario
- **THEN** el resultado es `{ and: [constraintWhere, userWhere] }` desnudo, preservando el reset de página en cambios de search/filter

#### Scenario: El nodo de relaciones da forma a los hijos, no filtra

- **WHEN** el composable arma la query con columnas que declaran relación
- **THEN** las relaciones se pasan como el nodo `relations` del DSL (dar forma a hijos), no como un árbol `include` Sequelize

### Requirement: Port del unlink compuesto de `usePivotMembership` a `or` desnudo

`usePivotMembership.unlink` SHALL construir el `where` del borrado bulk de claves compuestas usando la clave lógica **desnuda** `{ or: [...] }` del DSL en lugar de `{ [Operator.or]: [...] }`. El caso de un solo id MUST seguir emitiéndose plano (sin envolver en `or`), con hojas `{ eq: ... }` — la igualdad de escalar desnudo (`{ campo: valor }`) NO es DSL válido: el validador whitelist de F3 exige la hoja de operador. La deduplicación silenciosa de `link` MUST preservarse. *(Enmendado en apply: la redacción original decía «igualdad plana `{ parentField: id }`», que contradice la gramática del DSL.)*

#### Scenario: El unlink de múltiples ids usa `or` desnudo

- **WHEN** se desvinculan varios ids hijos a la vez
- **THEN** el `where` del delete es `{ or: [{ parentField: { eq: id }, childField: { eq: cid } }, ...] }` con la clave `or` desnuda y hojas `eq`

#### Scenario: El unlink de un solo id usa igualdad plana

- **WHEN** se desvincula un único id hijo
- **THEN** el `where` es plano `{ parentField: { eq: id }, childField: { eq: cid } }`, sin envolver en `or`

### Requirement: Port de `useAsyncSearchList` sobre los builders DSL

`useAsyncSearchList` SHALL construir sus queries de opción vía los builders portados (`buildSearchWhere`, `buildSortOrder`) de modo que emita la forma del Aurora Query DSL, sin lógica de query propia en formato Sequelize. La heurística de paginación (`hasMore`, offset por página) MUST permanecer sin cambios.

#### Scenario: La búsqueda del combobox produce un `where` DSL

- **WHEN** `onSearch(q)` dispara un fetch
- **THEN** el `where` se construye con `buildSearchWhere` portado (claves desnudas) y el `order` con `buildSortOrder` portado (`[{field,dir}]`)

### Requirement: Port de los usos de query escritos a mano a claves desnudas del DSL

Los componentes y widgets de producción que construyen queries a mano SHALL portar sus operadores en corchetes a las claves **desnudas** del DSL, preservando el resultado observable. `role-detail.component.ts` (`{ id: { in: [...] } }`), `iam.widgets.ts` y `hub-launchpad.component.ts` (`{ isActive: { eq: true } }`), y `o-auth.widgets.ts` (`order: [{ field: 'createdAt', dir: 'desc' }]`) MUST dejar de importar `Operator` de `@aurorajs.dev/core-front` para construir queries.

#### Scenario: El filtro `in` de role-detail usa clave desnuda

- **WHEN** `role-detail` filtra por `id` contra el conjunto de ids vinculados
- **THEN** emite `{ id: { in: [...] } }`, no `{ id: { [Operator.in]: [...] } }`

#### Scenario: El filtro de cuentas/apps activas usa `eq` desnudo

- **WHEN** `iam.widgets` o `hub-launchpad` filtran por `isActive`
- **THEN** emiten `{ isActive: { eq: true } }`, preservando qué filas casan (`BR-HUB-APP-016` se mantiene)

#### Scenario: El orden hard-coded de o-auth.widgets usa la forma objeto

- **WHEN** `o-auth.widgets` ordena por `createdAt` descendente
- **THEN** emite `order: [{ field: 'createdAt', dir: 'desc' }]`, no `order: [['createdAt', 'DESC']]`

#### Scenario: El fixture grid-select se corrige a la hoja eq del DSL

- **WHEN** el fixture `grid-select-multiple-elements` declaraba `constraint: () => ({ where: { roleId: id } })`
- **THEN** se corrige a `constraint: () => ({ roleId: { eq: id } })` — la igualdad de escalar desnudo NO es DSL válido (el validador exige `{ eq: ... }`) y el anidado `{ where: ... }` era un bug preexistente del fixture (el config espera la cláusula where directamente). *(Enmendado en apply; la redacción original asumía «idéntica en ambos formatos».)*

### Requirement: `useAsyncSearchList` sends an optional relations node on every page

`useAsyncSearchList` SHALL accept an optional `relations` node in its configuration, with the same DSL shape `useGraphqlPaginate` accepts, and SHALL send it in the query of every search and every load-more request. When `relations` is not configured, the query SHALL be exactly the one sent today.

#### Scenario: Search sends the relations

- **WHEN** the list is configured with `relations: { tenant: true }` and `onSearch('acme')` fires
- **THEN** the paginate query carries `relations: { tenant: true }` together with the search `where`, `offset: 0`, `limit` and `order`

#### Scenario: Load more sends the relations

- **WHEN** the same list then runs `onLoadMore()`
- **THEN** the paginate query of the next page carries `relations: { tenant: true }` together with the new `offset`

#### Scenario: No relations configured leaves the query unchanged

- **WHEN** the list is configured without `relations` and runs a search and a load more
- **THEN** neither query carries a `relations` key, and both are equal to the queries sent before this option existed
