## Context

See proposal.md (Why) for the motivation. The facts below were measured in the reference backend
(`@nestjs/bullmq` 12.0.0, `bullmq` 6.5.1) and in the CLI, and they bound the design:

- **The connection is global and order-free.** `BullModule.forRoot`/`forRootAsync` register a
  `global: true` module (`@nestjs/bullmq` `bull.module.js:53-95`). A probe with `registerQueue`
  before or after `forRootAsync` in the root imports got the same connection.
- **Without `forRoot` the failure is visible.** With no `forRoot` at all, `registerQueue` boots and
  silently points at `127.0.0.1:6379`, but a `@Processor` on that queue fails at init with
  `Error: Worker requires a connection`. So `sap-integration` without `queue-manager` fails at boot,
  loudly.
- **Discovery sees `useValue` contributions at DI time, whatever the import order.** A `useFactory`
  that injects `DiscoveryService` and keeps `getProviders().map(w => w.instance)` filtered by
  `instanceof Marker` returned `["a1","a2","b1"]` both with the consumer module imported first and
  with it imported last. Constraint: the contribution must be a `useValue` (the instance exists at
  scan time); a `useFactory` contribution would not be visible yet.
- **Retention and concurrency are written in four places today**: the constants in
  `@config/bullmq/*-queue.constants.ts`; `defaultJobOptions.removeOnComplete/removeOnFail` in the
  queue module; `@Processor(..., { concurrency })` in each worker; and the static registry
  `@app/queue-manager/queue-registry.providers.ts`, which feeds only the panel and the load sweep. The
  registry is not BullMQ's runtime source.
- **The registry is consumed through four tokens** — `QUEUE_REGISTRY_AGGREGATOR_TOKEN` (inspector
  adapter, load sweep, current-load and load-history services), `QUEUE_RETENTION_TOKEN` (inspector
  adapter, load sweep), `QUEUE_CONCURRENCY_TOKEN` (load sweep) and `QUEUE_NAMES_TOKEN` (the
  aggregator). The token file (`queue-registry.token.ts:8-10`) notes that Nest custom tokens have no
  `multi: true` equivalent.
- **The install-order coupling** is `registerQueuesInQueueRegistry` (`package-helpers.ts:674-776`),
  called from `installers/sap-integration.ts:74` and `installers/business-partner-portal.ts:379`, and
  listed for formatting at `:94` and `:407`. It opens `queue-registry.providers.ts` with
  `ctx.sourceFile(...)`, which throws when `queue-manager` is not installed.
- **The packager compensates for the coupling.** `scripts/packager/backend/queue-manager.mjs`
  rewrites the registry to an empty one and drops `queue-registry.spec.ts` and
  `queue-worker-concurrency.spec.ts` because they import SAP and portal code.
- **`ctx.install` is `pnpm --filter <workspace> add <specs>`** (`generator/handlers/back.handler.ts:507-517`).
  Only `installers/queue-manager.ts:19` installs `@nestjs/bullmq`, `bullmq@^6.5.1`,
  `@bull-board/api@~9.9.0` and `ioredis`. The SAP and portal code import `@nestjs/bullmq` and
  `bullmq`; no file under `backend/src` imports `ioredis` (it appears only in comments of the
  inspector adapter), and the reference `backend/package.json` does not list it.
- **The scaffold strips BullMQ.** `scripts/packager/backend/application.mjs` excludes
  `src/@config/bullmq` (line 51), stubs its barrel as `export {};` (lines 106-107) and deletes
  `@bull-board/api`, `@nestjs/bullmq` and `bullmq` from `package.json` (lines 179-181). It does not
  exclude `src/@aurora/modules/**` (only one authentication spec, line 53), so a new `@aurora` module
  ships in the scaffold.
