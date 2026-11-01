## Context

See `proposal.md` (Why) for the problem. Measured state that shapes the approach:

- `catalyst upgrade` already owns the vendor-branch mechanics: `commitScaffold` (`packages/cli/src/generator/handlers/upgrade.handler.ts:47`) commits a rendered directory on `aurora/scaffold` with plumbing (temp index, `write-tree`, `commit-tree`, `update-ref`) and returns "up to date" on an identical tree; `mergeScaffold` (`:89`) runs `git merge --no-edit aurora/scaffold` and lists conflicts with `git diff --name-only --diff-filter=U`. `catalyst new` creates the branch (`monorepo.handler.ts:44`, `bootstrapScaffoldRepository`).
- `catalyst add` (`handlers/add-package.handler.ts:163`, `addPackage`) copies the package with skip-existing semantics (`back.handler.ts:393`, `addBackPackage`; `--force` overwrites) and then runs `generator/packages/installers/<pkg>.ts` and `installers/front/<pkg>.ts`, which edit composition files with ts-morph through helpers in `package-helpers.ts` and `front-package-helpers.ts` and the per-BC code writer (`registerBcInDrizzleAggregation`, `registerModuleInFieldSchemaRegistry`, `upsertCrossBcRelationEntries`, `declareFrontBoundedContext`, `registerFrontNavigation`, `registerBcAggregatorInNavMain`).
- The composition files those installers edit (measured from the installers): backend `src/app.module.ts`, `src/@bridges/bridges.module.ts`, `src/@bridges/providers/index.ts`, `src/@config/drizzle/aurora-drizzle-schema.ts`, `src/@config/drizzle/aurora-field-schemas.ts`, `src/@config/bullmq/index.ts`, `src/@aurora/decorators/auth.decorator.ts`, `src/@aurora/modules/authentication/authentication.module.ts`, `src/@aurora/shared.module.ts` (authorization-code only), `backend/package.json`; frontend `src/app/domains/admin/routes.ts`, `src/app/domains/admin/navigation-data.ts`, `src/app/aurora.provider.ts`, `src/app/aurora-widget.providers.ts`, `frontend/package.json`.
- The packager (`scripts/packager/publish.mjs`) runs `monorepo.mjs`, then `backend/*.mjs`, then `frontend/*.mjs`. Each per-package script is a hand-written copy list plus the shared helpers in `scripts/packager/lib/`. Only `backend/iam.mjs:57` prunes the package (`prunePackageOfUndistributedBoundedContexts`, `lib/bc-pruning.mjs:455`), and it drops nothing today: its only case (`iam-operator-account-reader.adapter.ts`, commit e6048f47e) moved to `backend/src/@bridges/production-planning/operator-account/adapters/` per HR-BRIDGES-003 E3, no `iam`/`o-auth` file imports iag7, lacrem or fixture, and the `@bridges/iam` source and published file lists are identical. The application scaffold's own pruning (`application.mjs`, `pruneCompositionFile`) is unrelated to packages and stays.
- A package is not always one bounded context: `identity` copies `iam`, `o-auth` and `tools`; `authorization-code` and `storage-account` have no `cliter/<name>/` folder today. `packages/cli/src/generator/domain/cross-bc-relations-discovery.ts:52` iterates `cliter/*` as bounded contexts; `cliter/harness-rules/` is the precedent of a non-BC folder there.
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
| D8 | The manifest is keyed by **package**, not by bounded context, and all manifests live in one folder: `cliter/packages/<package>.yaml`. Every `cliter/*` reader that treats folders as BCs skips `cliter/packages/`. | `identity` spans three BCs and `authorization-code`/`storage-account` have no `cliter/` folder; the install unit is the package. One folder avoids fake BC folders that would mislead readers and `cliter/*` walkers. It stays outside `scripts/packager/` on purpose: `SLOT_EXECUTED_PATHS` would force every manifest change into supervised mode. | One manifest per BC (`identity` would need `members`, which `requires` covers). `cliter/<package>/package.yaml` (three fake BC folders). `scripts/packager/manifests/` (supervised-only path). |
| D9 | `identity` stops being a meta-package: its manifest copies `iam` and `o-auth` and `requires: [tools]`. `members` is removed. | `tools` is both an identity member and its own package today, so the same files belong to two packages. `requires` expresses the real relation. | Keep `members`: duplicates `tools` ownership across two lockfile entries. |
| D10 | A package ships only its own BCs' subtrees and shared zones (`@config`, `assets`, migrations/procedures dirs); the packager rejects a path inside another BC's subtree, naming it. A BC is a directory of `backend/src/@app/`; a package owns the BCs named by its backend `@api/<bc>` and `@app/<bc>` paths, and a BC has at most one owner across `cliter/packages/` (two manifests declaring it fail the packager). No pruning, no exclude list, no conditional files. | Measured: the package pruning drops nothing today (Context). Cross-BC needs go through `@bridges/` with the adapter shipped by its consumer (HR-BRIDGES-003 E3), so a bad import fails compilation visibly and is fixed by moving the adapter (golden rules 2 and 3). No measured case needs a conditional file. | Exclude list + conditional files replacing the pruning: machinery for zero measured cases. Keep the pruning: a safety net over a visible compile error. |
| D11 | Lockfile is part of every render and reaches `main` through the merge; the CLI reads it from the checked-out branch. | An aborted merge leaves `main`'s lockfile unchanged, so `main` never claims a package it does not have; re-running the command re-renders the same tree and offers the merge again (existing `scaffoldIsMerged` logic). | Write the lockfile on `main` directly: diverges from the tree when the merge is aborted. |
| D12 | `--force` is removed from `catalyst add` (BREAKING). A developer restores a pristine package file with `git checkout aurora/scaffold -- <path>`. | The vendor branch holds the pristine rendering, so git restores it without overwriting the rest of the project. | Keep `--force` as a re-copy: bypasses the merge and discards developer edits. |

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
                                            5. business-rule / manual sidecars ──► commitScaffold ──► mergeScaffold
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
| `ensureBarrelExports` on `@config/bullmq/index.ts` | manifest `queues` → generated queue barrel |
| `declareFrontBoundedContext`, `registerFrontNavigation`, `registerBcAggregatorInNavMain` | manifest front `routes`/`navigation`/`icons` → generated `routes.ts`, `navigation-data.ts` |
| `registerWidgetProviders` | manifest `widgets` → generated `aurora-widget.providers.ts` |
| `swapCurrentAccountAdapter`, `CustomFieldCatalogService` binding (`wireToolsFrontend`) | manifest `bindings` → generated provider composition (HR-PORTS-001); the frontend developer-owned counterpart of `aurora.provider.ts` is decided in the task that implements it |
| `restoreAuthGuards`, `removeLocalAuthenticationDefaults` | scaffold authentication composition point (below) |
| `ctx.install([...])` | manifest npm dependencies the scaffold does not ship, pinned exact → rendered into `package.json`; `pnpm install` post-merge |
| `setEnvValue` | manifest env keys → post-merge, written only when absent |
| `runGraphqlTypes`, `formatWorkspaceFiles` | post-merge GraphQL types; generated files are emitted already formatted |
| `installPackageBusinessRules`, `installPackageManual` | sidecars copied in the render; business-rules index regenerated post-merge |
| production-planning raw SQL migration | D5 channel 3, inside its copy paths |
| `addToSharedModule` (authorization-code), business-partner-portal invoice-number SQL | case by case during that package's migration (D7) |

