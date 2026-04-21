## Context

`frontend/src/@aurora/modules/graphql/` currently exposes 8 composables with the naming convention `useGraphqlX`. Each one colocates three responsibilities in a single function body: it performs the GraphQL call (via `inject(Apollo).query/mutate`), it projects the result via `parseGqlFields` + `map`, and it mirrors the result into private signals (`pagination`, `loading`, `item`, etc.) that are returned as `.asReadonly()` projections.

This design works for the primary consumer — Angular components that live through a lifecycle and benefit from having signals available for template reactivity. It works *by accident* for `ResolveFn` resolvers, which need only the underlying `Observable` and discard the signals the moment the navigation resolves. Resolvers currently call `useGraphqlPaginate(...).paginate(...)` and throw away two signals that were uselessly instantiated and written to. The resolver path also has no guard against future additions to composables — adding `effect()` or any API that requires a component-scoped `DestroyRef` would break resolvers silently, because `ResolveFn` runs in the router's injection context, not the component's.

The aurora-catalyst-cli generator emits resolvers for every generated module; only `iam/tag` exists today, but more are imminent. Fixing the layering now, while only one consumer must be migrated, has negligible cost. Fixing it after N generated modules materialize costs N migrations.

The codebase already exhibits the distinction implicitly: `tag.resolvers.ts` calls primitive composables (`useGraphqlPaginate`, `useGraphqlFindById`), while `tag-list.component.ts` and `tag-detail.component.ts` call the facades (`useGraphqlList`, `useGraphqlDetail`). What's missing is an explicit layer for "just the call", with a name that advertises the contract.

## Goals / Non-Goals

**Goals:**
- Extract the call portion of each composable into a pure function that returns `Observable<T>` only.
- Let composables keep their public API and become thin wrappers that add signals on top of a fetcher.
- Remove the implicit "must be called from a component" contract from the codepath that resolvers take.
- Establish a naming convention that scales as new composables and fetchers are added: a clear mental model of `fetchers/` (how: the call) vs `composables/` (where: the component).
- Preserve zero breaking change for components that import `useGraphqlX`.

**Non-Goals:**
- Extending the CLI generator templates — that's a downstream follow-up commit in the aurora-catalyst-cli repo.
- Writing the data-layer skill (`catalyst-data-layer`) — that's SPEC-03b, a separate proposal.
- Migrating modules beyond `iam/tag` — no other modules are generated yet.
- Changing the `buildSearchWhere / buildFilterWhere / buildSortOrder` helpers or their location under `@aurora/components/data-table/lib/`.

## Decisions

### Decision 1: Naming — `queryX / mutateX` over `fetchX / runX`, one verb per underlying GraphQL operation

Reads use `queryPaginate`, `queryFindById`, `queryFind`, `queryGet`. Writes use `mutateCreate`, `mutateUpdate`, `mutateDeleteById`.

**Rationale**: the frontend is coupled to GraphQL and the team already thinks in `query / mutation` at the Apollo layer. Using this vocabulary keeps the mental model in a single language — no translation step from `fetch` or `run` back to `query/mutation` when reading or writing code. The folder name `fetchers/` carries the "call" semantics (equivalent to `fetch()` from the JS API, which covers both GET and POST), while the function names carry the GraphQL operation semantics (read vs write). Each level describes a different dimension; there is no collision.

The `find` / `get` split is deliberate and mirrors the aurora-catalyst-cli's generated GraphQL surface: `findQuery` always projects a single `object:` key, while `getQuery` always projects a plural `objects:` key. Collapsing them into a single fetcher (earlier draft: `queryMany`) would have forced a translation step between the fetcher name and the generated GraphQL file the user opens — exactly the mental burden the layer is meant to eliminate.

**Alternatives considered**:
- `fetch / mutate`: `fetch` is less precise than `query` in a GraphQL context and adds a mental step.
- `run*`: neutral but invented; has no resonance with any other concept in the stack.
- Single `queryMany` replacing both `queryFind` and `queryGet`: rejected — the generator emits two distinct queries with different cardinality; collapsing them would strip a semantic distinction the backend already encodes.

### Decision 2: Folder location — `@aurora/modules/graphql/fetchers/`

The fetchers live under the same module barrel as the composables, in a sibling folder.

**Rationale**: `fetchers/` and `composables/` are two aspects of the same concern (GraphQL data access). Splitting them into separate module roots (e.g., `@aurora/modules/graphql-fetchers/`) would suggest they are independent when in fact the composables depend on the fetchers. A sibling folder captures the dependency without duplication and keeps a single import path (`@aurora`) for consumers.

### Decision 3: Composables re-export the contract; fetchers become the inner implementation

