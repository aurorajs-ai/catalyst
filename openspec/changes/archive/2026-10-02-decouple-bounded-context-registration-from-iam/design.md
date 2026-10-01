## Context

See proposal.md, section Why, for the cycle (D5 below). The current state was measured on 2026-10-01:

- 17 of the 20 seeders under `backend/src/@api/*/` inject `IAM_BOUNDED_CONTEXT_SEEDER` and
  `IAM_PERMISSION_SEEDER`. Of those, 13 do nothing else: automation, common, dashboard, fiscal, fixture,
  hub, iam, northwind, partner, queue-manager, sap-integration, tools, and the hand-written
  storage-account. The other 4 seed more:
  - `business-partner-portal`: key-values through `TOOLS_KEY_VALUE_SEEDER`.
  - `o-auth`: the `oAuth.impersonation.privilegeDenylist` key-value.
  - `production-planning`: key-values, plus processes through
    `ProductionPlanningCreateProcessesHandler`.
  - `reporting`: report categories and `ReportingSystemReportLoaderService.load()`.
- Every one of the 17 awaits the bounded-context upsert and then calls the permission upsert with
  `void` (fire-and-forget). `iam-bootstrap.seeder.ts` documents the consequence: on a cold first boot,
  the admin role may end with no permissions, and it heals on the second boot.
- The two seeder tokens have no consumer outside those 17 seeders, their own adapters and bridges,
  `bridges.module.ts`, `wireBridgesModule`/`authBridgesProvidersBarrel`
  (`packages/cli/src/generator/packages/package-helpers.ts`), `scripts/packager/backend/application.mjs`
  and the packaged mirrors. `IAM_*_WRITER` (used by `hub-per-app-permission.seeder.ts`) is a different
  port and stays.
- Nest 12 lifecycle, read in `@nestjs/core`. `DrizzleMigrationsRunner` migrates in `onModuleInit`, and
  `NestApplicationContext.init()` runs `callInitHook()` and then `callBootstrapHook()`. So every
  `onApplicationBootstrap` runs after every migration.
  - Modules are visited one at a time, deepest in the import tree first.
  - Inside a module, providers are grouped by `hierarchyLevel` and the levels run in ascending order.
    Each level is awaited before the next, and providers within a level run under `Promise.all`.
    `hierarchyLevel` is the provider's DI depth: the maximum level among its dependencies, plus one.
- Precedent for discovery: `ReportRegistry` (`@aurora/modules/report-engine/report-registry.ts`)
  collects `ReportCubeContribution` instances through `DiscoveryService.getProviders()` and an
  `instanceof` check. Each bounded context contributes from its own module through
  `ReportEngineModule.forFeature`.
- The CLI's scaffold (`packages/cli/src/templates/backend/application`) does not compile today: its
  aggregators import modules that `@app` does not ship (T-176). Booting a fresh scaffold is T-225.

## Goals / Non-Goals

**Goals:**

- Remove the `tools → identity` arrow, and the same arrow from every other bounded context, without
  adding any optional dependency.
- Make IAM registration deterministic within one boot: no fire-and-forget.
- Ship `tools` as its own package (backend and frontend), and inside backend identity.

**Non-Goals:**

- Moving key-value seeding into the declaration. Key-values are `tools` data. The `identity → tools`
  arrow is a real dependency (D5) and keeps its port.
- Automatic permission-to-role grants. Assignment stays manual, and `roleIds` passes through as each
  seed declares it.
- A generic collector in core-back. IAM is the only consumer today (D2).
- Structural scaffold clean-up, the CI build job and the release warning. These belong to T-176. The
  non-interactive `add` is now defined here (D11). Booting a fresh scaffold belongs to T-225.
- `catalyst new`. It already copies the monorepo, `backend/application` and `frontend/application`
  (`monorepo.handler.ts`), and this change does not alter it.
- The future `entra-id` package.
- Pruning the `iam` package of adapters for bounded contexts the CLI does not distribute
  (`iam-operator-account-reader.adapter.ts`). That is T-176 D4.

## Decisions

### D1 — Contract: `BoundedContextDeclaration` in core-back (owner decision)

The contract is a class in `packages/core-back/src/domain/` with readonly
`boundedContexts: SeederBoundedContext[]` and `permissions: SeederPermission[]`. It reuses the types at
`aurora.types.ts:104-118`, and it is exported from the package root. Each BC module provides
`{ provide: BoundedContextDeclaration, useValue: new BoundedContextDeclaration(boundedContexts, permissions) }`.
The values come from its existing `@app/<bc>/<bc>.seed.ts`.

