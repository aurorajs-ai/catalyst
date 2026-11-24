## Context

See proposal.md for the motivation. The shape every package follows already exists and is the
reference for this change, `production-planning`:

- Publishers: `scripts/packager/backend/production-planning.mjs:26-50` and
  `scripts/packager/frontend/production-planning.mjs:22-41` — plain copies, then
  `writeBusinessRulesSidecar` / `writeNavigationI18nFragment`. `scripts/packager/publish.mjs:34-39`
  discovers every `backend/*.mjs` and `frontend/*.mjs` by glob, so a new publisher needs no
  registration.
- Catalog: `PACKAGES` in `packages/cli/src/generator/domain/config.ts:462-489`, pinned by
  `packages/cli/test/generator/domain/package-catalog.test.ts:15-37`.
- Handlers: `addBackPackage` (`back.handler.ts:393-458`) copies the tree, then `runPackageInstaller`
  (`:462-484`) loads `installers/<packageFolder>.js` if it exists; the frontend handler loads
  `installers/front/<packageFolder>.js` the same way.
- Installer: `installers/production-planning.ts:101-170` (`declareBackPackageModule`,
  `wireBridgeEntry`, `ensureBridgesProvidersExports`, `registerBcInDrizzleAggregation`,
  `registerModuleInFieldSchemaRegistry`, `upsertCrossBcRelationEntries`, `formatWorkspaceFiles`,
  `runGraphqlTypes`, `renderBanner`) and `installers/front/production-planning.ts:18-37`.
- The application packager prunes every bounded context generically (`scripts/packager/lib/bc-pruning.mjs`):
  it excludes `@app/<bc>`, `@api/<bc>`, `@bridges/<bc>` and `@config/<bc>` for every directory of
  `backend/src/@app/` and drops the composition-file members that stop resolving. Nothing changes there
  for the six bounded contexts. `@config/bullmq` is excluded and re-stubbed as `export {};`
  (`scripts/packager/backend/application.mjs:48-51,101-108`).

### Measured dependency graph

Backend, imports from each bounded context's `@app`, `@api` and `@bridges` trees into another bounded
context (counts from `rg`, specs excluded where noted):

| Bounded context | Imports | Nature |
| --- | --- | --- |
| `common` | `@bridges/fiscal`, `@bridges/business-partner-portal` | the supplier-side adapter `@bridges/common/geography/adapters/common-geography-reader.adapter.ts:16-21` implements a fiscal port and a portal port |
| `storage-account` | — | — |
| `fiscal` | `@app/common`, `@api/common` (E1 field-schema and DTO of `fiscal-tax`); `@bridges/business-partner-portal` | the supplier-side adapter `@bridges/fiscal/tax/adapters/fiscal-purchase-tax-reader.adapter.ts:18` implements a portal port |
| `automation` | `@app/iam`, `@api/iam` | E1 field-schemas and DTOs of state-machine history/transition/transition-role |
| `sap-integration` | `@bridges/business-partner-portal`; `@config/bullmq` | the supplier-side adapter `@bridges/sap-integration/sap-pull-record/adapters/sap-integration-pull-queue.adapter.ts:22` implements a portal port |
| `business-partner-portal` | `@app`/`@api` of `automation`, `common`, `fiscal`, `iam`, `tools` (E1, E4, DTOs; the two `@app/automation` imports are specs); `@bridges` of `automation`, `iam`, `sap-integration`, `storage-account`, `tools`; `@config/bullmq`, `@config/business-partner-portal`, `@config/mailbox` | consumer of every other context |

Frontend (`frontend/src/app/domains/admin/apps/<bc>`, relative cross-app imports): `automation` → `iam`;
`fiscal` → `common`; `business-partner-portal` → `common`, `fiscal`, `tools`. `storage-account` has no
frontend app and no `public/i18n` folder.

Three supplier-side adapters point from a base context to a consumer. They compile today because the
reference app holds every context; they break the moment `common`, `fiscal` or `sap-integration` is
installed without its consumer (HR-BRIDGES-003, case 10). Decision D6 resolves them.

### Install order derived from the graph

`identity` → `queue-manager` → `common` → `storage-account` → `automation` → `fiscal` →
`sap-integration` → `business-partner-portal`.

