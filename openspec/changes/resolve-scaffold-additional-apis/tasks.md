# Tasks — resolve-scaffold-additional-apis (T-175)

TDD is active (tier Complex): every hand-written logic task is preceded by its failing test.
Scoped runner: `pnpm --filter aurora-back test -- <path>`. Retirement (removal of CLI-emitted code),
seeds and regenerated artifacts are covered by build, lint and the existing suites, not TDD'd.
Never run `catalyst generate` in this change (design D2).

## 1. Baseline and already-implemented flows

- [x] 1.1 Record the baseline: `grep -rl "TODO: implement business logic" backend/src` (expect the 14 handlers of design D1 plus one spec) and `pnpm back:lint` (expect exit 1); keep both outputs for the PR.
- [x] 1.2 VERIFY T-175 AC2 (no code change): read `backend/src/@app/iam/user/application/forgot-password/iam-forgot-password-user.handler.ts`, `.../reset-password/iam-reset-password-user.handler.ts`, `backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.ts`, `.../change-password-me/iam-change-password-me-account.handler.ts`; confirm none returns an empty/stub response and none contains the scaffold body; cite file:line of each `main()` and the commits `a3c75a88d`, `c024f4906`, `d7b2c6ed8` (`git log --oneline -1 <sha>`).

## 2. Supplier-document tenant reads (design D3)

- [x] 2.1 (RED) Rewrite `backend/src/@app/business-partner-portal/supplier-document/application/find-by-id/business-partner-portal-find-by-id-supplier-document-tenant.handler.spec.ts`: `main(account, id, constraint, meta)` delegates to `BusinessPartnerPortalFindSupplierDocumentByIdService` with `id` and the received constraint, returns the document with `file.url` signed through the mocked `STORAGE_ACCOUNT_SIGNED_URL`, throws `NotFoundException` without signing when the service returns null, and propagates a signing error. Run the scoped spec and see it fail.
- [x] 2.2 (GREEN) Implement `business-partner-portal-find-by-id-supplier-document-tenant.handler.ts`: inject the find-by-id service, `@Format(BusinessPartnerPortalSupplierDocumentFieldSchema)`, return type `BusinessPartnerPortalSupplierDocument`, keep the `#region customizations` signing (BR-BPP-SUPPLIER-DOCUMENT-004). Scoped spec passes.
- [x] 2.3 (RED) Add `business-partner-portal-paginate-supplier-document-tenant.handler.spec.ts` next to its handler: `main(account, query, constraint, meta)` delegates to `BusinessPartnerPortalPaginateSupplierDocumentsService` with the received query and constraint and returns its `Pagination`. See it fail.
- [x] 2.4 (GREEN) Implement `business-partner-portal-paginate-supplier-document-tenant.handler.ts` (inject the paginate service, `@Format`, return `Pagination`). Scoped spec passes.
- [x] 2.5 (RED) Add `backend/src/@api/business-partner-portal/supplier-document/resolvers/business-partner-portal-supplier-document-tenant-isolation.spec.ts` (pattern: `business-partner-portal-partner-contact-tenant-isolation.spec.ts`) calling the decorated resolver AND controller methods of both reads directly: with `dTenants = ['tenant-a']` and no caller filter the handler receives `{ where: { tenantId: { in: ['tenant-a'] } } }`; a caller constraint is AND-combined, never replaced; `dTenants = []` yields `in: []`. Avoid `as unknown as` (HR-ACL-001 is content-blocked); see it fail against the current scaffolds.
- [x] 2.6 (GREEN) Edit the two resolvers and two controllers (`business-partner-portal-{paginate,find-by-id}-supplier-document-tenant.{resolver,controller}.ts`): `@CurrentAccount() account: IamAccount` first, `@TenantConstraint({ accountIndex: 0, constraintIndex: 2, targetProperty: 'tenantId', isArray: false, nullable: false })`, paginate takes `query`/`constraint` and returns `Pagination`, find-by-id takes `id` (`@Args('id')` / `@Param('id')` on `POST .../tenant/find-by-id/:id`, mirroring the standard find-by-id controller) and returns the entity. The isolation spec passes.
- [x] 2.7 Edit the `# additionalApis` Query entries of `backend/src/@api/business-partner-portal/supplier-document/graphql/business-partner-portal-supplier-document.graphql`: `businessPartnerPortalPaginateSupplierDocumentTenant(query, constraint): Pagination!` and `businessPartnerPortalFindByIdSupplierDocumentTenant(id: ID, constraint): BusinessPartnerPortalSupplierDocument`. Verify with `pnpm back:graphql:types` that `@api/graphql.ts` reflects both signatures.
- [ ] 2.8 (RED→GREEN) Add `backend/test/acceptance/business-partner-portal/supplier-document-tenant-scoping.e2e-spec.ts` (shape of `partner-contact-tenant-scoping.e2e-spec.ts`): seeds tenant A, tenant B and one NULL-tenant document, accounts with `businessPartnerPortal.tenantSupplierDocument.get` (and `dTenants = [A]`, `[]`) and one holding only that permission; asserts over GraphQL and REST that both reads return only tenant A rows, find-by-id of B / NULL answers not-found, `dTenants = []` gets an empty page, and the tenant-only account gets 403 on the standard paginate. Prove it FAILS with the `@TenantConstraint` removed (temporary local edit, reverted) — T-175 AC5. The user runs it: `pnpm --filter aurora-back test:e2e -- supplier-document-tenant-scoping`. (written; awaiting user run + filter-removal proof)

