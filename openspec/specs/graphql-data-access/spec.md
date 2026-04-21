# graphql-data-access

Defines the two-layer GraphQL data-access model under `frontend/src/@aurora/modules/graphql/`: a pure one-shot call layer (`fetchers/`) that returns `Observable<T>` without touching signals or component lifecycle, and a stateful composable layer (`useGraphqlX`) that wraps each fetcher with lifecycle-aware state. Specifies the fetcher ↔ composable mapping, the resolver consumption rules, and the public module index contract.

## Requirements

### Requirement: Pure call layer (fetchers)

The `@aurora/modules/graphql/fetchers/` folder SHALL expose one-shot functions that perform a GraphQL operation and return an `Observable<T>` only. Fetchers MUST NOT create, read, or write Angular signals; MUST NOT hold any local state beyond the scope of the call; and MUST NOT depend on APIs that require a component execution context (e.g., `DestroyRef`, `afterNextRender`, `effect`). The only Angular injection used MUST be `inject(Apollo)`.

The fetchers exposed in v1 are:
- `queryPaginate<T>(statement, key, fields?, variables?)` — paginated list read. Returns `Observable<DataTableData<T>>`.
- `queryFindById<T>(statement, key, id, fields?, variables?)` — single-record read by id. Returns `Observable<T | null>`.
- `queryFind<T>(statement, key, fields?, variables?)` — single-record read matching criteria (mirrors the generated `findQuery` / `object:` key). Returns `Observable<T | null>`.
- `queryGet<T>(statement, key, fields?, variables?)` — unpaginated multi-record read (mirrors the generated `getQuery` / `objects:` key). Returns `Observable<T[]>`.
- `mutateCreate(statement, payload, headers?)` — create mutation.
- `mutateUpdate(statement, payload, headers?)` — update mutation.
- `mutateDeleteById(statement, id, headers?)` — delete-by-id mutation.

#### Scenario: Fetcher is consumed from a router resolver

- **WHEN** a `ResolveFn` calls `queryPaginate<T>(statement, key, fields, { query: {...} })`
- **THEN** it returns an `Observable<DataTableData<T>>` whose emission resolves the navigation
- **AND** no Angular signal is created anywhere in the resolver code path
- **AND** the call does not rely on any component lifecycle API

#### Scenario: Fetcher is consumed from a composable

- **WHEN** a composable (`useGraphqlX`) calls its corresponding fetcher internally
- **THEN** the fetcher returns the same `Observable<T>` it would return from any other caller
- **AND** the composable is responsible for subscribing/tapping to update its own signals

#### Scenario: Fetcher has a pure contract

- **WHEN** the fetcher implementation is inspected
- **THEN** it contains no `signal()`, `computed()`, `effect()`, `DestroyRef`, `afterNextRender`, or any construct whose correctness depends on being invoked from a component

#### Scenario: Find-vs-Get read semantics mirror the generated GraphQL surface

- **WHEN** the aurora-catalyst-cli generates a module's `*.graphql.ts` it emits a `findQuery` (single object under `object:`) and a `getQuery` (multiple objects under `objects:`)
- **THEN** `queryFind` consumes `findQuery` and emits `Observable<T | null>`
- **AND** `queryGet` consumes `getQuery` and emits `Observable<T[]>`
- **AND** each fetcher preserves the singular / plural contract of the underlying GraphQL operation

### Requirement: Stateful composable layer delegates to fetchers

Each composable `useGraphqlX` SHALL delegate its underlying GraphQL call to the corresponding fetcher in `@aurora/modules/graphql/fetchers/`. The composable's responsibility is restricted to adding lifecycle-aware state (signals, loading flags, readonly projections) on top of the fetcher's `Observable`. Composables MUST NOT re-implement the call (no duplicated `apollo.query` / `apollo.mutate` in the composable body).

Composable-to-fetcher mapping (v1):
- `useGraphqlPaginate` → `queryPaginate`
- `useGraphqlFindById` → `queryFindById`
- `useGraphqlFind` → `queryFind` (single result)
- `useGraphqlGet` → `queryGet` (multiple results)
- `useGraphqlCreate` → `mutateCreate`
- `useGraphqlUpdate` → `mutateUpdate`
- `useGraphqlDeleteById` → `mutateDeleteById`

The refactor MUST preserve the public API of each **previously released** composable (`useGraphqlPaginate`, `useGraphqlFindById`, `useGraphqlCreate`, `useGraphqlUpdate`, `useGraphqlDeleteById`, `useGraphqlList`, `useGraphqlDetail`) so that no component consumer requires changes. `useGraphqlFind` is realigned to the new semantics (returns `T | null` instead of `T[]`) because it had no consumers at the time of the refactor; the plural case is served by the new `useGraphqlGet`.

#### Scenario: Primitive composable delegates to its fetcher

- **WHEN** `useGraphqlPaginate<T>(statement, key, fields?)` is invoked and its `paginate(variables)` method is called
- **THEN** it invokes `queryPaginate<T>(statement, key, fields, variables)` under the hood
- **AND** it wraps the returned observable with a `tap(...)` that writes to the composable's internal `pagination` and `loading` signals
- **AND** the returned object shape `{ paginate, pagination, loading }` is byte-for-byte compatible with the pre-refactor API

#### Scenario: Facade composable still composes primitive composables

- **WHEN** `useGraphqlList<T>(config)` is invoked
- **THEN** it internally composes `useGraphqlPaginate<T>(...)` and `useGraphqlDeleteById(...)`
- **AND** it exposes the same `{ paginate, pagination, deleteById, loading }` it exposed before this change

#### Scenario: Public exports are preserved

- **WHEN** a component imports `useGraphqlList`, `useGraphqlDetail`, or any other previously released `useGraphqlX` from `@aurora`
- **THEN** the import resolves to the refactored composable with an identical public signature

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

The barrel file `frontend/src/@aurora/modules/graphql/index.ts` SHALL re-export every fetcher from `fetchers/index.ts` alongside the existing composable exports, so that consumers can import either layer from `@aurora` using the same import path.

#### Scenario: Fetcher is importable from the public alias

- **WHEN** a consumer writes `import { queryPaginate } from '@aurora';`
- **THEN** the import resolves successfully to the fetcher implementation

#### Scenario: Composables keep the same public path

- **WHEN** a consumer writes `import { useGraphqlList } from '@aurora';`
- **THEN** the import resolves to the refactored composable without any code change on the consumer side
