## Context

See proposal.md (Why). State measured on 2026-10-05:

- `grep -rl "TODO: implement business logic" backend/src` lists 14 handlers (plus the spec
  `business-partner-portal-find-by-id-supplier-document-tenant.handler.spec.ts`, which asserts the
  stub returns `[]`).
- The YAML `additionalApis` grammar (aurora-json-schema `aurora-2.0.json`) accepts only `path`,
  `resolverType` and `httpMethod`. Every payload and return type in these scaffolds was invented by
  the CLI. The owner agrees the YAML must NOT declare contract shapes: the scaffold is a starting
  point refined in code, and the legacy `aurora` repo is a reference, not the target.
- `supplier-document` declares `hasTenant: false` and a nullable `tenantId`
  (`blueprint/business-partner-portal/supplier-document.aurora.yaml:30-32`, Drizzle
  `uuid('tenant_id')` with no `.notNull()`). `partner-contact` declares `hasTenant: true` and its
  standard endpoints already carry `@TenantConstraint`/`@TenantPolicy` (re-activated by T-82).

## Goals / Non-Goals

**Goals:**

- A written decision per scaffold (T-175 AC1), applied: retired ones disappear end to end,
  implemented ones have real logic and tests.
- Tenant reads of supplier-document that cannot leak another tenant's or an untenanted document
  (T-175 AC5), guarded by permissions that do not open the admin reads.
- `pnpm back:lint` exits 0 and no backend handler keeps the scaffold body (T-175 AC3, AC4).

**Non-Goals:**

- Scoping the standard `iam/accounts` paginate (the T-26 gap). `paginate-with-tenant-constraint`
  would not close it: the gap is the standard endpoint being unscoped.
- Flipping `hasTenant: true` on supplier-document (see D3).
- Fixing the generator template that emits the `# additionalApis` SDL blocks while ignoring
  `excludedFiles` (deferred follow-up "J"). This change edits the emitted SDL by hand instead.
- A portal screen for suppliers. No frontend component is added, and no menu-entry permission is
  seeded until a screen needs it.

## Decisions

### D1 — Decision per API (T-175 acceptance criterion #1)

Of the 18 scaffolds T-175 started with, 4 were implemented by other tasks: `iam/user/forgot-password`
(`a3c75a88d`), `iam/user/reset-password` (`c024f4906`), `iam/account/update-me` and
`iam/account/change-password-me` (`d7b2c6ed8`, which also removed `check-password-me`). The
remaining 14, measured and decided by the owner on 2026-10-05 (superseding the 2026-09-20 decision
"keep all 18"); the rule is: retire every API with no MEASURED present need, and re-declare it (one
YAML line) when its flow is actually migrated.

| #   | API                                                                       | Measured                                                                                                                                                                                                                     | Decision  |
| --- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| 1-5 | `business-partner-portal/partner-contact/tenant/{paginate,find-by-id,create,update-by-id,delete-by-id}` | The standard partner-contact endpoints are already tenant-scoped (`hasTenant: true`, `@TenantConstraint`/`@TenantPolicy`, re-activated by T-82). The legacy `-tenant` variants only reused the standard handler plus decorators and the permission names `tenantPartnerContact.*`, which do not exist here. | RETIRE    |
| 6   | `business-partner-portal/supplier-document/tenant/paginate`                | No tenant-scoped supplier read exists; T-175 AC5 requires one.                                                                                                                                                               | IMPLEMENT |
| 7   | `business-partner-portal/supplier-document/tenant/find-by-id`              | Same as 6. The handler already carries a `#region customizations` that signs `file.url` through `STORAGE_ACCOUNT_SIGNED_URL` (BR-BPP-SUPPLIER-DOCUMENT-004); it is kept.                                                     | IMPLEMENT |
| 8   | `business-partner-portal/supplier-document/tenant/create`                  | Covered by the implemented `tenant/upload-files`, which derives the owner from the caller's partner-contact.                                                                                                                 | RETIRE    |
| 9   | `business-partner-portal/supplier-document/tenant/delete-by-id`            | No task or PRD asks for supplier deletion.                                                                                                                                                                                   | RETIRE    |
| 10  | `common/country/administrative-areas`                                      | The frontend loads the levels with the 3 standard `get` queries; no plan uses this API.                                                                                                                                       | RETIRE    |
| 11  | `iam/accounts/paginate-with-tenant-constraint`                             | No consumer, and it would not close the T-26 gap (see Non-Goals).                                                                                                                                                             | RETIRE    |
| 12-13 | `iam/tenants/{get,paginate}-with-tenant-constraint`                      | The only legacy consumer was the `message` BC, which has no migration plan.                                                                                                                                                   | RETIRE    |
| 14  | `iam/role/inherit-permissions-role`                                        | No screen, no task; a legacy port would bypass the T-206 escalation guard (BR-IAM-ROLE-003).                                                                                                                                  | RETIRE    |