`common`, `storage-account` and `automation` depend only on `identity` (after D6), so their relative
order is free; the one above is fixed for the banners, the CI job and the smoke. `fiscal` needs
`common`; `sap-integration` needs `queue-manager` (BullMQ connection) and `identity` (`OAuthModule`
calls `ScheduleModule.forRoot()`, which `SapIntegrationModule` relies on, `sap-integration.module.ts:80-84`);
the portal needs all of them.

### BridgesModule wiring per package

From `backend/src/@bridges/bridges.module.ts` and `@bridges/providers/`:

| Package | Supplier module in `imports` | Bridge providers (file in the package) | Adapter in `providers` |
| --- | --- | --- | --- |
| `common` | — | — | — |
| `storage-account` | `StorageAccountModule` | `storageAccountFileManagerBridge`, `storageAccountSignedUrlBridge` | — (registered and exported by `StorageAccountModule`) |
| `automation` | `AutomationModule` | `automationStateMachine{Registrar,Transitioner,Reader}Bridge`, `automationRulesEngine{Registrar,Evaluator}Bridge` | — (exported by `AutomationModule`, `automation.module.ts:176-184`) |
| `fiscal` | `CommonModule` | `fiscalGeographyReaderBridge` | `CommonGeographyReaderAdapter` (relocated, D6) |
| `sap-integration` | — | — | — |
| `business-partner-portal` | `CommonModule`, `FiscalModule`, `SapIntegrationModule` | `businessPartnerPortal{Country,PurchaseTax}ReaderBridge`, `businessPartnerPortalSapPullQueueBridge`, `iamAccountProvisionerBridge`, `iamTenantWriterBridge` | the three relocated adapters (D6); the two iam adapters are already registered and exported by `IamModule` (`iam.module.ts:111-128`) |

`iam-account-provisioner.bridge.ts` and `iam-tenant-writer.bridge.ts` are not in the `iam` package
today (its `@bridges/providers` holds only `account-loader` and `credential-verifier`); their only
consumer is the portal, so they ship with it, as `hub` ships `iam-bounded-context-writer.bridge.ts`.

### Cross-BC Drizzle relations per package (owner side, from `aurora-drizzle-schema.ts:134-353`)

- `automation`: 3 — `automationStateMachineHistory.account` → `iamAccount`,
  `automationStateMachineTransition.roles` → `iamRole` (many, through the transition-role pivot),
  `automationStateMachineTransitionRole.role` → `iamRole`.
- `fiscal`: 2 — `fiscalTax.administrativeAreaLevel1`, `fiscalTax.country` → `common`.
- `business-partner-portal`: every entry whose owner key starts with `businessPartnerPortal`
  (legal entity → `common` ×4 and `toolsMailbox`; legal-entity contact → `commonLang`; partner address
  → `common` ×4 and `iamTenant`; purchase invoice header → `fiscalPosition`,
  `automationStateMachineState`, `automationStateMachineHistory` (many); position tax and tax breakdown
  → `fiscalTax`; trace → `iamAccount`; business partner → `fiscalPosition`, `iamTenant`; partner contact
  → `iamTenant`, `iamAccount`; supplier document → `iamTenant`).
- `common`, `storage-account`, `sap-integration`: none.

The installer copies the expressions verbatim from the reference file; the implementer re-reads it at
apply time instead of trusting this list.

### Real cross-BC foreign keys (HR-BRIDGES-003, E4)

Only one Drizzle schema of the six contexts imports another context's table:
`business-partner-portal-drizzle-legal-entity.schema.ts:5` → `toolsMailboxTable`. `tools` always ships
with `identity`, a prerequisite of the portal, so E4 holds and no `avoidConstraint` is needed.

## Goals / Non-Goals

**Goals:**

- Each of the six contexts installs alone on top of its prerequisites and compiles; together they boot.
- A base package never imports a package it can be installed without.
- The mirror carries no `acme` code.

**Non-Goals:**

- No dependency resolution, ordering or detection in the CLI (golden rule 1).
- No package for `hub`, `dashboard`, `northwind` or `fixture`; no meta-package.
- No `*.aurora.yaml` in the packages (as `production-planning`): regenerating these modules in a
  consumer is not a goal of this change.
