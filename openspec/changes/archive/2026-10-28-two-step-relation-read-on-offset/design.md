## Context

See proposal.md - Why. `DrizzleRepositoryBase.executeFindMany` has two read paths, chosen by
`DrizzleCriteria.translate()`:

- `core`: `buildCoreFallbackSelect` returns flat parent rows, then `attachRelations` runs a second RQB
  `findMany` scoped to those rows' primary keys with the same `with`, and merges the relations back in
  the order of the parent rows. The primary key comes from table metadata, composite keys included.
- `rqb`: one `connection.query[queryKey].findMany(toRqbFindConfig(translation))`, where the config
  carries `where`, `with`, `orderBy`, `limit` and `offset`.

On the `rqb` path PostgreSQL computes every `with` lateral subquery for every row that matches the
filter and the order, and only then applies `OFFSET`. Measured with `auto_explain` on 60 521 rows: the
relation subqueries ran with `loops=60521` for a 10-row page. The parent-only query with the same
order and `offset` took 7.5-11.6 ms (index scan backward on `row_id`), and a default 10-row page with
relations took 13 ms.

## Goals / Non-Goals

**Goals:**

- Make the cost of an offset read with relations proportional to `limit`, not to `offset`.
- Keep the result shape, the order and the routing between the two paths unchanged.

**Non-Goals:**

- A single read path for both engines (T-324).
- Keyset pagination.
- Any change to `paginate`'s counts or to the core path.

## Decisions

### D1 - Split inside `executeFindMany`, on the `rqb` branch only

When `translation.engine === 'rqb'`, `translation.offset > 0` and `translation.with` has at least one
key, `executeFindMany` runs `findMany` with the same config minus `with`, then returns
`attachRelations(rows, translation.with, connection)`.

- Why here and not in `paginate`: `get` and `paginate` both reach `executeFindMany`, so every
  multi-row offset read gets the fix from one place, and the two `paginate` copies
  (`DrizzleRepository`, `DrizzleCatalystRepository`) stay untouched. `find` reads one row through
  `executeFindFirst` and keeps its single query.
- Why reuse `attachRelations`: it already does the second step for the `core` path, resolves composite
  primary keys and preserves order. A new helper would duplicate it.
- Alternative rejected: always two steps when `with` is present. A read without `offset` gains nothing
  (no rows are skipped) and pays one more round trip; that broader shape belongs to T-324, where it is
  measured as part of the unification.
- Alternative rejected: a raw-SQL `id IN (SELECT ... OFFSET)` subquery inside one RQB call. RQB v2 has
  no API for it, and it would need a raw-SQL `where`, outside the single translation seam.

### D2 - Step 1 keeps every parent column

Step 1 drops only `with`; it selects the full parent row, so `attachRelations` only adds relation
properties. Narrowing step 1 to the primary key would force step 2 to re-read the parent columns and
change what `attachRelations` merges. The measured parent-only cost (7.5-11.6 ms) already selects by
index; the extra columns are read for 10 rows only. The bench after the change confirms it.

### D3 - The `where`, `orderBy`, `limit` and `offset` of step 1 are the untouched translation values

Relation filters in `where` (RQB relation filters, the D5 order callback for scoped to-many order)
do not depend on `with`, so they compile the same way without it. Tenant constraints arrive inside
`where` and stay in step 1. Step 2 filters by the primary keys step 1 returned, so it cannot widen the
row set.

### D4 - JIT off on the pool connection

Already implemented: `new Pool({ ..., options: '-c jit=off' })`. Session-level, so it applies to every
query of the application pool and leaves the report engine's own pool (`report-db-pool.provider.ts`)
with the server default. Alternative rejected: `ALTER DATABASE ... SET jit = off` - it lives outside
the code, every deploy target must repeat it, and it also removes JIT from the report engine.

### Test strategy

TDD with Vitest in core-back: `pnpm --filter @aurorajs.dev/core-back test`, scoped to
`src/infrastructure/persistence/drizzle/`. The repository specs mock `connection.query[key].findMany`,
so the tests assert the calls it receives:

- offset > 0 with `with`: two calls; the first has no `with` and keeps `where`/`orderBy`/`limit`/
  `offset`; the second filters by the step-1 primary keys and carries the `with`; the result keeps
  the step-1 order with the relations merged.
- offset 0 or absent with `with`, and offset > 0 without `with`: exactly one call with the original
  config (the existing `drizzle.repository.spec.ts:404` assertion is updated for the offset case).
- a step-1 row absent from step 2 comes back without relation properties.

Each test must fail if the branch condition or the merge is broken. The real-database proof is the
T-161 load bench, run before and after (T-162 AC #2).

## Risks / Trade-offs

- [No shared snapshot between the two steps] → Same behavior the `core` path already has; a caller
  that needs consistency passes a transaction through `repositoryOptions`, and both steps use it.
- [One more round trip on every offset read with relations] → Bounded to one query of at most
  `limit` keys; measured gain on the deep page is about 900 ms against a few ms.
- [Row shape drift between the two paths] → Step 2 uses the same `with` object, so nested
  `columns`, `where`, `orderBy` and `limit` of each relation are identical to the single-query read.
- [A large `limit` with `offset`] → Step 2's `IN` list has one entry per page row: `limit` entries
  when a limit is present, every row after the offset when it is not. Past 65 535 rows that list
  exceeds PostgreSQL's bind-parameter limit. `paginate` and the list screens always send a limit; the
  existing `core` path carries the same bound. T-324 owns the general answer.
- [A table with no resolvable primary key] → `attachRelations` returns the rows without relations.
  Every Drizzle table under `backend/src` declares a primary key (106 of 106).

## Migration Plan

Library change only: rebuild `@aurorajs.dev/core-back` and redeploy the backend. Rollback is a revert
of the commit; there is no data or schema change.