### D2 — Retirement by hand, not by regeneration

**Measured mechanism: `catalyst generate` never deletes the files of an `additionalApi` removed from
the YAML; it leaves them orphaned.**

- `packages/cli/src/generator/handlers/back.handler.ts:787-833` (`generateAdditionalApiFiles`) only
  renders `additional-@api` (controller, resolver) and `additional-@app` (handler) per declared API.
  Nothing in `packages/cli/src/generator/` unlinks a file: the only orphan handling is a printed
  warning for pivot files and form components (`front.handler.ts:389-410`, `:479-520`).
- The files that LIST the APIs are templates looping `schema.additionalApis`:
  `codegen/backend/@app/__module_name__/index.ts.eta:154,273,331`,
  `codegen/backend/@api/__module_name__/index.ts.eta:69-349`,
  `codegen/backend/@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta:351-422`,
  `codegen/frontend/module/__module_name__/data-access/__module_name__.graphql.ts.eta:365-397`. A regen
  would drop the retired entries from them — but every one of those files is hash-diverged, so
  without `--force` they are skipped, and with `--force` they become `.origin` proposals carrying
  unrelated template drift.
- Lock entries self-heal: `packages/cli/src/generator/engine/lock-file.ts:76,114` drops an entry whose
  file no longer exists on disk on the next regen. The `.locks/*.lock.json` files are not edited.

Chosen: edit the YAML and remove every emitted artifact by hand (list below), then regenerate only
the derived artifacts that have their own generator: `pnpm back:graphql:types` (`@api/graphql.ts`),
`pnpm front:graphql:types` (`aurora.types.ts`) and `node scripts/packager/publish.mjs` (the CLI
mirror). Alternative rejected: `catalyst generate ... --force` on six modules — it still leaves the
orphans, rewrites the BC-scope `seed.ts`/navigation/icons with no `.origin`, and imports drift
(2026-08-24 incident in `catalyst-cli`).

Artifacts to remove per retired API (`A=backend/src/@api`, `P=backend/src/@app`,
`F=frontend/src/app/domains/admin/apps`; every row also loses its entries in the module's `@app` and
`@api` `index.ts` barrels, in `backend/src/@api/graphql.ts` and in `frontend/src/app/aurora.types.ts`):

