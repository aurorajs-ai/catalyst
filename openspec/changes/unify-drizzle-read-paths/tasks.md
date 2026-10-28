## 1. Baseline

- [ ] 1.1 Run the T-161 bench on `origin/main` (before any code change) with `pnpm --filter aurora-back test:load -- business-partner-portal/purchase-invoice-list.load-spec.ts` against the `_load` database and a throwaway Redis (`backend/test/load/README.md`); record the p50/p95 of the seven scenarios and keep the result JSON path. Verify: the result file exists under `backend/test/load/results/` and its numbers sit near the task baseline (default page 15.3/17.6, deep page 29.1/32.5).

- [x] 1.2 Before touching code, add aggregation regression specs in `drizzle-base.repository.spec.ts` / `drizzle.criteria.spec.ts`: grouped aggregation SQL shape (real rc.5 `PgDialect`) and numeric coercion of aggregate fields, `max`/`min`/`sum` SQL shape and `null` over an empty set, and `aggregation` + `relations` rejected by the validator. Verify: they pass on the unchanged code, and each fails when its subject is broken (break `buildAggregationSelection` / `coerceAggregationRows` once locally, see red, revert).

## 2. One order classifier for every list (`drizzle.criteria.ts`)

- [x] 2.1 RED: in `drizzle.criteria.spec.ts`, add failing specs for a to-one-only order list: a two-hop to-one dot-path and an unknown relation each throw, before any SQL, an error naming the field; an unknown column after a valid to-one hop throws naming the field. Verify: `pnpm --filter @aurorajs.dev/core-back exec vitest run src/infrastructure/persistence/drizzle/drizzle.criteria.spec.ts` fails on exactly these cases.
- [x] 2.2 GREEN: classify every order list in `translate()` whenever a relations context is present, run the one-hop/unknown-relation checks on every list, and carry the plans on the translation (design D1, D2). Verify: specs of 2.1 pass and every existing criteria spec still passes.
- [x] 2.3 RED: add failing specs that `buildSelect` (renamed from `buildCoreFallbackSelect`) compiles, for a list `[countryI18n.name, rowId]` with its scoping `where`, an ORDER BY with a correlated subquery over `oi0` correlated to the root table and the scope value as a bound parameter (no `limit 1`); and for `[country.name, country.countryI18n.name]`, one `leftJoin` plus one subquery, each parent once. Compile with the real rc.5 `PgDialect` to assert SQL text and params. Verify: the specs fail.
- [x] 2.4 GREEN: move the subquery construction of `buildScopedOrderByCallback` into the core builder's order compilation, delete the RQB order callback, `DrizzleOrderByCallback`, `DrizzleOrderByOperators`, `DrizzleRqbTranslation` and the `engine`/`reason` discriminants; collapse `DrizzleCoreFallbackTranslation` into `DrizzleQueryTranslation`; rename `buildCoreFallbackSelect` → `buildSelect` (design D2). `collectNeededRelations` returns only to-one plan relations, so a scoped to-many order never reaches `assertJoinableRelations`. Verify: specs of 2.3 pass, the criteria spec suite passes, `pnpm --filter @aurorajs.dev/core-back exec tsc --noEmit` is clean.

## 3. Two-step reads (`drizzle-base.repository.ts`)

