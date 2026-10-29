## Context

See proposal.md - Why. Current state, measured in the code (paths under `packages/core-back/src/infrastructure/persistence/drizzle/`):

- `drizzle.criteria.ts` `translate()` (lines 306-373) returns one of two translation shapes. Aggregation → `engine: 'core'`. An order list with a scoped to-many dot-path and a relations context → `engine: 'rqb'` with `buildScopedOrderByCallback` (lines 777-858, correlated subquery, aliases `oi<n>`). Any other dot-path → `engine: 'core'` (`reason: 'order-by-relation'`). Everything else → `engine: 'rqb'`.
- The checks of a dot-path live on only one branch. `assertScopedOrderPlansAreSafe` (lines 749-766: unknown relation, more than one to-one hop) runs only when the list also has a to-many clause. On the core branch `resolveColumn` (lines 898-913) reads only the first segment as a relation and looks the REST up as a column name: `country.region.name` resolves `join.table['region.name']` → `undefined` and is handed to `asc()`. This is a fourth divergence of the same kind as 643e32679 / d091b04e8 / 578528e22, still open.
- `repositories/drizzle-base.repository.ts`:
  - `executeFindMany` (lines 380-415): core branch = `buildCoreFallbackSelect` + `attachRelations`; RQB branch with `offset > 0` and relations = T-162 hybrid (lines 404-412: RQB page without `with`, then `attachRelations`); otherwise one RQB `findMany` with lateral joins.
  - `executeFindFirst` (lines 509-538): same split, RQB `findFirst` on the rqb branch.
  - `executeCount` (lines 540-551): `db.$count(table, compileWhereSql)` — no RQB, no order.
  - `executeAggregate` (lines 553-590): always the core builder.
  - `attachRelations` (lines 430-479): one RQB `findMany({ where: pk IN ids, with })`, no chunking. A single-column key becomes `{ [pk]: { in: ids } }` (line 452); a composite key becomes `OR` of per-row `eq` (lines 453-457).
- Read entry points of the two concrete repositories (`drizzle.repository.ts`, `drizzle-catalyst.repository.ts`): `paginate` (2 × `executeCount` + `executeFindMany`), `get`/`update`/`updateAndIncrement` pre-read (`executeFindMany`), `find`/`findById`/`create`/`updateById`/`deleteById` pre-read (`executeFindFirst`), `count` (`executeCount`), `max`/`min`/`sum` (`executeAggregate`). Hand-written backend repositories call `executeFindMany` (custom-field value repositories) or `translateStatement` + `compileWhereSql` (IAM user, custom-field value deletes) — none reads `engine`, `orderBy` or the removed type names.
- drizzle-orm `1.0.0-rc.5` (pinned in `packages/core-back/package.json`): RQB `in` compiles through `inArray` (`relations.js:755-756`), which emits ONE bind parameter per element (`sql/expressions/conditions.js:155-165`). The root RQB filter accepts a `RAW` key whose value is `(table, operators) => SQL` (`relations.js:788-793`). `sql.param(value)` (`sql/sql.js:460-463`) binds a JS array as a single parameter — the same mechanism `arrayContains` uses (`conditions.js:351-356`). Pg columns expose `getSQLType()` (`pg-core/columns/uuid.js:25`). There is no `= any` helper.
- All 95 single-column primary keys in `backend/src/**/*.schema.ts` are `uuid`; 10 tables (pivots) declare a composite `primaryKey({ columns })`.

## Goals / Non-Goals

**Goals:**

- One step-1 builder (core select) for `executeFindMany` and `executeFindFirst`, one step-2 loader (`attachRelations`) for relations.
- One order classifier whose verdict and checks do not depend on the other clauses of the list.
- A step 2 whose bind-parameter count does not grow with the number of parent rows.

**Non-Goals:**

- Changing `executeCount` or `executeAggregate` (aggregation stays on its current path, by decision).
- Replacing RQB in step 2: relation shaping (`with`, nested `where`/`order`/`limit`, many-to-many through pivots) stays RQB's job.
- Chunking, caching or batching statements.
- Any change to `IRepository`, to generated code or to the CLI templates.

## Decisions

### D1 — Approach A: core builder for step 1, one classifier with both cases in core (decided by the owner)