- **Why a class, not a Symbol token:** `DiscoveryService` gives back instance wrappers. A class lets the
  collector narrow them with `instanceof`, which is the same mechanism `ReportCubeContribution` uses.
  A multi-provider Symbol token does not exist in Nest. Several modules can each provide the class
  token, because each module owns its own provider.
- **Why core-back, not `@aurora` like `ReportCubeContribution`:** the generated BC module imports the
  class, so it is part of the generation contract, and the generator already imports from core-back
  (`it.config.AURORA_CORE_BACK`). The two element types already live there. `@aurora` is per-project,
  editable infrastructure, so a generated import against it would bind the template to a file each
  project may change.
- **Cost:** a new core-back MINOR (4.5.0). The scaffold's core-back floor in
  `scripts/packager/backend/application.mjs` rises to `^4.5.0`, with a comment entry, following the
  file's "raised per feature" convention. The core-back release itself follows the repository's usual
  post-merge `pnpm release:core-back`.
- **Scope of the contract:** bounded contexts and permissions only (proposal; spec
  `bounded-context-declaration`). The class doc comment states the D6 boundary.
- Rejected: **a neutral port in the scaffold with an empty adapter.** It would be a no-op adapter that
  quietly switches the feature off when IAM is missing, which golden rule 2 forbids.
- Rejected: **`@Optional()` injection of the IAM seeder ports.** It is the same safety net, and it keeps
  the import of `@bridges/iam`, so the cycle stays.

### D2 — Collector in IAM, awaited, at `onApplicationBootstrap` (owner decision; ordering measured)

`IamBoundedContextDeclarationCollector`
(`backend/src/@app/iam/shared/services/iam-bounded-context-declaration-collector.service.ts`, with
`shared/services/index.ts` and a re-export from `shared/index.ts`) is a provider of `IamModule`, and is
not exported. `IamModule` adds `DiscoveryModule` to its `imports`. In `onApplicationBootstrap` it does
four things:

1. It walks `DiscoveryService.getProviders()` and keeps every instance that is a
   `BoundedContextDeclaration`.
2. It concatenates all `boundedContexts` and calls `IamCreateBoundedContextsHandler.main(all,
   { timezone: process.env.TZ, repositoryOptions: { conflictTarget: ['root'], conflictUpdateFields:
   ['name', 'sort', 'isActive'] } })`, and awaits it.
3. It does the same with all `permissions` through `IamCreatePermissionsHandler.main`, with
   `conflictTarget: ['name']` and `conflictUpdateFields: ['boundedContextId']`, and awaits it.
4. With zero declarations, it makes no call.

The options and handlers are the ones the removed adapters passed.

- **Why one merged upsert per table, not one per declaration:** permission names carry their BC
  prefix. If two declarations collide on a name, a per-declaration upsert would quietly re-parent the
  first permission to the second BC. In one statement, Postgres rejects the duplicate instead
  (`ON CONFLICT DO UPDATE command cannot affect row a second time`, the boot failure already measured
  in the `catalyst-cli` skill). A real conflict therefore stays visible (golden rule 2). The merged
  order also writes every BC before any permission.
- **Why `onApplicationBootstrap`, not `onModuleInit` like `ReportRegistry`:** migrations run in
  `onModuleInit`, in module-distance order. A write in `onModuleInit` could reach the database before
  the migrations of a cold boot. Discovery itself is safe in either hook, because every provider is
  instantiated before any hook runs.
- **No try/catch:** a failed write rejects `onApplicationBootstrap` and fails the boot. Today a rejected
  `void` permission upsert is an unhandled rejection, so it is no less fatal, only less legible. The
  collector exists only where IAM exists, which is the "IAM decides" half of golden rule 1.