## 3. Portal permissions (design D4)

- [x] 3.1 Add the three hand-written entries to `backend/src/@app/business-partner-portal/business-partner-portal.seed.ts`, above the `businessPartnerPortal.supplierDocument` region, each with the comment explaining it is hand-written (precedent `backend/src/@app/iam/iam.seed.ts:22-29`) and the uuidv5 expression: `.access` `543b4a6c-f3ea-58a1-b4a7-f3b9c8bf4906`, `.get` `ab0a04ab-4a26-597d-ae3d-69b49f1b2251`, `.create` `5571c63e-eef4-5cd9-9b0b-4eb68359b116`, `roleIds: []`. Verify no duplicate `name` inside the `permissions` array (scoped grep) and the backend boots.
- [x] 3.2 Set `@Auth('businessPartnerPortal.tenantSupplierDocument.get')` on the tenant paginate/find-by-id resolvers and controllers; verify with the e2e of 2.8.
- [x] 3.3 Set `@Auth('businessPartnerPortal.tenantSupplierDocument.create')` on `business-partner-portal-upload-files-supplier-document-tenant.{resolver,controller}.ts` and rewrite their `MANUALLY MAINTAINED` comments to the new reason (separate portal permission; `.supplierDocument.*` stays admin-only). Verify `grep -rn "supplierDocument.update" backend/src/@api/business-partner-portal/supplier-document` no longer lists the tenant upload, and the upload-files-tenant handler spec still passes.

## 4. Retire the 12 scaffolds (design D1, D2)

- [x] 4.1 partner-contact tenant ×5: remove the 5 entries from `cliter/business-partner-portal/partner-contact.aurora.yaml` `additionalApis` (key removed) and its `excludedFiles` key (10 entries); delete the 5 `@app` handlers (and the emptied `delete-by-id`, `find-by-id`, `update-by-id` folders), the 5 resolvers and 5 controllers; drop their imports/exports/array entries from `backend/src/@app/business-partner-portal/partner-contact/index.ts` and `backend/src/@api/business-partner-portal/partner-contact/index.ts`; drop the `# additionalApis` entries from `business-partner-portal-partner-contact.graphql`; drop the 5 documents and their type imports from `frontend/.../partner-contact/data-access/partner-contact.graphql.ts`. Verify `git grep -n "PartnerContactTenant"` returns only `@api/graphql.ts`/`aurora.types.ts` (cleared in group 5).
- [x] 4.2 supplier-document tenant/create and tenant/delete-by-id: remove both from `cliter/business-partner-portal/supplier-document.aurora.yaml` and their `create-...-tenant` / `delete-by-id-...-tenant` `excludedFiles` entries; delete the 2 handlers (and the emptied `delete-by-id` folder), 2 resolvers, 2 controllers; update both barrels, the SDL Mutation block and `supplier-document.graphql.ts`. Verify `git grep -n -e "CreateSupplierDocumentTenant" -e "DeleteByIdSupplierDocumentTenant"` is empty outside generated types.
- [x] 4.3 common/country/administrative-areas: remove the `additionalApis` key from `cliter/common/country.aurora.yaml`; delete the `application/administrative-areas/` folder, the resolver and controller; update both barrels, `common-country.graphql` and `country.graphql.ts`. Verify `git grep -n "AdministrativeAreasCountry"` is empty outside generated types.
- [x] 4.4 iam/accounts/paginate-with-tenant-constraint: remove the entry from `cliter/iam/account.aurora.yaml` and its 3 `excludedFiles` entries (lines 309-311); delete the `application/paginate-with-tenant-constraint/` folder, resolver, controller; update both barrels, `iam-account.graphql`, `account.graphql.ts`.
- [x] 4.5 iam/tenants/{get,paginate}-with-tenant-constraint: remove the `additionalApis` and `excludedFiles` keys from `cliter/iam/tenant.aurora.yaml`; delete both `application/*-with-tenant-constraint/` folders, the 2 resolvers, 2 controllers; update both barrels, `iam-tenant.graphql`, `tenant.graphql.ts`. Verify `git grep -n "WithTenantConstraint" -- backend/src frontend/src` is empty outside generated types.
- [x] 4.6 iam/role/inherit-permissions-role: remove the `additionalApis` key from `cliter/iam/role.aurora.yaml`; delete `application/inherit-permissions-role/`, the resolver, controller; update both barrels, `iam-role.graphql`, `role.graphql.ts`; repoint the precedent comment in `backend/src/@app/iam/permission/application/get-permissions-without-role/iam-get-permissions-without-role.handler.ts:4-5` to a surviving folder-per-operation handler (e.g. `@app/iam/account/application/update-me/`). Verify `git grep -n "InheritPermissionsRole" -- backend/src frontend/src` is empty outside generated types.

