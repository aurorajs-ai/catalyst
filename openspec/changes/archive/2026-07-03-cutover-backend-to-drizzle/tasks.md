<!--
TDD IS ACTIVE for this change (Complex tier, hand-written consumer port).
Follow superpowers:test-driven-development (red → green → refactor): write the
FAILING test first, see it fail, THEN the port. This applies to the HAND-WRITTEN
port tasks only. It does NOT apply to CLI-generated files (`@aurora-catalyst-generated`):
those are tested at the `.eta` template level in F2 (Framework mode), never over
the regenerable output — regen + compile + suite + boot smoke is their verification.

Test runner (backend `aurora-back`, scope it — never the whole suite while developing):
  pnpm --filter aurora-back test <file/pattern>      # jest unit
  pnpm --filter aurora-back test:e2e                 # jest e2e (test/acceptance/<bc>/)
Handler tests follow the catalyst-backend-testing skill (mock HandlerMeta with
timezone + repositoryOptions, mock EventEmitter2 for @EmitEvent, seed dPermissions.all
for @Auth endpoints).

Regen is by WHOLE BC, never a single module (the per-BC defineRelations only compiles
when every referenced module is registered). Reconcile every .origin by hunk — never
`catalyst origin accept` blindly over a subtree.

Gates (fresh context, before archive):
  - /security-review — REQUIRED: the diff touches auth (iam/o-auth handlers, guards'
    data paths) and the core.graphql wire contract.
  - judgment-day — Complex-tier dual review → fix → re-judge; judge TEST QUALITY.

BREAKING for the frontend until F4: all work stays on a feature branch and merges
ONLY coordinated with F4. Never merge/deploy F3 alone.
-->

## 1. Setup

- [x] 1.1 Create the F3 feature branch (isolated from `main`; `main` stays 100% Sequelize and functional).
- [x] 1.2 Stand up a throwaway Postgres (docker) for boot smoke + e2e, matching the app's env keys.
- [x] 1.3 Confirm the F1 `@aurorajs.dev/core-back` (Drizzle engine + `DrizzleConfigModule` + `DrizzleCriteria`) is the linked version resolvable from `backend`.

## 2. BC `tools` (regen + raw-SQL port)

- [x] 2.1 Regenerate the WHOLE `tools` BC to Drizzle (all its modules in one pass); compile the BC.
- [x] 2.2 Reconcile every `.origin` produced under `tools` by hunk (adopt Drizzle scaffolding, re-apply legitimate customization).
- [x] 2.3 [TEST] Failing tests for the raw-SQL port of `tools-execute-procedure.service`/`tools-execute-migration.service` + their `run-scripts` handlers: `pg_proc` introspection and `run-scripts` execute via a `pg` client (not `@InjectConnection`/`QueryTypes`) with unchanged results.
- [x] 2.4 [PORT] Port the `tools` raw-SQL services/handlers to the `pg` client. Make 2.3 green.
- [x] 2.5 Compile `tools` + run its unit suite green.

## 3. BC `iam` (regen + include port)

- [x] 3.1 Regenerate the WHOLE `iam` BC (11 modules) to Drizzle; compile the BC.
- [x] 3.2 Reconcile every `.origin` under `iam` by hunk.
- [x] 3.3 [TEST] Failing tests for the include→DSL port of `iam-find-user-by-username-password.service`, the `iam-account` create/update handlers, and the `@api/iam/iam-bootstrap.seeder` (relation loading via DSL `relations`/`where`; `dPermissions` recompute preserved — `BR-IAM-ACCOUNT-001`).
- [x] 3.4 [PORT] Port those `iam` hand-written files to the Aurora Query DSL (canonical `@api/graphql` types, no `as unknown as` — HR-ACL-001). Make 3.3 green.
- [x] 3.5 Compile `iam` + run its unit suite green.

## 4. BC `o-auth` (regen + include + transaction + raw-SQL port)

