## 1. Schema, regeneration and migration (T-201 AC #1)

- [x] 1.1 Add `managedBy` (`varchar`, `maxLength: 64`, `nullable: true`, `readOnly: true`, no default, no index, description stating the invariant) before `createdAt` in `cliter/iam/account.aurora.yaml` and `cliter/iam/tenant.aurora.yaml` (design D1); verify both YAMLs load with `pnpm cli:build` followed by the generate commands in 1.2 without a load-time error.
- [x] 1.2 Run `catalyst generate back module --name=iam/account --force` and `--name=iam/tenant --force`; for every `.origin` (one file at a time, never a directory) restore to HEAD and hand-apply only the `managedBy` hunks; revert `iam.seed.ts` unless a hunk is proven to belong here (design D8, HR-CODEGEN-001). Verify: `catalyst origin list backend/` is empty, `iam-tenant.payload-types.ts` exists with `managedBy?`, both field schemas carry `managedBy` with `readOnly: true`, `@api/graphql.ts` has `managedBy` on `IamAccount`/`IamTenant` and on no write input, and `pnpm --filter aurora-back exec tsc --noEmit -p tsconfig.json` passes.
- [x] 1.3 Run `pnpm db:generate --name add-iam-managed-by`; verify the new `migration.sql` only adds a nullable `managed_by` varchar(64) to `iam_account` and `iam_tenant`, and `pnpm db:check` exits 0.
- [x] 1.4 Run `catalyst generate front module --name=iam/account --force` and `--name=iam/tenant --force`; reconcile `.origin` files the same way (only `managedBy` hunks; revert `iam.navigation.ts` / `iam-icons.providers.ts` unless proven relevant). Verify `catalyst origin list frontend/` is empty and the tenant columns and both GraphQL field sets include `managedBy`.

## 2. Shared guard functions (design D2, D3)

- [x] 2.1 Write the FAILING spec `backend/src/@app/iam/shared/functions/iam-managed-by.function.spec.ts` covering: `iamCallerManagedBy` (string, absent meta, non-string value → undefined); `iamAssertManagedRecordWritable` (null record passes; same identity passes; different identity, and no declared identity, throw `409` with `iam.error.managedRecordLocked`); `iamForeignManagedWhere` (both shapes); `iamStripWindowingKeys` (drops `limit`/`offset`/`order`/`aggregation`, keeps `where`). Verify it fails with `pnpm --filter aurora-back test src/@app/iam/shared/`.
- [x] 2.2 Implement `iam-managed-by.function.ts` (JSDoc states the `meta.managedBy` convention: what belongs, what does not, transports never set it), export it from the `@app/iam/shared` barrel, and replace the local `stripWindowingKeys` in `iam-update-accounts.handler.ts` with the shared one. Verify 2.1 passes and the existing `iam-update-accounts.handler.spec.ts` still passes.
- [x] 2.3 Add `iam.error.managedRecordLocked` (`{managedBy}`) and `iam.error.managedRecordLockedBulk` (`{id}`, `{managedBy}`) to `backend/src/i18n/en/iam.json` and `backend/src/i18n/es/iam.json`; verify both files parse and carry the same keys.

## 3. `managedBy` written at creation (design D5)

- [x] 3.1 Add FAILING tests to `iam-create-account.handler.spec.ts`: the payload reaching the create service carries `managedBy` equal to `handlerMeta.meta.managedBy`, and `null` when meta declares none; a client-supplied `managedBy` is rejected with `400`. Verify they fail with `pnpm --filter aurora-back test src/@app/iam/account/application/create/`.
- [x] 3.2 Assign `managedBy: iamCallerManagedBy(handlerMeta) ?? null` on the existing `enrichedPayload` in `IamCreateAccountHandler`; verify 3.1 passes.
- [x] 3.3 Add the same FAILING tests to `iam-create-tenant.handler.spec.ts`; verify they fail with `pnpm --filter aurora-back test src/@app/iam/tenant/application/create/`.
- [x] 3.4 Build an `IamCreateTenantPayload` with `managedBy` from the caller identity in `IamCreateTenantHandler` and pass it to the service; verify 3.3 passes and the existing tenant create specs still pass.

