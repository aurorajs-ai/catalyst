<!--
TDD IS ACTIVE for this change (Complex tier, hand-written frontend port).
Follow superpowers:test-driven-development (red → green → refactor): write the
FAILING spec first, see it fail, THEN the port. This applies to the HAND-WRITTEN
port tasks (builders, composables, hand-written usages). It does NOT apply to
CLI-generated files (`@aurora-catalyst-generated`: the 34 `*.graphql.ts`) nor to
the CLI `.eta` templates' regenerable output — the `.eta` templates are tested at
the template level (Framework mode), and the generated `*.graphql.ts` are verified
by graphql-codegen + build + the integration E2E.

Test runner (frontend `aurora-front`, scope it — never the whole suite while developing):
  pnpm --filter aurora-front test <file/pattern>     # vitest (via ng test)
  pnpm --filter aurora-front build                    # ng build (tsc --noEmit is a NO-OP here)
Anti-theater equivalent: the frontend can't run the backend whitelist validator, so
each builder/composable spec asserts the EXACT canonical DSL shape (deep-equal against
the expected object: bare operator keys, order [{field,dir}], nested relation) — a spec
that still passes under the old Sequelize shape ($assoc$, [Operator.x], [['col','DIR']])
is tautological and is a judgment-day finding.

Gates (fresh context, before archive):
  - /security-review — EVALUATED and SKIPPED with justification (design D5): the query
    builders are client-side; the security boundary is the server-side whitelist validator
    (F1); F4 touches no auth surface and emits MORE-restricted DSL trees. Re-evaluate only
    if a builder can emit a validator-evading shape.
  - judgment-day — Complex-tier dual review → fix → re-judge; judge TEST QUALITY.

BREAKING window: F4 closes the wire-break window F3 opened. All work stays on
feat/drizzle-cutover; merge F3+F4 TOGETHER after judgment-day. Never merge F3 alone.
-->

## 1. Setup + inventory

