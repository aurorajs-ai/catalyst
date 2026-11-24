## 1. Schemas and bounded-context documentation

- [x] 1.1 Create `blueprint/biller/customer.aurora.yaml` per `design.md` (D5, D6, D9, D14) with `code` unique, the invoice-header and remittance fields, `status` and `isBillingFailureSimulated`, plus the navigation collections of D10 — verify every field carries a WHY description, `id` has no `length`, `rowId`/`createdAt`/`updatedAt`/`deletedAt` are present in the mandatory order, and no generated index name exceeds 63 characters
- [x] 1.2 Create `blueprint/biller/device.aurora.yaml` with `code` unique, `customerId` and `tariffId` many-to-one, `feeMode`, `status`, `deliveredAt`, `deregisteredAt` and the pay-per-use window — verify `deliveredAt`'s description states it is the annual-fee anniversary (`biller-master-data` requirement) and that the FK side declares `type: id` while the inverse lives on the parent only
- [x] 1.3 Create `blueprint/biller/transit.aurora.yaml` with `externalId` unique, `deviceId` and `customerId` many-to-one, `eventType`, `businessLine` (D8), `occurredAt`, `description`, the five monetary/rate properties at `[12,2]`/`[5,4]` (D5), `entry` and `route` — verify each amount description states the value is stored as delivered and never recalculated
- [x] 1.4 Create `blueprint/biller/service.aurora.yaml` with `requestId` unique, `customerId` many-to-one, `deviceCode` as plain nullable text (D3), `serviceType`, `occurredAt`, `amount` and `discountAmount` — verify `deviceCode` declares no `relationship` block and its description explains why there is no foreign key
- [x] 1.5 Create `blueprint/biller/tariff.aurora.yaml` with `name`, `feeAmount`, `feeMode`, `validFrom`, nullable `validTo` and the `devices` navigation collection — verify the module description records that each default is created only when its row is still missing and that the database is the source of truth for any row that already exists
- [x] 1.6 Create `blueprint/biller/promotion.aurora.yaml` with non-unique indexed `code`, `description`, `scope`, `ruleType`, nullable `ruleValue`, `deviceId` many-to-one, `startsAt`, nullable `endsAt` and `isActive` — verify `code` is `index: index` and not `index: unique`, and that the window semantics `[startsAt, endsAt]` with null end are stated in the descriptions
- [x] 1.7 Create `blueprint/biller/charge.aurora.yaml` with `customerId` many-to-one, nullable `deviceId` many-to-one, `concept`, `amount`, `chargedAt` and `billedAt` as `readonly: true` + `nullable: true` (D7) — verify `billedAt` is readonly and its description names the backend as its only writer
- [x] 1.8 Add the shared aggregate-level declarations to all seven files — `hasOAuth: true`, `hasTenant: false`, the per-aggregate `hasAuditing` of D6, the `front` block of D14 and the `excludedOperations` set of D12 — verify each file's values match those tables exactly
- [x] 1.9 Write `blueprint/biller/CONTEXT.md` following the structure of `blueprint/sap-integration/CONTEXT.md` (Purpose, Modules table, Key Design Decisions, Dependencies, Technical Notes) — verify it names the seven modules with their responsibility and states the CRM-is-the-source-of-truth principle and the out-of-scope boundary of this change
- [x] 1.10 Validate the seven schemas against the Aurora JSON schema with ajv (`aurora-2.0.json` from the `aurora-json-schema` checkout, loaded through the `ajv` devDependency already in the root `package.json`) — verify all seven validate with zero errors before any generation is attempted

## 2. Code generation

- [x] 2.1 Run `pnpm cli:build` — verify it succeeds, because `catalyst` on PATH runs `packages/cli/dist` and a stale `dist` silently reverts generator features (Risks)
- [x] 2.2 Run `catalyst generate back module --name=biller/<module>` for the seven modules in one session — verify that for each module the expected files exist under `backend/src/@api/biller/<module>/` and `backend/src/@app/biller/<module>/` (an aborted regen leaves silent gaps and a clean `git status` is not evidence)
- [x] 2.3 Run `catalyst generate front module --name=biller/<module>` for the seven modules — verify each module produced its list component, detail component, columns, graphql documents, list/detail configs and resolvers under `frontend/src/app/domains/admin/apps/biller/<module>/`
- [x] 2.4 Review the bounded-context-scoped files the regen rewrites without an `.origin` — `backend/src/@app/biller/biller.seed.ts`, `frontend/.../apps/biller/biller.navigation.ts`, `frontend/.../apps/biller/biller-icons.providers.ts` — verify with `git diff` that the `permissions` array contains no duplicated `name` (a duplicate kills the boot with Postgres `21000`) and that no unrelated entry was revived or dropped
- [x] 2.5 Reconcile any `.origin` file left by the generation, one file at a time with `catalyst origin diff <path>`, deciding hunk by hunk (relevance first, then authorship; never `accept` over a directory) — verify `catalyst origin list` reports nothing pending at the end
- [x] 2.6 Translate the generated `frontend/public/i18n/biller/es.json` values into the Spanish labels the product shows, keeping `en.json` as the English fallback, and add the navigation key (`Biller` → `Facturador`, distinct from the existing `Billing` → `Facturación`) to `frontend/public/i18n/navigation/{es,en}.json` — verify no biller key is left with an untranslated English value in `es.json`

## 3. Database migration