## 4. By-id update/delete guard (T-201 AC #3, design D3)

- [x] 4.1 Add FAILING tests to `iam-update-account-by-id.handler.spec.ts` and `iam-update-tenant-by-id.handler.spec.ts`: managed record + no declared identity → `409`, update service never called; managed record + different identity → `409`; managed record + same identity → proceeds; `managedBy = null` → proceeds; the guard fires before type-immutability / tenant-scope checks. Verify they fail with `pnpm --filter aurora-back test src/@app/iam/`.
- [x] 4.2 Call `iamAssertManagedRecordWritable` right after the find/`NotFoundException` in `IamUpdateAccountByIdHandler` and `IamUpdateTenantByIdHandler`; verify 4.1 passes and all existing update specs still pass.
- [x] 4.3 Create FAILING specs `iam-delete-account-by-id.handler.spec.ts` and `iam-delete-tenant-by-id.handler.spec.ts` beside their handlers with the same four cases (delete service never called on rejection); verify they fail.
- [x] 4.4 Add the guard to `IamDeleteAccountByIdHandler` and `IamDeleteTenantByIdHandler` after the find; verify 4.3 passes.

## 5. Bulk update/delete guard (T-201 AC #3, design D4)

- [x] 5.1 Add FAILING tests to `iam-update-accounts.handler.spec.ts` and create `iam-delete-accounts.handler.spec.ts`: filter matching a foreign-managed account → `409` `managedRecordLockedBulk`, write service never called; same with `constraint: { limit: 0 }` and with a large `offset`; filter matching only IAM-managed rows → proceeds; caller declaring the same identity as every matched managed row → proceeds. Verify they fail.
- [x] 5.2 Implement the account bulk verdict with `IamCountAccountService` (inject it into `IamDeleteAccountsHandler`) plus the stripped `limit: 1` describe read, before any other read or write; verify 5.1 passes and the existing type-immutability bulk tests still pass.
- [x] 5.3 Add FAILING tests to `iam-update-tenants.handler.spec.ts` and create `iam-delete-tenants.handler.spec.ts` with the same cases; verify they fail.
- [x] 5.4 Implement the tenant bulk verdict as the handler-owned `getService.main({ where: offenderWhere, limit: 1 }, iamStripWindowingKeys(constraint))` before any other read or write in `IamUpdateTenantsHandler` and `IamDeleteTenantsHandler`; verify 5.3 passes with `pnpm --filter aurora-back test src/@app/iam/`.

## 6. Portal declares its identity (T-201 AC #2 and #4, design D6)

- [x] 6.1 Add FAILING tests to `iam-account-provisioner.adapter.spec.ts` and `iam-tenant-writer.adapter.spec.ts`: every method forwards `handlerMeta.meta.managedBy` equal to its new `managedBy` argument to each handler it calls (including both deletes of `deprovision`). Verify they fail with `pnpm --filter aurora-back test src/@bridges/iam/`.
- [x] 6.2 Add the required trailing `managedBy: string` parameter to every method of `IIamAccountProvisioner` and `IIamTenantWriter` (update their JSDoc with the convention) and forward it from both adapters; verify 6.1 passes.
- [x] 6.3 Add FAILING tests to `business-partner-portal-iam-provisioning.service.spec.ts`: all six port calls (tenant create/update/deleteById; account provision/syncAccount/deprovision) receive `'business-partner-portal'`. Verify they fail with `pnpm --filter aurora-back test src/@app/business-partner-portal/shared/`.
- [x] 6.4 Add `BPP_MANAGED_BY = 'business-partner-portal'` beside the other BPP constants in the provisioning service and pass it on the six call sites; verify 6.3 passes and `pnpm --filter aurora-back exec tsc --noEmit -p tsconfig.json` passes.
- [x] 6.5 Extend `backend/test/acceptance/business-partner-portal/business-partner-portal-iam-provisioning.e2e-spec.ts` with a scenario: a provisioned child tenant and contact account have `managedBy = 'business-partner-portal'`; an IAM GraphQL update and delete of them answer `409` and leave them unchanged; renaming the partner and deleting it still succeed (existing scenarios 1, 3, 5, 7 stay green). Verify with `pnpm --filter aurora-back test:e2e test/acceptance/business-partner-portal/business-partner-portal-iam-provisioning.e2e-spec.ts`.

