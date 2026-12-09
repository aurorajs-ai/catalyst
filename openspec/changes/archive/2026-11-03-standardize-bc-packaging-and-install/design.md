## Context

See `proposal.md` (Why) for the problem. Measured state that shapes the approach:

- `catalyst upgrade` already owns the vendor-branch mechanics: `commitScaffold` (`packages/cli/src/generator/handlers/upgrade.handler.ts:47`) commits a rendered directory on `aurora/scaffold` with plumbing (temp index, `write-tree`, `commit-tree`, `update-ref`) and returns "up to date" on an identical tree; `mergeScaffold` (`:89`) runs `git merge --no-edit aurora/scaffold` and lists conflicts with `git diff --name-only --diff-filter=U`. `catalyst new` creates the branch (`monorepo.handler.ts:44`, `bootstrapScaffoldRepository`).
- `catalyst add` (`handlers/add-package.handler.ts:163`, `addPackage`) copies the package with skip-existing semantics (`back.handler.ts:393`, `addBackPackage`; `--force` overwrites) and then runs `generator/packages/installers/<pkg>.ts` and `installers/front/<pkg>.ts`, which edit composition files with ts-morph through helpers in `package-helpers.ts` and `front-package-helpers.ts` and the per-BC code writer (`registerBcInDrizzleAggregation`, `registerModuleInFieldSchemaRegistry`, `upsertCrossBcRelationEntries`, `declareFrontBoundedContext`, `registerFrontNavigation`, `registerBcAggregatorInNavMain`).
- The composition files those installers edit (measured from the installers): backend `src/app.module.ts`, `src/@bridges/bridges.module.ts`, `src/@bridges/providers/index.ts`, `src/@config/drizzle/aurora-drizzle-schema.ts`, `src/@config/drizzle/aurora-field-schemas.ts`, `src/@config/bullmq/index.ts`, `src/@aurora/decorators/auth.decorator.ts`, `src/@aurora/modules/authentication/authentication.module.ts`, `src/@aurora/shared.module.ts` (authorization-code only), `backend/package.json`; frontend `src/app/domains/admin/routes.ts`, `src/app/domains/admin/navigation-data.ts`, `src/app/aurora.provider.ts`, `src/app/aurora-widget.providers.ts`, `frontend/package.json`.
- The packager (`scripts/packager/publish.mjs`) runs `monorepo.mjs`, then `backend/*.mjs`, then `frontend/*.mjs`. Each per-package script is a hand-written copy list plus the shared helpers in `scripts/packager/lib/`. Only `backend/iam.mjs:57` prunes the package (`prunePackageOfUndistributedBoundedContexts`, `lib/bc-pruning.mjs:455`), and it drops nothing today: its only case (`iam-operator-account-reader.adapter.ts`, commit e6048f47e) moved to `backend/src/@bridges/production-planning/operator-account/adapters/` per HR-BRIDGES-003 E3, no `iam`/`o-auth` file imports iag7, lacrem or fixture, and the `@bridges/iam` source and published file lists are identical. The application scaffold's own pruning (`application.mjs`, `pruneCompositionFile`) is unrelated to packages and stays.
- A package is not always one bounded context: `identity` copies `iam`, `o-auth` and `tools`; `authorization-code` and `storage-account` have no `blueprint/<name>/` folder today. `packages/cli/src/generator/domain/cross-bc-relations-discovery.ts:52` iterates `blueprint/*` as bounded contexts; `blueprint/harness-rules/` is the precedent of a non-BC folder there.
- Installed projects: `tradichem-pp-aurora` (identity, production-planning, reporting; `aurora/scaffold` adopted by hand; upgraded 2.0.0 → 2.1.0) and `iag7-business-partner-portal` (`aurora/scaffold`, no package).

## Goals / Non-Goals

**Goals:**

- One declaration per package (the manifest) that the packager and the installer both read.
- One install/update path for scaffold and packages: render, commit on `aurora/scaffold`, merge.
- Composition files that are a pure function of the installed package set.
- Every phase of the migration leaves `catalyst add`, `catalyst upgrade` and the packager working.

**Non-Goals:**

- Uninstalling a package, per-package versions, version ranges in `requires`.
- An adoption command for projects without a lockfile.
- Free-form hooks or scripts in manifests.
- Deciding the fate of the legacy installers without a catalog entry (`auditing`, `mcp`, `message`, `ms-email`, `support`, `whatsapp`); see Open Questions.

## Decisions

### Decision table