- No change to the language adapter of a project that installs `common`.

## Decisions

### D1. One package per bounded context, not a meta-package (owner decision)

`common`, `storage-account`, `fiscal`, `automation`, `sap-integration` and `business-partner-portal`
are six catalog entries without `members`. The packager work is identical either way (each member needs
its own template directory); per-context installers are small and testable alone; `automation` and
`fiscal` are generic capabilities installable without the portal; and it matches the catalog, where
`production-planning` declares `identity` as a prerequisite in its banner. Alternative rejected: an
`identity`-style meta-package `business-partner-portal` with six members — it would force the generic
contexts onto every project that wants one of them.

### D2. Prerequisites are declared in the banner; the CLI never checks them (owner decision)

Golden rule 1: the framework declares, never infers. `identity` is a prerequisite of all six;
`queue-manager` is a prerequisite of `sap-integration` and the portal because
`@api/queue-manager/queue-manager.module.ts:33-36` owns the only `BullModule.forRootAsync` and both
contexts register queues (`@config/bullmq/business-partner-portal-queue.module.ts`,
`sap-queue.module.ts`). A missing prerequisite fails the consumer's compile, visibly (golden rule 2: no
"skip if module missing" guard in the installers). Alternative rejected: a prerequisite checker in
`catalyst add` — YAGNI, nobody has hit the problem the banner does not already solve for
`production-planning`.

### D3. Queue registration through one tested helper (owner decision)

The `queue-manager` package ships an empty registry (`scripts/packager/backend/queue-manager.mjs:39-73`:
`useValue: [] as string[]` and `useValue: {} satisfies Record<string, QueueRetentionPolicy>`). A new
helper in `packages/cli/src/generator/packages/package-helpers.ts`,
`registerQueuesInQueueRegistry(ctx, { constantsImportPath, queues })`, where each queue is
`{ name, completedRetention, failedRetention }` (constant names), imports the constants into
`src/@app/queue-manager/queue-registry.providers.ts` and appends to the `QUEUE_NAMES_TOKEN` array and
the `QUEUE_RETENTION_TOKEN` object, looking through the `as` / `satisfies` wrapper of the initializer,
skipping entries already present. The two installers pass their constants
(`sap-queue.constants.js`: `SAP_SYNC_QUEUE`, `SAP_PULL_QUEUE`; `business-partner-portal-queue.constants.js`:
the seven `BUSINESS_PARTNER_PORTAL_*_QUEUE`), mirroring the reference registry
(`backend/src/@app/queue-manager/queue-registry.providers.ts`).

The `@config/bullmq/index.ts` barrel is consumed through `@config/bullmq/index.js` by the portal (13
files) and `SapIntegrationModule`. The installers append `export * from './<bc>-queue.constants.js'`
and `export * from './<bc>-queue.module.js'` with a generic `ensureBarrelExports(barrelPath, modules)`;
`ensureBridgesProvidersExports` (`package-helpers.ts:629-648`) becomes a call to it with the providers
barrel path, so one append-only implementation serves both barrels ("extend what exists"). The stub's
`export {};` stays: harmless next to the new lines.

### D4. Product vs customer separation stays where it is (owner decision)

`backend/src/@config/business-partner-portal/business-partner-portal.providers.ts` binds the archiver
and sender ports to empty implementations and imports no `acme` (only comments name it). The portal
package ships it as-is. `@app/acme` and `@bridges/acme` are not under any shipped tree: the application
packager excludes every `@app/<bc>` directory and no publisher copies `acme`. A packager test asserts no
`acme` path segment and no `@app/acme` / `@bridges/acme` specifier under the backend and frontend
templates.

The reference spec `business-partner-portal.providers.spec.ts:15-21,143-145` mocks
`@app/acme/btp/index.js` to prove the composition point never loads it. That case belongs to the
reference app (where `acme` exists), not to the product. It moves to its own spec file beside the
providers (`business-partner-portal.providers.acme-isolation.spec.ts`), and the portal publisher
excludes only that file — fixed where it is born, and the product bindings spec still ships. Same
precedent as `queue-manager.mjs` dropping its SAP-coupled spec.

### D5. What each package ships beyond `@api`/`@app`/`@bridges` (owner decision, placement measured)