- **Ordering against `IamBootstrapSeeder`, measured, and not guaranteed by this change.** Both are
  providers of `IamModule`, so Nest orders them by `hierarchyLevel` (DI depth). Neither depends on the
  other, so their relative level comes from incidental dependency depth: they may share a level and run
  under `Promise.all`. What the change does guarantee is narrower. Every BC is written before any
  permission, both writes complete inside the collector's own hook, and every other module's
  `onApplicationBootstrap` that runs later, by module distance, sees the rows. The admin role
  attachment in `IamBootstrapSeeder.seedPermissionRoles()` keeps its documented self-healing contract
  (a second boot completes it). Its doc comment is rewritten to describe this mechanism, replacing the
  `void` explanation.
  - Rejected: **making `IamBootstrapSeeder` inject the collector** so its level is strictly higher,
    which Nest awaits first. That is a real guarantee from the hook mechanism, but it is a dependency
    used only for ordering, and the only incident behind it is the accepted, logged second-boot heal
    (golden rule 3). Recorded so that it is not re-derived. If a cold first boot without a second boot
    becomes a requirement, this is the measured lever.
- **Why IAM, not core-back:** IAM is the one consumer today. A generic collector in core-back would be
  an abstraction with no second user (golden rule 3).

### D3 — What is removed, and what remains in the four mixed seeders

Removed:

- the 13 single-purpose seeders, and their providers in each `<bc>.module.ts`;
- the template `packages/cli/src/templates/codegen/backend/@api/__bounded_context_name__.seeder.ts.eta`;
- the seeder ports, tokens and adapters under `backend/src/@bridges/iam/{bounded-context,permission}/`
  (keeping the writer ports and adapters in the same folders), their entries in the `ports/` and
  `adapters/` sub-barrels, and their registration and export in `IamModule`;
- `@bridges/providers/iam-{bounded-context,permission}-seeder.bridge.ts` and their barrel lines;
- their entries in `bridges.module.ts`;
- their entries in `wireBridgesModule`/`authBridgesProvidersBarrel`;
- their copy lines in `scripts/packager/backend/iam.mjs`, and their clean-steps in
  `scripts/packager/backend/application.mjs`;
- the regenerated mirrors under `packages/cli/src/templates/backend/packages/{iam,o-auth,hub,queue-manager}`.

The template change is in `__bounded_context_name__.module.ts.eta`. Lines 7 and 15 import and provide
`<Bc>Seeder`. They become an import of `BoundedContextDeclaration` from `it.config.AURORA_CORE_BACK`,
an import of `boundedContexts` and `permissions` from `${APP_CONTAINER}/<bc>/<bc>.seed.js`, and the
declaration provider. The eta whitespace rules apply. The seed template does not change.

What remains in each mixed seeder. Each loses both IAM injections, the two `seedAll` calls and the
`@aurora-catalyst-generated` header, because no template renders it any more:

| Seeder | Remains |
| --- | --- |
| `business-partner-portal.seeder.ts` | `TOOLS_KEY_VALUE_SEEDER.seedAll(keyValues, { conflictTarget: ['id'], conflictUpdateFields: ['key','type','description'] })` |
| `o-auth.seeder.ts` | the same key-value call, for the impersonation deny-list key, with its F2 comment |
| `production-planning.seeder.ts` | the key-value call and `createProcessesHandler.main(processes, …)`. Its `// ignored file` marker and `#region` blocks stay |
| `reporting.seeder.ts` | `seedReportCategoriesService.seedAll(reportCategories)` and `systemReportLoader.load()`, inside their `#region` |

Old generated seeder files are not deleted by `catalyst generate`, so the tasks delete them explicitly.
Their lock-file entries need no edit: `mergeLockFiles` drops an entry whose file no longer exists on
the next regeneration. It keeps the entries of the four remaining files, which is harmless because no
template renders them.

### D4 — Packaging: `tools` as its own package and as a member of identity (owner decision, option A)

- The single catalog (D11) gains `{ name: 'Tools', packageFolder: 'tools', halves: ['back', 'front'] }`.
- `identity` becomes `members: ['iam', 'o-auth', 'tools']`. Reason: `o-auth` reads `tools` at runtime,
  so identity → tools is a real dependency, and both halves of each member are installed (D10).
- `copyDirRecursive` skips existing files, so installing `tools` and then identity overwrites nothing.
- **Backend wiring is one shared function**, `wireToolsBackend(ctx)` in `package-helpers.ts`. It is
  called by the rewritten `installers/tools.ts` and by `installers/identity.ts`. It does the following,
  idempotently:
  - it adds `ToolsModule` to `BridgesModule.imports`;
  - it adds the four `tools*Bridge` consts to `providers`;
  - it adds the four `TOOLS_*` tokens to `exports`, imported from `@bridges/tools/{key-value,custom-field,custom-field-entity}/index.js`
    (HR-BARRELS-002);
  - it ensures the four re-export lines in `@bridges/providers/index.ts`;
  - it registers `tools` in the two Drizzle aggregators.

  `ToolsModule` goes through `BridgesModule` only, as `IamModule` and `OAuthModule` do in the identity
  wiring. The stale `declareBackPackageModule(..., '@app/modules/tools/tools.module.js')` is dropped.