- **Precedents in the codebase.** `ReportEngineModule.forFeature` (`@aurora/modules/report-engine/report-engine.module.ts:104`)
  provides a `ReportCubeContribution` marker by `useValue`; `ReportRegistry`
  (`report-registry.ts`) collects every marker through `DiscoveryService` and throws on a duplicate
  key. `KeyedHandlerRegistry` (`@aurora/modules/handler-registry/keyed-handler-registry.ts`) uses the
  same discovery. IAM collects `BoundedContextDeclaration` (from `@aurorajs.dev/core-back`) the same
  way; the skill `catalyst-cross-bounded-context-ports` names this the "declaration and collector"
  case, as opposed to a port.

## Goals / Non-Goals

**Goals:**

- A queue-owning bounded context states its queues once, in its own package, and nobody edits
  another package's file to make them known.
- `queue-manager` keeps its four tokens and their consumers byte-for-byte; only how the tokens are
  built changes.
- The packager stops rewriting `queue-manager` files, and the concurrency drift guard ships with the
  package that owns the workers instead of being dropped.

**Non-Goals:**

- Collapsing the four declaration sites of retention and concurrency into one. The declaration is
  built from the existing constants; `defaultJobOptions` and `@Processor` keep reading those same
  constants. No incident shows drift between them beyond what the moved guard already covers.
- Declaring the load sweep's own queue. It stays undeclared: it is the meter, not a workload.
- Showing concurrency in the frontend panel. The panel shows retention today, and the load read API
  already returns `concurrency` per snapshot; no UI change is in scope.
- Guarding the boot of `sap-integration` without `queue-manager`. It fails visibly at worker init
  (see Context); adding a check would be a safety net over a visible failure.
- Updating projects that installed these packages before this change.

## Decisions

### D1 — A data-only declaration module in `@aurora`, discovered by `queue-manager`

`backend/src/@aurora/modules/queue-declaration/` holds:

- `queue-declaration.types.ts` — `QueueDeclaration { name: string; concurrency: number; retention: { completed: QueueDeclarationRetentionWindow; failed: QueueDeclarationRetentionWindow } }`
  with `QueueDeclarationRetentionWindow { count?: number; age?: number }`. `completed`, `failed` and
  `concurrency` are required, so a missing entry is a type error at the declaration (the old
  "every queue has a retention entry" runtime check becomes a compile-time fact).
- `queue-declaration-contribution.ts` — `class QueueDeclarationContribution { constructor(readonly queues: readonly QueueDeclaration[]) {} }`.
  A class, not a string token, because `instanceof` needs a type to narrow on (same reason as
  `ReportCubeContribution`).
- `queue-declaration.module.ts` — `QueueDeclarationModule.forFeature(queues)` returns
  `{ module: QueueDeclarationModule, providers: [{ provide: QueueDeclarationContribution, useValue: new QueueDeclarationContribution(queues) }] }`.
  No `forRoot`, not `@Global`, no exports (discovery does not need them), no validation in
  `forFeature` (the type already requires every field; no incident asks for more).
- `index.ts` barrel, re-exported from `@aurora/modules/index.ts`; `README.md`.

**Name.** `QueueDeclarationModule` / `QueueDeclarationContribution` / `QueueDeclaration`: the module
is named for what it does (declare), not for its only collector (`queue-manager`), so a future
collector does not make the name lie. It mirrors `ReportEngineModule` / `ReportCubeContribution` /
`ReportCube` and the core-back `BoundedContextDeclaration` vocabulary used by the cross-BC skill.

**Where the type lives.** In `@aurora`, never in `@app/queue-manager`: the declaring BCs must not
import `queue-manager` (it may not be installed), and `@aurora` must not import `@app` (HR-PORTS-001).
`queue-manager`'s port types (`QueueRetentionPolicy`, `QueueManagerRetentionWindow`) stay as they are;
`QueueDeclaration['retention']` is structurally assignable to `QueueRetentionPolicy`, and the factory
checks it with `satisfies`, so no cast is needed (HR-ACL-001).

Alternatives considered, rejected: see the Architectural Artifact Gate, point 2.

### D2 — `queue-manager` builds its tokens from discovered declarations

`queue-registry.providers.ts` keeps exporting `QUEUE_REGISTRY_PROVIDERS`, now generic:

- A new token `QUEUE_DECLARATIONS_TOKEN` (in `queue-registry.token.ts`) is provided by a `useFactory`
  that injects `DiscoveryService`, keeps every `instance instanceof QueueDeclarationContribution`,
  flattens their `queues`, and throws when a name repeats (message names the queue and says names must
  be unique across the application). The collection logic is a pure function
  (`collectQueueDeclarations(instances: unknown[]): QueueDeclaration[]`, in
  `@app/queue-manager/shared/functions/`, two barrels) so it is unit-tested without Nest.
- `QUEUE_NAMES_TOKEN`, `QUEUE_RETENTION_TOKEN` and `QUEUE_CONCURRENCY_TOKEN` become `useFactory`
  providers that inject `QUEUE_DECLARATIONS_TOKEN` and map it. `QUEUE_REGISTRY_AGGREGATOR_TOKEN`
  keeps its factory over `QUEUE_NAMES_TOKEN` (the dedup becomes a no-op; it stays so the consumers
  and the token contract do not move).
- `QueueManagerModule` adds `DiscoveryModule` to its imports. The comments that say "currently
  [SAP_SYNC_QUEUE]" and "introduce a @Global registry service" are rewritten to the present state.

**Why a `useFactory` and not `onModuleInit`.** The consumers inject plain values at construction;
`ReportRegistry` can fill a map in `onModuleInit` because its consumers call methods later. A factory
keeps the four token contracts unchanged. The measured probe shows the factory already sees every
`useValue` contribution at DI time in either import order.

**Duplicate name → fail the boot.** Follows the `ReportRegistry` precedent (throws on a duplicate
cube key) and the IAM collector (a duplicate permission fails the boot). Two BCs naming one queue
would share one Redis queue and two workers; a silent dedup would hide it.

### D3 — Each BC declares in its own `@config/bullmq` queue module

`SapQueueModule` and `BusinessPartnerPortalQueueModule` add
`QueueDeclarationModule.forFeature([...])` to their `imports`, built from the constants of their
`*-queue.constants.ts`. Chosen over the BC's `@api/<bc>/<bc>.module.ts` (where report cubes go)
because the queue module already registers those same queues with the same retention constants: the
declaration sits in the one file where a queue is added, and the queue module ships with the package
(`QUEUE_CONFIG_FILES = ['constants', 'module', 'module.spec']` in both packagers). The declaration
array is exported as a named constant (`sapQueueDeclarations`,
`businessPartnerPortalQueueDeclarations`) so the module spec can assert it. Import through the barrel
(`@aurora/modules/queue-declaration/index.js`), not the root `@aurora/modules/index.js`, so the queue
module does not pull every framework module into its import graph (HR-BARRELS-005 allows a public
sub-barrel).

### D4 — The concurrency drift guard moves beside the declaration

`@app/queue-manager/queue-worker-concurrency.spec.ts` is deleted. Its assertion (each worker's
`bullmq:worker_metadata.concurrency` equals the declared concurrency of the queue in its
`bullmq:processor_metadata.name`) moves into `@config/bullmq/sap-queue.module.spec.ts` (two SAP
workers) and `@config/bullmq/business-partner-portal-queue.module.spec.ts` (seven portal workers),
asserting against the exported declaration arrays. It keeps its place because the requirement
"Worker concurrency has a single declaration per queue" depends on it and the four declaration sites
still exist; it is moved, not new. It now ships with its package instead of being dropped by the
packager. `queue-registry.spec.ts` is rewritten generic: it compiles `QUEUE_REGISTRY_PROVIDERS` with
fake `forFeature` contributions (import order both ways, duplicate name, empty) instead of asserting
SAP names, so it also ships with `queue-manager`.

### D5 — The CLI stops editing `queue-manager` and installs the runtime per package

- Delete `registerQueuesInQueueRegistry`, `QueueRegistration` and `unwrapExpression` (measured: its
  only callers are inside `registerQueuesInQueueRegistry`) from `package-helpers.ts`, with
  `test/generator/packages/package-helpers.queue-registry.test.ts`, and drop any import of `Node`
  that becomes unused.