| API | YAML | `@app` handler | `@api` resolver + controller | SDL block | Frontend document | `excludedFiles` |
| --- | --- | --- | --- | --- | --- | --- |
| partner-contact tenant ×5 | `blueprint/business-partner-portal/partner-contact.aurora.yaml:186-201` | `P/business-partner-portal/partner-contact/application/{create,delete-by-id,find-by-id,paginate,update-by-id}/business-partner-portal-*-partner-contact-tenant.handler.ts` (the `delete-by-id`, `find-by-id`, `update-by-id` folders become empty) | `A/business-partner-portal/partner-contact/{resolvers,controllers}/business-partner-portal-*-partner-contact-tenant.{resolver,controller}.ts` | `# additionalApis` entries in `business-partner-portal-partner-contact.graphql` | `F/business-partner-portal/partner-contact/data-access/partner-contact.graphql.ts` | all 10 entries, `partner-contact.aurora.yaml:212-222` (key removed) |
| supplier-document tenant/create | `supplier-document.aurora.yaml:299-301` | `P/.../supplier-document/application/create/business-partner-portal-create-supplier-document-tenant.handler.ts` | `A/.../supplier-document/{resolvers,controllers}/business-partner-portal-create-supplier-document-tenant.*` | `businessPartnerPortalCreateSupplierDocumentTenant` | `createSupplierDocumentTenantMutation` in `F/.../supplier-document/data-access/supplier-document.graphql.ts` | `create-...-tenant.handler{,.spec}.ts` entries |
| supplier-document tenant/delete-by-id | `supplier-document.aurora.yaml:302-304` | `P/.../application/delete-by-id/business-partner-portal-delete-by-id-supplier-document-tenant.handler.ts` (folder becomes empty) | `A/.../{resolvers,controllers}/business-partner-portal-delete-by-id-supplier-document-tenant.*` | `businessPartnerPortalDeleteByIdSupplierDocumentTenant` | `deleteByIdSupplierDocumentTenantMutation` | `delete-by-id-...-tenant.handler{,.spec}.ts` entries |
| country administrative-areas | `blueprint/common/country.aurora.yaml:165-168` (key removed) | `P/common/country/application/administrative-areas/common-administrative-areas-country.handler.ts` (folder removed) | `A/common/country/{resolvers,controllers}/common-administrative-areas-country.*` | entry in `common-country.graphql` | `F/common/country/data-access/country.graphql.ts` | — |
| iam accounts paginate-with-tenant-constraint | `blueprint/iam/account.aurora.yaml:291-293` | `P/iam/account/application/paginate-with-tenant-constraint/iam-paginate-with-tenant-constraint-accounts.handler.ts` (folder removed) | `A/iam/account/{resolvers,controllers}/iam-paginate-with-tenant-constraint-accounts.*` | entry in `iam-account.graphql` | `F/iam/account/data-access/account.graphql.ts` | `account.aurora.yaml:309-311` (3 entries) |
| iam tenants get/paginate-with-tenant-constraint | `blueprint/iam/tenant.aurora.yaml:161-166` (key removed) | `P/iam/tenant/application/{get,paginate}-with-tenant-constraint/*` (folders removed) | `A/iam/tenant/{resolvers,controllers}/iam-{get,paginate}-with-tenant-constraint-tenants.*` | entries in `iam-tenant.graphql` | `F/iam/tenant/data-access/tenant.graphql.ts` | `tenant.aurora.yaml:167-171` (key removed) |
| iam role inherit-permissions-role | `blueprint/iam/role.aurora.yaml:172-175` (key removed) | `P/iam/role/application/inherit-permissions-role/*` (folder removed) | `A/iam/role/{resolvers,controllers}/iam-inherit-permissions-role-role.*` | entry in `iam-role.graphql` | `F/iam/role/data-access/role.graphql.ts` | — |

The `supplier-document` `excludedFiles` entries for `paginate`, `find-by-id`, `update-by-id` and
`upload-files` tenant point at a legacy `@api/<bc>/<module>/handlers/` layout that does not exist; they are not
related to a retired API and stay untouched. No frontend component, e2e spec or business rule
consumes any retired operation (measured with `git grep`). Two side references are updated, not
deleted: the comment in
`P/iam/permission/application/get-permissions-without-role/iam-get-permissions-without-role.handler.ts:4-5`
that cites `inherit-permissions-role` as its folder precedent, and the `catalyst-handler-composer`
skill (D6).

### D3 — Tenant scoping with `@TenantConstraint` on the two reads, not `hasTenant`

Resolver AND REST controller of `tenant/paginate` and `tenant/find-by-id` take `@CurrentAccount()`
and carry `@TenantConstraint({ targetProperty: 'tenantId', isArray: false, nullable: false,
accountIndex: 0, constraintIndex: 2 })` — the catalyst primitive in
`packages/core-back/src/domain/decorators/tenant-constraint.decorator.ts`, the same call the
generator emits for the standard partner-contact reads. `nullable: false` composes
`tenantId IN dTenants`, so rows with a NULL `tenantId` and rows of other tenants never match; the
server-composed constraint is AND-combined with the caller's.

Alternative rejected: `hasTenant: true` on supplier-document. The generator would emit
`nullable: true` for a nullable `tenantId` — giving every tenant visibility of untenanted (EMAIL /
MANUAL) documents — and would scope the admin endpoints too, which must stay global.

Signatures mirror the standard reads, account first:

- `tenant/paginate`: `(account, query?, constraint?) → Pagination!`; the handler delegates to
  `BusinessPartnerPortalPaginateSupplierDocumentsService` under `@Format`.
- `tenant/find-by-id`: `(account, id, constraint?) → BusinessPartnerPortalSupplierDocument`; the
  handler delegates to `BusinessPartnerPortalFindSupplierDocumentByIdService`, throws
  `NotFoundException` when nothing matches (absent or out of scope — indistinguishable on purpose),
  and keeps the `#region customizations` signing (`businessPartnerPortalSignSupplierDocumentFileUrl`).