- **Providers barrel becomes additive.** Measured: `authBridgesProvidersBarrel` overwrites
  `@bridges/providers/index.ts` with fixed content, so identity installed after `tools` would drop the
  `tools` re-exports. It is replaced by an `ensureBridgesProvidersExports(cwd, files)` helper that
  appends only the missing `export * from './<file>.js';` lines. Identity calls it with its three files,
  and the `tools` wiring with its four.
- **`wireBridgesModule` iam-token specifier.** With the seeder tokens gone, the
  `@bridges/iam/index.js` import keeps only `IAM_CLIENT_READER`, and that barrel does not exist in the
  `iam` package (measured, `ls backend/src/@bridges/iam`). The rewritten line imports it from
  `@bridges/iam/client/index.js`. This is T-176 D4's third bullet. It is done here because this change
  rewrites the same statement.
- **Drizzle aggregators.** The back-installer context gains a `codeWriterFor(boundedContextName)`
  factory, the same as the frontend one in `front.handler.ts`. `wireToolsBackend` then drives the
  existing `registerBcInDrizzleAggregation('tools')`, and `registerModuleInFieldSchemaRegistry` for the
  seven aggregates:
  - `ToolsCustomFieldDefinition`, `ToolsCustomFieldEntity`, `ToolsCustomFieldGroup`,
    `ToolsCustomFieldOption`, `ToolsKeyValue`, `ToolsMigration`, `ToolsProcedure`.

  `registerModuleInFieldSchemaRegistry` reads only `boundedContextName`, `moduleName`, `aggregateName`
  and `hasCustomFields`. Its parameter narrows to `Pick<ModuleDefinitionSchema, …>` of those four
  fields, so the installer passes real values with no cast (HR-ACL-001 spirit). Without this
  registration the `tools` tables are absent from `auroraDrizzleSchema`, and no `tools` query can run.
  Both helpers are idempotent by BC or aggregate name, and they are no-ops when the anchor file is
  missing.
- **Frontend wiring is one shared function**, `wireToolsFrontend(ctx)` in `front-package-helpers.ts`.
  It is called by the new `installers/front/tools.ts` and by `installers/front/identity.ts`. It does
  the following, idempotently:
  - it drives the three `CodeWriter` routing methods for `tools` (route, navigation, icons);
  - it binds `CustomFieldCatalogService` to `CustomFieldCatalogToolsAdapter` in `aurora.provider.ts`.

  The binding is measured: `scripts/packager/frontend/application.mjs` strips it from the scaffold, and
  the `catalyst-tools` skill says an app that adds `tools` must add it by hand. That sentence of the
  skill is updated. The frontend half of `catalyst add identity` copies the frontend `tools` tree with
  the other members. The frontend identity installer keeps its per-member loop for `iam` and `o-auth`,
  then calls `wireToolsFrontend`. Its format pass already covers the four shared files the tools wiring
  touches.
- **Packager.** `scripts/packager/backend/tools.mjs` has the `iam.mjs` shape. It copies `@api/tools`,
  `@app/tools`, `@bridges/tools`, the four `@bridges/providers/tools-*.bridge.ts` files, and the
  optional acceptance tests and Postman collection. `scripts/packager/frontend/tools.mjs` has the
  `queue-manager.mjs` shape. It copies `apps/tools` and `public/i18n/tools`. `publish.mjs` discovers
  both by glob.
- Rejected: **`tools` only inside identity.** An application without IAM could not install it, which is
  the case this change unblocks.
- Rejected: **`tools` only standalone.** `catalyst add identity` alone would not compile, because
  `o-auth` imports `@bridges/tools/key-value/ports`.

### D5 — The cycle being broken

```
tools    --(seeder injects IAM_*_SEEDER)----------> identity   ← removed by the declaration
identity --(o-auth reads TOOLS_KEY_VALUE_CONFIG)--> tools      ← real runtime dependency, kept
```

After the change, a grep of `@bridges/iam` over `backend/src/@{api,app,bridges}/tools` finds nothing,
and `o-auth`'s use of `@bridges/tools/key-value/ports` is unchanged.