- `@config/storage-account` → `storage-account` package: its only importer is
  `@api/storage-account/storage-account.module.ts:6`.
- `@config/business-partner-portal` → portal package: imported by its module and its `@bridges` ports.
- `@config/bullmq/sap-queue.{constants,module,module.spec}.ts` → `sap-integration`;
  `@config/bullmq/business-partner-portal-queue.{constants,module,module.spec}.ts` → portal. Never the
  reference `@config/bullmq/index.ts` (the installers extend the consumer's barrel, D3).
- Migration `0005_create_purchase_invoice_header_invoice_number_sequence.sql` and the procedure
  directories prefixed `business_partner_portal_` → portal. `copyDirectoriesStartingWith`
  (`production-planning.mjs:52-60`) moves to `scripts/packager/lib/` because a second publisher now uses
  it (extraction of something that exists, not new building).
- `@config/mailbox` is not a bounded-context directory, so the application template already carries it.

The portal banner tells the operator to activate and run the three SQL objects through the `tools`
run-scripts API after the tables exist, modelled on `production-planning.ts:139-169`; the installer never
runs them (`production-planning.ts:96`).

### D6. The three supplier-side adapters move to the consumer (HR-BRIDGES-003, E3)

Once `common`, `fiscal` and `sap-integration` are packages installable without their consumers, their
adapters for consumer ports are a VIOLATE of case 10 ("a file of a base package imports a BC that ships
in a package the base can be installed without"). The rule prescribes the fix; this change applies it
in the reference app, so the mirror inherits the correct shape from its source:

| Today | After | Injects (supplier exports only these) |
| --- | --- | --- |
| `@bridges/common/geography/adapters/common-geography-reader.adapter.ts` (`CommonGeographyReaderAdapter`, implements the fiscal AND the portal port) | `@bridges/fiscal/geography/adapters/common-geography-reader.adapter.ts` (`CommonGeographyReaderAdapter`, fiscal port only) and `@bridges/business-partner-portal/country/adapters/common-country-reader.adapter.ts` (`CommonCountryReaderAdapter`, portal port only) | `CommonModule`: `CommonFindCountryHandler`, `CommonFindAdministrativeAreaLevel1Handler` |
| `@bridges/fiscal/tax/adapters/fiscal-purchase-tax-reader.adapter.ts` | `@bridges/business-partner-portal/purchase-tax/adapters/fiscal-purchase-tax-reader.adapter.ts` | `FiscalModule`: `FiscalGetTaxesService`, `FiscalGetTaxesPositionsService` |
| `@bridges/sap-integration/sap-pull-record/adapters/sap-integration-pull-queue.adapter.ts` | `@bridges/business-partner-portal/sap-pull/adapters/sap-integration-pull-queue.adapter.ts` | `SapIntegrationModule`: `SapIntegrationGetSapPullRecordsService`, `SapIntegrationUpdateSapPullRecordByIdService`, `SapIntegrationUpdateSapPullRecordsService`, `SapIntegrationFindSapPullSourceService` |

Each adapter keeps the supplier prefix, moves with its spec, is exported from its `adapters/index.ts`
sub-barrel (HR-BARRELS-002) and is registered in `BridgesModule.providers` (as
`IamOperatorAccountReaderAdapter` is); the supplier modules stop registering and exporting it and export
the injected services instead; the bridge files' imports follow the move. `@bridges/common/` and
`@bridges/fiscal/tax/` become empty and are removed. The `common` split duplicates a ten-line country
lookup: accepted, each consumer owns its adapter (the rule's model), and the fiscal-side adapter also
needs the administrative-area lookup the portal does not.

`wireBridgeEntry` (`package-helpers.ts:284-315`) today requires an adapter and assumes the supplier
module is already imported. `BridgeEntry` gains an optional `supplierModule: { importPath, name }`
(added to `imports`) and `adapter` becomes optional (absent = the supplier module registers and exports
the adapter, as `AutomationModule`, `StorageAccountModule` and `IamModule` do). One helper then serves
the E3 entries (fiscal, portal) and the canonical ones (automation, storage-account, the two iam bridges
of the portal), each tested.

Alternative rejected: neutralize the three files in the publishers (as `queue-manager.mjs` does for the
SAP registry). It would leave the reference app violating a blocking rule and make the packager carry a
second copy of the wiring — a safety net over a problem visible at its source (golden rule 2).

### D7. Installers mirror the reference, aggregate lists are declared in the installer

Like `production-planning.ts:28-43`, each installer declares its aggregates (and `hasCustomFields` for
the portal's legal entity, purchase invoice header and purchase invoice position, the three that have a
custom-field value schema in `aurora-field-schemas.ts:55-71`) and its cross-BC relations as constants,
because the packages ship no `*.aurora.yaml`. The legacy `installers/common.ts` (it targets
`@app/modules/common/...`, a layout that no longer exists, and swaps the language adapter) is replaced:
the new installer only declares `CommonModule` (`@api/common/common.module.js`), registers Drizzle and
returns its banner. Swapping to the `CommonLang` table adapter stays a project decision
(`catalyst-provider-composition`), not something installing `common` implies (golden rule 1).

### D8. Verification: unit tests, packager tests, the existing CI job, and a local boot smoke

- **CLI** (`pnpm cli:test`, Mocha + Chai, after `pnpm --dir packages/cli install` once per worktree):
  one `back-installers-<bc>.test.ts` and one `front-installers-<bc>.test.ts` per package (pattern of
  `back-installers-production-planning.test.ts`), the catalog pin in `package-catalog.test.ts`, and
  helper tests for `registerQueuesInQueueRegistry`, `ensureBarrelExports` and the `wireBridgeEntry`
  variants. Test-first: each test is written and seen failing before its code.
- **Packager** (`pnpm test:packager` = `node --test "scripts/packager/**/*.test.mjs"`): one
  `<bc>-package.test.mjs` per package asserting what it carries (pattern of
  `production-planning-package.test.mjs`); the overlay resolution of
  `backend/application-template-imports.test.mjs:198-215` extended to one overlay per package
  (application + identity + its prerequisites + itself, never its consumers) — the test that turns red
  on the three D6 violations before they are moved; and the `acme` exclusion test.
- **CI**: `.github/workflows/scaffold-build-check.yml` already assembles `new` + `identity` +
  `reporting` + `production-planning` without services. It is extended in place with
  `queue-manager` and the six packages in install order, each followed by a backend build, a graph load
  and, when it has one, a frontend build. No new workflow (that would be a new artifact needing consent).
- **Boot smoke (local, not CI)**: CI provisions no database by design (`scaffold-build-verification`).
  Booting needs PostgreSQL and Redis, so it runs once by hand during apply in a scratch directory outside
  the repository: `pnpm cli:build`; `node <worktree>/packages/cli/bin/run.js new <scratch>/app`; `add`
  of the eight packages in order; per banner, `pnpm db:generate` per context against a fresh database
  created for the smoke (never the shared development database), boot, run the portal SQL through the
  run-scripts API, restart; check the backend reaches its listening state and the queue-manager panel
  lists the nine queues; build the frontend. Every manual action is logged and checked against the
  banners: any action missing from them is a banner defect to fix before closing.

## Risks / Trade-offs

- [Seeder order at boot: `FiscalCatalogSeeder` reads countries through `FISCAL_GEOGRAPHY_READER`, which
  `common` seeds at boot] → the module order matches the reference app's, where it works; the boot smoke
  is where it surfaces if it does not. Not designed around in advance (golden rule 3).
- [The six-entry growth of the CI job lengthens it] → each `add` is followed only by the builds it
  needs; no service is added. Accepted.
- [`registerQueuesInQueueRegistry` edits a file of the `queue-manager` package from another package's
  installer; an owner who hand-edited the registry gets an append, not a rewrite] → the helper is
  additive and idempotent, and the owner's entries are preserved.
- [The relocated adapters change three generated root modules (`common.module.ts`, `fiscal.module.ts`,
  `sap-integration.module.ts`)] → the edits are inside or beside existing customization regions and are
  reconciled through `.origin` on the next regen (HR-CODEGEN-001).
- [`blueprint/fiscal/CONTEXT.md:163-164` names the old adapter location] → updated in the same change.

## Migration Plan

No deployed consumer installs these packages today, so there is nothing to migrate. Rollback is a revert
of the PR; the mirror regenerates from the reverted sources.
