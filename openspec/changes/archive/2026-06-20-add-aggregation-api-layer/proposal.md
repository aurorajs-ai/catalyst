## Why

The codegen emits the `@app` layer (handler/service) for the aggregation operations `count`, `sum`, `max`, and `min`, but never emits the `@api` layer that would expose them — no GraphQL resolver, no REST controller, no query in the `.graphql` schema. This is original framework design inherited from `aurora-cli`, not a port regression: aggregations were always modeled as internal CQRS query handlers with no public surface. As a result, frontend consumers (e.g. dashboard stat-widgets) cannot call `count`/`sum`/`max`/`min` even though the application-layer handler exists, and must fall back to `paginate(limit: 0).total` as a stopgap.

## What Changes

- Emit a **GraphQL resolver** and a **REST controller** for `count`, `sum`, `max`, and `min` in every aggregate `@api` module, mirroring the existing `paginate`/`get` emission. Default-on; suppressible per-aggregate via `excludedOperations`.
- Add the corresponding **`Query` fields** to the generated `.graphql` schema:
  - `<bc>Count<Module>(query: QueryStatement, constraint: QueryStatement): Int`
  - `<bc>Sum<Module>(field: String!, query: QueryStatement, constraint: QueryStatement): Float`
  - `<bc>Max<Module>(field: String!, ...): Float` and `<bc>Min<Module>(field: String!, ...): Float`
- Generate the **missing `@app` handlers** for `sum`/`max`/`min` (today only a service exists; `count` already has handler + service), so each resolver/controller can inject a Handler exactly as `paginate` does.
- Reuse `@Auth('<bc>.<module>.get')` for all four operations (no new permissions, no change to permission seeding).
- Register the new resolvers/controllers automatically through the existing `@api/<module>/index.ts` barrel (`...ApiResolvers` / `...ApiControllers` arrays) under `isAllowPath` guards.
- Extend `OPERATIONS_PATTERN_PATHS` in `path-allowed.ts` with the new `@api` controller/resolver paths for `count`/`sum`/`max`/`min` so `excludedOperations` can suppress the full vertical (not just the `@app` slice).
- Zero-row semantics: `count` returns `0`; `sum`/`max`/`min` return `null`.

This change is **not breaking**: existing generated operations are untouched, and the new files are net-new in target projects.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
- `backend-module-generator`: adds a requirement that aggregation operations (`count`/`sum`/`max`/`min`) emit a full `@api` layer (resolver + controller + `.graphql` query + barrel registration + `excludedOperations` support), gated by `isAllowPath`, authorized via the module's `.get` permission.

## Impact

- **Templates (new):** `@api/__module_name__/resolvers/__bounded_context_name__-{count,sum,max,min}-__module_name__.resolver.ts.eta`; `@api/__module_name__/controllers/...-{count,sum,max,min}-...controller.ts.eta`; `@app/.../application/{sum,max,min}/...handler.ts.eta`.
- **Templates (edited):** `@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta` (new Query fields); `@api/__module_name__/index.ts.eta` (barrel arrays).
- **Generator code (edited):** `src/generator/utils/path-allowed.ts` (`OPERATIONS_PATTERN_PATHS`).
- **Runtime dependency:** none new — `aurora-core-back` repository already supports `count`/`sum`/`max`/`min`.
- **Rollout:** adopting these APIs in an existing generated project requires re-running `catalyst generate` followed by `catalyst origin review`; regen also surfaces any accumulated template drift (documented, not solved by this change).
- **Phase B (out of scope):** migrating stat-widgets from `paginate(limit:0)` to `count` and enabling `sum`/`max`/`min` widgets in `aurora-catalyst`.
- **Security follow-up (out of scope):** `sum`/`max`/`min` accept an arbitrary `field`; hardening (per-property aggregatable allowlist) is deferred — see `design.md`.