Step 1 of every read is `DrizzleCriteria.buildSelect` (today `buildCoreFallbackSelect`). The classifier `classifyOrderClause` runs for every order list and returns `plain`, `to-one` or `to-many` plans; `assertScopedOrderPlansAreSafe`'s checks (unknown relation, more than one to-one hop) run on every list, as do the unknown-column checks of `buildScopedOrderByCallback`. The builder compiles:

- `plain` → the root column;
- `to-one` → `leftJoin` on the relation (as today, through `resolveRelationJoins`) and the joined column;
- `to-many` → the correlated scalar subquery moved from the RQB callback into the builder, correlated to the real root table instead of RQB's `d0` alias. Aliases keep the `oi<n>` prefix; the `to-one` joins use the table names, so they never collide. No `limit 1` (578528e22 stays).

Classification happens in `translate()` (needs the relations context it already receives), so a malformed order fails before any SQL, as today. The plans travel on the translation.

**Rejected — alternative B: correlated subquery for every relation order.** Less code (one compilation for both cases), but a to-one order would lose the `leftJoin` plan, and the T-161 bench measures today's join plan, not a subquery per row; the risk is unmeasured. Rejected by the owner.

**Rejected — keep two engines and share only the checks.** It would close the fourth divergence but keep two compilers of the same order, which is the source of all four.

### D2 — Translation shape and public surface

`DrizzleQueryTranslation` becomes one interface: `where`, `with`, `orderPlans` (the classified order), `aggregation`, `limit`, `offset`. `engine`/`reason`, `DrizzleRqbTranslation`, `DrizzleCoreFallbackTranslation` (merged into `DrizzleQueryTranslation`), `DrizzleOrderByCallback`, `DrizzleOrderByOperators` and `toRqbFindConfig`/`toRqbOrderBy` for the root disappear; `buildCoreFallbackSelect` is renamed `buildSelect` ("fallback" is false once it is the only path). The plan type is exported because it appears on an exported interface.

This changes exported TYPES and one public method name of `@aurorajs.dev/core-back` (barrel `drizzle/index.ts` re-exports `drizzle.criteria.js`). Justification: keeping the removed names as aliases would keep a second vocabulary for a path that no longer exists (golden rule 3: no consumer reads them — measured above). It is flagged as BREAKING and recorded in the pending `RELEASE_NOTES-5.0.0.md`. `IRepository` and repository method signatures are unchanged.

### D3 — Bind-parameter bound in step 2 (design point 1)

Today, step 2 sends one parameter per parent row (`inArray`, single key) or two per row (`OR`+`eq`, composite key). Postgres' Bind message carries the parameter count as an Int16, so 65 535 is the ceiling; with the unified path every read with relations and no `limit` goes through step 2, so the exposure grows from "core-routed or offset reads" to all of them (e.g. a `get` with relations over the 60 002-row bench table is at 92 % of it).

Options evaluated:

| Option | Parameters | Statements | Verdict |
| --- | --- | --- | --- |
| Keep `in` (`inArray`) | N (or 2N) | 1 | Fails at 65 535 (32 767 composite). |
| Chunk the id list | ≤ 65 535 per chunk | ⌈N/65 535⌉ | More code, more round trips, merge logic; still per-row params. |
| `pk = any($1)` via RQB `RAW` + `sql.param(ids)` | 1 | 1 | Chosen for single-column keys. |
| `(a, b) in (select * from unnest($1::t1[], $2::t2[]))` via `RAW` | 1 per key column | 1 | Chosen for composite keys; types from `column.getSQLType()`. |

`= any($1)` uses the primary-key index exactly like an `IN` list, and Postgres infers `$1` as `uuid[]` from the comparison (node-postgres sends the JS array as an untyped array literal). `unnest` needs the explicit casts because it has no comparison to infer from. Both shapes exist side by side today already (single vs composite branch of `attachRelations`), so no branch is added.

### D4 — One extra statement per read with relations (design point 2)

Measured per read (statements sent by the read method, counts excluded):