- `installers/sap-integration.ts` and `installers/business-partner-portal.ts`: drop the `QUEUES` arrays,
  the registry call and `src/@app/queue-manager/queue-registry.providers.ts` from the formatted
  files; call `ctx.install(BULLMQ_RUNTIME_DEPENDENCIES)`.
- `BULLMQ_RUNTIME_DEPENDENCIES = ['@nestjs/bullmq', 'bullmq@^6.5.1']` is one exported constant in
  `package-helpers.ts`; `installers/queue-manager.ts` installs
  `[...BULLMQ_RUNTIME_DEPENDENCIES, '@bull-board/api@~9.9.0', 'ioredis']`. One list of specifiers means
  the three installers can never ask pnpm for different ranges of the same package. `ioredis` is not
  added to the BC installers: they do not import it.
- Banners of both installers: `queue-manager` is still required, in any position; without it the
  backend fails at boot (spec `package-installer-cli`).
- Installer tests stop seeding `EMPTY_REGISTRY`; they assert that no `@app/queue-manager` file is
  created or touched, that `install` received the BullMQ specifiers, and that the `@config/bullmq`
  barrel is the same whichever of `queue-manager` / the BC installer runs first.

**Idempotency of `ctx.install`.** `pnpm add` of a package already in `dependencies` re-resolves the
given specifier and rewrites the entry; with `bullmq@^6.5.1` the entry stays `^6.5.1`. With the bare
`@nestjs/bullmq` it resolves the `latest` dist-tag, exactly as `queue-manager` does today. Sharing one
constant keeps the result the same whichever installer runs last. Not measured here: whether `latest`
of `@nestjs/bullmq` has moved past 12.x (see Open Questions).

### D6 — Packager and scaffold

- `scripts/packager/backend/queue-manager.mjs`: delete `NEUTRAL_QUEUE_REGISTRY_PROVIDERS` and
  `neutralizeSapCoupling()`; the registry and both specs ship as the reference holds them. Its header
  comment is rewritten. `application-template-imports.test.mjs` ("each QUEUE_*_TOKEN has a provider")
  keeps passing because the new `QUEUE_DECLARATIONS_TOKEN` is provided too.
- `application.mjs`: no change. The new `@aurora` module is not excluded and imports nothing that the
  scaffold strips; verified after re-running it (no `bullmq`/`@nestjs/bullmq`/`ioredis` import under
  the scaffold's `src/@aurora`, no such dependency in its `package.json`, `@config/bullmq/index.ts` is
  `export {};`).
- Re-run the packagers (`application`, `queue-manager`, `sap-integration`, `business-partner-portal`)
  so the tracked mirror under `packages/cli/src/templates/` matches; `cli-template-drift-check.yml`
  is the gate (HR-ARTIFACTS-001).

### D7 — Documentation

- `backend/src/@aurora/modules/queue-declaration/README.md` (what a declaration holds, where the call
  goes, the `useValue` constraint, uniqueness, what does not belong).
- `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`, section "Declaration and
  collector vs port": add queues as a declaration case with a link to the README. This is the skill
  that already teaches the pattern; `catalyst-project-structure` gets one router line in its
  "Where does it go?" tree pointing to the same README. Then regenerate `.claude/skills/REGISTRY.md`
  with `catalyst-update-skill-registry`.
- `blueprint/queue-manager/CONTEXT.md`: the "Registry" rule, the `queue` aggregate note and the "Used by"
  line describe declarations instead of `queue-registry.providers.ts`. The sweep-queue statement
  stays true (it is not declared).
- `blueprint/business-partner-portal/business-rules/supplier-document.md`, BR-BPP-SUPPLIER-DOCUMENT-007
  `### Implementa`: repoint the `queue-registry.providers.ts` bullet to the portal queue module that
  now declares the queue (a path fix, allowed in place; `pnpm br:generate && pnpm br:validate`).