### Generated and developer-owned composition files

Each backend and frontend composition concern above gets one generated file and, where the developer registers entries, one developer-owned counterpart the generated file imports. Exact file names are fixed in phase 2 (mechanical). `package.json` is the exception: JSON cannot import, so the render writes the scaffold's `package.json` plus the manifests' dependencies, and developer additions on `main` merge through git as they do today.

### Authentication composition point (most delicate migration item)

Today `restoreAuthGuards` rewrites `@aurora/decorators/auth.decorator.ts` (disabled guards → JWT + permissions) and `removeLocalAuthenticationDefaults` removes two providers from `AuthenticationModule`. Both edit `@aurora` files by script, and a silent failure ships open endpoints (the helpers throw on unknown states for this reason). The scaffold gains a generated composition file under `@config/authentication/` (same shape as the existing `@config/lang/lang.providers.ts` composition point) that exports the guard pair and the local default providers for the package set. `auth.decorator.ts` and `authentication.module.ts` read from it. It references only `@aurora` symbols, so `authentication.module.ts` still imports only `PassportModule` (HR-MODGRAPH-001). This item gets its own phase and its own tests on both states (with and without `identity`).

### Test strategy

Hand-written logic is test-first (`superpowers:test-driven-development`).

- CLI (`packages/cli`, Mocha + Chai): `pnpm cli:test`, scoped with `pnpm --dir packages/cli exec mocha --forbid-only "<file>"`. Unit tests for manifest validation, `requires` resolution, lockfile read/write and each composition generator (byte-exact output per package set). Integration tests on temporary git repositories for render → commit → merge, reusing the fixtures of `test/generator/handlers/upgrade.handler.test.ts` and `bootstrap-scaffold-repository.test.ts`.
- Packager (`scripts/packager`, `node --test`): `pnpm test:packager`. The generic pipeline, including the rejection of paths inside another BC, is tested against the existing per-package tests (`*-package.test.mjs`), which must stay green while each package moves to its manifest.
- Parity: before an imperative installer is deleted, a test renders a fresh scaffold with the manifest and compares the effective composition with the installer's output, entry by entry.
- `.eta` templates and `@aurora-catalyst-generated` outputs are not TDD'd over their output.

