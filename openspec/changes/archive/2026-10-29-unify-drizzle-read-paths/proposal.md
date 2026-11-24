## Why

`DrizzleRepositoryBase` reads through two engines: the core select builder (aggregation, order by a to-one relation) and RQB v2 `db.query[...].findMany/findFirst` (everything else, including order by a scoped to-many relation through an RQB order callback), plus a third hybrid for offset reads (T-162). The routing in `DrizzleCriteria.translate()` decides which engine compiles each `order`, and the two implementations of relation ordering have drifted three times already (643e32679 unknown relation silently ordered by a root column, d091b04e8 to-one hop limit only enforced on the RQB path, 578528e22 a `limit 1` safety net on the RQB subquery). One read path removes the class of bug instead of patching each divergence.

## What Changes

- Every read (`executeFindMany`, `executeFindFirst`) runs the same two steps: step 1 selects the parent rows with the core select builder (filter, order, limit, offset); step 2 loads the requested relations for those rows only with `attachRelations`. A read without relations runs step 1 only.
- One classifier (`classifyOrderClause`) decides every `order` dot-path, and both outcomes compile in the core builder: a to-one path as a `leftJoin` (as today), a scoped to-many path as the correlated scalar subquery that today lives in the RQB order callback (design D5 of `i18n-table-search-and-sort`).
- The one-hop limit, the unknown-relation rejection, the unknown-column rejection and the many-to-many rejection apply to every order list, not only to a list that also carries a to-many clause.
- `attachRelations` binds the parent keys as one array parameter (`= any($1)`, or `unnest` for a composite key) instead of one parameter per row, so a read without `limit` cannot hit the 65 535 bind-parameter limit of the Postgres protocol.
- The T-162 offset hybrid disappears as a special case: it becomes the general shape of every read with relations.
- Aggregations keep the core path unchanged (`executeAggregate` and the `aggregation` block).
- RQB v2 remains only inside `attachRelations` (step 2, relation shaping). `executeCount` keeps `db.$count`.
- **BREAKING (type surface of `@aurorajs.dev/core-back`)**: the exported translation types collapse into one shape. `DrizzleRqbTranslation`, `DrizzleCoreFallbackTranslation`, `DrizzleOrderByCallback` and `DrizzleOrderByOperators` are removed; `DrizzleQueryTranslation` loses its `engine`/`reason` discriminants; `DrizzleCriteria.buildCoreFallbackSelect` is renamed `buildSelect`. `IRepository` and every repository method signature are unchanged. No in-repo consumer reads the removed names (measured: the backend only calls `translateStatement` + `compileWhereSql`). Recorded in the pending `RELEASE_NOTES-5.0.0.md`.
- **Behaviour visible to callers**: a read with relations and no `offset` sends two statements instead of one; a to-one order dot-path with more than one hop, or naming an unknown relation, now fails with the classifier's error that names the field, also when the list has no to-many clause.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `drizzle-persistence-engine`: "Core select builder fallback for order and aggregation" becomes one read path for every order shape; "Offset reads load relations only for the returned page" becomes "Reads with relations run in two steps" for every read, with the bind-parameter bound.
- `aurora-query-dsl`: "Order supports dot-path relation columns" — the one-hop and unknown-relation rejections apply to every order list, and the routing sentence no longer names RQB.

## Business rules affected

None. `packages/core-back` is the framework; no bounded-context rule covers the read engine (index checked: `blueprint/business-rules-index.json` has no framework BC).

## Harness rules applicable

None. No active Harness Rule's `byPath` pattern matches `packages/core-back/**`, `backend/test/acceptance/**` or `backend/test/load/**` (checked in `blueprint/harness-rules-index.json`).

## Impact

- Code: `packages/core-back/src/infrastructure/persistence/drizzle/drizzle.criteria.ts` (translation shape, classifier, core builder order compilation), `.../repositories/drizzle-base.repository.ts` (`executeFindMany`, `executeFindFirst`, `attachRelations`, `resolveRelationJoins`), and their colocated specs.
- Public API: exported types and one method rename listed above; `IRepository` untouched.
- Release: entry in `packages/core-back/RELEASE_NOTES-5.0.0.md` (5.0.0 is the pending major).
- Performance: one extra round trip per read with relations and offset 0; measured with the T-161 load bench before and after.
- Packager mirror: not touched unless a mirrored file under `backend/` changes; verified in the tasks.
- Consumers: no generated code changes; the CLI templates call only `translateStatement` + `compileWhereSql`.
