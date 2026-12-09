## Why

The installers of `sap-integration` and `business-partner-portal` edit another package's file with
ts-morph (`registerQueuesInQueueRegistry` rewrites `@app/queue-manager/queue-registry.providers.ts`),
so `catalyst add queue-manager` must run before them or the installer throws on a missing file. A
bounded context that owns queues should declare them in its own module and let `queue-manager`
discover them at boot, so the order of `catalyst add` stops mattering (Backlog T-346).

## What Changes

- New framework module `QueueDeclarationModule` in `backend/src/@aurora/modules/queue-declaration/`:
  `forFeature(queues)` provides one plain-data marker (`QueueDeclarationContribution`) carrying, per
  queue, its name, worker concurrency and retention (completed and failed). The module is data only:
  it imports nothing from `bullmq`, `@nestjs/bullmq` or `ioredis`, and it ships in the `catalyst new`
  scaffold like the rest of `@aurora`. A `README.md` beside it explains how a bounded context
  declares its queues.
- `queue-manager` builds its registry tokens (`QUEUE_NAMES_TOKEN`, `QUEUE_REGISTRY_AGGREGATOR_TOKEN`,
  `QUEUE_RETENTION_TOKEN`, `QUEUE_CONCURRENCY_TOKEN`) from the declarations it discovers through
  `DiscoveryService`, instead of from a static list. The consumers of those tokens do not change. Two
  declarations of the same queue name fail the boot.
- `queue-registry.providers.ts` becomes generic: it imports no `@config/bullmq` constant, so the
  packager no longer rewrites it for the published package.
- `sap-integration` and `business-partner-portal` declare their queues with
  `QueueDeclarationModule.forFeature([...])` in their own queue modules
  (`@config/bullmq/sap-queue.module.ts`, `@config/bullmq/business-partner-portal-queue.module.ts`),
  built from the constants they already have.
- **BREAKING (CLI internals)**: `registerQueuesInQueueRegistry` and the `QueueRegistration` type are
  removed from `package-helpers.ts`; no installer edits a `queue-manager` file anymore.
- The `sap-integration` and `business-partner-portal` installers install the BullMQ runtime they
  import (`@nestjs/bullmq`, `bullmq@^6.5.1`) with the same specifiers as `queue-manager`. The
  connection (`BullModule.forRootAsync`) stays in `queue-manager`, which is still required, now in
  any order relative to those two packages.
- The worker-concurrency drift guard moves from `queue-manager` (where the packager had to drop it) to
  the spec of each bounded context's queue module, beside the declaration it checks.
- The relevant backend skills and `blueprint/queue-manager/CONTEXT.md` describe the declaration instead
  of the static registry.

## Capabilities

### New Capabilities

- `queue-declaration`: how a bounded context declares its BullMQ queues (name, concurrency, retention)
  through a framework module that carries data only, and what that module must never depend on.

### Modified Capabilities

- `queue-connection`: the inspectable-queue registry is assembled from the declarations each bounded
  context contributes, not from a static list in `queue-manager`; a duplicate name fails the boot;
  worker concurrency is read from the declaration.
- `package-installer-cli`: the queue-owning installers stop editing the `queue-manager` registry and
  install the BullMQ runtime themselves; `queue-manager` stays a prerequisite of `sap-integration` and
  `business-partner-portal` but may be installed before or after them.

## Business rules affected

- `BR-BPP-SUPPLIER-DOCUMENT-007` — mantiene. The retry and retention behavior of the extraction
  queue is untouched; only its `### Implementa` pointer to `queue-registry.providers.ts` moves to the
  queue module that now declares the queue (a path fix, allowed in place).
- `BR-QUEUE-MANAGER-QUEUE-LOAD-SNAPSHOT-001` — mantiene. Occupancy still divides by declared
  concurrency times workers; only the source of the declared concurrency changes.

## Harness rules applicable

- `HR-PORTS-001` COMPLY — the new `@aurora` module imports nothing from `@app`, `@api` or
  `@config`; the dependency points `@app/queue-manager` → `@aurora`, and the BC queue modules →
  `@aurora`, never the reverse.
- `HR-BARRELS-005` COMPLY — consumers import the module through its barrel
  (`@aurora/modules/queue-declaration/index.js` or the `@aurora/modules/index.js` root barrel), never
  by deep path to an implementation file.
- `HR-BARRELS-002` COMPLY — no `@bridges` file is touched.
- `HR-CODEGEN-001` COMPLY — generated files touched (`queue-manager.module.ts`) are edited in place;
  no shadow copy.
- `HR-MODULES-001` COMPLY — no new BC module; `QueueDeclarationModule` is a framework module under
  `@aurora/modules/`, like `ReportEngineModule`, not a parallel BC composition root.
- `HR-FLOWS-001` COMPLY — `queue-manager.module.ts` keeps registering its providers by
  barrel-and-spread; no new flow.
- `HR-PERSISTENCE-001` COMPLY — no update payload is computed.
- `HR-ACL-001` COMPLY — no `as unknown as` double cast is introduced; the declaration type is
  structurally compatible with `QueueRetentionPolicy`.
- `HR-ARTIFACTS-001` COMPLY — the CLI template mirror stays tracked with its drift gate
  (`cli-template-drift-check.yml`); the packagers are re-run so the mirror matches.

## Impact

- Backend: `backend/src/@aurora/modules/queue-declaration/` (new), `@aurora/modules/index.ts`,
  `@app/queue-manager/queue-registry.providers.ts`, `@app/queue-manager/domain/ports/`
  (token comments, a declarations token), `@app/queue-manager/queue-worker-concurrency.spec.ts`
  (removed), `@api/queue-manager/queue-manager.module.ts`, `@config/bullmq/sap-queue.module.ts`,
  `@config/bullmq/business-partner-portal-queue.module.ts` and their specs.
- CLI: `packages/cli/src/generator/packages/package-helpers.ts`, installers `sap-integration.ts`,
  `business-partner-portal.ts`, `queue-manager.ts`, and their tests under
  `packages/cli/test/generator/packages/`; the template mirror under `packages/cli/src/templates/`.
- Packager: `scripts/packager/backend/queue-manager.mjs` (no neutralization),
  `application.mjs` (unchanged exclusions, verified).
- Docs and skills: `backend/src/@aurora/modules/queue-declaration/README.md`,
  `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`,
  `backend/.claude/skills/catalyst-project-structure/SKILL.md`, `.claude/skills/REGISTRY.md`,
  `blueprint/queue-manager/CONTEXT.md`, `blueprint/business-partner-portal/business-rules/supplier-document.md`
  (`### Implementa` pointer).
- Dependencies: the scaffold keeps no BullMQ or Redis dependency; the BullMQ runtime is installed by
  each package that imports it.
- Architectural artifact: `QueueDeclarationModule` is a new framework module and needs explicit human
  consent before it is created (see design, "Architectural Artifact Gate").