| # | Decision | Rationale | Rejected alternatives |
| --- | --- | --- | --- |
| D1 | `aurora/scaffold` holds scaffold + locked packages; `add`, package update and `upgrade` all render to a temp dir, `commitScaffold`, `mergeScaffold`. | Reuses the measured plumbing; git's three-way merge preserves developer edits to package files; an identical render is a no-op by construction. | **A — replay installers on the temp render**: keeps imperative ts-morph edits, needs every installer idempotent on any prior state, and still has no source of truth for what is installed. **`.origin` files for packages**: a second reconciliation system next to git for the same files; `.origin` is per regenerated module, not per package tree. |
| D2 | Composition files are generated whole from the installed manifests, with the `@aurora-catalyst-generated` header; the developer registers in a developer-owned counterpart the generated file imports. | A pure function of the package set is deterministic and merge-friendly; the developer's lines live in a file no render rewrites, so `add`/`upgrade` stop conflicting on composition. The file stays editable (HR-CODEGEN-001); the counterpart removes the need, not the permission. | Keep ts-morph edits on `main`: the measured cause of `upgrade` conflicts. Generate only package lines inside preservation regions: still one file edited by two owners. |
| D3 | `add` resolves `requires` transitively, prints the plan without asking for confirmation, installs all missing packages in one render and one merge. Undo: `git merge --abort` during a conflict, `git reset --hard ORIG_HEAD` after a completed merge. | One merge means one conflict session and one post-merge pass; git already provides the undo. | **Abort on a missing dependency**: forces N commands for what the CLI already knows; the banner-only approach is what fails today. |
| D4 | One version: CLI = core = every package. The lockfile records installed package names and the CLI version that rendered the branch. `add` refuses when the running CLI differs from the lockfile version and names `catalyst upgrade`. | A package and the scaffold it composes into are built and tested together; a single version makes the render reproducible. Refusing keeps `add` from upgrading everything as a side effect. | **Per-package versions**: needs a compatibility matrix and range resolution nobody needs today (golden rule 3). |
| D5 | Database: (1) schema migrations generated in the project after the merge, named in the banner, never auto-run; (2) permissions, queues, configuration by boot seeders/declarations; (3) data changes between versions as tools `.sql` migrations inside the package's copy paths. | Schema migrations depend on the project's own migration history (other packages, custom modules), so only the project can generate the next one. Channels 2 and 3 already exist (`@app/<bc>/<bc>.seed.ts`, `QueueDeclarationModule.forFeature`, tools migrations). | **Packager-generated schema migrations**: generated against the source monorepo's history, they collide with the project's journal and with each other. |
| D6 | No adoption command; `tradichem-pp-aurora` is adopted by hand once. | One real project needs it; a command for one run is golden-rule-3 waste. | Adoption command. |
| D7 | One hand-written manifest per package governs the generic packager and the installer. No hooks. Every current installer operation maps to a manifest field or a scaffold composition point (table below); an operation that maps to neither is decided case by case during that package's migration. | One declaration removes the hand-copied lists (`AGGREGATES`, `CROSS_BC_RELATIONS`) and the drift between packager and installer. | Keep per-package scripts with shared helpers: the measured status quo. |
| D8 | The manifest is keyed by **package**, not by bounded context, and all manifests live in one folder: `blueprint/packages/<package>.yaml`. Every `blueprint/*` reader that treats folders as BCs skips `blueprint/packages/`. | `identity` spans three BCs and `authorization-code`/`storage-account` have no `blueprint/` folder; the install unit is the package. One folder avoids fake BC folders that would mislead readers and `blueprint/*` walkers. It stays outside `scripts/packager/` on purpose: `SLOT_EXECUTED_PATHS` would force every manifest change into supervised mode. | One manifest per BC (`identity` would need `members`, which `requires` covers). `blueprint/<package>/package.yaml` (three fake BC folders). `scripts/packager/manifests/` (supervised-only path). |
| D9 | `identity` stops being a meta-package: its manifest copies `iam` and `o-auth` and `requires: [tools]`. `members` is removed. | `tools` is both an identity member and its own package today, so the same files belong to two packages. `requires` expresses the real relation. | Keep `members`: duplicates `tools` ownership across two lockfile entries. |
| D10 | A package ships only its own BCs' subtrees and shared zones (`@config`, `assets`, migrations/procedures dirs); the packager rejects a path inside another BC's subtree, naming it. A BC is a directory of `backend/src/@app/`; a package owns the BCs named by its backend `@api/<bc>` and `@app/<bc>` paths, and a BC has at most one owner across `blueprint/packages/` (two manifests declaring it fail the packager). No pruning, no exclude list, no conditional files. | Measured: the package pruning drops nothing today (Context). Cross-BC needs go through `@bridges/` with the adapter shipped by its consumer (HR-BRIDGES-003 E3), so a bad import fails compilation visibly and is fixed by moving the adapter (golden rules 2 and 3). No measured case needs a conditional file. | Exclude list + conditional files replacing the pruning: machinery for zero measured cases. Keep the pruning: a safety net over a visible compile error. |
| D11 | Lockfile is part of every render and reaches `main` through the merge; the CLI reads it from the checked-out branch. | An aborted merge leaves `main`'s lockfile unchanged, so `main` never claims a package it does not have; re-running the command re-renders the same tree and offers the merge again (existing `scaffoldIsMerged` logic). | Write the lockfile on `main` directly: diverges from the tree when the merge is aborted. |
| D12 | `--force` is removed from `catalyst add` (BREAKING). A developer restores a pristine package file with `git checkout aurora/scaffold -- <path>`. | The vendor branch holds the pristine rendering, so git restores it without overwriting the rest of the project. | Keep `--force` as a re-copy: bypasses the merge and discards developer edits. |
| D13 | The backend half of a manifest declares its composition with five fields: `modules`, `aggregates`, `relations`, `bridges`, `queues` (see "Backend composition fields"). Symbol names follow the naming convention `catalyst generate` already uses; what is registered, and where, is always declared. | Each field replaces one measured installer operation, and parity is checked field by field. Deriving a name from a declared BC or module follows a fixed naming rule; deriving a registration from a copy path would guess intent (golden rule 1). | Raw TS `expression` strings for relations: code in a manifest. Deriving `modules` from `@api/<bc>` paths: wrongly adds `IamModule`/`OAuthModule`/`ToolsModule` to `AppModule`. Deriving `queues` from files under `@config/bullmq/`: shipping a file does not declare it public. Deriving aggregates from `*.aurora.yaml`: `queue-manager` has 3 YAMLs and registers 1 aggregate, `reporting` has 2 and registers 3. |
| D14 | ONE developer-owned composition file per stack. Backend: `backend/src/project.composition.ts`, exporting `projectModules`, `projectDrizzleSchema`, `projectDrizzleRelations`, `projectFieldSchemas` and `projectBridges`; each generated composition file imports only what it needs from it. Frontend: `frontend/src/app/project.composition.ts` (D16). The generated barrels (`@bridges/providers/index.ts`, `@config/bullmq/index.ts`) have no developer counterpart: the developer imports their own provider and queue files directly. `catalyst generate` registers project modules in this file. | One place holds every developer registration, so the developer and `catalyst generate` never edit a generated composition file. | One `project-*` file per generated file (six or more files): more files to find and keep, for the same content. |
| D16 | The frontend half of a manifest declares its composition with four fields: `routes`, `navigation` (`projects`/`navMain`), `widgets`, `bindings` (see "Frontend composition fields"). Icons follow `navigation`. A port the scaffold gives a default adapter keeps it until a manifest binds the token; the generator holds that default table and emits one provider per token. | Each field replaces one measured CodeWriter step of the front installers. The sidebar section is a real decision: the monorepo places `dashboard`, `business-partner-portal` and `production-planning` in `projects`, and `tradichem-pp-aurora` moved `production-planning` there by hand. Rendering the default from a table keeps one visible provider per token, as the backend authentication composition point does. | Deriving routes from backend `modules`: `identity` has no `AppModule` module but two frontend routes. A single field for route and navigation: two facts (golden rule 1). Keeping the anonymous default in `aurora.provider.ts` before the generated spread (Angular last-provider-wins): leaves a shadowed provider on screen. Generating `aurora.provider.ts` whole: it holds hand-written framework wiring and its own spec. |
| D15 | Installer banner hints are classified, never carried as free text. The manifest's `env` map holds every `.env` key a package needs: a string is a valid development default, written after the merge only when the key is absent; `null` marks a required key with no valid default (production-only or environment-specific keys such as `REPORTS_DATABASE_*` or `MAILER_*`). The CLI never writes a `null` key. The banner names the post-merge steps the CLI runs, `db:generate`, the required (`null`) keys still missing or empty in `backend/.env`, and the tools SQL scripts the merge added; nothing else. Two pure functions compute those lists: `missingRequiredEnvKeys` from the manifests and the `.env` content, and `addedToolsSqlScripts` from the copy paths of the installed manifests (the `src/database/migrations/*.sql` files and the `src/database/procedures/*` directories the merge added). The scripts line is one generic step: activate each registered record (tools registers them at boot as inactive and not executed) and run `POST /tools/migration/run-scripts` for the migrations and `POST /tools/procedure/run-scripts` for the procedures, naming both endpoints; it carries no package-specific text. A step that generates files rather than env, such as `catalyst keys`, is not modeled. | Each hint lands where it acts: a default the CLI can write is data, and a missing required key is data the CLI can check. The manual chapters are the end-user manual, the wrong channel for installer guidance. The manifest stays a data contract with no free text. The scripts line is measured, not speculative: when the scripts are not run, every purchase invoice insert of `business-partner-portal` fails, and the current banner already warns it, so dropping the warning would be a regression. Computing it from the copy paths covers production-planning and any future package that ships SQL, with no new manifest field. | A `notes` field: free text in a data contract that the CLI only prints. Routing hints to the manual chapters: they document screens for end users, not installation. |
| D17 | `catalyst generate` registers a bounded context by its OWNER, read from `aurora.lock.yaml` and the manifests the CLI ships (`resolvePackageOwnedBoundedContexts`), never from folders. A BC a locked package ships (backend `@api`/`@app` roots or frontend `apps/<bc>` roots) is package-owned: `generate` registers nothing for it in any composition file, except the field schema of an aggregate its manifest does not declare (in `projectFieldSchemas`); a cross-BC relation whose owner is package-owned is skipped with a log line naming the package. Any other BC is project-owned: its module, Drizzle schema and relations, field schemas, route, navigation and icons go to `project.composition.ts`, its cross-BC relations included (`projectCrossBcRelations = defineRelationsPart({ ...projectDrizzleSchema, ...<target>Schema }, ...)` plus a per-owner override in `projectDrizzleRelations`). Without `aurora.lock.yaml`, `generate` refuses with the `add`/`upgrade` message. The monorepo is a project like any other: it commits a lockfile listing every package, its composition files are the generator's output for the full catalog, and its project BCs (`fixture`, `lacrem`) live in its `project.composition.ts`. The scaffold ships an EMPTY `project.composition.ts` per stack (`EMPTY_PROJECT_COMPOSITION`), not a copy of the monorepo's. `projectRoutes` come BEFORE the scaffold's placeholder home route, so a project can claim `/`; the monorepo claims it with a redirect to `hub/launchpad` (H0 decision D2), and its `home/home.component.ts` is a committed file the packager copies, byte-identical to the published one. | Measured: the monorepo's hand-edited generated files carried a duplicate `hubApp` override that spread a `business-partner-portal` supplier-document relation no manifest declares, and `generate` on a project module wrote into generated files, which the next render overwrites. Reading ownership from the lockfile keeps one source of truth (golden rule 1) and makes the monorepo's composition reproducible by the same generator as any project's. A project cross-BC relation needs the target BC's schema in the same `defineRelationsPart`, so it lives beside the project's own relations. | Keep project cross-BC relations in `aurora-drizzle-schema.ts` (the previous design): a generated file the next render rewrites, so the entry is lost or becomes a merge conflict on every upgrade. Infer ownership from `src/@app/<bc>` folders: a project and a package BC look the same on disk. Keep `HOME_COMPONENT_SOURCE` in the packager: a second copy of a file the monorepo can own. Mirror the monorepo's `project.composition.ts` into the scaffold: ships `fixture`/`lacrem` imports to every new project. |