- [x] 1.1 Work on `feat/drizzle-cutover` (where F3 lives, diffs present, uncommitted by the user's choice). Confirm the backend `core.graphql` input is `AuroraQueryStatementInput`.
- [x] 1.2 Inventory the REAL current usage surface with `rg` (the F1-era exploration may have drifted): every `Operator.*` import, every `order: [[...]]` array, every `$…$` dollar-wrapped key, and every `QueryStatement` SDL arg across `frontend/src/@aurora/**` and `frontend/src/app/**`. Record the definitive file list (builders, composables, hand-written usages, the 34 `*.graphql.ts`). **Drift found (apply, 1.2)**: 18 `@aurora-catalyst-generated` consumer files of `getRelationIncludes`/hardcoded `include` not inventoried by the artifacts — materialized as group 6b.
- [x] 1.3 Stand up a throwaway Postgres (docker) + F3 backend boot for the integration E2E (group 8), matching the app's env keys. (Container `drizzle-f3-pg` :5434 reused from F3; backend booted with env overrides in 8.3.)

## 2. DSL operator vocabulary + types (local in `@aurora`)

- [x] 2.1 [TEST] Failing spec for the local DSL operator vocabulary + `AuroraQueryStatement`/`where`/`order` types in `@aurora` (barrel-exported, HR-PORTS-001): the vocabulary exposes the bare operator keys (`iLike`, `eq`, `ne`, `gt`, `gte`, `lt`, `lte`, `in`, `notIn`, `between`, `isNull`, …) and the types are structurally compatible with the regenerated `AuroraQueryStatement` wire type.
- [x] 2.2 [PORT] Introduce the vocabulary + types in `@aurora` (barrel public surface). Make 2.1 green. Do NOT remove the `@aurorajs.dev/core-front` dependency — only stop importing `Operator` for query building as each file is ported.

## 3. Builder library port (`@aurora/components/data-table/lib/`)

- [x] 3.1 [TEST] Rewrite `build-sort-order.spec.ts` to the DSL shape: plain column → `[{field,dir}]` with the deterministic `rowId` fallback; relation column keeps the dot-path in `field` (no `['assoc','col',dir]`); empty sort → single fallback entry. Assert exact shapes (must FAIL against the current `string[][]` output).
- [x] 3.2 [PORT] Port `build-sort-order.ts` (and drop `toSequelizeOrderEntry` from `nested-column.ts`). Make 3.1 green.
- [x] 3.3 [TEST] Rewrite `build-search-where.spec.ts` + `build-filter-where.spec.ts` to the DSL shape: bare `or`/`and`/`iLike`/`eq`/`gt`/`lt` keys; relation search/filter as nested relation object (`{ role: { name: { iLike: '%x%' } } }`); single filter unwrapped. Assert exact shapes (must FAIL against `[Operator.*]` / `$assoc.col$`).
- [x] 3.4 [PORT] Port `build-search-where.ts`, `build-filter-where.ts`, and replace the `toSequelizeWhereKey` helper in `nested-column.ts` with the nested-relation helper. Make 3.3 green.
- [x] 3.5 [TEST] Rewrite `get-relation-includes.spec.ts` to assert the DSL `relations` node (`{ role: true }`, recursive nested chains, deduped) instead of the Sequelize `include` tree.
- [x] 3.6 [PORT] Port `get-relation-includes.ts` (+ `column-helpers.ts` if it references the old shapes) to emit the `relations` node. Make 3.5 green.

## 4. Composition layer port (`@aurora/composables/`, `@aurora/lib/`)

- [x] 4.1 [TEST] Failing spec for `usePaginatedDataTable`: search+filter+constraint compose via bare `{ and: [...] }`; relations passed as the DSL `relations` node; page-reset on search/filter preserved. Assert the exact composed `where` shape.
- [x] 4.2 [PORT] Port `use-paginated-data-table.ts` (`buildFetchInput`: bare `and`, `relations` node, resolve `constraint` shape against the F3 schema — see design Open Question). Make 4.1 green.
- [x] 4.3 [TEST] Failing spec for `usePivotMembership.unlink`: multi-id → bare `{ or: [...] }`; single-id → flat equality; dedup on `link` preserved.
- [x] 4.4 [PORT] Port `use-pivot-membership.ts` to bare `or`. Make 4.3 green.
- [x] 4.5 [TEST] Failing spec for `useAsyncSearchList`: `onSearch` builds the `where` via the ported `buildSearchWhere` (bare keys) and `order` via ported `buildSortOrder`; `hasMore`/offset heuristic unchanged.
- [x] 4.6 [PORT] Port `use-async-search-list.ts` (inherits the ported builders; no own query logic in Sequelize form). Make 4.5 green.

## 5. Hand-written usages port (`app/domains/admin/bounded-contexts/`)

- [x] 5.1 [TEST] Failing specs for the hand-written usages: `role-detail` emits `{ id: { in: [...] } }`; `iam.widgets` + `hub-launchpad` emit `{ isActive: { eq: true } }` (preserving `BR-HUB-APP-016`); `o-auth.widgets` emits `order: [{ field: 'createdAt', dir: 'desc' }]`.
- [x] 5.2 [PORT] Port `role-detail.component.ts`, `iam/widgets/iam.widgets.ts`, `hub/launchpad/features/hub-launchpad.component.ts`, `o-auth/widgets/o-auth.widgets.ts` to bare DSL keys; drop the `Operator` import from each. Make 5.1 green.
- [x] 5.3 Verify the `grid-select-multiple-elements` fixture (`where: { roleId }`, bare equality) still matches under the DSL — no rewrite (identical in both formats). **Outcome corrected in apply**: bare scalar equality is INVALID DSL (the F3 whitelist validator requires an `{ eq: ... }` leaf) and the fixture also nested `{ where: ... }` inside a config field that takes the where clause itself — fixed to `constraint: () => ({ roleId: { eq: this.parentId() } })`.
- [x] 5.4 (Optional) Add an `@rule BR-HUB-APP-016` JSDoc citation on the launchpad visibility query in `hub-launchpad.component.ts`.

## 6. Wire contract regeneration (generated — no TDD)

- [x] 6.1 Edit all 34 `*.graphql.ts` (`@aurora-catalyst-generated`, editable): change the SDL args `$query`/`$constraint` from `QueryStatement` to `AuroraQueryStatementInput`. Verify `rg` reports zero legacy `QueryStatement` SDL args in the frontend.
- [x] 6.2 Regenerate `aurora.types.ts` via `pnpm --filter aurora-front graphql:types` (graphql-codegen against `../backend/src/**/*.graphql`); confirm no operation-validation errors and that query/constraint types now reference `AuroraQueryStatement`.

## 6b. Port de los consumidores de `getRelationIncludes` (drift descubierto en 1.2)

<!--
18 ficheros @aurora-catalyst-generated (editables por convención del proyecto; TDD EXENTO por ser
artefactos de la CLI — se verifican con el build gate del grupo 8 + la E2E) consumen la forma array
Sequelize de `getRelationIncludes` o un `include` hardcodeado. Rompen en build cuando el grupo 3
cambia el retorno al nodo `relations` del DSL (objeto o undefined, sin `.length`). El patrón de
caller adaptado está documentado como ejemplo JSDoc en `get-relation-includes.ts` (grupo 3).
-->

- [x] 6b.1 Port the 9 generated `*.resolvers.ts` (iam: permission-role, tenant-account, permission, tenant, account; o-auth: authorization-code, access-token; hub: app; reporting: report): `include: include.length > 0 ? include : undefined` → the DSL `relations` node (the ported helper returns the node object or `undefined` directly — `relations: relationsNode`).
- [x] 6b.2 Port the 7 generated `*-list.component.ts` (hub: app; reporting: report; o-auth: authorization-code, access-token; iam: permission, tenant, account): the `relationIncludes: () => (this.relationIncludes.length > 0 ? this.relationIncludes : [])` wiring into `usePaginatedDataTable` → the `relations` node shape the group-4 ported composable expects (node object or `undefined`).
- [x] 6b.3 Port the 2 hardcoded o-auth client literals (`client.resolvers.ts` ×2 occurrences + `client-list.component.ts` ×1): `constraint: { include: [{ association: 'applications' }] }` → `constraint: { relations: { applications: true } }`. **Plus 2 more found in apply**: `iam/account/data-access/account.resolvers.ts` (4-association detail constraint) and the hardcoded `relationIncludes` fn in `client-list.component.ts`.

## 7. CLI frontend templates port (aurora-catalyst-cli — mirror)

- [x] 7.1 Port the codegen `.eta` templates: `__module_name__.graphql.ts.eta` (SDL arg → `AuroraQueryStatementInput`), `__module_name__.resolvers.ts.eta` + `__module_name__-list.component.ts.eta` (`buildSortOrder`/`buildSearchWhere`/`buildFilterWhere` ported signatures), `__module_name__.columns.ts.eta` (comments citing `toSequelizeWhereKey`/`$a.b$` → DSL), `__module_name__-detail.component.ts.eta` (`[Operator.in]` → `in`). Test at the `.eta` template level, not the regenerable output.
- [x] 7.2 Port the init-only scaffolds (plain files, edit directly): `frontend/application/src/@aurora/components/data-table/lib/*` (mirror the ported builders) and `frontend/packages/**/data-access/*.graphql.ts` (SDL arg → `AuroraQueryStatementInput`). Verify no Sequelize-shaped query format remains.

## 8. Integration verification (the close-the-window proof)

- [x] 8.1 Build the frontend green: `pnpm --filter aurora-front build` (NOT `tsc --noEmit` — it's a no-op here). Note: the prod-build initial-budget failure is pre-existing and out of scope — document, do not fight.
- [x] 8.2 Full unit suite green: `pnpm --filter aurora-front test`.
- [x] 8.3 E2E INTEGRATION against the real F3 backend: docker Postgres + F3 backend boot (Drizzle) + frontend build + a real list query through the full stack (real login + a data-table listing via GraphQL). This is the definitive proof the wire-break window is closed end-to-end. **Outcome (2026-07-04)**: real login (password grant) + `iamPaginateAccounts` with the exact `usePaginatedDataTable` wire (bare `or`/`iLike`, nested relation EXISTS `{user:{name:{iLike}}}`, `relations:{user:true}`, `order:[{field:'rowId',dir:'desc'}]`, limit/offset, mirrored constraint) → 200, total/count/rows correct, `user` relation loaded. **Two backend findings**: (1) FIXED in core-back (TDD, 3 tests): `relationsContext` was never populated → any relation-key `where` crashed the `$count` path (`relationsFilterToSQL: Unknown relational filter field`); now derived lazily from `db._.relations[queryKey]` in `DrizzleRepositoryBase.resolveRelationsContext()`. (2) DOCUMENTED, not fixed: `order` by relation dot-path (`user.name`) fails — NO generated repository populates `relationJoins`, so F1's core-builder fallback throws `Unknown relation ... required by the core builder fallback`; this is the F1/F3-inherited limitation the proposal's risk section predicted the E2E would surface (F2 codegen gap or generic core-back derivation — decide at judgment-day/F5).

## 9. Verification gate (fresh context, before archive)

- [x] 9.1 Run `judgment-day` (Complex tier) in FRESH context (blind dual review → fix confirmed issues → re-judge). Judge TEST QUALITY: each ported builder/composable spec must FAIL if its DSL shape breaks (a spec that still passes under the old Sequelize shape — `$assoc$`, `[Operator.x]`, `[['col','DIR']]` — is tautological).

## 10. Merge (close the program's breakage window)

- [x] 10.1 Full-stack smoke on `feat/drizzle-cutover`: backend Drizzle (F3) + frontend DSL (F4), real login + data-table listing via docker → confirm the breakage window is CLOSED. **Outcome (2026-07-04)**: backend booted against `drizzle-f3-pg` (:5434, env overrides, `APP_PORT=8080` to match the frontend's default `environment.dev.ts`), `ng serve` (dev config, port 4200) served `index.html` cleanly. Real login (`oAuthCreateToken` GraphQL mutation, HTTP Basic client creds `aurora`/`aurora-dev-secret`, password grant `admin@aurora.dev`/`admin1234`) → real JWT access+refresh tokens. `iamPaginateAccounts` with the EXACT production wire (`account-list.component.ts`'s only relation column, `user`): nested relation search `{user:{name:{iLike}}}` in a bare `or`, `relations:{user:true}`, `order:[{field:'rowId',dir:'desc'}]`, limit/offset → 200, `total`/`rows`/`count` correct, `user` relation loaded. Second module for coverage: `iamPaginatePermissions` with its real relation column (`boundedContext`) — same shape (search `or` across `name`+`boundedContext.name`, `relations:{boundedContext:true}`, `order:[{field:'rowId',dir:'asc'}]`) → 200, total 200, `boundedContext` loaded. Write round-trip: `iamUpdateAccountById` (admin account `tags` field) → write → `iamFindAccountById` read-back confirms persisted value → reverted to `null` — DSL write path round-trips correctly. Teardown: backend + `ng serve` killed, ports 8080/4200 verified free, no orphan processes; `drizzle-f3-pg` container left Up. **Ancillary finding (not blocking, not the production wire)**: requesting MULTIPLE relations at once on `iamPaginateAccounts` (`{user,client,roles,tenants}` — a synthetic combination `account-list` never actually emits, since only `user` is a relation column on that screen) throws `Cannot read properties of undefined (reading 'targetTable')` in `drizzle-orm`'s `buildRelationalQuery` — a distinct core-back gap from the already-documented `relationJoins`/order-by-relation limitation; flagged for F5, not investigated further (out of scope for this smoke).
- [ ] 10.2 (DEFERRED por decisión del usuario 2026-07-04: merge pospuesto hasta revisión manual de todos los diffs; todo el programa sigue sin commitear en los 3 repos) Merge `feat/drizzle-cutover` (F3+F4 TOGETHER) after the judgment-day gate. Never merge F3 alone. Roadmap after: F5 = remove-sequelize-engine from `aurora-core-back` (major release) + core-back Sequelize deps removal + optional upstream of the `@aurora` DSL vocabulary to `@aurorajs.dev/core-front`.
