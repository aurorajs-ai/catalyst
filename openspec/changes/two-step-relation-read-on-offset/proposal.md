## Why

The business-partner-portal purchase-invoice list is slow at real volume (T-161 load bench, 60 521 rows):
free-text search took 1568 ms p50 and the deepest page 1521 ms p50. `auto_explain` showed two causes in
the framework, not in the portal: PostgreSQL JIT compiles every list query (575-861 ms per query,
because the relation subqueries push the planner's cost estimate past `jit_above_cost`), and on an
RQB read with `offset` the relation lateral subqueries run once per row BEFORE the `OFFSET` discards
them (`loops=60521` for a 10-row page).

## What Changes

- `DrizzleConfigModule` opens every pool connection with `jit=off` (already implemented on this
  branch, measured: search 1568 → 260 ms p50, deep page 1521 → 937 ms p50). The report engine keeps
  JIT through its own pool.
- `DrizzleRepositoryBase.executeFindMany`, on the RQB path, reads in two steps when the statement has
  an `offset` greater than zero AND a non-empty `with`: step 1 runs the same `findMany` without
  `with` (same `where`, `orderBy`, `limit`, `offset`); step 2 loads the relations for the page rows
  only, through the existing `attachRelations`, preserving step 1's order.
- Reads without `offset`, or without `with`, keep today's single query. The core select builder
  path is untouched.
- Out of scope: unifying the RQB and core read paths (T-324) and `KeysetPagination`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `drizzle-persistence-engine`: an offset read with relations loads the relations only for the
  returned page rows.
- `drizzle-nestjs-integration`: the pool the module builds disables PostgreSQL JIT on every
  connection.

## Business rules affected

None.

## Harness rules applicable

None. No active Harness Rule pattern matches `packages/core-back/**`.

## Impact

- Code: `packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.ts`
  (`executeFindMany`), `packages/core-back/src/infrastructure/persistence/drizzle/drizzle-config.module.ts`
  and their specs. `drizzle.repository.spec.ts` asserts a single `findMany` call on `paginate` with
  `offset` and relations; that assertion changes to the two-step contract.
- Every consumer of `paginate`/`find`/`get` that passes `offset` and `relations` gets one extra
  query per call (step 2), bounded by `limit`.
- No public API, port or DSL change. `@aurorajs.dev/core-back` must be rebuilt (`dist`) for the
  backend to see it.
- Known tradeoff: the two steps run without a shared snapshot unless the caller passes a
  transaction; a row deleted between them is returned without its relations, as the core path
  already does today.