### D8 — Test strategy and runners

TDD for every hand-written piece, failing test first:

- Backend (`pnpm --filter aurora-back test -- <file>` scoped to the spec under work; vitest):
  `queue-declaration.module.spec.ts` (forFeature provides one contribution by `useValue`; a test
  module with only a declaration compiles and closes), `queue-manager-collect-queue-declarations.function.spec.ts`
  (flatten, ignore non-markers, throw naming the duplicate), `queue-registry.spec.ts` (real
  `QUEUE_REGISTRY_PROVIDERS` + `DiscoveryModule` + fake contributions, both import orders, empty),
  the two `@config/bullmq/*-queue.module.spec.ts` (declarations equal the constants; every worker's
  concurrency equals its declaration). A static check that no file under
  `@aurora/modules/queue-declaration/` imports `bullmq`, `@nestjs/bullmq`, `ioredis`, `@app/`,
  `@api/`, `@bridges/`, `@config/` lives in the module spec.
- CLI (`pnpm cli:test`, mocha; scope a file with `pnpm --dir packages/cli exec mocha --forbid-only <file>`):
  installer tests for both orders and for the install specifiers.
- Packager (`pnpm test:packager`).
- Each new test is checked against "would it fail if I broke the logic": e.g. the drift spec must fail
  when a worker's `concurrency` is set to 2.

## Architectural Artifact Gate — `QueueDeclarationModule`

`QueueDeclarationModule` is a new framework module under `backend/src/@aurora/modules/` and a new
convention that every future queue-owning bounded context is expected to follow. It is an
architectural artifact.

### 1. Reason, with evidence

`catalyst add sap-integration` and `catalyst add business-partner-portal` modify a file owned by
another package: `registerQueuesInQueueRegistry` (`packages/cli/src/generator/packages/package-helpers.ts:674-776`)
opens `src/@app/queue-manager/queue-registry.providers.ts` with ts-morph and appends names, retention
and concurrency entries (`installers/sap-integration.ts:74`, `installers/business-partner-portal.ts:379`).
When `queue-manager` is not installed the file does not exist and `ctx.sourceFile` throws, so the
order of `catalyst add` is forced. The same coupling forces the packager to rewrite the registry and
drop two specs (`scripts/packager/backend/queue-manager.mjs:104-117`), so the published
`queue-manager` is not the code that is tested in the reference backend. Nest has no `multi: true`
custom token (`queue-registry.token.ts:8-10`), so a bounded context cannot add to `queue-manager`'s
tokens from its own module without a discovery mechanism.

### 2. Conflicts and existing coverage, mechanism by mechanism

- **`ReportEngineModule.forFeature` (`@aurora/modules/report-engine`).** Same shape (marker by
  `useValue` + discovery), but it is the report engine: its `forFeature` validates cubes and its
  `forRoot` owns a database pool. Putting queues in it would couple two unrelated features. Reused as
  the pattern, not as the module.
- **`handler-registry` (`KeyedHandlerRegistry` + `@Handler`).** Discovers decorated injectable
  classes keyed by a string, for dispatching calls. A queue declaration is data, not a handler; a
  decorator would need a class per queue. Does not fit.
- **`BoundedContextDeclaration` (core-back) collected by IAM.** The closest precedent, but it lives in
  `@aurorajs.dev/core-back`, a framework package that is never changed on this path
  (`SUPERVISED_ONLY_PATHS`) and is versioned separately; queue declarations are a concern of the
  application scaffold (`@aurora`), where the other `forFeature` modules live. Reused as the
  vocabulary.
- **The current ts-morph registry.** The thing being removed: it is the coupling (point 1).
- **`@config/bullmq` queue modules.** They are where each BC registers its queues, and they are where
  the declaration call goes (D3). But `@config/bullmq` is stripped from the scaffold and imports
  `@nestjs/bullmq`, so it cannot host the shared type and module that every package compiles against.
- **A static global array (a module-level `const` pushed into at import time).** Depends on ES module
  evaluation order and on whether a file was imported, is invisible to Nest's DI, and leaks state
  between test modules. Rejected.