### New architectural artifacts

**1. Package manifest (`cliter/packages/<package>.yaml`).**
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

**4. Developer-owned composition files and the authentication composition point.**
- Reason: the developer needs a registration point a render never rewrites; authentication needs a declarative switch instead of a script.
- Conflict check: `@config/lang/lang.providers.ts` is the existing precedent of a composition point; this generalizes the same idiom. Not a shadow module (HR-MODULES-001): it holds the developer's entries only and is imported by the generated file.
- Impact: projects move their custom wiring into these files once (manual for `tradichem-pp-aurora`).
- Documentation: header comment in each file stating what belongs there, plus the upgrade guide.

## Risks / Trade-offs

- [The first render after adoption rewrites every composition file] → expected conflicts on files the project edited; the adoption guide lists them and the developer moves custom lines into the developer-owned files.
- [`git merge -s ours` adoption with the wrong base version silently marks newer content as merged] → the adoption guide requires rendering the base with the exact CLI version that installed the packages (2.1.0 for `tradichem-pp-aurora`) and verifying an empty diff on package trees before the `-s ours` merge.
- [A package's composition needs something no manifest field expresses] → D7: decided case by case during that package's migration; never a hook.
- [Single version forces rebuilding every package on every release] → accepted; the packager already republishes everything on each run.

## Migration Plan

1. Phases ship in order (see `tasks.md`). Phases 1–3 change no command behavior: the generic packager reproduces today's published trees, manifests are written package by package with a parity test against the still-active installer, and the composition generators are a tested library not yet wired.
2. The switch (phase 5) lands as one step because the scaffold's composition files, the authentication composition point and the installer helpers are coupled: the scaffold changes shape, `add`/`upgrade` move to the vendor branch, and every catalog installer is deleted together. The lockfile lands earlier (phase 4) because writing it in `catalyst new` changes nothing else.
3. `iag7-business-partner-portal`: commit an empty `aurora.lock.yaml` naming its current CLI version, then `catalyst upgrade`.
4. `tradichem-pp-aurora` (manual, once): render scaffold + `identity`, `production-planning`, `reporting` with CLI 2.1.0 (the version that installed them) on `aurora/scaffold`, merge it with `git merge -s ours`, commit the lockfile, then `catalyst upgrade` to the new CLI and move custom wiring into the developer-owned files while resolving conflicts.
5. Rollback: a project rolls back with `git merge --abort` or by reverting the merge commit; `aurora/scaffold` history is untouched by a revert on `main`.

## Open Questions

- Fate of the legacy installers without a catalog entry (`auditing`, `mcp`, `message`, `ms-email`, `support`, `whatsapp`): migrate, keep outside the catalog, or delete. Does not change this design.
- `requires` of `authorization-code` and `queue-manager`: none declared today; measured from their imports when their manifests are written.