## 7. IAM screens (T-201 AC #5, design D7)

- [x] 7.1 Add the `managedBy` column to the hand-written `account.columns.ts` and the `iam.account.ManagedBy` / `iam.tenant.ManagedBy` labels plus the managed-notice text to `frontend/public/i18n/iam/{en,es}.json`; verify the account and tenant lists render the column (`pnpm front:build` passes).
- [ ] 7.2 In `account-list-actions-cell.component.ts` and `tenant-list-actions-cell.component.ts` add `isManaged = computed(() => row.managedBy != null)`, hide Edit and Delete for managed rows, and hide the tenant menu trigger when no action remains; verify in the running app that a managed row offers neither action and an IAM-managed row keeps both. Implementation done and `pnpm front:build` compiles clean; left unticked because the running-app visual check was not performed in this session — pending for the owner.
- [x] 7.3 Add a FAILING test to `account-detail.component.spec.ts`: in edit mode with a non-null `managedBy` the detail shows the managed notice and renders no Save button; with `managedBy = null` Save is present. Verify it fails with `npx ng test --include='src/app/domains/admin/apps/iam/account/**/*.spec.ts' --watch=false` from `frontend/`.
- [x] 7.4 Implement the lock in `account-detail.component.ts`; verify 7.3 passes.

## 8. Convention documentation (design D2)

- [x] 8.1 Add a short "Managed records (`meta.managedBy`)" note to the "`HandlerMeta` flow" section of `backend/.claude/skills/catalyst-handler-composer/references/update-handler.md` pointing to `iam-managed-by.function.ts` (what belongs in `meta.managedBy`, what does not, transports never set it); then run the `catalyst-update-skill-registry` skill. Verify `REGISTRY.md` has no drift.

## 9. Verification gates

- [ ] 9.1 Run the scoped suites and confirm all green: `pnpm --filter aurora-back test src/@app/iam/`, `pnpm --filter aurora-back test src/@bridges/iam/ src/@app/business-partner-portal/shared/`, the e2e of 6.5, the frontend command of 7.3, `pnpm --filter aurora-back exec tsc --noEmit -p tsconfig.json`, `pnpm db:check`, and Prettier + barrels lint on the diff.
- [ ] 9.2 SPEC CONFORMITY — in FRESH context, a READ-ONLY verifier (not the implementer) walks every requirement and scenario of `specs/iam-managed-records/spec.md` and `specs/business-partner-portal-iam-provisioning/spec.md`, classifying each as implemented / partial / missing with file:line and the covering test. Any partial or missing item returns to implementation before 9.3.
- [ ] 9.3 SECURITY REVIEW — run `/security-review` over the change's diff in FRESH context (IAM write handlers and bridges are an authorization boundary); in particular confirm no REST controller or GraphQL resolver sets or forwards `meta.managedBy`. Fix confirmed findings before 9.4.
- [ ] 9.4 FINAL VERIFICATION — `judgment-day` with two blind judges in FRESH context; the orchestrator verifies every severe finding against the code, fixes, and runs one scoped re-judge. Judges must check that each new guard test fails if the comparison is inverted or removed.
- [ ] 9.5 Tick every T-201 acceptance criterion with its evidence (test name or command output) before opening the PR to `main`.

## 10. After archive

- [ ] 10.1 After `/opsx:archive`, run `/business-rules:promote` to scaffold the two new rules (`iam/account`, and `iam/tenant` with prefix `BR-IAM-TENANT`); fill their bodies, set them `active`, add `@rule` citations in the guarded handlers, and verify `pnpm br:generate && pnpm br:validate` passes.
