# graphql-data-access

## Purpose

Defines the two-layer GraphQL data-access model under `frontend/src/@aurora/modules/graphql/`: a pure one-shot call layer (`fetchers/`) that returns `Observable<T>` without touching signals or component lifecycle, and a stateful composable layer (`useGraphqlX`) that wraps each fetcher with lifecycle-aware state. Specifies the fetcher ↔ composable mapping, the resolver consumption rules, and the public module index contract.
## Requirements
### Requirement: Pure call layer (fetchers)

The `@aurora/modules/graphql/fetchers/` folder SHALL expose one-shot functions that perform a GraphQL operation and return an `Observable<T>` only. Fetchers MUST NOT create, read, or write Angular signals; MUST NOT hold any local state beyond the scope of the call; and MUST NOT depend on APIs that require a component execution context. The only Angular injection used MUST be `inject(Apollo)`.

The fetchers exposed in v1 are:
- `queryPaginate<T>(statement, key, fields?, variables?)` — paginated list read. Returns `Observable<DataTableData<T>>`.
- `queryFindById<T>(statement, key, id, fields?, variables?)` — single-record read by id. Returns `Observable<T | null>`.
- `queryFind<T>(statement, key, fields?, variables?)` — single-record read matching criteria. Returns `Observable<T | null>`.
- `queryGet<T>(statement, key, fields?, variables?)` — unpaginated multi-record read. Returns `Observable<T[]>`.
- `mutateCreate(statement, payload, headers?)` — single-row create.
- `mutateInsert(statement, payload, headers?)` — bulk-row create. Variables: `{ payload: object[] }`. Designed for pivot aggregates with bulk insert mutations.
- `mutateUpdate(statement, payload, headers?)` — update.
- `mutateDeleteById(statement, id, headers?)` — single-PK delete. Variables: `{ id: string }`.
- `mutateDeleteByKeys(statement, keys, headers?)` — composite-key delete. Variables: `keys` spread directly. Designed for pivot aggregates whose primary key is multi-column.
- `mutateDelete(statement, query, constraint?, headers?)` — where-based bulk delete. Variables: `{ query, constraint? }`. Designed for pivot aggregates con bulk delete.

Fetchers se quedan en `@aurora/modules/graphql/fetchers/` (no migran a `@aurora/composables/`) porque son funciones puras, NO composables.

#### Scenario: Fetcher is consumed from a router resolver

- **WHEN** a `ResolveFn` calls `queryPaginate<T>(statement, key, fields, { query: {...} })`
- **THEN** it returns an `Observable<DataTableData<T>>` whose emission resolves the navigation
- **AND** no Angular signal is created anywhere in the resolver code path

#### Scenario: mutateInsert sends payload as bulk array

- **WHEN** a caller invokes `mutateInsert(insertMutation, [{a:1},{a:2}])`
- **THEN** the call sends `variables: { payload: [{a:1},{a:2}] }` and returns `Observable<FetchResult>`

#### Scenario: mutateDeleteByKeys spreads composite key into variables

- **WHEN** a caller invokes `mutateDeleteByKeys(deleteByIdMutation, { permissionId: 'p', roleId: 'r' })`
- **THEN** the call sends `variables: { permissionId: 'p', roleId: 'r' }` (the keys object spread directly) and returns `Observable<FetchResult>`

#### Scenario: mutateDelete sends a where query

- **WHEN** a caller invokes `mutateDelete(deleteMutation, { where: { roleId: 'r' } })`
- **THEN** the call sends `variables: { query: { where: { roleId: 'r' } }, constraint: undefined }`

### Requirement: Stateful composable layer delegates to fetchers

Cada atom `useGraphqlX` SHALL delegar su llamada GraphQL al fetcher correspondiente. La responsabilidad del atom se limita a state lifecycle (`loading` signal + `tap` para apagarlo) sobre el `Observable` del fetcher. Los atoms NO SHALL re-implementar la llamada (no `apollo.query` / `apollo.mutate` duplicado).

Composable-to-fetcher mapping (post-relocate):
- `useGraphqlPaginate` → `queryPaginate`
- `useGraphqlGet` → `queryGet`
- `useGraphqlFind` → `queryFind`
- `useGraphqlFindById` → `queryFindById`
- `useGraphqlCreate` → `mutateCreate`
- `useGraphqlInsert` → `mutateInsert`
- `useGraphqlUpdate` → `mutateUpdate`
- `useGraphqlDeleteById` → `mutateDeleteById`
- `useGraphqlDeleteByKeys` → `mutateDeleteByKeys`
- `useGraphqlDelete` → `mutateDelete`

Los presets graphql (`useGraphqlList`, `useGraphqlDetail`, `useAggregateShell`) SHALL componer atoms graphql (no llamar fetchers directamente).

#### Scenario: Primitive atom delegates to its fetcher

- **WHEN** `useGraphqlPaginate<T>(statement, key, fields?)` is invoked and its `paginate(variables)` method is called
- **THEN** it invokes `queryPaginate<T>(statement, key, fields, variables)` under the hood
- **AND** the returned object shape `{ paginate, pagination, loading }` is byte-for-byte compatible with the pre-relocate API

#### Scenario: useGraphqlList preset composes its atoms

- **WHEN** `useGraphqlList<T>(config)` is invoked
- **THEN** it internally composes `useGraphqlPaginate<T>(...)` and `useGraphqlDeleteById(...)`
- **AND** does NOT call fetchers directly — el binding pasa por los atoms

#### Scenario: useGraphqlDetail preset composes findById + create + update atoms