The SDL entries, the REST body/param shape and the frontend documents change accordingly (the SDL
is edited by hand per HR-CODEGEN-001). The enforcement boundary is the transport layer, as for every
`@TenantConstraint` use: an internal caller reaching the services directly is not scoped.

### D4 — Separate portal permissions

`businessPartnerPortal.supplierDocument.get` also opens the unscoped admin reads, so a portal role
holding it could page through every supplier's documents. The tenant endpoints get their own
permissions, hand-written in `backend/src/@app/business-partner-portal/business-partner-portal.seed.ts`
following `backend/src/@app/iam/iam.seed.ts:22-29` (`iam.sudo`): the YAML has no key for a non-CRUD
permission and regen only appends module blocks, so the hand-written entry survives. Ids are
`uuidv5(name, '3eb6ecd7-2f06-4d41-934c-3f813c96982a')` — the namespace verified against the existing
seeds (`iam.sudo` → `b2c358d9-…`, `businessPartnerPortal.supplierDocument.get` → `664e8b55-…`):

| Permission | Id | Guards |
| --- | --- | --- |
| `businessPartnerPortal.tenantSupplierDocument.get` | `ab0a04ab-4a26-597d-ae3d-69b49f1b2251` | `tenant/paginate`, `tenant/find-by-id` |
| `businessPartnerPortal.tenantSupplierDocument.create` | `5571c63e-eef4-5cd9-9b0b-4eb68359b116` | `tenant/upload-files` (it creates the document) |

`roleIds: []`: permission-to-role assignment is manual in this repo. `tenant/upload-files` (resolver
and REST stub) moves from `.supplierDocument.update` to `.tenantSupplierDocument.create`, closing the
T-128 security-review finding; its `MANUALLY MAINTAINED` comment is rewritten to state the new
reason. The admin `upload-files`, `validate`, `reject`, `recover` keep their permissions.

### D5 — Test strategy (TDD, runner `pnpm --filter aurora-back test -- <path>`)

- **Handler unit specs, written first:** `tenant/paginate` delegates to the paginate service with the
  constraint it receives; `tenant/find-by-id` returns the signed document, throws `NotFoundException`
  when the service returns null, and propagates a signing error. The existing
  `business-partner-portal-find-by-id-supplier-document-tenant.handler.spec.ts` (asserts `[]`) is
  rewritten; a new spec is added for the paginate handler.
- **Resolver/controller isolation spec, written first** (pattern:
  `backend/src/@api/business-partner-portal/partner-contact/resolvers/business-partner-portal-partner-contact-tenant-isolation.spec.ts`):
  calls the decorated methods directly and asserts the constraint handed to the handler is
  `{ where: { tenantId: { in: [...] } } }` combined with the caller's, for both transports. It runs in
  the frontier lane, where the shared-DB e2e may be denied.
- **e2e** `backend/test/acceptance/business-partner-portal/supplier-document-tenant-scoping.e2e-spec.ts`
  (shape of `partner-contact-tenant-scoping.e2e-spec.ts`): seeds tenant A, tenant B and a NULL-tenant
  document plus accounts holding `tenantSupplierDocument.get`; asserts both reads return only tenant A
  rows to a tenant-A caller, 404/empty for the others, and a 403 for a caller holding only the tenant
  permission on the standard paginate. It must FAIL if the `@TenantConstraint` is removed (T-175 AC5) —
  verified once by temporarily deleting the decorator. The user runs shared-DB e2e
  (`pnpm --filter aurora-back test:e2e`).
- Retirement and permission-seed edits are not TDD'd: they remove generated code or add data; the
  build, lint and existing suites cover them.

### D6 — Skill anchor