Each primitive composable keeps its entire public API. Internally, the body is reduced to three steps: create signals, invoke the fetcher, `tap` the result into the signals. Facade composables (`useGraphqlList`, `useGraphqlDetail`) compose primitive composables as they do today — no changes needed.

**Exception — `useGraphqlFind`**: the pre-refactor `useGraphqlFind` composable was misaligned with its name — it returned `T[]` and exposed a `findAll()` method, which is "get many" semantics, not "find one". It had no consumers at refactor time. We take the opportunity to realign it to `queryFind` (single result, `T | null`) and introduce a new `useGraphqlGet` for the plural case backed by `queryGet`. This removes the semantic mismatch without touching any downstream code.

**Rationale**: consumers never see the refactor for any previously consumed composable. No migration sprint across components. The composable public surface is preserved exactly for `useGraphqlPaginate`, `useGraphqlFindById`, `useGraphqlCreate`, `useGraphqlUpdate`, `useGraphqlDeleteById`, `useGraphqlList`, `useGraphqlDetail`.

**Alternatives considered**:
- Deprecate composables and force consumers to the new fetcher API. Rejected: breaks zero-cost migration; fetchers and composables have different contracts, and components really do want signals.
- Add a flag (`{ mode: 'one-shot' }`) to composables. Rejected: mixes responsibilities into a single API; makes the signal-returning shape dishonest when in one-shot mode.
- Keep `useGraphqlFind` at `T[]` / `findAll` and make the fetcher match. Rejected: the generated GraphQL surface is the ground truth, and `findQuery` returns a single object. The composable name and the GraphQL it wraps must agree.

### Decision 4: Resolvers migrate to fetchers with config destructuring

Resolvers consume `queryPaginate` / `queryFindById` directly and destructure the fields they need from the module's generated config object (`TAG_LIST_CONFIG`, `TAG_DETAIL_CONFIG`). They do not import the underlying GraphQL documents separately.

**Rationale**: the config object already exists as the single source of truth for components. Consuming it in the resolver removes duplication between resolver and component (same query, same key, same fields). Destructuring (as opposed to passing the whole config to a facade `useGraphqlList(TAG_LIST_CONFIG)`) keeps the resolver honest about what it needs: a paginated query, nothing else — no delete mutation, no state.

**Alternatives considered**:
- Resolver calls `useGraphqlList<IamTag>(TAG_LIST_CONFIG).paginate(...)`. Rejected: instantiates a `deleteComposable` that the resolver never uses; resolver implicitly "knows how to delete tags", which is a lie.
- Resolver imports primitive fields from `tag.graphql.ts` directly (current behavior). Rejected: leaves duplication between config and resolver; config is supposed to be single source of truth.

### Decision 5: Fetcher signature mirrors the current positional arguments of the composables

The first fetchers keep positional args `(statement, key, fields?, variables?)` instead of a config-object `(config)`. This matches what the composables already pass down.

**Rationale**: passing a config object from the composable would require the composable to either build one on the fly or accept one from the outside — both force API changes. Positional args let the internal delegation be a direct forwarding of the composable's own arguments. Consumers that want to pass a config object can always destructure on their side (as resolvers will).

**Alternatives considered**:
- Fetchers accept a config object. Rejected for this iteration: would add friction in the composable refactor. May be revisited if a consumer demonstrates need.

## Risks / Trade-offs

- **Risk**: a hidden dependency on signals exists in a composable test. → **Mitigation**: run `pnpm front:test` after each composable refactor; existing composable tests are the ground truth for public API compatibility.

- **Risk**: forgetting to re-export a fetcher from the module barrel. → **Mitigation**: the tasks list explicitly includes the barrel update; an explicit scenario in the spec mandates public visibility.

- **Trade-off**: two layers instead of one increases surface area. → Acceptance: this is exactly what SRP buys — each layer answers a different question, and the skill (SPEC-03b) documents when each is used.

- **Trade-off**: the aurora-catalyst-cli templates are not updated in this change. → Acceptance: cross-repo work is intentionally split. A downstream commit in the CLI repo will update the `*.resolvers.ts.eta` template to emit `queryX` imports. Not doing that update immediately is fine because no new modules are being generated while this refactor is in progress.

## Migration Plan

1. Land the fetchers folder and refactor the composables behind the public API. Run tests.
2. Migrate `iam/tag` resolvers (`tag.resolvers.ts`) to use `queryPaginated` / `queryById` with config destructuring. Run tests and a manual smoke on the tag list and tag detail routes.
3. Update `aurora-catalyst-cli` in a separate commit: `*.resolvers.ts.eta` template emits `queryPaginated` / `queryById` imports.

**Rollback**: if a regression appears, the composable public API is preserved, so reverting the resolver migration alone is sufficient to restore the prior behavior. The fetcher code itself is additive and can remain in place.