- [x] 3.1 Run `pnpm db:generate` and read the emitted migration before it is applied — verify it creates exactly the seven `biller_*` tables with the expected columns, that no index name is one Postgres cannot accept, and that the snapshot was regenerated alongside the SQL (never hand-edit `migration.sql`)
- [x] 3.2 Apply the migration on the development database (boot, or `pnpm db:migrate`) — verify the seven tables exist and the migrations journal records the new entry once

## 4. Tariff seeder (test-first)

- [x] 4.1 Write the failing spec `backend/src/@app/biller/shared/services/biller-tariff.seeder.spec.ts` covering the cases of D11 — empty table seeds one row per default, a table already holding a default performs zero writes for that row, a table holding only one default creates just the other on the next boot, and a throwing create is logged and does not take the boot down nor block the other defaults — and verify it FAILS for the right reason (the seeder does not exist yet) with `pnpm --filter aurora-back test tariff.seeder.spec` (scope on the file name: a `biller` pattern matches this worktree's path and would run the whole suite)
- [x] 4.2 Implement the defaults constant and `BillerTariffSeeder` at `backend/src/@app/biller/shared/services/biller-tariff.seeder.ts` per D11 — fixed UUIDs, `OnApplicationBootstrap`, per-default presence decided from a single generated `get` handler call against the fixed ids, each missing default written through the generated `create` handler with its own try/catch, errors logged and swallowed per default — and verify the spec of 4.1 now passes
- [x] 4.3 Export the seeder through both barrels (`@app/biller/shared/services/index.ts` and `@app/biller/shared/index.ts`) and register it as a provider in the generated `backend/src/@api/biller/biller.module.ts` with a `// manually maintained, re-apply after regen` comment — verify the import is by barrel, not deep path (`HR-BARRELS-003`), and that `pnpm --filter aurora-back build` succeeds
- [x] 4.4 Verify the seed-once behaviour end to end on the development database — boot with an empty tariff table (defaults created), change a fee amount from the panel, restart — and verify the operator's amount survives and no row was duplicated

## 5. Frontend verification

- [x] 5.1 Build the frontend with `pnpm --filter aurora-front build` and verify it succeeds (do not use `tsc --noEmit`, which compiles zero files here and reports a false green, and do not pipe the command through `tail`, which masks the exit code)
- [ ] 5.2 Open the panel and verify the sidebar shows a single `Facturador` section with the seven module entries, each icon rendering, and that navigating to each list and detail screen works
- [ ] 5.3 Verify the Spanish labels of the `biller-crm-panel` requirements are on screen — no raw `biller.*` translation key visible in any list or detail screen, including the `No<EntityPlural>Found` empty-list messages

## 6. Backend integration smoke

- [x] 6.1 Boot the backend and verify `BillerModule` resolves with no dependency-injection error (a barrel cycle surfaces as an `undefined` paramtype at boot while `nest build` stays green, so the boot itself is the probe)
- [x] 6.2 Verify the GraphQL schema exposes the seven biller types with their operations, and that a paginated query of `customer` answers successfully for an operator holding the permission
- [x] 6.3 Verify the seed is idempotent — boot twice and confirm the `biller` bounded-context row and its permissions exist exactly once each

## 7. Manual configuration

- [ ] 7.1 Assign the generated `biller.*` permissions to the demo role in the IAM panel (project convention: role assignment is manual, no platform exception) — verify an operator with that role sees the seven modules and one without the permissions sees none

## 8. Verification gates

> No security-review task is scheduled: the change does not touch the security surface. It adds no
> guard and no `@Auth` wiring beyond the generated per-permission decorators, no secret or
> sensitive configuration, no new public endpoint, no upload, no raw query and no crypto, token or
> session handling. The gate is surface-based, so it does not fire here.

- [x] 8.1 SPEC CONFORMITY — run in FRESH context, NOT by the implementer, with a read-only verifier (Read/Grep/Glob plus Bash for scoped tests, never editing code): walk every requirement and scenario of `specs/biller-master-data/spec.md` and `specs/biller-crm-panel/spec.md` and classify each as implemented, partial or missing, citing evidence as `file:line` plus the covering test. Checked boxes in this file are self-reported and do not count as evidence. Any partial or missing requirement returns to implementation BEFORE the defect review runs
- [x] 8.2 FINAL verification — the orchestrator runs `judgment-day` (blind dual review → fix → re-judge) in FRESH context, NOT by the implementer, this being a Complex change. Do not run it from inside the implementation session; verify the verdict is clean and confirmed findings are fixed before the pull request

## 9. Catalog follow-up

- [x] 9.1 Create the five destination files `blueprint/biller/business-rules/{device,promotion,transit,tariff,customer}.md` with minimal frontmatter only (`bounded_contexts`, `aggregates`, `last_updated`, bilingual `keywords`, `paths` citing only paths that resolve on disk) — verify `pnpm br:generate && pnpm br:validate` passes on the empty-bodied files, because `/business-rules:promote` refuses to write a scaffold into a file that does not exist
- [ ] 9.2 After `/opsx:archive`, run `/business-rules:promote` to crystallize the five rules declared under `proposal.md` → "Business rules affected" → Nuevas (prefix `BR-BILLER`, following the `BR-BPP` precedent of one prefix shared across a bounded context's aggregate files), then fill each `[VERIFICAR]` body by hand and set `Estado` to `active` — verify `pnpm br:generate && pnpm br:validate` passes and the five rules appear in `blueprint/business-rules-index.json`. Optional afterwards: add `@rule BR-BILLER-…` JSDoc citations at the code sites those rules govern (a citation added before its identifier exists is reported as an orphan by the audit)