`backend/.claude/skills/catalyst-handler-composer/SKILL.md:110` and
`references/{additional-apis-workflow,cli-first-workflow}.md` anchor the `additionalApis` example on
the retired `iam/role/inherit-permissions-role` scaffold. After this change no scaffold body remains
in the repo, so the reference switches to a synthesized example explicitly marked as such, which
`openspec/specs/catalyst-handler-composer-skill/spec.md` already allows ("or include a synthesized
example with an explicit note if that anchor is no longer representative"). Then
`catalyst-update-skill-registry` runs and the packager mirror is regenerated.

### D7 — Business-rule catalog

BR-BPP-SUPPLIER-DOCUMENT-004 is kept (`mantiene`): its Enunciado already demands signing on every
read, so marking case 9 as exercised and refreshing `### Asunciones a verificar`, `### Implementa` and
`### Tests` is a pointer fix, not a semantic change. The two new rules (tenant read scope;
separate portal permissions) are declared in the proposal and crystallized by
`/business-rules:promote` after archive.

### D8 — Tenant reads accept an allow-list of own-column statements

`@TenantConstraint` composes the tenant predicate into the root `where` only. Two paths walk past it:
a client `relations` block (merged by core-back's criteria into the RQB `with`; nested relations are
not tenant-scoped) and a relation key INSIDE `where`. The DSL validator accepts the latter
(`packages/core-back/src/domain/persistence/query-dsl/query-dsl-validator.ts:201-205`) and
`drizzle.criteria.ts:490-497` compiles it to an untenanted EXISTS. A supplier holding
`tenantSupplierDocument.get` could send `where: { legalEntity: { businessPartners: {
partnerPaymentMethods: { iban: { iLike: 'ES12%' } } } } }` and use `total` / found-or-not as a boolean
oracle over other tenants' IBAN and contacts. A block-list of `relations` / `include` (the first D8,
2026-10-05) missed it: a block-list must enumerate every way to reach a relation, an allow-list
enumerates only what is safe.

Decision (owner, 2026-10-05): both tenant handlers (paginate, find-by-id) accept in `query` and in
`constraint` ONLY:

- top-level keys `where`, `order`, `limit`, `offset`;
- in `where`: `and` / `or` / `not` (core-back `LOGICAL_OPERATOR`) or an own scalar column of
  supplier-document whose value is a leaf operator object (keys in core-back `WHERE_OPERATOR`);
- in `order`: own columns, no dot-path.

Own columns are derived from `BusinessPartnerPortalSupplierDocumentFieldSchema` (entries whose `type`
is not `relation`), so a new column needs no edit to the guard. Anything else, including a statement
that is not a plain object, is rejected with a 400 `BadRequestException`
(`translation: businessPartnerPortal.error.tenantReadStatementNotAllowed`, i18n en/es in
`backend/src/i18n/`). Rejected, not stripped: a silent strip hides the mistake from the caller
(golden rule 2). The shape `@TenantConstraint` itself emits (`and` + `tenantId` `in`) is an own-column
filter and passes. The guard sits in a `#region customizations` of the handlers, through the BC-local
helper `businessPartnerPortalAssertTenantReadStatement` in `supplier-document/shared/functions/`; the
handlers are shared by GraphQL and REST and run after `@TenantConstraint`. `@TenantConstraint` in
core-back is not touched. If a portal screen ever needs a related row or a relation filter, widen the
allow-list then, not before.

Internal notes (owner, 2026-10-05): `supplier-document.aurora.yaml` declares `notes` as "Internal
notes ... Not visible to supplier unless explicitly shared", and no sharing mechanism exists. Tenant
reads are exposed to supplier accounts, so `notes` is (a) excluded from the own-column allow-list
(a `where` / `order` on it answers the same 400, since a filter on a hidden column is a
found-or-not oracle over its content) and (b) omitted from the OUTPUT of both handlers (paginate
`rows` and the find-by-id result) through the BC-local helper
`businessPartnerPortalOmitNotesFromSupplierDocument` (precedent `iamOmitAvatarFromRows`: the Query
DSL has no projection). Only `notes`; admin reads are untouched.

## Risks / Trade-offs

- [An external client calls a retired operation] → None exists in this repo (measured); the YAML line
  is the one-step way back, and the commit history keeps the scaffold.
- [Portal role loses upload access when `tenant/upload-files` changes permission] → No role holds the
  new permission after deploy; assigning `tenantSupplierDocument.{get,create}` to the portal
  role in the IAM panel is a manual deploy step, stated in the PR.
- [`NotFound` hides whether a document exists in another tenant] → Intended: it avoids an existence
  oracle across tenants.
- [`dTenants` freshness] → Same mechanism and limits as partner-contact (T-82); not reopened here.
- [Lint errors outside the 14 files] → Measured as part of the change (task group 6); fixed in scope
  only if they are errors.

## Migration Plan

Deploy is code-only: the permission rows are inserted by the BC seed at boot, no migration is
needed. After deploy, an administrator assigns the two `tenantSupplierDocument.*` permissions to the
portal role. Rollback is reverting the PR; the seeded permission rows are harmless if left.
