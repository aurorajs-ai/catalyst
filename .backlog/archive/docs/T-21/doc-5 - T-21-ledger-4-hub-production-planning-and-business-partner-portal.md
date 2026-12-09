---
id: doc-5
title: 'T-21 ledger 4 - hub, production-planning and business-partner-portal'
type: specification
created_date: '2026-09-13 14:55'
updated_date: '2026-09-13 14:55'
---
# T-21 phase 4 — `hub`, `production-planning`, `business-partner-portal` (backend scope)

Branch `task/T-21` (worktree `.claude/worktrees/T-21`). CLI: worktree binary `node packages/cli/bin/run.js` (`dist` from `0b83f06c8`).
Every regen: `generate back module --name=<bc>/<module> --force --noGraphQLTypes --no-review`. Scope agreement unchanged
(inventory 10, regenerate 8, `support`/`whatsapp` N/A, BPP `partner-address`/`legal-entity` absent and not fabricated). No AC ticked.
Carried decisions: pivot permissions KEEP; `row_id` identity only with DB evidence; IDOR exclusions never re-enabled; equivalent hunks
adopted after per-hunk evaluation (return shape, blank lines, key/array/import order, Prettier output verified by running Prettier).
Baseline = `b155f60d9`: tests 255/2241; drizzle pin 37/37; `tsc` EXIT 0 (6586 files); `graphql:types` EXIT 0 (`graphql.ts` unchanged);
`hr:lint-barrels` EXIT 2 with 46 pre-existing findings (NOT green); `app.e2e` 1/1. Diff direction: `-` current, `+` proposal.

## 1. `hub` (1 module `app`; pivot `app-account` emitted by its owner)

Artifacts: `/tmp/t21-hub/` — `logs/`, `diffs/`, `summary.txt`, `final-diffs/`, `prettier/`, `accept-list.txt`, snapshot `snap/blueprint-hub`.
YAML: no comment lines.

### 1.1 AC4 (checked before regen, after reconciliation and after the idempotence pass)

`backend/src/@api/hub/app/graphql/hub-app.graphql` keeps `credentials: HubAppCredentials`, `type HubAppCredentials`,
`type HubToggleFavoriteResult`, `input HubSaveMyLaunchpadLayoutInput` and `type HubAppPreference` (one match each), and
`hubMyPreferencesApp: [HubAppPreference…]`. The file is not in the diff: the proposal, which deleted all of them, was rejected.

### 1.2 Step coverage and silent writes

| Module | EXIT | `.origin` | shared patches | `generated.` | partial |
| --- | --- | --- | --- | --- | --- |
| app | 0 | 41 writes → 40 unique | 1 (`@app/hub/index.ts`) | yes | none |

- `backend/src/@app/hub/index.ts` (ts-morph patch): collapses one import and the `HubRepositories` array onto single lines. ADOPT:
  the patched file is byte-identical to `prettier(HEAD)`; registrations unchanged.
- Locks, YAML, `hub.seed.ts`: unchanged. Prediction 40 divergent files; 40 proposals.

### 1.3 ADOPT — whole file (12)

| Files | Evidence |
| --- | --- |
| 8 find/find-by-id/get/paginate services of `app` and `app-account` | scripted return-shape check 8/8 |
| `@app/hub/app-account/application/update/hub-update-app-account-by-id.handler.ts` | only hunk removes one blank line after `Obj.diffAtomic` |
| `@app/hub/{app,app-account}/index.ts` | barrel arrays moved to the end, identical content |
| `@api/hub/hub.seeder.ts` | `conflictTarget`/`conflictUpdateFields` key order (x2); after the swap the file equals the proposal |

### 1.4 Mixed file

| File | Part | Decision | Justification |
| --- | --- | --- | --- |
| `@api/hub/app-account/graphql/hub-app-account.graphql` | `x`/`y` description text | KEEP | documentation content |
| same | line breaking of `hubDeleteAppAccountById`, `hubDeleteAppsAccounts` | ADOPT | Prettier output of the current file = proposal minus the KEEP part |

### 1.5 KEEP — whole file (27)