- **WHEN** `useGraphqlDetail<T>(config)` is invoked
- **THEN** internamente compone `useGraphqlFindById`, `useGraphqlCreate`, y `useGraphqlUpdate`
- **AND** la firma pública del retorno se preserva contra el código pre-relocate

#### Scenario: useAggregateShell preset composes list + detail

- **WHEN** `useAggregateShell<T>(config)` is invoked
- **THEN** internamente compone `useGraphqlList` y `useGraphqlDetail`
- **AND** la firma de retorno se preserva contra el código pre-relocate (movido desde `@aurora/lib/`)

### Requirement: Resolvers consume fetchers with config destructuring

Router resolvers (`*.resolvers.ts`) generated or hand-written for aurora-catalyst modules SHALL use fetchers for one-shot data pre-loads. When a module has a generated configuration object (`TAG_LIST_CONFIG`, `TAG_DETAIL_CONFIG`, etc.), the resolver MUST destructure the required fields from that configuration rather than importing the underlying GraphQL documents separately, so that the configuration is a single source of truth shared with the component.

#### Scenario: List resolver uses queryPaginate with config destructuring

- **WHEN** a generated `*ListResolver` pre-loads the first page of a list
- **THEN** it destructures `{ queryPagination, paginationKey, fields }` from the module's `*_LIST_CONFIG`
- **AND** it calls `queryPaginate<T>(queryPagination, paginationKey, fields, { query: { offset, limit, order } })`
- **AND** it returns the observable directly to the router

#### Scenario: Detail resolver uses queryFindById with config destructuring

- **WHEN** a generated `*DetailResolver` pre-loads a single record by id
- **THEN** it destructures the required fields from the module's `*_DETAIL_CONFIG`
- **AND** it calls `queryFindById<T>(...)`
- **AND** no composable is invoked in the resolver path

### Requirement: Public module index exports fetchers

The barrel file `frontend/src/@aurora/modules/graphql/index.ts` SHALL re-export every fetcher from `fetchers/index.ts` (incluidos los nuevos `mutateInsert`, `mutateDeleteByKeys`, `mutateDelete`). Composables (atoms y presets) ya NO se re-exportan desde este barrel — se importan desde `@aurora/composables/` o el alias raíz `@aurora`.

#### Scenario: Fetcher is importable from the public alias

- **WHEN** a consumer writes `import { queryPaginate, mutateInsert, mutateDeleteByKeys, mutateDelete } from '@aurora';`
- **THEN** all four imports resolve successfully to their respective fetcher implementations

### Requirement: GraphQL composables relocate to `@aurora/composables/`

Los composables `useGraphqlX` SHALL vivir bajo `@aurora/composables/` siguiendo la separación atom/preset:

- **Atoms** (`@aurora/composables/atoms/graphql/`): un atom por operación graphql, cada uno delega en su fetcher correspondiente. Inventario:
  - `useGraphqlPaginate` → `queryPaginate`
  - `useGraphqlGet` → `queryGet`
  - `useGraphqlFind` → `queryFind`
  - `useGraphqlFindById` → `queryFindById`
  - `useGraphqlCreate` → `mutateCreate`
  - `useGraphqlInsert` → `mutateInsert` (NUEVO — bulk create)
  - `useGraphqlUpdate` → `mutateUpdate`
  - `useGraphqlDeleteById` → `mutateDeleteById`
  - `useGraphqlDeleteByKeys` → `mutateDeleteByKeys` (NUEVO — composite-key delete)
  - `useGraphqlDelete` → `mutateDelete` (NUEVO — where-based bulk delete)

- **Presets** (`@aurora/composables/presets/`): orquestadores que componen atoms graphql. Inventario:
  - `useGraphqlList` → compone `useGraphqlPaginate` + `useGraphqlDeleteById`
  - `useGraphqlDetail` → compone `useGraphqlFindById` + `useGraphqlCreate` + `useGraphqlUpdate`
  - `useAggregateShell` → compone `useGraphqlList` + `useGraphqlDetail` (movido desde `@aurora/lib/`)

`@aurora/modules/graphql/composables/` SHALL quedar VACÍO de archivos `.ts` propios tras la migración. SHALL mantener un `index.ts` de compatibilidad transitoria que re-exporta desde `@aurora/composables/atoms/graphql/` y `@aurora/composables/presets/`, marcado con un comentario "deprecated: import from `@aurora` directly".

#### Scenario: Atom is importable from the alias root

- **WHEN** a consumer writes `import { useGraphqlPaginate, useGraphqlGet, useGraphqlInsert, useGraphqlDeleteByKeys, useGraphqlDelete } from '@aurora';`
- **THEN** all imports resolve successfully

#### Scenario: Preset is importable from the alias root

- **WHEN** a consumer writes `import { useGraphqlList, useGraphqlDetail, useAggregateShell } from '@aurora';`
- **THEN** all imports resolve to the relocated presets without consumer changes

#### Scenario: Each atom delegates to its fetcher without re-implementing the call

- **WHEN** se inspecciona el código de cualquier atom graphql
- **THEN** el cuerpo del atom solo: (a) crea signals (`loading`), (b) llama al fetcher correspondiente con `runInInjectionContext`, (c) `tap` para apagar `loading`. NO contiene `apollo.query` ni `apollo.mutate` directamente.

#### Scenario: Existing imports continue to work via transitional barrel

- **WHEN** un consumer interno del repo tenía `import { useGraphqlList } from '@aurora/modules/graphql/composables';` (path interno, no alias)
- **THEN** la import sigue resolviendo via el `index.ts` de compatibilidad
- **AND** el comentario en ese barrel marca el path como deprecated en favor de `@aurora` (alias root)

