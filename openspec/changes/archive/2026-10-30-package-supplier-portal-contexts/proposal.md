## Why

The supplier portal (`business-partner-portal`) and the five bounded contexts it stands on (`common`,
`storage-account`, `fiscal`, `automation`, `sap-integration`) exist only in the reference application:
`catalyst add` cannot install any of them, so a project created with `catalyst new` cannot get the
portal without copying code by hand (task T-170). The next step, installing the portal into the ACME
repository (T-341), needs them to be installable packages first.

## What Changes

- Six new `catalyst add` packages, one per bounded context: `common`, `storage-account` (backend only),
  `fiscal`, `automation`, `sap-integration`, `business-partner-portal`. No meta-package.
- Six backend and five frontend packager publishers under `scripts/packager/{backend,frontend}/`, and
  their mirrors under `packages/cli/src/templates/{backend,frontend}/packages/<bc>`, regenerated.
- Six backend and five frontend installers. Each wires its bounded context into the consumer's
  composition roots (`app.module.ts`, `BridgesModule`, the `@bridges/providers` barrel, both Drizzle
  aggregators, `crossBcRelations`, the frontend routes, navigation and icons) and returns a banner that
  names the packages to install first. The CLI checks no prerequisite.
- The `business-partner-portal` and `sap-integration` installers register their queues and retention
  policies in `queue-manager`'s inspectable-queue registry, which the `queue-manager` package ships
  empty, so Bull Board shows them.
- The `business-partner-portal` package ships migration
  `0005_create_purchase_invoice_header_invoice_number_sequence` and the two
  `business_partner_portal_*` procedures. Its banner tells the operator to activate and run them
  through the `tools` run-scripts API once the tables exist.
- Three cross-BC adapters move to the consumer's `@bridges/` (HR-BRIDGES-003, E3), because their
  supplier now ships in a package installable without the consumer: `CommonGeographyReaderAdapter`
  (split into a fiscal-side and a portal-side adapter), `FiscalPurchaseTaxReaderAdapter` and
  `SapIntegrationPullQueueAdapter`. `CommonModule`, `FiscalModule` and `SapIntegrationModule` stop
  registering them and export only the services they inject.
- The legacy `installers/common.ts` (paths of an older layout, `@app/modules/common/...`) is replaced
  by the new `common` installer.
- `@app/acme` and `@bridges/acme` never enter the mirror; a packager test asserts it.
- The `scaffold-build-check` CI job extends its assembly with `queue-manager` and the six packages, in
  dependency order, building both stacks and loading the backend module graph after each.

## Capabilities

### New Capabilities

None. The packages extend the existing `package-installer-cli` capability.

### Modified Capabilities

- `package-installer-cli`: the catalog grows from six to twelve entries; new requirements for the six
  packages (contents, wiring, banners), for registering queues in the `queue-manager` registry, and for
  shipping the supplier-side adapters with the consumer package.
- `scaffold-build-verification`: the CI assembly and the build requirements cover `queue-manager` and
  the six packages; new requirements for the per-package overlay resolution and for keeping `acme` out
  of the mirror.

## Business rules affected

None. The change packages existing code and relocates three adapters without changing what they do.
The packages ship the existing rule files of `common`, `automation`, `sap-integration` and
`business-partner-portal` as sidecars, unchanged.

## Harness rules applicable

- HR-BRIDGES-003 COMPLY — the three adapters whose supplier now ships in its own package move to the
  consumer's `@bridges/` (E3), so no base package imports a package it can be installed without;
  `crossBcRelations` entries are written only in `aurora-drizzle-schema.ts` (E2); the field-schema
  imports of other BCs' `domain/` stay as generated (E1); the only real cross-BC foreign key, portal
  legal entity → `tools` mailbox, points at a BC that `identity` always installs (E4).
- HR-BARRELS-002 COMPLY — each relocated adapter is exported from its `adapters/index.ts` sub-barrel
  and imported only by the composition roots (`@bridges/providers/*.bridge.ts`, `bridges.module.ts`).
- HR-BARRELS-005 COMPLY — the moved files import other modules through their barrels, as today.
- HR-ACL-001 COMPLY — no double cast is introduced; the adapters keep their current typing.
- HR-MODULES-001 COMPLY — `CommonModule`, `FiscalModule` and `SapIntegrationModule` are edited in
  place; no parallel module is created.
- HR-CODEGEN-001 COMPLY — the edited `*.module.ts` files keep their `@aurora-catalyst-generated`
  header and are reconciled through `.origin` on the next regen.
- HR-ARTIFACTS-001 COMPLY — the regenerated mirror is a versioned generated artifact that already has
  its drift gate (`cli-template-drift-check.yml`), regenerated as the last step before push.

## Impact

- `packages/cli/src/generator/domain/config.ts` (`PACKAGES`),
  `packages/cli/src/generator/packages/package-helpers.ts` (queue registry helper, barrel helper, bridge
  entry variants), `packages/cli/src/generator/packages/installers/` (six backend installers, five
  frontend installers; legacy `common.ts` replaced), and their tests under `packages/cli/test/`.
- `scripts/packager/backend/*.mjs`, `scripts/packager/frontend/*.mjs` (eleven publishers),
  `scripts/packager/lib/` (shared copy helper) and packager tests.
- Reference backend: `@bridges/{common,fiscal,sap-integration,business-partner-portal}`,
  `@bridges/providers/*.bridge.ts`, `@bridges/bridges.module.ts`, `@api/{common,fiscal,sap-integration}`
  root modules; `blueprint/fiscal/CONTEXT.md` (adapter location).
- `packages/cli/src/templates/{backend,frontend}/packages/` (mirror, regenerated).
- `.github/workflows/scaffold-build-check.yml`, `packages/cli/CLAUDE.md` (CI paragraph),
  `packages/cli/docs/add.md`.
- No new npm dependency: the scaffold already carries every package the six bounded contexts import;
  `@nestjs/bullmq`, `bullmq` and `ioredis` come with `queue-manager`.
- Out of scope (T-341): installing into the ACME repository, the end-to-end invoice, the ENS document,
  Azure deployment, copying `@app/acme`.