### Render pipeline

```
 checked-out branch                      temp dir                         aurora/scaffold
 ------------------                      --------                         ---------------
 aurora.lock.yaml ──► resolve(requires) ──► 1. renderScaffold (existing)
 + requested pkg      (transitive, plan)    2. copy each package tree
                                               (own BCs + shared zones only)
                                            3. generate composition files
                                               from manifests of the set
                                            4. write aurora.lock.yaml
                                               (packages + CLI version)
                                            5. business-rule / manual / CONTEXT.md / processes.yaml sidecars ──► commitScaffold ──► mergeScaffold
                                                                                    (no-op if same     │
                                                                                     tree)             ▼
                                                                         conflicts? ── yes ─► stop, list files,
                                                                              │               name pending steps
                                                                              no
                                                                              ▼
                                                     post-merge: pnpm install, .env keys (absent only),
                                                     graphql:types, business-rules index, banner
                                                     (`pnpm db:generate --name <pkg>` per changed package)
```

`catalyst upgrade` is the same pipeline with no requested package and the running CLI version.

### Installer operation → manifest mapping

| Current operation (`generator/packages/`) | Destination |
| --- | --- |
| package copy (`addBackPackage`, front copy, `members`) | manifest copy paths per half (D10), `requires` (D9) |
| `prunePackageOfUndistributedBoundedContexts` (packager, iam) | removed, no replacement (D10) |
| `declareBackPackageModule` | manifest `modules` → generated backend module composition |
| `registerBcInDrizzleAggregation`, `registerModuleInFieldSchemaRegistry`, hand-copied `AGGREGATES` | manifest `aggregates` → generated `aurora-drizzle-schema.ts` / `aurora-field-schemas.ts` |
| `upsertCrossBcRelationEntries`, `CROSS_BC_RELATIONS` | manifest `relations` → generated `crossBcRelations` in `aurora-drizzle-schema.ts` (HR-BRIDGES-003 E2) |
| `wireBridgesModule`, `wireBridgeEntry`, `ensureBridgesProvidersExports` | manifest `bridges` → generated `bridges.module.ts` and `@bridges/providers/index.ts` |
| `ensureBarrelExports` on `@config/bullmq/index.ts` | manifest `queues` → generated queue barrel (D13) |
| `declareFrontBoundedContext`, `registerFrontNavigation`, `registerBcAggregatorInNavMain` | manifest front `routes`/`navigation` → generated `routes.ts`, `navigation-data.ts` (with `navigationIcons`) (D16) |
| `registerWidgetProviders` | manifest `widgets` → generated `aurora-widget.providers.ts` |
| `swapCurrentAccountAdapter`, `CustomFieldCatalogService` binding (`wireToolsFrontend`) | manifest `bindings` → generated `aurora-port.providers.ts` (HR-PORTS-001, D16) |
| `mergeNavigationI18n` | navigation-i18n sidecar rendered into `public/i18n/navigation/{lang}.json` (D16) |
| `formatFrontWorkspaceFiles`, `safeRun` | removed: generated files are emitted already formatted |
| `restoreAuthGuards`, `removeLocalAuthenticationDefaults` | scaffold authentication composition point (below) |
| `ctx.install([...])` | manifest npm dependencies the scaffold does not ship, pinned exact → rendered into `package.json`; `pnpm install` post-merge |
| `setEnvValue` | manifest env keys → post-merge, written only when absent |
| `runGraphqlTypes`, `formatWorkspaceFiles` | post-merge GraphQL types; generated files are emitted already formatted |
| `installPackageBusinessRules`, `installPackageManual` (the manual sidecar also carries the bounded context's `CONTEXT.md` and `processes.yaml` at its root, `SIDECAR_ROOT_FILES` in the packager; the `SIDECARS` table in `render-project.ts` routes them to `blueprint/<bc>/`) | sidecars copied in the render; business-rules index regenerated post-merge |
| production-planning raw SQL migration | D5 channel 3, inside its copy paths; named by the computed banner line (D15) |
| `addToSharedModule` (authorization-code) | decided in 3.7 (below): `HttpModule` is imported by the package's own module |
| business-partner-portal invoice-number SQL | D5 channel 3, inside its copy paths; named by the computed banner line (D15) |

**D7 case: `authorization-code` and `HttpModule` (task 3.7).** The installer added `HttpModule` from `@nestjs/axios` to the imports and exports of `SharedModule`. The package instead imports `HttpModule` in its own `AuthorizationCodeModule`, and `@aurora/shared.module.ts` is untouched. Reasons: the only `HttpService` consumer of the package is its own `auth.controller.ts`; `sap-integration.module.ts` already imports `HttpModule` in its own module (precedent); no new manifest field is needed; and D10 forbids a package from editing a file outside its own paths. `@nestjs/axios` is already in the scaffold, so the package declares no dependency. The `UseGuards` rewrite of `auth.decorator.ts` is not part of this decision: it belongs to the authentication composition point, tasks 5.1-5.2.

### Backend composition fields (D13)

Fields of the `backend` half, next to `paths` and `dependencies`. Values below are measured from today's installers.

| Field | Replaces | Generated output |
| --- | --- | --- |
| `modules: [<bc>]` | `declareBackPackageModule` | `<Pascal(bc)>Module` from `@api/<bc>/<bc>.module.js` in `AppModule.imports` |
| `aggregates: { <bc>: [<module> \| {name: <module>, customFields: true}] }` | `registerBcInDrizzleAggregation`, `registerModuleInFieldSchemaRegistry`, hand-copied `AGGREGATES` | one `<bc>Schema`/`<bc>Relations` spread per BC key; one `<Aggregate>: <Aggregate>FieldSchema` entry per module from `@app/<bc>/<module>/domain/index.js`, plus the custom-field-value entry when `customFields: true` |
| `relations: { <ownerKey>: { <label>: <relation> } }` | `upsertCrossBcRelationEntries`, `CROSS_BC_RELATIONS` | `crossBcRelations` entries and the per-`ownerKey` override in `auroraDrizzleRelations` (HR-BRIDGES-003 E2) |
| `bridges: { imports: [<bc>], providers: [{name, token: {name, from}, adapter?: {name, from}}] }` | `wireBridgesModule`, `wireBridgeEntry`, `wireToolsBackend`, `ensureBridgesProvidersExports` | `BridgesModule.imports` (`<Pascal(bc)>Module`), `providers` (adapter when declared, then `camel(name)Bridge`), `exports` (token only); one `export * from './<name>.bridge.js'` line per provider in `@bridges/providers/index.ts` |
| `queues: [<file stem>]` | `ensureBarrelExports` on `@config/bullmq/index.ts` | one `export * from './<stem>.js'` line per entry |

A `<relation>` takes one of three shapes, measured across the current entries: `{ one: <targetKey>, from: <column>, to: <column> }`; `{ many: <targetKey>, from: <column>, to: <column>, through: { table: <pivotKey>, from: <column>, to: <column> } }`; and `{ many: <targetKey>, from: <column>, to: <column> }`, a to-many joined on a column of the target with no pivot (measured case: `businessPartnerPortalPurchaseInvoiceHeader.stateHistories` in `installers/business-partner-portal.ts:245`). The generator renders `r.one.<target>({ from: r.<owner>.<from>, to: r.<target>.<to> })`, the same call with `r.many.<target>` for the pivot-less many, and the `.through(...)` form for a pivot. The owner BC of an `ownerKey` is the BC whose declared aggregate has that schema key.

Derivation conventions. Each is the naming rule `catalyst generate` already applies, never a guess about what to register:

- Module class: `<Pascal(bc)>Module` from `@api/<bc>/<bc>.module.js`.
- Aggregate name: `Pascal(bc) + Pascal(module)`. It matches all 94 aggregates the installers register today.
- BC spreads in `aurora-drizzle-schema.ts`: one per key of `aggregates`.
- Bridge constant: `camel(name) + 'Bridge'`, exported by `src/@bridges/providers/<name>.bridge.ts`.

Validator cross-checks, each failing with the manifest and the field named:

- every BC in `modules`, `aggregates` and the owner of every `relations` key is owned by the package (an `@api/<bc>` or `@app/<bc>` copy path, D10);
- every `relations` key is the schema key of an aggregate the manifest declares;
- every BC in `bridges.imports` is owned by the package or by a package in its transitive `requires` closure;
- every `bridges.providers[].name` has its file `src/@bridges/providers/<name>.bridge.ts`, and every `queues` entry its file `src/@config/bullmq/<stem>.ts`, among the backend `paths`;
- `adapter.from` ends in `/adapters/index.js` (wiring surface) and `token.from` does not (consumption surface, HR-BARRELS-002).

Byte-identical output. Packages come first in `requires` order (a required package before the one that needs it), ties broken by name. Within a package, entries keep manifest order. Import declarations are one per path, sorted by path, with names sorted (organize-imports compatible). Duplicates across packages, such as `CommonModule` in `bridges.imports` of both `fiscal` and `business-partner-portal`, are emitted once. Developer entries from `project.composition.ts` are spread last. The output is already formatted with the scaffold's Prettier.

Source fix. `production-planning` imports its token from `@bridges/production-planning/operator-account/ports/index.js` today. Its manifest declares the module barrel `@bridges/production-planning/operator-account/index.js` instead: it re-exports `./ports/index.js`, so the symbol is the same and HR-BARRELS-002 case 1 holds.

```yaml
# blueprint/packages/queue-manager.yaml (backend half)
backend:
  modules: [queue-manager]
  aggregates:
    queue-manager: [queue-load-snapshot]
  queues: [queue-manager-queue.constants]

# blueprint/packages/reporting.yaml (backend half)
backend:
  modules: [reporting]
  aggregates:
    reporting: [report, report-category, report-favorite]
  relations:
    reportingReport:
      favorites: { many: iamAccount, from: id, to: id,
                   through: { table: reportingReportFavorite, from: reportId, to: accountId } }
    reportingReportFavorite:
      account: { one: iamAccount, from: accountId, to: id }

# bridges, from identity and production-planning
  bridges:
    imports: [iam, o-auth]
    providers:
      - name: account-loader
        token: { name: ACCOUNT_LOADER, from: '@aurora/modules/index.js' }
      - name: production-planning-operator-account-reader
        token: { name: PRODUCTION_PLANNING_OPERATOR_ACCOUNT_READER, from: '@bridges/production-planning/operator-account/index.js' }
        adapter: { name: IamOperatorAccountReaderAdapter, from: '@bridges/production-planning/operator-account/adapters/index.js' }
```

### Frontend composition fields (D16)

Fields of the `frontend` half, next to `paths` and `dependencies`. Values are measured from today's front installers and the monorepo placement.

| Field | Replaces | Generated output |
| --- | --- | --- |
| `routes: [<bc>]` | `declareFrontBoundedContext` | `{ path: '<kebab(bc)>', loadChildren: () => import('./apps/<kebab>/<kebab>.routes').then((m) => m.<camel(bc)>Routes) }` in the layout route's `children` of `routes.ts` |
| `navigation: { projects: [<bc>], navMain: [<bc>] }` | `registerFrontNavigation`, `registerBcAggregatorInNavMain` | `...<camel>Navigation` (from `./apps/<kebab>`) in that section of `navigationData`; `...<camel>Icons` (from `./apps/<kebab>/<kebab>-icons.providers`) in `navigationIcons` |
| `widgets: [<bc>]` | `registerWidgetProviders` | `...<camel>WidgetProviders` from `./domains/admin/apps/<bc>/widgets/<bc>.widgets` in `auroraWidgetProviders` |
| `bindings: [{token: {name, from}, adapter: {name, from}}]` | `swapCurrentAccountAdapter`, `bindCustomFieldCatalogAdapter` | `{ provide: <token>, useClass: <adapter> }` in `auroraPortProviders` |

Icons follow `navigation`: the per-BC icons aggregator exists only to render that BC's navigation entries. Specifiers are written as they appear in a generated file under `src/app/` (no `.js` extension). Values: `identity` routes, navigation (`navMain`) and widgets `[iam, o-auth]`; `reporting` and `queue-manager` declare their own BC in all three; `tools` routes and navigation `[tools]`, no widgets. `dashboard`, `business-partner-portal` and `production-planning` declare `projects`, every other package `navMain`. Those three are deliberate parity exceptions: the installers append every BC to `navMain`.

```yaml
# blueprint/packages/identity.yaml (frontend half)
frontend:
  routes: [iam, o-auth]
  navigation: { navMain: [iam, o-auth] }
  widgets: [iam, o-auth]
  bindings:
    - token: { name: CurrentAccountService, from: '@aurora/modules/authentication' }
      adapter: { name: CurrentAccountIamAdapter, from: './domains/admin/apps/iam/account/adapters' }

# blueprint/packages/tools.yaml (binding)
    - token: { name: CustomFieldCatalogService, from: '@aurora/components/custom-field-capture-form/custom-field-catalog.service' }
      adapter: { name: CustomFieldCatalogToolsAdapter, from: './domains/admin/apps/tools/custom-field-definition/data-access/custom-field-catalog.adapter' }
```

Default bindings. The generator holds one table of the scaffold's default adapters: `CurrentAccountService` → `AnonymousCurrentAccountAdapter`, both from `@aurora/modules/authentication`. A token in the table renders its default unless a manifest of the set binds it; then the manifest's adapter replaces it. `CustomFieldCatalogService` has no default: without `tools` no provider exists, as today.

Validator cross-checks, each failing with the manifest and the field named:

- every BC in `routes`, `navigation` and `widgets` has `src/app/domains/admin/apps/<bc>` among the frontend `paths`;
- every BC in `navigation` is also in `routes`;
- `navigation` keys are only `projects` and `navMain`;
- `token.from` starts with `@aurora` (HR-PORTS-001), and `adapter.from` starts with `./domains/admin/apps/<bc>/` for a BC the package owns;
- a token is bound by at most one manifest of the set (set-level check, both manifests named).

Ordering and formatting are those of D13 (packages in `requires` order, manifest order within a package, duplicates once, developer entries last). The import and wrapping helpers of `backend-composition.ts` are shared with the frontend generator, which adds `import type`.

Navigation i18n. A package's `navigation.<Key>` translations ship as a sidecar (`templates/frontend/navigation-i18n/<package>/`). The render writes `public/i18n/navigation/{lang}.json` as the scaffold dictionary plus each fragment's missing keys, in package order; developer keys merge through git, as `package.json` does. No manifest field.

Unmeasured risks, each with the measurement that closes it:

- Initial bundle: `aurora.provider.ts` is eager and reaches `project.composition.ts` through the generated providers, so the project's navigation and icons, lazy today through the layout, may join the initial chunk. Measured in 5.3 with `ng build --stats-json` before and after.
- Navigation i18n conflict: `catalyst generate` (`generateFrontNavigationTranslation`) and the render both append at the end of the same JSON, so a package added after a generated module may conflict there. Shown by the parity harness (3.1).

### Generated and developer-owned composition files

Each backend and frontend composition concern above gets one generated file. The developer's entries live in one developer-owned file per stack (D14), which the generated files import:

| Generated whole (`@aurora-catalyst-generated`) | Imports from `backend/src/project.composition.ts` |
| --- | --- |
| `src/app.module.ts` | `projectModules`, spread last into `AppModule.imports` |
| `src/@bridges/bridges.module.ts` | `projectBridges` (`imports`, `providers`, `exports`), each spread last into its array |
| `src/@config/drizzle/aurora-drizzle-schema.ts` | `projectDrizzleSchema`, `projectDrizzleRelations`, spread last |
| `src/@config/drizzle/aurora-field-schemas.ts` | `projectFieldSchemas`, spread last |
| `src/@bridges/providers/index.ts`, `src/@config/bullmq/index.ts` | nothing: generated barrels with no developer counterpart |

| Generated whole (`@aurora-catalyst-generated`) | Imports from `frontend/src/app/project.composition.ts` |
| --- | --- |
| `src/app/domains/admin/routes.ts` | `projectRoutes: Routes`, first among the layout's children: before the scaffold's placeholder home route, the package routes and the fixed `manual` routes, so a project route can claim `/` (D17) |
| `src/app/domains/admin/navigation-data.ts` (exports `navigationData` and `navigationIcons`) | `projectNavigation` (`projects`, `navMain`, `navSecondary`, `packages`, each `NavItem[]`, spread last per section) and `projectNavigationIcons` |
| `src/app/aurora-widget.providers.ts` | `projectWidgetProviders: EnvironmentProviders[]` |
| `src/app/aurora-port.providers.ts` (new; exports `auroraPortProviders`) | `projectProviders: Array<Provider \| EnvironmentProviders>` |

`nav-main.ts` and `aurora.provider.ts` leave the composition set after one scaffold edit each: `nav-main.ts` spreads `...navigationIcons` into `provideIcons`, and `aurora.provider.ts` replaces its `CurrentAccountService` provider with `...auroraPortProviders`. No rendering step edits either file afterwards. `catalyst generate` on a package-owned bounded context registers only the field schema of an aggregate the manifest does not declare, so a BC is never registered twice (D17).

Cross-BC Drizzle relations of project modules live in `project.composition.ts` (D17): `catalyst generate` writes `projectCrossBcRelations`, a `defineRelationsPart` over `projectDrizzleSchema` plus each target BC's schema, and an override per owner in `projectDrizzleRelations` that merges the owner's own relations with its cross-BC ones. Package cross-BC relations stay in the generated `aurora-drizzle-schema.ts`, from the manifests' `relations`. HR-BRIDGES-003 E2 still names `aurora-drizzle-schema.ts` as the only assembly point and needs an amendment to name this second one.

`package.json` is the exception: JSON cannot import, so the render writes the scaffold's `package.json` plus the manifests' dependencies, and developer additions on `main` merge through git as they do today.

### Authentication composition point (most delicate migration item)

Today `restoreAuthGuards` rewrites `@aurora/decorators/auth.decorator.ts` (disabled guards → JWT + permissions) and `removeLocalAuthenticationDefaults` removes two providers from `AuthenticationModule`. Both edit `@aurora` files by script, and a silent failure ships open endpoints (the helpers throw on unknown states for this reason). The scaffold gains a generated composition file under `@config/authentication/` (same shape as the existing `@config/lang/lang.providers.ts` composition point) that exports the guard pair and the local default providers for the package set. `auth.decorator.ts` and `authentication.module.ts` read from it. It references only `@aurora` symbols, so `authentication.module.ts` still imports only `PassportModule` (HR-MODGRAPH-001). This item gets its own phase and its own tests on both states (with and without `identity`).

### Test strategy

Hand-written logic is test-first (`superpowers:test-driven-development`).

- CLI (`packages/cli`, Mocha + Chai): `pnpm cli:test`, scoped with `pnpm --dir packages/cli exec mocha --forbid-only "<file>"`. Unit tests for manifest validation, `requires` resolution, lockfile read/write and each composition generator (byte-exact output per package set). Integration tests on temporary git repositories for render → commit → merge, reusing the fixtures of `test/generator/handlers/upgrade.handler.test.ts` and `bootstrap-scaffold-repository.test.ts`.
- Packager (`scripts/packager`, `node --test`): `pnpm test:packager`. The generic pipeline, including the rejection of paths inside another BC, is tested against the existing per-package tests (`*-package.test.mjs`), which must stay green while each package moves to its manifest.
- Parity: before an imperative installer is deleted, a test renders a fresh scaffold with the manifest and compares the effective composition with the installer's output, entry by entry.
- `.eta` templates and `@aurora-catalyst-generated` outputs are not TDD'd over their output.

### New architectural artifacts

**1. Package manifest (`blueprint/packages/<package>.yaml`).**
- Reason: packaging and installing have no shared declaration; measured duplication in `AGGREGATES`/`CROSS_BC_RELATIONS`, hand copy lists, banner-only prerequisites.
- Conflict check: `PACKAGES` in `config.ts` (catalog without dependencies or contents) is replaced, not duplicated. `*.aurora.yaml` describes modules for `catalyst generate`, not package contents. The per-module `.locks/<scope>/<module>.lock.json` (`engine/lock-file.ts`) tracks generated-file hashes for `.origin`; unrelated.
- Impact: every packager script and installer migrates to it; the CLI ships manifests inside the published package. Removing it later means returning to per-package code.
- Documentation: a `README.md` next to the manifest schema in `packages/cli/`, a pointer from the `catalyst-cli` skill and from `scripts/packager/README.md` (or the packager header if no README exists).

**2. Project lockfile (`aurora.lock.yaml` at the project root).**
- Reason: nothing records installed packages; the CLI cannot render the vendor branch without a declaration (golden rule 1).
- Conflict check: `aurora.yaml` is deployment configuration written by the developer; the lockfile is written by the CLI. The per-module `.locks/` JSON is per generated module. `pnpm-lock.yaml` records npm resolution only.
- Impact: every installed project carries it; `upgrade` refuses without it.
- Documentation: CLI `README.md` (install/upgrade guide) and `packages/cli/CLAUDE.md`.

**3. Generated composition files.**
- Reason: ts-morph edits on `main` are the measured cause of `upgrade` conflicts and of non-idempotent installers.
- Conflict check: the CLI already generates module files with the same header (`catalyst generate`); HR-CODEGEN-001 still applies (editable). `aurora-drizzle-schema.ts` keeps its path, so HR-BRIDGES-003 E2 is untouched.
- Impact: scaffold templates change for every listed file; existing projects see these files rewritten on their first render.
- Documentation: `packages/cli/CLAUDE.md` (present state) and the `catalyst-cli` skill.

**4. Developer-owned composition file (`project.composition.ts`, one per stack) and the authentication composition point.**
- Reason: the developer needs a registration point a render never rewrites; authentication needs a declarative switch instead of a script.
- Conflict check: `@config/lang/lang.providers.ts` is the existing precedent of a composition point; this generalizes the same idiom. Not a shadow module (HR-MODULES-001): it exports plain arrays and objects of the developer's entries, and the generated files import them.
- Impact: projects move their custom wiring into this file once (manual for `tradichem-pp-aurora`).
- Documentation: header comment in the file stating what belongs there, plus the upgrade guide.

## Risks / Trade-offs

- [The first render after adoption rewrites every composition file] → expected conflicts on files the project edited; the adoption guide lists them and the developer moves custom lines into `project.composition.ts`.
- [`git merge -s ours` adoption with the wrong base version silently marks newer content as merged] → the adoption guide requires rendering the base with the exact CLI version that installed the packages (2.1.0 for `tradichem-pp-aurora`) and verifying an empty diff on package trees before the `-s ours` merge.
- [A package's composition needs something no manifest field expresses] → D7: decided case by case during that package's migration; never a hook.
- [Single version forces rebuilding every package on every release] → accepted; the packager already republishes everything on each run.

## Migration Plan

1. Phases ship in order (see `tasks.md`). Phases 1–3 change no command behavior: the generic packager reproduces today's published trees, manifests are written package by package with a parity test against the still-active installer, and the composition generators are a tested library not yet wired.
2. The switch (phase 5) lands as one step because the scaffold's composition files, the authentication composition point and the installer helpers are coupled: the scaffold changes shape, `add`/`upgrade` move to the vendor branch, and every catalog installer is deleted together. The lockfile lands earlier (phase 4) because writing it in `catalyst new` changes nothing else.
3. `iag7-business-partner-portal`: commit an empty `aurora.lock.yaml` naming its current CLI version, then `catalyst upgrade`.
4. `tradichem-pp-aurora` (manual, once): render scaffold + `identity`, `production-planning`, `reporting` with CLI 2.1.0 (the version that installed them) on `aurora/scaffold`, merge it with `git merge -s ours`, commit the lockfile, then `catalyst upgrade` to the new CLI and move custom wiring into `project.composition.ts` while resolving conflicts.
5. Rollback: a project rolls back with `git merge --abort` or by reverting the merge commit; `aurora/scaffold` history is untouched by a revert on `main`.

## Open Questions

- Fate of the legacy installers without a catalog entry (`auditing`, `mcp`, `message`, `ms-email`, `support`, `whatsapp`): migrate, keep outside the catalog, or delete. Does not change this design.
- `requires` of `authorization-code` and `queue-manager`: none declared today; measured from their imports when their manifests are written.