| File(s) | Content removed or changed by the proposal | Justification |
| --- | --- | --- |
| `@api/hub/app/graphql/hub-app.graphql` (8 hunks) | header; `credentials: HubAppCredentials` and `type HubAppCredentials`; `HubToggleFavoriteAppInput`/`HubToggleFavoriteResult`; `HubSaveMyLaunchpadLayout*Input`; `HubAppPreference`; `redirectUri` in create input; adds `accountIds` to inputs; description texts | AC4; BR-HUB-APP-003 (one-time secret bundle); BR-HUB-APP-ACCOUNT-001 (principal-owned preferences). `accounts: [IamAccount]` is identical on both sides |
| `@api/hub/app/controllers/*` (4) and `@api/hub/app/resolvers/*` (4): get-apps, my-preferences, save-my-launchpad-layout, toggle-favorite | `@Auth('hub.launchpad.access')` → `hub.app.get`/`hub.app.update`; drops `@CurrentAccount()`; generic payload/constraint and return types | account scoping and launchpad permission (BR-HUB-APP-ACCOUNT-001); security surface |
| `@api/hub/app/dto/hub-app.dto.ts` | adds `accounts?: IamAccountDto[]` with a new `@api/iam/account` import; code description text | adds a Swagger property and an `@api/iam/account` import to this DTO file (the BC already has that edge in `@api/hub/app-account/dto/hub-app-account.dto.ts:6`); it changes the published API documentation, not only formatting, so it is not equivalent; the `code` description is documentation |
| `@api/hub/app/dto/hub-create-app.dto.ts`, `hub-update-app-by-id.dto.ts`, `hub-update-apps.dto.ts` | removes `redirectUri` (create); adds `accountIds` | provisioning contract (`redirectUri` → OAuthClient.redirect, BR-OAUTH-AUTHCODE-005); pivot rows are created lazily by toggle/save (BR-HUB-APP-ACCOUNT-002), not through app writes |
| `@app/hub/app/application/{find,paginate}/hub-find-app*.handler.ts`, `hub-paginate-apps.handler.ts` | removes `hubSanitizeEagerLoads()` | BR-HUB-APP-003 layer 1 (no eager-load of OAuthApplication) |
| `@app/hub/app/application/get/hub-get-apps.handler.ts` | removes sanitizing and the fail-closed `hub.app.<code>.access` launchpad filter | BR-HUB-APP-003; per-app access (H2.5) |
| `@app/hub/app/application/create/hub-create-app.handler.ts` (212 lines), `delete/hub-delete-app-by-id.handler.ts` (130), `update/hub-update-app-by-id.handler.ts` | OAuth application/client provisioning, credential bundle, deprovisioning, update propagation → scaffold | BR-HUB-APP-003 and provisioning rules |
| `@app/hub/app/application/{my-preferences,toggle-favorite,save-my-launchpad-layout}/*.handler.ts` | principal-scoped implementations → `TODO` scaffolds | BR-HUB-APP-ACCOUNT-001 |
| `@app/hub/app-account/application/update/hub-update-app-account-by-id.service.ts` | removes `findArguments { appId, accountId }` | composite PK: without it the WHERE is `{ id: undefined }` |
| `@app/hub/app/domain/index.ts` | removes `export * from './hub-app-permission'` | used by `hubAppAccessPermissionName` (launchpad filter, per-app permission seeder) |
| `@app/hub/app/infrastructure/drizzle/hub-drizzle-app.repository.ts` | re-adds m2m pivot-sync hooks with `accountIds` | removed on purpose (header comment): no `accountIds` input exists; pivot rows are lazy |
| `@app/hub/app/infrastructure/drizzle/hub-drizzle-app.schema.ts` | identity on `row_id` | `hub_app.row_id is_identity=NO`, default `nextval('hub_app_row_id_seq')` |

### 1.6 Idempotence

Second pass: EXIT 0, no partial emission, 0 shared patches (index already in Prettier form); tracked diff byte-identical (`cmp`);
28 recurring proposals = exactly the rejected files; 0 recurring among adopted files. All rejected; 0 `.origin` on disk.

### 1.7 Verification against baseline