- [x] 4.1 Regenerate the WHOLE `o-auth` BC (8 modules) to Drizzle; compile the BC.
- [x] 4.2 Reconcile every `.origin` under `o-auth` by hunk.
- [x] 4.3 [TEST] Failing tests for the include→DSL port of `o-auth-resolve-application-client.function`, `o-auth-authenticate-application.function`, and `o-auth-create-token-refresh.service`.
- [x] 4.4 [PORT] Port those o-auth include-based files to the DSL. Make 4.3 green.
- [x] 4.5 [TEST] Failing test for the raw-SQL advisory-lock port of `token-retention.service` (advisory lock via `pg` client, mutual exclusion preserved).
- [x] 4.6 [PORT] Port `token-retention.service` to the `pg` client. Make 4.5 green.
- [x] 4.7 Compile `o-auth` + run its unit suite green.

## 5. Cross-BC `@bridges` adapters (iam + o-auth) port

- [x] 5.1 [TEST] Failing tests for the include→DSL port of `@bridges/iam/account/iam-account-loader.adapter` and `@bridges/o-auth/client/o-auth-client-reader.adapter` (adapters stay under `@bridges/`, ports unchanged — HR-BRIDGES-001).
- [x] 5.2 [PORT] Port those bridge adapters to the DSL. Make 5.1 green.
- [x] 5.3 [TEST] Failing test for the transaction port of `@bridges/o-auth/application/o-auth-application-provisioner.adapter`: the seven-write provisioning runs atomically inside a Drizzle `tx` callback threaded via `repositoryOptions.transaction` (`BR-HUB-APP-014` provision, `BR-HUB-APP-015` deprovision atomicity preserved).
- [x] 5.4 [PORT] Port the provisioner (and its 5 transaction-threading siblings) from Sequelize `Transaction` to the Drizzle `tx` callback. Make 5.3 green.
- [x] 5.5 (Optional) Add `@rule BR-HUB-APP-014`/`@rule BR-OAUTH-AUTHCODE-001` JSDoc citations on the ported atomic paths.

## 6. BC `hub` (regen + include port)

- [x] 6.1 Regenerate the WHOLE `hub` BC (2 modules) to Drizzle; compile the BC.
- [x] 6.2 Reconcile every `.origin` under `hub` by hunk.
- [x] 6.3 [TEST] Failing tests for the include→DSL port of `hub-get-apps.handler` and `hub-create-app.handler` (launchpad visibility filter preserved — `BR-HUB-APP-016`; one-time secret exposure preserved — `BR-HUB-APP-003`).
- [x] 6.4 [PORT] Port those hub handlers to the DSL. Make 6.3 green.
- [x] 6.5 Compile `hub` + run its unit suite green.

## 7. BC `dashboard` (regen + include port)

- [x] 7.1 Regenerate the WHOLE `dashboard` BC (2 modules) to Drizzle; compile the BC.
- [x] 7.2 Reconcile every `.origin` under `dashboard` by hunk.
- [x] 7.3 [TEST] Failing test for the include→DSL port of `dashboard-my-layout-layout.handler` (account-XOR-role ownership preserved — `BR-DASHBOARD-LAYOUT-001`).
- [x] 7.4 [PORT] Port `dashboard-my-layout` to the DSL. Make 7.3 green.
- [x] 7.5 Compile `dashboard` + run its unit suite green.

## 8. BC `reporting` (regen + include + report-engine raw-SQL port)

- [x] 8.1 Regenerate the WHOLE `reporting` BC (4 modules) to Drizzle; compile the BC.
- [x] 8.2 Reconcile every `.origin` under `reporting` by hunk.
- [x] 8.3 [TEST] Failing test for the include→DSL port of `reporting-get-reporting-catalog-report.handler`.
- [x] 8.4 [PORT] Port `reporting-get-reporting-catalog` to the DSL. Make 8.3 green.
- [x] 8.5 [TEST] Failing tests for the report-engine raw-SQL port: `report-db-pool.provider` builds a `pg.Pool` (not a `Sequelize`) preserving the prod fail-closed; `report-query.builder`/`report-preflight.service` run via a `pg` client preserving tenant scoping (`BR-REPORT-001`) and the cube whitelist (`BR-REPORT-002`).
- [x] 8.6 [PORT] Port `report-db-pool.provider` to `pg.Pool` and `report-query.builder`/`report-preflight.service` to the `pg` client. Make 8.5 green.
- [x] 8.7 Compile `reporting` + report-engine + run their unit suites green.

## 9. BC `northwind` (regen + raw-SQL port)

