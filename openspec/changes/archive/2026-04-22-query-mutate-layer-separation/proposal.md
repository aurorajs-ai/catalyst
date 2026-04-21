## Why

The current `@aurora/modules/graphql/` layer mixes two concerns in one place — the HTTP call to the GraphQL server and the stateful lifecycle of a component. Resolvers (`ResolveFn`) consume these composables to do one-shot fetches, which creates dead signals that nobody reads and couples the resolver to an implicit "component lifecycle" contract that breaks the moment any future refactor adds `effect()`, `DestroyRef`, or `afterNextRender()` to a composable.

With the aurora-catalyst-cli generator about to produce many more modules, each one would inherit this smell multiplicatively. Fixing the architecture now (only `iam/tag` is affected today) is cheap; fixing it later across N generated modules is not.

## What Changes

- Introduce a new `fetchers/` folder under `frontend/src/@aurora/modules/graphql/` exposing pure one-shot functions that return `Observable<T>` only — no signals, no state.
- Expose 7 fetchers using GraphQL vocabulary for the functions: `queryPaginate`, `queryFindById`, `queryFind`, `queryGet`, `mutateCreate`, `mutateUpdate`, `mutateDeleteById`. The `queryFind` / `queryGet` split mirrors the generated `findQuery` (single `object:`) vs `getQuery` (plural `objects:`) GraphQL operations.
- Refactor the existing composables so that each one internally delegates to its fetcher and only adds the `signal()` layer on top. Add a new `useGraphqlGet` composable to cover the plural-read semantics now owned by `queryGet`. Realign `useGraphqlFind` (which had no consumers) to return a single `T | null` instead of `T[]`, matching `queryFind`.
- Migrate `iam/tag` resolvers to consume `queryPaginate` / `queryFindById` directly, destructuring the fields from `TAG_LIST_CONFIG` / `TAG_DETAIL_CONFIG` (single source of truth shared with the component).
- Add unit tests for the new fetchers; keep composable tests green.
- Export fetchers from `@aurora/modules/graphql/index.ts` alongside composables.

## Capabilities

### New Capabilities
- `graphql-data-access`: the @aurora GraphQL data-access layer — both the pure one-shot call layer (fetchers) and the stateful composable layer (useGraphql*), plus the rules that govern when each is consumed (resolvers vs components).

### Modified Capabilities
<!-- None — this is a new capability; no existing spec is being modified. -->

## Impact

- **Code**: new folder `frontend/src/@aurora/modules/graphql/fetchers/` (7 files + index); internal refactor of 7 composables (the 2 facade composables `useGraphqlList` / `useGraphqlDetail` are re-tested only); new `useGraphqlGet` composable added; `useGraphqlFind` realigned to single-result semantics; `frontend/src/@aurora/modules/graphql/index.ts` gains the fetchers re-exports; `frontend/src/app/domains/admin/bounded-contexts/iam/tag/data-access/tag.resolvers.ts` is migrated.
- **API surface**: the composables' public API stays identical for every previously consumed composable. The new fetchers are added to the public `@aurora` export, so consumers may import them directly. `useGraphqlFind` had no consumers at refactor time, so its semantic realignment is safe.
- **Dependencies**: no new runtime dependencies.
- **Tests**: new unit tests for the 7 fetchers; existing composable tests must keep passing unchanged.
- **Downstream (out of scope for this change)**: `aurora-catalyst-cli` must update its template `*.resolvers.ts.eta` to emit `queryX/mutateX` imports instead of `useGraphqlX`. Tracked separately after this change is applied.
- **No breaking change** for any consumer of a previously released composable.