- **A `@Global` registry service that BCs call (the old token comment's "future work").** Each BC
  would import or inject a `queue-manager` provider, which recreates the dependency on
  `queue-manager` being installed. Rejected.

Conclusion: no existing artifact covers a data-only, order-free, per-BC declaration that compiles in
the scaffold without `queue-manager`.

### 3. Impact on the architecture

- **Changes now:** one new `@aurora` module (four small files + README); `queue-manager` builds four
  tokens by discovery and imports `DiscoveryModule`; two queue modules gain one import; the CLI loses
  one helper; the packager loses one rewrite.
- **Constrains from now on:** every bounded context that adds a BullMQ queue MUST declare it with
  `QueueDeclarationModule.forFeature` or the panel and the load sweep will not see it. Declarations
  MUST be `useValue` (static data known at module definition); a contribution built by a factory
  (for example from `ConfigService`) would be invisible. Queue names MUST be unique across the
  application. Unlike core-back's `BoundedContextDeclaration`, the marker class lives in the
  application source, not in an npm package, so two installed copies breaking `instanceof` cannot
  occur.
- **Cost to maintain:** a type, a marker class and a static method, with no runtime logic of their
  own; the logic (collection, duplicate check) lives in `queue-manager`.
- **Cost to remove:** delete the module, revert `queue-manager` to a static list or another
  mechanism, and remove one import from each queue module.

### 4. Documentation for future AI executions

- **Belongs in the module:** the `QueueDeclaration` type, the `QueueDeclarationContribution` marker,
  `QueueDeclarationModule.forFeature`. Plain data only.
- **Does NOT belong:** the BullMQ connection, `registerQueue`, workers, job options (attempts,
  backoff), Redis clients, the collector or any panel logic (those stay in `queue-manager`), any
  import of `bullmq`, `@nestjs/bullmq`, `ioredis`, `@app`, `@api`, `@bridges`, `@config`.
- **Where:** `backend/src/@aurora/modules/queue-declaration/README.md`, beside the module.
- **Pointers:** `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` ("Declaration
  and collector vs port") and one router line in `backend/.claude/skills/catalyst-project-structure/SKILL.md`.

### 5. Consent

**Creation is pending explicit human consent.** No file of the module is to be written until the
owner approves this artifact after reading points 1-4. If consent is not given, the change does not
proceed as designed and the need is recorded as a deferred follow-up on T-346.

## Risks / Trade-offs

- [A future declaration built with a factory is silently invisible] → The README and the skill state
  the `useValue` constraint; `forFeature` takes the array as an argument, so the natural call is
  already static.
- [A project scaffolded before this change receives the new `sap-integration` files] → Its scaffold
  lacks `@aurora/modules/queue-declaration`, so the queue module fails to compile: a visible failure,
  no guard. Updating installed projects is out of scope (REMOVED requirement's migration note).
- [The bare `@nestjs/bullmq` specifier resolves `latest` at install time] → Pre-existing behavior of
  `queue-manager`; sharing one constant keeps the three installers consistent. See Open Questions.
- [`sap-integration` installed without `queue-manager` boots into `Worker requires a connection`] →
  Accepted by design: a visible failure, named in the banner; no guard.
- [Discovery cost at boot] → One pass over the providers, as `ReportRegistry` and the IAM collector
  already do.

## Migration Plan

No data migration. Ship in one PR: framework module, `queue-manager` rewrite, BC declarations, CLI,
packager, mirror, docs. Rollback is reverting the PR; the static registry returns with it.

## Open Questions

- Whether the `latest` dist-tag of `@nestjs/bullmq` is still 12.x when a consumer runs `catalyst add`
  (not measured; pre-existing with `queue-manager`). Pinning it would be a separate decision with its
  own evidence.
- `scaffold-build-check.yml` installs `queue-manager` before `sap-integration`; exercising the
  reverse order in CI would need a workflow change outside this change's files. The installer tests
  cover both orders.
