## 1. JIT off on the pool (already implemented on this branch)

- [x] 1.1 Write the failing spec "opens every pool connection with JIT off" in
  `drizzle-config.module.spec.ts` and see it fail
- [x] 1.2 Add `options: '-c jit=off'` to the `Pool` in `drizzle-config.module.ts`; verify with
  `pnpm --filter @aurorajs.dev/core-back test src/infrastructure/persistence/drizzle/drizzle-config.module.spec.ts`
  (6/6 green)

## 2. Two-step read on offset with relations

- [x] 2.1 Write failing specs in the repository spec for `executeFindMany` on the `rqb` path: with
  `offset > 0` and a non-empty `with`, `findMany` is called twice (first without `with`, keeping
  `where`/`orderBy`/`limit`/`offset`; second filtered by the step-1 primary keys with the `with`), and
  the result keeps the step-1 order with the relations merged; see them fail
- [x] 2.2 Write specs that pin the single-query cases: `offset` absent or 0 with `with`, and
  `offset > 0` without `with`, each produce exactly one `findMany` call with the original config;
  drop `offset` from the `get` spec that asserted one call with `offset: 10` and relations
- [x] 2.3 Write a spec where a step-1 row is absent from step 2 and comes back with its parent
  columns and without relation properties
- [x] 2.4 Implement the branch in `DrizzleRepositoryBase.executeFindMany` (design D1-D3), reusing
  `attachRelations`; verify with
  `pnpm --filter @aurorajs.dev/core-back test src/infrastructure/persistence/drizzle/` (all green)
- [x] 2.5 Rebuild core-back with `pnpm --filter @aurorajs.dev/core-back build` and verify the backend
  suite with `pnpm --filter aurora-back test` (no new failures)

## 3. Measurement (T-162 AC #2)

- [x] 3.1 Reset the load copy (drop the 60 521 seeded rows or recreate `aurora-catalyst-dev_load`),
  run the T-161 bench with `LOAD_INVOICE_COUNT=60000`, and record p50/p95 of every scenario against
  the "before" result `11-33-23.710Z.json`; the deep page must drop well below 937 ms p50 with no
  regression in the other scenarios
- [x] 3.2 Write the before/after table into the T-162 notes and tick AC #1 and AC #2 with that
  evidence

## 4. Verification

- [x] 4.1 SPEC CONFORMITY in fresh context with a read-only verifier: walk every requirement and
  scenario of both delta specs, classify each as implemented / partial / missing with file:line and
  the covering test; send any partial or missing item back to group 2
- [x] 4.2 `judgment-day` (two blind judges, orchestrator verifies severe findings, fix, one scoped
  re-judge) plus `/code-review high`, because the diff touches `packages/`; each new test must fail if
  the logic it covers breaks
- [x] 4.3 Run Prettier and the barrels lint over the diff, and the scoped core-back tests one last
  time; all pass