| Read | Today | After |
| --- | --- | --- |
| No relations | 1 | 1 |
| Relations, offset 0 (default page and every filter scenario of the bench) | 1 (RQB lateral joins) | 2 |
| Relations, offset > 0 (deep page) | 2 (T-162 hybrid) | 2 |
| Relations, order by a relation column | 2 | 2 |
| `find`/`findById` with relations | 1 | 2 |
| Step 1 returns no row | 1 | 1 |

`paginate` also sends two `$count` statements, unchanged. The extra statement costs one round trip; the work of step 2 (lateral subqueries for the page rows) is the same work RQB did inside the single statement, now keyed by `= any` on the primary key. Decision: accept it, and let the T-161 bench decide (D7). No mitigation is pre-built (golden rule 3).

### D5 — The T-162 offset hybrid (design point 3)

It stops being a special case: lines 404-412 are deleted, because every read with relations already runs "page first, then shape the page". The T-162 guarantee (relations resolved only for the returned rows) holds by construction for every read; its tests are kept and widened to offset 0.

### D6 — Where RQB remains (design point 4)

| Entry point | Step 1 | Step 2 | RQB? |
| --- | --- | --- | --- |
| `executeFindMany` (paginate, get, update/updateAndIncrement pre-read, custom-field repositories) | `buildSelect` | `attachRelations` | step 2 only |
| `executeFindFirst` (find, findById, create/updateById/deleteById pre-read) | `buildSelect` with `limit 1` | `attachRelations` | step 2 only |
| `executeCount` (paginate, count) | `$count` | — | no |
| `executeAggregate` (max, min, sum) | `buildSelect` aggregation | — | no |

`db.query[...].findFirst` is no longer called, so `findFirst` is removed from the structural `DrizzleDatabaseLike.query` entry (removing a member a caller supplies is not breaking for implementers).

### D7 — Test strategy

TDD, runner `pnpm --filter @aurorajs.dev/core-back test` (scoped: `pnpm --filter @aurorajs.dev/core-back exec vitest run <file>`). Unit specs with the mocked `db` in `drizzle.criteria.spec.ts` and `drizzle-base.repository.spec.ts`; the bind-parameter bound is proven by compiling the step-2 filter with the real rc.5 `PgDialect` (no database) and asserting the parameter count for 70 000 keys. Behaviour against Postgres is proven by the backend e2e suites that order by relations (`backend/test/acceptance/business-partner-portal/legal-entity-country-search-sort.e2e-spec.ts`, `backend/test/acceptance/common/administrative-area-level-1-country-search-sort.e2e-spec.ts`, `backend/test/acceptance/business-partner-portal/partner-contact-tenant-scoping.e2e-spec.ts`) via `pnpm --filter aurora-back test:e2e`. Aggregation keeps its existing specs plus one regression spec per aggregation shape (grouped, `max`/`min`/`sum`) asserting the SQL shape did not change. Performance: `pnpm --filter aurora-back test:load` on `purchase-invoice-list.load-spec.ts`, before (on `origin/main`) and after, same machine, same `_load` database.

No Harness Rule governs `packages/core-back/**`; none applies.

## Risks / Trade-offs

- [The extra round trip regresses the default page beyond noise] → Measure before and after on the same machine (tasks). Regression threshold: a scenario's p50 more than 10 % above its "before" p50 after one re-run. If it happens, stop and report with the EXPLAIN output the bench prints; do not add a mitigation without the owner.
- [Row shape differs between RQB root rows and core-select rows for some column type] → Both map driver values through the same column codecs; the e2e suites and the repository specs compare full rows. A difference found there is a defect to fix in step 1, not a reason to keep RQB.
- [Correlation of the moved subquery to the real table name instead of `d0`] → `relationToSQL` receives the root table object; a unit spec asserts the compiled SQL references the root table and the `oi<n>` aliases, and the two i18n sort e2e suites prove it on Postgres.
- [A consumer outside this repository imports the removed types] → BREAKING entry in `RELEASE_NOTES-5.0.0.md`, released with the pending major.
- [A row deleted between step 1 and step 2] → Same outcome as today's hybrid: the row returns without relation properties (spec scenario kept). Callers needing consistency pass a transaction.

## Migration Plan

Library-internal change released with the pending core-back major 5.0.0 (`pnpm release:core-back`, not hand-edited). No data migration. Rollback: revert the change; no persisted state depends on it.
