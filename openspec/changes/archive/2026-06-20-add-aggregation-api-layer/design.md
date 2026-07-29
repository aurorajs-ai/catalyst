## Context

The Aurora backend codegen generates a CQRS-flavored vertical per operation. For the four aggregation operations the picture is split:

- `@app` (application layer) IS generated: `count` has a handler **and** a service; `sum`/`max`/`min` have **only** a service.
- `@api` (transport layer) is NOT generated: no resolver, no controller, no `Query` field in the `.graphql` SDL.

This was verified to be original framework design inherited from `aurora-cli` (the upstream `codegen/backend` template tree has the identical shape), not a regression introduced by the HBS→Eta port.

Two mechanisms combine to produce the gap:

1. **Emission is template-presence-driven.** `generateApiFiles()` in `src/generator/handlers/back.handler.ts` walks `templates/codegen/backend/@api/**` and emits whatever `.eta` files exist. There simply are no aggregation `@api` templates.
2. **`OPERATIONS_PATTERN_PATHS` in `src/generator/utils/path-allowed.ts`** maps `count`/`max`/`min`/`sum` to `@app`-only paths, while `create`/`delete`/`update`/etc. map to `@api` + `@app`. That is why `count` not appearing in `excludedOperations` is irrelevant — there was never an `@api` artifact to gate.

The reference shape to mirror is the `paginate` vertical: the resolver/controller injects the `@app` Handler directly (no `QueryBus`), carries `@Auth('<bc>.<module>.get')` when `hasOAuth`, and is auto-registered via the `@api/<module>/index.ts` barrel arrays that `code-writer.ts::declareBackApplicationItemsInModule` spreads into the NestJS module.

## Goals / Non-Goals

**Goals:**

- Emit a GraphQL resolver, a REST controller, and a `.graphql` `Query` field for `count`, `sum`, `max`, and `min`, default-on, suppressible via `excludedOperations`.
- Generate the missing `@app` handlers for `sum`/`max`/`min` so all four expose a Handler the transport layer can inject uniformly.
- Keep authorization consistent with existing read operations (`@Auth('<bc>.<module>.get')`).
- Make `excludedOperations` capable of suppressing the full `@api` + `@app` vertical for each aggregation.

**Non-Goals:**

- Phase B: migrating `aurora-catalyst` stat-widgets from `paginate(limit:0)` to `count`, or enabling `sum`/`max`/`min` widgets. This change only produces the destination endpoints.
- A per-property "aggregatable" allowlist or field hardening for `sum`/`max`/`min` (see Risks → deferred follow-up).
- A bespoke drift-reconciliation step (see Migration Plan — rides the existing `.origin` flow).
- New permission actions (`.count`, etc.) and any change to permission seeding.

## Decisions

**D1 — Mirror the `paginate` vertical; resolver/controller inject the `@app` Handler.**
The existing read operations inject a Handler by constructor and delegate in `main()`. We follow that exactly rather than introducing a `QueryBus` dispatch, keeping the new templates structurally identical to `paginate` and minimizing review surface. *Alternative considered:* inject the service directly for `sum`/`max`/`min` (skipping handler generation). Rejected — it would make the four operations structurally inconsistent and break the "resolver injects a Handler" invariant the barrel/module wiring assumes.

**D2 — Reuse `@Auth('<bc>.<module>.get')`.**
Seeded permission actions are `['access','get','create','update','upsert','delete']`; every read resolver (`paginate`/`get`/`find`/`getRaw`) already reuses `.get`. Aggregations are reads, so they reuse `.get` too. *Alternative considered:* a dedicated `.count` (and `.sum`/…) permission. Rejected — it requires editing the `addSeedPermissions` `actions` array, reseeding on every regen, and a permission migration across every existing project, for negligible benefit.

**D3 — Generate `@app` handlers for `sum`/`max`/`min`.**
`count` already has a handler; the other three have only a service whose `main(column, queryStatement?, constraint?, handlerMeta?)` calls `repository.<op>(column, {...})`. New handler templates accept `column`/`field` first, then the standard trailing args, and delegate to the service — symmetrical with the `count` handler (which has no field arg).

