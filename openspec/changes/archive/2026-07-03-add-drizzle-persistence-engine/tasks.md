<!--
TDD IS ACTIVE for this change (Complex tier, hand-written framework code in
aurora-core-back). Follow superpowers:test-driven-development (red → green →
refactor): write the FAILING test first, see it fail, THEN the implementation.
Test runner (in the aurora-core-back repo, scope it — do NOT run the whole suite):
  pnpm test -- <file under test>          # jest + ts-jest, testEnvironment: node
Pure units (DSL validator, translation seam) and repositories are unit-tested by
mocking the Drizzle `db`/query builder — NO live Postgres — exactly as
sequelize-catalyst.repository.spec.ts mocks the model. The SPIKE (group 1) is the
ONLY part that uses a real (docker) Postgres, and is exploratory/throwaway (no TDD).
Gates (fresh context, before commit/PR):
  - /security-review — REQUIRED: the DSL whitelist validator is a security
    boundary that closes the current contract's injection surface.
  - judgment-day — Complex-tier verification gate (blind dual review → fix → re-judge).
-->

## 1. SPIKE — de-risk the release candidate (throwaway, no TDD)

- [x] 1.1 Add `drizzle-orm@1.0.0-rc.4`, `pg` (+ `@types/pg`) to `aurora-core-back` and stand up a throwaway Postgres (docker) with two related tables and RQB v2 `defineRelations`.
- [x] 1.2 Verify empirically on rc.4: (a) parent-order-by-relation-column impossibility in RQB v2 AND the core select builder join fallback works; (b) JSONB containment param binding (drizzle-orm issue #4935); (c) EXISTS-on-parent via nested `where` object (`where: { role: { … } }`); (d) `.returning()` on every write path. Record findings.
- [x] 1.3 If any of (a)–(d) fails irrecoverably on rc.4, STOP and escalate before further work; otherwise discard the spike code (it does not ship) and lock the translation approach for group 3.

## 2. Aurora Query DSL contract + whitelist validator

- [x] 2.1 [TEST] Write failing tests for the whitelist validator (default-deny): unknown operator rejected, unknown block key rejected, raw `literal`/`fn`/`col` not expressible/rejected, well-formed `where`/`relations`/`order`/aggregation accepted.
- [x] 2.2 [IMPL] Define the DSL types under `src/domain/persistence/` (successor of `QueryStatement`/`Operator`, WITHOUT deleting the Sequelize-shaped ones): `where` tree, `relations` recursive node, `order` `{ field, dir }[]`, aggregation block, and the Aurora operator vocabulary.
- [x] 2.3 [IMPL] Implement the whitelist validator walker (pure, no DB) that walks the whole tree validating operators + shape and rejects by default; make group 2.1 green.

## 3. DSL to RQB v2 translation seam (ICriteria)

- [x] 3.1 [TEST] Write failing tests for the translation seam: Aurora operators map to RQB v2 operators (identity-like rename); relation key inside `where` becomes an EXISTS parent filter; `relations` node shapes children without filtering parents; `mergeQueryConstraintStatement` ANDs query + constraint.
- [x] 3.2 [IMPL] Implement the single translation class under `src/infrastructure/persistence/drizzle/` implementing the existing `ICriteria` port (`implements` + `mergeQueryConstraintStatement`), successor of `sequelize.criteria.ts`. Confine ALL RQB v2 knowledge here (HR-PORTS-001 COMPLY — port signature unchanged). Make 3.1 green.
- [x] 3.3 [TEST+IMPL] Test-drive the core select builder fallback: order-by-relation-column and aggregations (count/sum/max/min/avg/group) route to Drizzle's core builder with a join, returning the normal DSL result shape.

## 4. NestJS integration — DrizzleConfigModule

- [x] 4.1 [IMPL] Add `drizzle-config.module.ts` under `src/infrastructure/persistence/drizzle/` with a `useFactory` building the `pg.Pool` + Drizzle instance from `ConfigService` (same env keys as Sequelize), exposed via an injectable token — mirroring `SequelizeConfigModule.forRootAsync`.
- [x] 4.2 [TEST] NestJS bootstrap smoke (TestingModule): the token resolves to a Drizzle instance built over the configured pool.

## 5. Drizzle repositories — read paths + pagination (IRepository)

- [x] 5.1 [TEST] Write failing tests (mocking the Drizzle `db`/query builder, no live PG) for the read side of a base repository subclass: paginate/find/findById/get/count/max/min/sum against the `IRepository` contract.
- [x] 5.2 [IMPL] Implement the Drizzle base repository read paths (`src/infrastructure/persistence/drizzle/repositories/`), executing translated DSL via RQB v2 (with the group 3.3 fallback). Make 5.1 green.
- [x] 5.3 [TEST] Write a failing test for `paginate()` distinct-count semantics: a query loading a to-many relation must count DISTINCT parent rows (`findAndCountAll` quirk), not the joined product.
- [x] 5.4 [IMPL] Implement `paginate()` total via `db.$count`/core builder preserving `distinct`. Make 5.3 green.

## 6. Drizzle repositories — write paths + returning

- [x] 6.1 [TEST] Write failing tests for the write side: create/insert/updateById/update/updateAndIncrement/upsert/deleteById/delete each use `.returning()` and satisfy the `IRepository` result contract.
- [x] 6.2 [IMPL] Implement the Drizzle base repository write paths with explicit `.returning()`. Make 6.1 green.
- [x] 6.3 [TEST+IMPL] Test-drive the catalyst repository subclass: on `timestamps: false` models it hand-stamps `createdAt`/`updatedAt` (parity with `sequelize-catalyst.repository.ts`).

## 7. Drizzle auditing (explicit, no hooks)

- [x] 7.1 [TEST] Write failing tests for a `DrizzleAuditingAgent` invoked from the write paths: emits the SAME event shape as `SequelizeAuditingAgent` (`AuditingSideEffectEvent`, `auditableId`, `oldValue`/`newValue` via `Obj.diff`, through `auditingRunner.create`); no event for unaudited models; prior state captured without `_previousDataValues` (read-before-write or `.returning()`).
- [x] 7.2 [IMPL] Implement `DrizzleAuditingAgent` and wire explicit calls into the create/insert/update/delete/upsert write paths (NO decorator — Drizzle has no lifecycle hooks). Make 7.1 green.

## 8. Error mapping — unique constraint

- [x] 8.1 [TEST] Write a failing test: a Postgres `23505` unique violation (via `DrizzleQueryError.cause`) maps to a `ConflictException` carrying the same translation payload as the Sequelize repositories.
- [x] 8.2 [IMPL] Implement the `23505`→`ConflictException` mapping in the base repository write paths. Make 8.1 green.

## 9. Transactions — thread the tx handle through repositoryOptions

- [x] 9.1 [TEST] Write a failing test: when a `tx` handle is passed via `repositoryOptions`, repository methods execute against `tx`; when omitted, they run against the base connection.
- [x] 9.2 [IMPL] Resolve the effective connection as `options?.transaction ?? this.db` in the base repository methods (callback-scoped `db.transaction`), leaving the `IRepository` public surface unchanged. Make 9.1 green.

## 10. Coexistence wiring (F1 adds, no consumer switch)

- [x] 10.1 [IMPL] Export the Drizzle engine from `src/infrastructure/persistence/index.ts` ALONGSIDE `sequelize/`; leave the Sequelize implementation untouched. Add the Drizzle `schema` tables needed for the engine + tests (NO drizzle-kit; the `tools` migrations module stays the schema source of truth).
- [x] 10.2 [IMPL] Provide the `ICriteria`→Drizzle-criteria DI binding as the documented swap point (mirroring `criteria-config.module.ts`) but DO NOT activate it: the active binding stays `ICriteria`→`SequelizeCriteria` in F1.
- [x] 10.3 Verify the full build/test of `aurora-core-back` is green and the Sequelize spec suite still passes (parity, no regression).

## 11. Security review (fresh context, before final gate)

- [x] 11.1 Run `/security-review` in FRESH context (NOT the implementer) over the change diff — the DSL whitelist validator is a security boundary that closes the current contract's injection surface (`literal`/`fn`/`col`). Confirm default-deny holds and no raw SQL path exists; fix confirmed findings before group 12.

## 12. Verification gate (fresh context, before archive)

- [x] 12.1 Run `judgment-day` (Complex tier) in FRESH context (blind dual review → fix confirmed issues → re-judge). The review MUST judge test QUALITY (each new test must FAIL if its covered logic breaks — no tautological tests), not just presence.