| Check | Baseline (`b155f60d9`) | `hub` tree |
| --- | --- | --- |
| `pnpm --filter aurora-back test` | 255 / 2241 | 255 / 2241 |
| `aurora-drizzle-schema.spec.ts` | 37/37 | 37/37 |
| `tsc --noEmit` | EXIT 0, 6586 files | EXIT 0, 6586 files |
| `graphql:types` (0 `.origin`) | EXIT 0, unchanged | EXIT 0, `graphql.ts` unchanged |
| `hr:lint-barrels` | EXIT 2, 46 | EXIT 2, identical 46 — NOT green |
| `prettier --check` on 14 changed files | — | pass |
| `app.e2e` | 1/1 | 1/1 |
| `test/acceptance/hub` (provisioning, deprovisioning, per-app access, composite key) | not run on baseline | 4 suites / 65 tests passed |

Changed files: 14. No `@Auth`, `@CurrentAccount`, sanitizer, credential, permission or seed line changed.

Fresh-context review (read-only, opus): no defects, AC4 and security checks hold. Observations kept, not changed: the `x`/`y` descriptions in `hub-app-account.graphql:20,24` ("float:false … NO gaps") disagree with `blueprint/hub/app.aurora.yaml:158,163` ("float:true, gaps allowed") — documentation drift whose source of truth is the YAML; the proposal recurs on every regen.

## 2. `production-planning` (10 modules)

Artifacts: `/tmp/t21-pp/` — `logs/`, `diffs/`, `summary.txt`, `final-diffs/`, `accept-list.txt`, snapshot `snap/blueprint-pp`.

### 2.1 Step coverage and silent writes

| Module | EXIT | `.origin` | ignored | shared patches | `generated.` | partial |
| --- | --- | --- | --- | --- | --- | --- |
| equipment-format | 0 | 0 | 1 | 0 | yes | none |
| equipment | 0 | 0 | 2 | 0 | yes | none |
| issue-type | 0 | 15 | 1 | 0 | yes | none |
| process | 0 | 17 | 1 | 0 | yes | none |
| product | 0 | 15 | 1 | 0 | yes | none |
| production-center | 0 | 15 | 1 | 0 | yes | none |
| production-order-header | 0 | 9 | 1 | 0 | yes | none |
| production-order-position-event | 0 | 14 | 1 | 0 | yes | none |
| production-order-position | 0 | 15 | 2 | 0 | yes | none |
| room | 0 | 5 | 1 | 0 | yes | none |

105 unique proposals (prediction 108 divergent files). `[IGNORED FILE]` is `backend/src/@api/production-planning/production-planning.seeder.ts`
(the only file carrying the `// ignored file` marker; the engine skips it). Writes without `.origin`: `blueprint/production-planning/.locks/back/`
`{issue-type,process,product,production-center}.lock.json` (15/17/15/15 integrities, entry sets unchanged) — ADOPT. No seed, index or
module patch. No schema/identity proposal in this BC. YAML: no comment lines.

44 proposals are byte-identical (0 hunks): rejected; they stop recurring with the adopted locks.

### 2.2 ADOPT

| Files | Evidence |
| --- | --- |
| 27 find/find-by-id/get/paginate services (issue-type, process, product, production-center, production-order-header, production-order-position-event, room) | scripted return-shape check 27/27 |
| 5 `*-update-*-by-id.handler.ts` (issue-type, production-center, production-order-header, production-order-position-event, room) | single hunk: one blank line after `Obj.diffAtomic(payload, <entity>)` |
| `@app/production-planning/production-order-position-event/application/get/production-planning-get-production-order-position-events.service.ts` (mixed) | return shape adopted by hand; see KEEP below for its import |

### 2.3 KEEP (rejected after evaluating every hunk)