- [x] 3.1 RED: in `drizzle-base.repository.spec.ts`, add failing specs: (a) `executeFindMany` with relations and offset 0 calls the core builder for the page and then one `query[...].findMany` with only the page keys, keeping the page order; (b) without relations it sends one statement and never calls `db.query`; (c) `executeFindFirst` with relations selects with `limit 1` then loads relations, and never calls `findFirst`. Verify: the three specs fail.
- [x] 3.2 GREEN: make `executeFindMany` and `executeFindFirst` run `buildSelect` then `attachRelations` for every translation; delete the T-162 hybrid branch and `toRqbFindConfig`; remove `findFirst` from `DrizzleDatabaseLike.query` (design D5, D6). Keep the T-162 specs (deep page resolves relations for page rows only) green, widened to offset 0. Verify: specs of 3.1 and the existing base/repository/catalyst specs pass.
- [x] 3.3 RED: add failing specs that compile `attachRelations`'s step-2 filter with the real rc.5 `PgDialect`: 70 000 single-column keys produce exactly one bind parameter (`= any($1)`); a two-column composite key produces exactly two (`unnest($1::<t1>[], $2::<t2>[])`, types from `getSQLType()`). Verify: the specs fail (today 70 000 / 140 000 params).
- [x] 3.4 GREEN: build the step-2 `where` as an RQB `RAW` filter with `sql.param(keys)` per key column (design D3). Verify: specs of 3.3 pass and the composite-key re-attachment spec still passes.

## 4. Release note and framework docs

- [ ] 4.1 Add a BREAKING entry to `packages/core-back/RELEASE_NOTES-5.0.0.md`: removed/renamed exported types and `buildSelect`; two statements per read with relations; to-one order dot-path checks now apply to every list. Verify: the entry names every removed symbol listed in proposal.md.
- [ ] 4.2 Update comments that describe the removed routing (class JSDoc of `DrizzleRepositoryBase`, `attachRelations`, `translate`, `packages/core-back/CLAUDE.md` "Query DSL translation") and the "Drizzle translation internals / core-builder fallback" wording of `backend/.claude/skills/catalyst-field-schema/` if it describes the RQB root path; run `catalyst-update-skill-registry` only if a SKILL.md changed. Verify: `rg -n "buildCoreFallbackSelect|engine: 'rqb'|DrizzleRqbTranslation" packages backend/.claude .claude` returns nothing.

## 5. Verification against Postgres

- [ ] 5.1 Run the full core-back suite and build: `pnpm --filter @aurorajs.dev/core-back test` and `pnpm --filter @aurorajs.dev/core-back build`. Verify: both green.
- [ ] 5.2 Run the relation-order e2e suites: `pnpm --filter aurora-back test:e2e -- test/acceptance/business-partner-portal/legal-entity-country-search-sort.e2e-spec.ts test/acceptance/common/administrative-area-level-1-country-search-sort.e2e-spec.ts test/acceptance/business-partner-portal/partner-contact-tenant-scoping.e2e-spec.ts`. Verify: all pass.
- [ ] 5.3 Run the backend unit suite and type check (`pnpm --filter aurora-back test`, `pnpm --filter aurora-back build`) to catch consumers of the removed types. Verify: green.
- [ ] 5.4 Re-run the T-161 bench on this branch, same machine and `_load` database as 1.1. Verify: no scenario's p50 exceeds its 1.1 p50 by more than 10 % after one re-run; record both tables in the PR. On a regression, stop and report with the bench's EXPLAIN output (design Risks) — no mitigation without the owner.
- [ ] 5.5 Packager mirror: if `git diff --name-only origin/main` lists any file under `backend/` or `frontend/` that the packager mirrors, run `node scripts/packager/publish.mjs` and `pnpm test:packager`. Verify: either no mirrored file changed (state it), or both commands succeed and the regenerated mirror is committed.

## 6. Gates

- [ ] 6.1 SPEC CONFORMITY (fresh context, read-only verifier, not the implementer): walk every requirement and scenario of `specs/drizzle-persistence-engine/spec.md` and `specs/aurora-query-dsl/spec.md`, classify each implemented/partial/missing with file:line and covering test. Verify: no partial or missing item remains (any goes back to groups 2-3).
- [ ] 6.2 `/security-review` over the change's diff (fresh context): raw SQL fragments (`RAW` filter, correlated subquery) — confirm every value is a bound parameter and identifiers come only from schema metadata. Verify: confirmed findings fixed.
- [ ] 6.3 `judgment-day` (two blind judges, orchestrator-verified findings, one scoped re-judge) plus `/code-review high` (the diff touches `packages/`), judging test quality ("would this test fail if the logic broke?"). Verify: verified findings fixed and re-judged clean.