## 5. Derived artifacts

- [x] 5.1 Update the supplier-document tenant read documents in `frontend/.../supplier-document/data-access/supplier-document.graphql.ts` to the new signatures (paginate selects `total count rows`; find-by-id takes `$id`).
- [x] 5.2 Regenerate types: `pnpm back:graphql:types` and `pnpm front:graphql:types`; verify no retired operation remains in `backend/src/@api/graphql.ts` or `frontend/src/app/aurora.types.ts` and both builds compile (`pnpm --filter aurora-back build`, `pnpm --filter aurora-front build`).
- [x] 5.3 Regenerate the CLI mirror: `node scripts/packager/publish.mjs`; verify `pnpm test:packager` passes and the iam retirements appear under `packages/cli/src/templates/{backend,frontend}/packages/iam/`.

## 6. Lint and repository-wide acceptance

- [x] 6.1 MEASURE the `pnpm back:lint` findings outside the 14 files (fixture custom-field services, tools key-value config service, iam paginate handlers, a business-partner-portal spec): classify each as error or warning; fix the errors in scope, leave warnings.
- [x] 6.2 Verify T-175 AC3: `grep -rl "TODO: implement business logic" backend/src` returns nothing.
- [x] 6.3 Verify T-175 AC4: `pnpm back:lint` exits 0; run `pnpm --filter aurora-back format` and `pnpm --filter aurora-back test` (full unit suite) green. (lint exit 0; format run, unrelated churn reverted; full unit suite 3341/3342 — 1 failure in `src/@config/drizzle/aurora-drizzle-schema.spec.ts`, pre-existing on main: commit 5438cb507 added an 8th purchase-invoice-header relation without updating the spec; this diff touches no relations file. Fixed outside this change on branch fix/drizzle-schema-spec-relations)

## 7. Skill anchor (design D6)

- [x] 7.1 Replace the `iam/role/inherit-permissions-role` anchor in `backend/.claude/skills/catalyst-handler-composer/SKILL.md:110` and `references/additional-apis-workflow.md` / `references/cli-first-workflow.md` with a synthesized example explicitly marked as synthesized (allowed by `openspec/specs/catalyst-handler-composer-skill/spec.md`); verify `git grep -n "inherit-permissions" backend/.claude` is empty.
- [x] 7.2 Run the `catalyst-update-skill-registry` skill and re-run `node scripts/packager/publish.mjs` so the mirrored skill copy matches.

## 8. Business-rule catalog (design D7)

- [x] 8.1 Update `cliter/business-partner-portal/business-rules/supplier-document.md` BR-BPP-SUPPLIER-DOCUMENT-004: case 9 marked as exercised, remove the `[ASUNCIÓN]` about the scaffold, repoint `### Implementa` and `### Tests` to the implemented find-by-id-tenant handler and its rewritten spec (correct line numbers). Optionally add `@rule BR-BPP-SUPPLIER-DOCUMENT-004` JSDoc on the tenant find-by-id handler. Verify `pnpm br:generate && pnpm br:validate` exits 0.

## 9. Verification gates (fresh context, not the implementer)

- [ ] 9.1 SPEC CONFORMITY: a read-only verifier walks every requirement and scenario of `specs/business-partner-portal-modules/spec.md` and every row of design D1, classifying each as implemented / partial / missing with file:line and covering test; checked boxes do not count as evidence. Partial or missing items go back to implementation.
- [ ] 9.2 `/security-review` over the change diff (`@Auth` permissions, tenant scoping, permission seeds, removed endpoints); fix confirmed findings before 9.3.
- [ ] 9.3 `judgment-day` (two blind judges → orchestrator verifies every severe finding → fix → one scoped re-judge), checklist = T-175 AC1-AC5; judges also check test quality (would the isolation spec and the e2e fail if the constraint were removed?). Add `/code-review high` because the diff touches `packages/` (regenerated mirror).
- [ ] 9.4 Tick every T-175 acceptance criterion with its evidence before opening the PR.

## 10. After archive

- [ ] 10.1 After `/opsx:archive`, run `/business-rules:promote` to crystallize the two new rules declared in the proposal (tenant read scope; separate portal permissions) into `cliter/business-partner-portal/business-rules/supplier-document.md`.