| File(s) | Content | Justification |
| --- | --- | --- |
| `…/get/production-planning-get-production-order-position-events.service.ts` (import hunk) | removes the leaf-import comment; specifier `../../infrastructure/drizzle/…repository` → `@app/production-planning/production-order-position-event/infrastructure/drizzle/…repository` | comment KEEP (documents a load-time barrel cycle and is still true). Specifier ADOPT after the fresh review showed the proposal is the aliased LEAF path to the same file (`"@app/*": ["./src/@app/*"]`), not the barrel — the intra-module leaf form the generator emits since the T-63 migration. Prettier (organize-imports) places this comment-led import after the package imports; the file already failed `prettier --check` at HEAD. Residual vs proposal: the comment plus import position |
| `…/get/production-planning-get-production-order-position-events.handler.ts` | removes the leaf-import comment; specifier `../get/…service` → `@app/…/application/get/…service` | comment KEEP; specifier ADOPT (aliased leaf path, same file). Residual vs proposal: comment only |
| `@app/production-planning/production-order-position/infrastructure/drizzle/production-planning-drizzle-production-order-position.repository.ts` | removes the comment explaining the leaf import (DI `design:paramtypes` cycle) | the constraint is non-derivable |
| `@api/production-planning/production-order-position/{index.ts,dto/index.ts}` | removes `ProductionPlanningOperatorAccountDto` export | hand-written DTO of the get-operator-accounts additional API |
| `@api/production-planning/production-order-position/graphql/*.graphql` | removes `type ProductionPlanningOperatorAccount`; generic signatures for get-operator-accounts, get-processes, close | public contracts (operator projection through `@bridges/production-planning/operator-account/ports`; `close(id)`) |
| `@api/production-planning/production-order-header/graphql/*.graphql` | `productionPlanningProvisionProductionOrderHeader(id: ID!)` → generic payload/constraint | public contract |
| `@api/production-planning/production-order-header/{controllers,resolvers}/…provision…` | `id` argument → generic DTO/constraint | same contract |
| `@api/production-planning/production-order-position/{controllers,resolvers}/…{close,get-operator-accounts,get-processes}…` | narrowed args → generic DTO/constraint | same contracts |
| `@api/production-planning/production-order-position-event/{controllers,resolvers}/…{create,get-events-by-account}…` | drops `@CurrentAccount()` forwarding (`account.id`) | events are attributed to and filtered by the authenticated operator |
| `@app/production-planning/production-order-header/application/provision/…handler.ts` | 58 lines → scaffold | business logic (header provisioning) |
| `@app/production-planning/production-order-position/application/{close,create,delete,get-operator-accounts,get-processes}/…handler.ts` | implementations → scaffolds | business logic (BR-PROD-POSITION-001 weight accumulation, BR-PROD-POSITION-002 available processes, and the other position rules) |
| `@app/production-planning/production-order-position-event/application/{create,delete,finish-production,get-events-by-account}/…handler.ts` | implementations → scaffolds | business logic (event rules) |

### 2.4 Idempotence

Second pass over the 10 modules: EXIT 0, no partial emission, 0 patches; tracked diff byte-identical (`cmp`); 29 recurring proposals =
73 rejected − 44 identical; 0 recurring among adopted or identical files. All rejected; 0 `.origin` on disk.

### 2.5 Verification against baseline

| Check | Baseline (`c28e27064`, hub) | `production-planning` tree |
| --- | --- | --- |
| `pnpm --filter aurora-back test` | 255 / 2241 | 255 / 2241 |
| `aurora-drizzle-schema.spec.ts` | 37/37 | 37/37 |
| `tsc --noEmit` | EXIT 0, 6586 files | EXIT 0, 6586 files |
| `graphql:types` (0 `.origin`) | EXIT 0, unchanged | EXIT 0, `graphql.ts` unchanged |
| `hr:lint-barrels` | EXIT 2, 46 | EXIT 2, identical 46 — NOT green |
| `prettier --check` on 33 changed source files | — | pass |
| `app.e2e` | 1/1 | 1/1 |
| `test/acceptance/production-planning` | not run on baseline | 1 suite / 2 tests passed |

Changed files: 38 (32 accepted, 2 mixed get-events files, 4 locks).

After the specifier adoption: `prettier --check` pass; `tsc` EXIT 0; `jest src/@app/production-planning` 12 suites / 62 tests; `pnpm --filter aurora-back test` 255 / 2241; `app.e2e` + `test/acceptance/production-planning` 2 suites / 3 tests; `hr:lint-barrels` EXIT 2 with the identical 46 findings (NOT green); regen of `production-order-position-event` EXIT 0, tracked diff unchanged, recurring proposals of the two files carry only the kept comment (and, for the service, the import position).