**D4 — Return types and field argument.**
`count` → `Int`, no field. `sum`/`max`/`min` → `Float`, required `field: String!`. `Float` is the safe superset for numeric aggregates (sums/extrema of decimals). The field is required because the repository methods require a `column`.

**D4b — Tenant `account` is a handler/transport concern, not a service one.**
Verified against the `paginate` vertical: the `account: IamAccountResponse` parameter is received by the handler (and the resolver/controller, via `@CurrentAccount()` + `@TenantConstraint()`) only when `hasTenant`, and is NOT forwarded to the service — the actual tenant filtering is applied by the `@TenantConstraint()` decorator rewriting the `constraint` argument. `count`'s handler already follows this; its service (correctly) has no `account`. Therefore: the aggregation **services are left untouched** (no `account`), and the new `sum`/`max`/`min` handlers add the conditional `account` parameter mirroring `count`. Argument order follows the existing payload-first requirement — the primary data argument stays at positional index 0 — so for `sum`/`max`/`min` the order is `main(column, account?, queryStatement?, constraint?, handlerMeta?)` (column first, then account), while `count` (no field) uses `main(account?, query, constraint, meta)`. *Alternative considered:* thread `account` into the services for uniformity. Rejected — it diverges from `count`/`paginate`, and the service has no use for it.

**D5 — Zero-row semantics pass through the repository.**
`count` returns `0`; `sum`/`max`/`min` return `null`. We do not coerce `null`→`0` for `sum` — null is semantically correct ("nothing to aggregate") and lets consumers distinguish "no rows" from "sum is zero".

**D6 — Extend `OPERATIONS_PATTERN_PATHS` with the new `@api` paths.**
Add the controller/resolver (and `.spec.ts`) paths for `count`/`sum`/`max`/`min` so `excludedOperations` suppresses the full vertical, matching `create`/`update`/etc.

**D7 — Barrel + SDL gating via `isAllowPath`.**
New entries in `@api/<module>/index.ts.eta` (both `ApiResolvers` and `ApiControllers` arrays) and new `Query` fields in the `.graphql.eta` are each wrapped in the same `isAllowPath(schema, '<op>', ...)` guard already used for every other operation — so exclusion is consistent and registration is automatic.

## Risks / Trade-offs

- **`sum`/`max`/`min` accept an arbitrary `field: String!`** → a client could aggregate a sensitive numeric column, or run an unbounded scan over millions of rows with no filter. *Mitigation (this change):* none beyond `excludedOperations` (exclude the whole op) and the inherited `.get` permission. *Mitigation (deferred follow-up):* a per-property "aggregatable" allowlist in `aurora.yaml` (e.g. `front.aggregations` or a per-property flag) so the generator emits a constrained surface. Explicitly flagged here because the operations ship default-on by product decision.
- **Regen drags accumulated template drift** → enabling these APIs in a drifted project means re-running `catalyst generate`, which rewrites `*.graphql` and the `index.ts` barrel and surfaces every other template delta, not just the aggregation additions. *Mitigation:* rely on the existing `.origin` review flow; document the regen + `catalyst origin review` step in the rollout. New aggregation files are net-new so they create no `.origin` conflicts themselves.
- **`Float` vs `Int` for `sum` of integer columns** → GraphQL `Float` is returned even when the underlying column is integral. *Trade-off accepted:* a single uniform numeric return type is simpler and avoids per-property type inference in the SDL; consumers coerce as needed.
- **Four ops × two transports × N aggregates = larger generated surface** → more files per module. *Trade-off accepted:* consistent with how every other operation is generated, and fully suppressible per-aggregate.

## Migration Plan

1. Land the template + `path-allowed.ts` changes in `aurora-catalyst-cli`; no runtime dependency changes (`aurora-core-back` already supports the repository methods).
2. In a generated project, re-run `catalyst generate` for the target aggregate(s), then `catalyst origin review` to adopt the new `.graphql`/barrel/module edits and inspect any drift.
3. Rollback: the operations are default-on but per-aggregate suppressible — listing `count`/`sum`/`max`/`min` in `excludedOperations` and regenerating removes the vertical cleanly.

## Open Questions

- Should the deferred per-property aggregatable allowlist live under `front.*` (consumed by widgets) or a neutral backend-side key? To be settled in the follow-up change, not here.