### D6 — The declaration becomes the reference pattern for "hand data, expect no answer"

The boundary (spec `cross-bc-ports`):

- A BC that **only hands data** to another BC and expects no answer, such as BC and permission
  registration or report cubes, uses a declaration and a collector.
- A BC that **needs an answer at runtime**, such as `o-auth` reading the impersonation deny-list, uses a
  port and an adapter. The dependency is real, and it is declared in the package.

HR-BRIDGES-002 governs where a cross-BC behavioral dependency lives. A declaration creates none: the
contributing BC imports core-back, and IAM imports core-back and itself. So the rule is honored and not
amended. The boundary is documented in a new section of
`backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`. That section replaces the
seeder ports as the skill's canonical write-port example. `TOOLS_KEY_VALUE_SEEDER` and `IAM_*_WRITER`
remain the live write-port examples. The same boundary goes into the core-back class doc comment.
`backend/.claude/skills/catalyst-tools/SKILL.md` stops citing the IAM seeder ports as "the same pattern"
in its `TOOLS_KEY_VALUE_SEEDER` section. Both skills have tracked copies under
`packages/cli/src/templates/backend/application/.claude/skills/`, measured. The mirror is regenerated
by the packager, then `catalyst-update-skill-registry` runs.

### D7 — Test strategy and runners (TDD, Complex tier)

| Unit | Test, written first | Runner |
| --- | --- | --- |
| `BoundedContextDeclaration` | Holds both lists by reference, readonly. Exported from the package root. | `pnpm --filter @aurorajs.dev/core-back test` |
| IAM collector | (a) Zero declarations → neither handler called. (b) Two declarations → one BC call with the concatenation and the exact `repositoryOptions`, then one permission call. The permission call starts only after the BC promise resolves, asserted with a deferred promise. (c) A rejected BC write → `onApplicationBootstrap` rejects and permissions are never written. (d) A non-declaration provider is ignored. `DiscoveryService` is mocked with literal wrappers. | `pnpm --filter aurora-back test` |
| Module template | Render for `tools`: imports `BoundedContextDeclaration` from core-back and `boundedContexts, permissions` from the seed. Provides the declaration. No `ToolsSeeder`. Update the `excluded-create-baseline` goldens (`iam.module.ts.golden` changes, `iam.seeder.ts.golden` is deleted). Generation emits no `<bc>.seeder.ts`. Retarget the seeder-template part of `seeder-dedup-by-natural-key.test.ts`, keeping its seed-id assertions. | `pnpm cli:test` |
| `add` command and catalog (D11) | The command parses `catalyst add [PACKAGE]` with no `scope`: a positional package installs without a prompt, no argument prompts once from `PACKAGES`, and an unknown package (including `back`/`front`) fails before any copy and lists the valid packages. The catalog test pins `PACKAGES` exactly (four entries, `halves` required and non-empty, no `iam`/`o-auth` entry) and checks that `BACK_PACKAGES`/`FRONT_PACKAGES` are gone. Dispatch tests: (1) every declared workspace is validated before any copy; (2) the backend half runs before the frontend half; (3) a backend failure stops the frontend half; (4) a `['back']` package never reads `frontend/` even when a frontend template directory exists; (5) `identity` copies six trees and runs both installers in order; (6) `tools` copies both halves. `--force` and `--verbose` reach both halves. | `pnpm cli:test` |
| Installers | `wireBridgesModule` without seeder entries and with the `client` barrel specifier (`package-helpers.bridges.test.ts`). Additive barrel (`package-helpers.barrel.test.ts`): identity after tools keeps the tools lines. `wireToolsBackend`: wiring, aggregators, idempotency. `back-handler-meta-package.test.ts` and `front-handler-meta-package.test.ts`: each half of identity copies three members. `wireToolsFrontend` and its two callers: routes, nav, icons and binding, idempotent, with tools installed first and identity second. | `pnpm cli:test` |
| Packager | `tools.mjs` publishers produce the trees. Mirror drift empty after a second run. | `pnpm test:packager` |
| Integration | Reference backend boots with IAM: every declaring BC and its permissions exist after boot. Grep gates of the spec scenarios. | `pnpm --filter aurora-back test` plus a boot of the reference backend |

CLI-generated BC modules carry the `@aurora-catalyst-generated` header and are not TDD'd. The `.eta`
output is.

### D8 — Security surface

The diff changes how permissions reach IAM, which is permission wiring. `/security-review` runs before
the verification gate. The points it must confirm:

- The collector writes only what code declares.
- No request path reaches the collector.
- `roleIds` grants nothing new, because every seed declares `[]` (BR-IAM-ROLE-003, case 15).
- The removal of the IAM seeder ports opens no unauthenticated write path.

### D9 — AC1 is verified structurally (owner decision, 2026-10-01)

AC1 of Backlog task T-234 originally read "catalyst new plus only tools compiles and boots". That cannot
be demonstrated inside this change. The bare scaffold does not compile until T-176, and booting is
T-225, while T-176 depends on this change. The owner rewords AC1 as a structural check. On a
`catalyst new` + `catalyst add tools` assembly, with no identity,
`nest build` reports no error in any `tools` file, in `@bridges/providers`, or in the `tools` entries of
`bridges.module.ts` and the aggregators. `catalyst add tools` adds no error over a bare `catalyst new`
(error sets compared by file, code and message), and no error comes from the removed `IAM_*_SEEDER`
ports. The bare scaffold template already carries `IAM_TENANT_WRITER`/`IAM_ACCOUNT_PROVISIONER`
bridges whose IAM modules it does not ship; those 4 errors belong to T-176's structural cleanup of
`bridges.module.ts` (owner decision, 2026-10-01). The full
compile is closed by T-176's CI job, and the boot by T-225. The Backlog task text is updated outside
this change.

### D10 — A BC installed in the backend has its frontend installed too (owner rule), by construction

The owner's rule is mandatory without exception. It holds by construction through D11: one catalog
entry lists a package's members once, and one `catalyst add <package>` installs every declared half of
every member. There are no longer two lists to keep in step.

The rationale is the rule itself, not a code-level dependency. The frontend `tools` tree imports
neither `iam` nor `o-auth` (measured), and that does not change the decision. Golden rule 1 holds,
because the package entry is the declaration: the CLI installs exactly the members and halves the entry
lists, and infers nothing.

### D11 — One `catalyst add <package>` command and one catalog with declared halves (owner decision)

Measured state:

- `packages/cli/src/commands/add/index.ts` takes a required `scope` (`back`|`front`).
- It prompts from `BACK_PACKAGES` or `FRONT_PACKAGES` and calls `addBackPackage` or `addFrontPackage`.
  Each of those runs its own root guard, member copy and installer (`installers/<pkg>.js` or
  `installers/front/<pkg>.js`).
- The two catalogs differ only by `authorization-code`, which is back-only. Its template ships only
  `src/@api/authorization-code`, and there is no frontend app for it.

**Command.** `catalyst add [PACKAGE] [-f|--force] [-v|--verbose]`:

- `PACKAGE` is an optional oclif positional argument, validated against `PACKAGES[].packageFolder`.
- When it is given, no prompt opens, so the command runs in a non-TTY shell. When it is omitted, one
  `@inquirer/select` lists `PACKAGES`.
- An unknown name fails before anything is copied, and lists the valid packages. `back` and `front` are
  unknown names, so an old invocation fails loudly instead of being reinterpreted.
- The flags keep their meaning and are passed to both halves.
- Positional rather than `--package`, for the reason T-176's D5 gave: the package is what the command
  adds.

**Catalog.** `PACKAGES` in `domain/config.ts` replaces `BACK_PACKAGES`/`FRONT_PACKAGES`.
`PackageDefinition` gains a required `halves: readonly PackageHalf[]` (`type PackageHalf = 'back' |
'front'`):

- **Declared at the package level, not per member (YAGNI).** No meta-package today has a member with
  only one half, and `authorization-code` is single-member. Per-member halves become necessary only if
  a meta-package ever includes a back-only member. That is the trigger to revisit.
- **Required, with no default.** A missing value fails type-checking instead of defaulting to "both"
  (golden rule 1).
- **The CLI never probes `templates/frontend/packages/<x>`** to decide whether a half exists.

The table is in the spec ("The CLI SHALL keep one package catalog…").

**Dispatch.** A new `addPackage(definition, flags)` orchestrates the halves:

1. It validates the workspace of every declared half before any copy: `backend/src` for back,
   `frontend/src` plus `frontend/tsconfig.json` for front. The two existing guards move up front, so a
   wrong working directory leaves both workspaces untouched.
2. It runs the backend half, then the frontend half. `addBackPackage`/`addFrontPackage` become the two
   half-runners and receive the definition instead of looking it up in their own catalog.