Fresh-context review (read-only, opus): no defects; Low finding (the rejected specifier was an aliased leaf path, not a module path) applied as above.

## 3. `business-partner-portal` (9 materialized modules)

Artifacts: `/tmp/t21-bpp/` — `logs/`, `diffs/`, `summary.txt`, `final-diffs/`, `accept-list.txt`, snapshot `snap/blueprint-bpp`. YAML: no comment lines.
Regenerated: business-partner, partner-contact, payment-collection-mode, payment-mode, purchase-invoice-header, purchase-invoice-position,
sales-invoice-header, sales-invoice-position, supplier-document (each directory exists under `backend/src/@app/business-partner-portal/`).
NOT regenerated, not fabricated: `partner-address` (phase 2, `CONTEXT.md:25,82-87,94-96`; its lock lists 152 absent files) and `legal-entity`
(no lock, no code; relations to `common/administrative-area-level-1..3`, absent from `backend/src/@app/common`).

### 3.1 Step coverage and silent writes

| Module | EXIT | `.origin` | shared patches | new files | `generated.` | partial |
| --- | --- | --- | --- | --- | --- | --- |
| business-partner | 0 | 11 | 0 | 0 | yes | none |
| partner-contact | 0 | 14 | 0 | 0 | yes | none |
| payment-collection-mode | 0 | 6 | 0 | 0 | yes | none |
| payment-mode | 0 | 16 | 0 | 0 | yes | none |
| purchase-invoice-header | 0 | 7 | 0 | 0 | yes | none |
| purchase-invoice-position | 0 | 7 | 0 | 0 | yes | none |
| sales-invoice-header | 0 | 7 | 0 | 0 | yes | none |
| sales-invoice-position | 0 | 7 | 0 | 0 | yes | none |
| supplier-document | 0 | 20 | 0 | 0 | yes | none |

87 unique proposals (prediction 88; 10 identical). Silent writes (disk matched the lock, template changed):
- `@app/business-partner-portal/payment-mode/domain/business-partner-portal-payment-mode.field-schema.ts` (`type: 'json'` → `'jsonb'`) and
  `@app/business-partner-portal/payment-mode/infrastructure/drizzle/business-partner-portal-drizzle-payment-mode.schema.ts` (`json('meta')` →
  `jsonb('meta')`). Source: YAML change `4add02ae9` (2026-08-26) never regenerated for this module. KEEP, reverted with `git checkout`: live DB
  `business_partner_portal_payment_mode.meta` is `json` (read-only `information_schema`) and migration `20260707080202_business-partner-portal`
  creates it as `json`; adopting would require an unjustified migration.
- `blueprint/business-partner-portal/.locks/back/payment-mode.lock.json` (17 integrities): ADOPT. With the reverted files no longer matching the lock,
  the next regen surfaces the json→jsonb proposal as a visible `.origin` instead of a silent overwrite (confirmed in the idempotence pass).

### 3.2 ADOPT

| Files | Evidence |
| --- | --- |
| 36 find/find-by-id/get/paginate services (all 9 modules) | scripted return-shape check 36/36 |
| 6 `*-update-*-by-id.handler.ts` (payment-collection-mode, payment-mode, purchase-invoice-header/position, sales-invoice-header/position) | single hunk: blank line after `Obj.diffAtomic(payload, <entity>)` |
| `…/partner-contact/…/update-partner-contact-by-id.handler.ts`, `…/supplier-document/…/update-supplier-document-by-id.handler.ts` (mixed) | only the blank line right after `Obj.diffAtomic(...)` was applied by hand (same decision as `o-auth-update-client-by-id.handler.ts`) |

### 3.3 KEEP (rejected after evaluating every hunk)

