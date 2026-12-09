## Why

Backlog task: **T-349** (milestone m-31).

Packaging and installing a bounded-context package is imperative code repeated per package, and an installed package has no update path:

- **Packaging.** Each `scripts/packager/backend/<bc>.mjs` holds a hand-written `fse.copy` list (for example `backend/iam.mjs:27-76`, `backend/production-planning.mjs:32-58`), and the frontend packagers are near clones. A new folder in a BC is silently left out until someone edits the list.
- **Installing.** `catalyst add` copies the package and then runs a per-package installer (`generator/packages/installers/<bc>.ts`, `installers/front/<bc>.ts`) that edits scaffold composition files with ts-morph. Aggregate and relation lists are hand-copied inside installers (`AGGREGATES`/`CROSS_BC_RELATIONS` in `installers/automation.ts`, `installers/business-partner-portal.ts`, `installers/common.ts`). npm dependencies are pinned inconsistently.
- **Dependencies.** `PACKAGES` (`generator/domain/config.ts:439-535`) has no dependency field; prerequisites live only in banners and are never checked (comment at `config.ts:455-463`).
- **Updates.** Packages are not part of the scaffold (`commands/upgrade/index.ts:20`). The only update path is `catalyst add <package> --force`, which overwrites the developer's changes. Installers edit scaffold composition files on `main` only, so `catalyst upgrade` conflicts on exactly those files. Nothing records which packages a project has installed.

`tradichem-pp-aurora` already runs three installed packages (identity, production-planning, reporting) on a CLI that cannot update them without overwriting. Every new installed project (`iag7-business-partner-portal` is next) makes the gap more expensive to close.

## What Changes

- **Package manifest.** One hand-written declarative manifest per installable package, at `blueprint/packages/<package>.yaml`. It declares copy paths (backend/frontend), `requires`, npm dependencies with pinned versions, widgets, queues, bridges and port/adapter bindings. A package ships only its own bounded contexts and shared zones, never files inside another bounded context. No free-form hooks or scripts.
- **Generic packager.** The per-BC packager scripts are replaced by one pipeline driven by the manifests. The output location and the CI drift gate over `packages/cli/src/templates/` stay as they are.
- **Project lockfile.** An installed project records, in one file under version control, the installed packages and the CLI version that rendered `aurora/scaffold`. The CLI reads installed state only from it, never from folders.
- **Vendor branch for packages.** `aurora/scaffold` holds the scaffold plus every package in the lockfile. `catalyst add`, a package update and `catalyst upgrade` all render that whole tree into a temporary directory, commit it on `aurora/scaffold` with the existing plumbing, and run `git merge`. An unchanged render creates no commit.
- **Dependency resolution.** `catalyst add` resolves `requires` transitively, shows the plan and installs every missing package in the same merge. **BREAKING**: a missing prerequisite is no longer left to the developer.
- **Generated composition files.** Composition files (app module wiring, Drizzle aggregators, field-schema registry, routes, navigation, nav icons, widget providers, bridges module, cross-BC relations, package.json dependencies) are generated whole from the installed manifests and carry the `@aurora-catalyst-generated` header. The developer registers their own entries in a developer-owned composition file that the generated one imports. **BREAKING**: projects register their own wiring in the developer-owned file.
- **Single version.** CLI version = core version = every package version. `requires` has no version ranges.
- **Database.** Schema migrations are generated in the project after the merge (`pnpm db:generate --name <package>`), named in the banner and never run automatically. Permissions, queues and configuration keep their boot seeders and declarations. Data changes between versions ship as tools `.sql` migrations in the package. The packager generates no schema migration.
- **Post-merge steps** (outside the branch): `pnpm install`, `.env` values, GraphQL types, the schema-migration banner.
- **Migration.** Every current installer operation maps to a manifest field or to a scaffold composition point; the per-package installers are removed as each package migrates. The authentication composition (`restoreAuthGuards`, `removeLocalAuthenticationDefaults`) needs a scaffold composition point.
- **Adoption.** No adoption command. `tradichem-pp-aurora` is adopted by hand once.

## Capabilities

### New Capabilities

- `bc-package-manifest`: the declarative manifest of an installable package and the generic packager pipeline it drives.
- `bc-package-installation`: the project lockfile, the vendor-branch render/commit/merge flow for `catalyst add` and package updates, dependency resolution, generated composition files and the post-merge steps.

### Modified Capabilities

- `cli-scaffold-upgrade`: `aurora/scaffold` holds the scaffold plus the locked packages; `catalyst upgrade` renders both; `catalyst new` writes an empty lockfile.
- `package-installer-cli`: the catalog gains `requires` and moves to manifests; banner-only prerequisites, meta-package member dispatch, imperative installer idempotency and `--force` overwrite are replaced (**BREAKING**: `--force` is removed; `git checkout aurora/scaffold -- <path>` restores a pristine file).

## Business rules affected

None. The change touches the CLI, the packager and project composition; no domain invariant of any bounded context changes.

## Harness rules applicable

- **HR-ARTIFACTS-001** — COMPLY. `packages/cli/src/templates/{backend,frontend}/packages/` stay tracked with the existing CI drift gate; the generic packager regenerates them on every pull request.
- **HR-CODEGEN-001** — COMPLY. Generated composition files stay editable; a developer edit survives through git's three-way merge on the vendor branch or surfaces as a conflict. The developer-owned file removes the need to edit them, not the permission.
- **HR-MODULES-001** — COMPLY. The developer-owned composition file is a registration point imported by the generated one, not a parallel module duplicating it.
- **HR-BRIDGES-003** — COMPLY. Cross-BC Drizzle relations stay in `backend/src/@config/drizzle/aurora-drizzle-schema.ts` (E2), which becomes a generated composition file at the same path; bridge files keep living under `@bridges/`.
- **HR-BARRELS-002** — COMPLY. Generated composition files import each package's modules through its barrel, never by deep path.
- **HR-PORTS-001** — COMPLY. Default-adapter swaps (`swapCurrentAccountAdapter`) become manifest bindings rendered as `{ provide: Port, useClass: Adapter }` in the generated provider composition; ports stay in `@aurora`, adapters in the package.
- **HR-MODGRAPH-001** — COMPLY. The authentication composition point lives outside `@aurora/modules/authentication/authentication.module.ts`, which stays a leaf.

## Impact

- **CLI** (`packages/cli/`): `catalyst add`, `catalyst upgrade`, `catalyst new`; `generator/domain/config.ts` (`PACKAGES`), `handlers/add-package.handler.ts`, `handlers/back.handler.ts`, `handlers/upgrade.handler.ts`, `handlers/monorepo.handler.ts`; `generator/packages/` (installers and helpers removed as packages migrate); new manifest loader, lockfile, renderer and composition generator.
- **Packager** (`scripts/packager/`): per-BC scripts replaced by one manifest-driven pipeline that rejects paths inside another bounded context; the package pruning (`prunePackageOfUndistributedBoundedContexts`) is removed with no replacement. The scaffold pruning in `application.mjs` is untouched.
- **Source monorepo**: one manifest per installable package under `blueprint/packages/`; `blueprint/*` readers skip that folder.
- **Scaffold templates**: composition files become generated; new developer-owned composition files; an authentication composition point.
- **Installed projects**: a lockfile at the root; composition files rewritten as generated; developer wiring moved to the developer-owned files. `tradichem-pp-aurora` adopted by hand; `iag7-business-partner-portal` starts with an empty lockfile.
- **Docs and skills**: `packages/cli/CLAUDE.md`, the CLI `README.md`, the `catalyst-cli` skill, and the user-facing upgrade guide.