3. It concatenates the post-install messages and skipped-file notices.

**Why backend first.** The frontend's `graphql-codegen` reads `../backend/src/**/*.graphql` (measured,
`codegen.ts`). Those schemas arrive with the backend copy, and the backend installer regenerates the
backend typings (`runGraphqlTypes`). A backend failure stops the install before the frontend half. A
re-run converges, because copies skip existing files and every installer is idempotent.

**Error texts.** The two "Run "catalyst add backend|frontend" from the monorepo root" messages in
`back.handler.ts` and `front.handler.ts` become "Run "catalyst add" from the monorepo root".

**Breaking change.**

- The repository's convention is a `**BREAKING CHANGE**` entry under `## [Unreleased]` in
  `packages/cli/CHANGELOG.md` (precedent: the `catalyst load` rename).
- The release is a MAJOR (2.0.0 → 3.0.0), picked in `pnpm release:cli`, which publishes only after
  T-176 lifts its warning.
- `docs/add.md` is regenerated by `oclif readme --multi`, which runs in `prepack`, and is committed
  with the change.

**Boundary with T-176.**

- T-176's revised D5 (`catalyst add <scope> [package]`) is superseded by this signature. Its D1/D2 job
  steps become `catalyst add identity` instead of `catalyst add back identity` +
  `catalyst add front identity`.
- T-176's artifacts are not edited here. It revises them when it resumes, as stated in the proposal.

**Dead installer removed.** `installers/ms-entra-id.ts` is unreachable: no catalog entry names it, no
template tree exists for it, and it targets `@app/modules/ms-entra-id` and
`app/shared/decorators/auth.decorator.ts`, the pre-restructure layout. No test imports it. Deleting the
file is the whole removal. The future `entra-id` package is out of scope.

Rejected alternatives:

- **Keep two catalogs plus a test asserting they match.** D10 would hold only while someone runs that
  test, and installs would still be two commands.
- **`catalyst add <package> --back-only`.** It would allow exactly the backend-only install the
  owner's rule forbids.

## Risks / Trade-offs

- [`instanceof` across two copies of core-back] If a consumer ends up with two installed copies of
  `@aurorajs.dev/core-back`, discovery finds zero declarations and nothing is registered. → No
  mitigation code (no incident, golden rule 3). Recorded in the class doc comment, because the
  symptom, an IAM with no bounded contexts, is visible at a glance.
- [Merged upsert fails the whole registration] One malformed or colliding permission blocks every BC's
  registration, not only its own. → Accepted on purpose (D2): a visible boot failure that names the
  conflict beats a silent re-parent.
- [Hand-edited generated modules] The 17 BC modules are edited by hand. The next `catalyst generate
  --force` on one of their modules proposes the new template output as `.origin`. → Expected
  reconciliation (HR-CODEGEN-001). The new template emits the same shape, so the proposal converges.
- [Breaking CLI surface] Scripts or notes that call `catalyst add back|front` stop working. →
  Measured: no script in this repository calls it. The only planned caller is T-176's CI job, which
  adopts the new signature (D11). The old form fails loudly as an unknown package, and the MAJOR bump
  and the CHANGELOG entry announce it.
- [Core-back floor before release] The scaffold floor `^4.5.0` names a version that exists only after
  `pnpm release:core-back`. → Same sequencing as earlier floor bumps (see 4.0.0 in `application.mjs`).
  The release task is listed and runs before any CLI publish.

## Migration Plan

1. core-back class, its test, and its build (the backend links it through `workspace:*`).
2. IAM collector, test-first. Register it in `IamModule`.
3. Each BC module provides its declaration. Delete the 13 seeders, trim the 4. Remove the seeder ports,
   adapters, bridges and `bridges.module.ts` entries.
4. Generator template and goldens.
5. CLI: the `add` command and the single catalog (D11), test-first, then the installers and helpers,
   the `ms-entra-id` removal, `docs/add.md` and the CHANGELOG entry.
6. Packager: `tools.mjs` (×2), `iam.mjs`, `application.mjs` (clean-steps, floor). Then
   `node scripts/packager/publish.mjs`.
7. Skills, their mirror, and the registry.
8. Gates: `/security-review`, `judgment-day` (two judges), `/code-review high`.

Rollback: revert the merge. No data migration is involved: the same rows are upserted with the same
conflict keys. A database seeded before the change is converged by the first boot after it.

## Open Questions

None.