| File(s) | Content | Justification |
| --- | --- | --- |
| `@app/business-partner-portal/{purchase,sales}-invoice-{header,position}/infrastructure/drizzle/*.schema.ts` | `numeric(...).default('0')` → `.default(0)` | changes the default value literal type of `numeric` columns (DDL/typing); equivalence not proven. Current form since `c00471abf` |
| `@app/business-partner-portal/business-partner/infrastructure/drizzle/…business-partner.schema.ts` | `json('meta')` → `jsonb('meta')` | live DB `business_partner_portal_business_partner.meta` is `json` |
| `@api/business-partner-portal/business-partner-portal.seeder.ts` | removes key-value seeding (`TOOLS_KEY_VALUE_SEEDER`, `keyValues`) | functional boot configuration; seeder key order already in template form |
| `@api/business-partner-portal/business-partner/dto/*-{create,update}-business-partner*.dto.ts` | removes `#region customizations` tenant group DTO | nested IamTenant sync (design D4) |
| `@app/business-partner-portal/business-partner/application/{create,delete,update}/…handler.ts` | removes `BusinessPartnerPortalIamProvisioningService`, transactional connection, tenant sync | IAM provisioning (security surface), business rules of business-partner |
| `@api/business-partner-portal/partner-contact/{controllers,resolvers,dto}/…{create,update-by-id}…` | drops `@CurrentAccount()` forwarding and the `password` customization | portal user provisioning (isUser) attributed to the principal; security surface |
| `@app/business-partner-portal/partner-contact/application/{create,delete,update}/…handler.ts` | removes account sync, `isUser` diff, provisioning | same |
| `@api/business-partner-portal/supplier-document/controllers/*upload-files*`, `resolvers/*upload-files*` | replaces the `NotImplementedException` REST transports / narrowed GraphQL inputs with generic update payloads | never re-enable a deliberately disabled file-upload transport |
| `@api/business-partner-portal/supplier-document/graphql/*.graphql` | removes `BusinessPartnerPortalUploadFilesSupplierDocument{,Tenant}Input` | public upload contract |
| `@api/business-partner-portal/supplier-document/dto/…supplier-document.dto.ts` | placeholder description → YAML description | documentation content (same rule as elsewhere) |
| `@app/business-partner-portal/supplier-document/application/{create,update}/…handler.ts` | removes `assertPurchaseInvoiceHeaderNotAlreadyLinked` | BR-BPP-SUPPLIER-DOCUMENT-003 (1:1 document ↔ purchase invoice) |
| `@app/business-partner-portal/supplier-document/application/find/…find-supplier-document-by-id.handler.ts`, `…/find-by-id/…find-by-id-supplier-document-tenant.handler.ts` | removes signed file URL generation (`STORAGE_ACCOUNT_SIGNED_URL`) | file access (security surface) |
| `@app/business-partner-portal/supplier-document/application/{upload-files,upload-files-tenant,validate,reject,recover}/…handler.ts` | implementations → scaffolds | BR-BPP-SUPPLIER-DOCUMENT-001 (validation transition), -002 (recovery transition), -004 (files) |

### 3.4 Idempotence

Second pass over the 9 modules: EXIT 0, no partial emission, 0 patches; tracked diff byte-identical (`cmp`); 37 recurring proposals =
35 rejected content files (45 − 10 identical) + the 2 payment-mode json→jsonb files now surfaced as `.origin`; 0 recurring among adopted or
identical files. All rejected; 0 `.origin` on disk.

### 3.5 Verification against baseline

| Check | Baseline (`f00d14f8e`, production-planning) | `business-partner-portal` tree |
| --- | --- | --- |
| `pnpm --filter aurora-back test` | 255 / 2241 | 255 / 2241 |
| `aurora-drizzle-schema.spec.ts` | 37/37 | 37/37 |
| `tsc --noEmit` | EXIT 0, 6586 files | EXIT 0, 6586 files |
| `graphql:types` (0 `.origin`) | EXIT 0, unchanged | EXIT 0, `graphql.ts` unchanged |
| `hr:lint-barrels` | EXIT 2, 46 | EXIT 2, identical 46 — NOT green |
| `prettier --check` on changed source files | — | pass |
| `app.e2e` + `test/acceptance/business-partner-portal` (IAM provisioning) | not run on baseline | 2 suites / 28 tests passed |

Changed files: 45 (42 accepted, 2 mixed update handlers, 1 lock). Observation, not changed: `business-partner.field-schema.ts` declares `meta`
as `jsonb` while its Drizzle schema and the live DB use `json` (state already present at `b155f60d9`).

Fresh-context review (read-only, opus): no defects; customizations confirmed in place; ledger wording on the signed-URL handlers corrected.