- [x] 9.1 Regenerate the WHOLE `northwind` BC (2 modules) to Drizzle; compile the BC.
- [x] 9.2 Reconcile every `.origin` under `northwind` by hunk.
- [x] 9.3 [TEST] Failing test for the advisory-lock port of `northwind-stock.scheduler` (mutual exclusion via `pg` client preserved).
- [x] 9.4 [PORT] Port `northwind-stock.scheduler` to the `pg` client. Make 9.3 green.
- [x] 9.5 Compile `northwind` + run its unit suite green.

## 10. BCs `sap-integration`, `partner` (regen only) + `queue-manager` check

- [x] 10.1 Regenerate the WHOLE `sap-integration` BC (3 modules) to Drizzle; reconcile `.origin`; compile the BC.
- [x] 10.2 Regenerate the WHOLE `partner` BC (1 module) to Drizzle; reconcile `.origin`; compile the BC.
- [x] 10.3 Verify `queue-manager` has no aggregate modules to regenerate and emits no persistence.

## 11. CLI scaffold packages port (aurora-catalyst-cli)

- [x] 11.1 Port the init-only scaffold packages under `aurora-catalyst-cli/src/templates/backend/packages/{iam,o-auth,hub,authorization-code,queue-manager}` to Drizzle (mirror of the consumer port: include→DSL, `Transaction`→`tx`, raw SQL→`pg`, `dataValues` cleanup); no Sequelize tokens remain.
- [x] 11.2 Smoke: a `catalyst new`-scaffolded backend compiles against the F1 `core-back` (no broken Sequelize persistence).

## 12. DI + wire cutover flip (after ALL regen+port complete)

- [x] 12.1 Swap `SequelizeConfigModule` → `DrizzleConfigModule.forRoot(...)` (with the per-BC schemas + `defineRelations` assembled) in `@aurora/core.module.ts`.
- [x] 12.2 Flip the `@Global` `ICriteria` binding `SequelizeCriteria` → `DrizzleCriteria` in `criteria-config.module.ts` (activate F1's dormant `DrizzleCriteriaConfigModule`).
- [x] 12.3 Swap the `core.graphql` input SDL `QueryStatement` → `AuroraQueryStatementInput` and rewrite its ~380-line Sequelize doc-comment to document the Aurora Query DSL.
- [x] 12.4 Regenerate the backend `@api/graphql` types (`pnpm --filter aurora-back graphql:types`); confirm resolvers/controllers compile against the new input.

## 13. Integration verification

- [x] 13.1 Boot smoke against the real (docker) Postgres: the backend boots on Drizzle, basic CRUD responds via the Drizzle engine.
- [x] 13.2 Full unit suite green: `pnpm --filter aurora-back test`.
- [x] 13.3 e2e acceptance suites green: `pnpm --filter aurora-back test:e2e` over `backend/test/acceptance/{authentication,health,hub,o-auth,reporting}/`.

## 14. Security review (fresh context, before final gate)

- [x] 14.1 Run `/security-review` in FRESH context (NOT the implementer) over the F3 diff — auth surface (`iam`/`o-auth` handlers, guards' DSL-fed `dPermissions` data path, transactional atomicity) + the `core.graphql` wire swap. Confirm the include→DSL port reintroduces no injection surface (the F1 whitelist validator stays the boundary) and transactional auth paths open no inconsistent-state window; fix confirmed findings before group 15.

## 15. Verification gate (fresh context, before archive)

- [x] 15.1 Run `judgment-day` (Complex tier) in FRESH context (blind dual review → fix confirmed issues → re-judge). Judge TEST QUALITY: each ported test must FAIL if its covered logic breaks (a test that still passes under the old Sequelize semantics is tautological).

## 16. Dependency removal (LAST — the F3 close)

- [x] 16.1 Verify `rg` reports ZERO Sequelize imports across `backend/src` (all modules regenerated, all hand-written ports done, wire/DI flipped).
- [x] 16.2 Remove `sequelize`, `sequelize-typescript`, `@nestjs/sequelize`, and `pg-hstore` from `backend/package.json` in ONE operation (never `pg-hstore` before `sequelize`); keep `pg` and `drizzle-orm`; reinstall.
- [x] 16.3 Verify the close: `pnpm --filter aurora-back test` green + boot smoke against real Postgres (clean boot, no failed Sequelize/`pg-hstore` require) + e2e acceptance green. Do NOT merge/deploy in isolation — integrate with F4 in a coordinated window.
