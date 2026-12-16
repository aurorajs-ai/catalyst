# bc-package-installation Specification

## Purpose
Installs and updates bounded-context packages in an Aurora project through the `aurora/scaffold` vendor branch, driven by a project lockfile and the package manifests, so installed packages receive updates through git's three-way merge instead of overwrites.

## Requirements

### Requirement: An installed project SHALL record its packages in a lockfile

An installed project SHALL keep one lockfile at its root, under version control, that records the installed packages and the CLI version that rendered the current tip of `aurora/scaffold`. A package the CLI ships is recorded by name; a package fetched from a repository is recorded with its `source`. The CLI SHALL write the lockfile; it SHALL be part of every rendered tree, so it reaches the project's branch through the merge. The CLI SHALL determine the installed packages only from the lockfile of the checked-out branch, never by inspecting folders. The lockfile records no per-package version: CLI version, core version and package version are one version, and a `source` entry is fetched at the tag equal to that version.

#### Scenario: A new project starts with an empty package list

- **WHEN** `catalyst new <app>` finishes
- **THEN** the lockfile exists at the root of `<app>`, lists no package, records the CLI version, and is part of the `aurora/scaffold` commit

#### Scenario: Folders do not declare a package

- **WHEN** the project contains `backend/src/@app/reporting` but its lockfile does not list `reporting`
- **THEN** every render treats `reporting` as not installed

### Requirement: `catalyst add` SHALL install through the vendor branch

`catalyst add <package>` SHALL compute the new package set (the locked packages, the requested package and its resolved requirements), render the scaffold plus that set into a temporary directory, commit the rendering on `aurora/scaffold` as a child of its tip without touching the working tree, and merge `aurora/scaffold` into the checked-out branch with git's own merge. It SHALL reuse the commit and merge behavior of `catalyst upgrade`: an unchanged rendering creates no commit; a rendering whose tip is not yet merged is merged again; a conflict stops the command with the merge in progress and lists the conflicted files.

#### Scenario: Adding a package merges it into the project

- **WHEN** `catalyst add reporting` runs on a project whose lockfile lists `identity`
- **THEN** `aurora/scaffold` gains one commit whose tree is the scaffold plus `identity` and `reporting`, and the checked-out branch contains the merged result with `reporting` listed in the lockfile

#### Scenario: Adding an installed package is a no-op

- **WHEN** `catalyst add identity` runs with the same CLI version on a project whose lockfile already lists `identity` and whose `aurora/scaffold` tip is merged
- **THEN** no commit is created, no merge runs, and the command reports that nothing changed

#### Scenario: Developer edits to a package file survive

- **WHEN** the developer changed a file of an installed package and a later render changes a different part of that file
- **THEN** after the merge the file contains both changes

#### Scenario: Conflicts stop the command

- **WHEN** the developer and a new rendering change the same lines of a file
- **THEN** the command exits non-zero, leaves the merge in progress and lists the conflicted files

### Requirement: `catalyst add` SHALL resolve requirements transitively and show the plan first

`catalyst add <package>` SHALL resolve the `requires` of the requested package transitively and SHALL add every resolved package missing from the lockfile in the same rendering and the same merge. Before any git write it SHALL print the plan: the requested package and each package added as a requirement. It SHALL NOT ask for confirmation; the developer undoes the result with `git merge --abort` while a conflicted merge is in progress, or `git reset --hard ORIG_HEAD` after a completed one. A requirement cycle or an unknown package SHALL fail before any git write, naming the packages involved.

#### Scenario: Missing requirements are installed in the same merge

- **WHEN** `catalyst add fiscal` runs on a project whose lockfile lists `identity` only, and `fiscal` requires `identity` and `common`
- **THEN** the plan names `fiscal` and `common`, and one commit on `aurora/scaffold` adds both

#### Scenario: Unknown package fails before any write

- **WHEN** `catalyst add unknown` runs
- **THEN** the command fails naming the valid packages, and neither `aurora/scaffold` nor the working tree changes

### Requirement: `catalyst add` SHALL render with the version recorded in the lockfile

`catalyst add` SHALL refuse to run, changing nothing, when the running CLI version differs from the CLI version recorded in the lockfile, and its error SHALL name both versions and `catalyst upgrade`. A package is only ever rendered at the lockfile's version, so `add` never upgrades installed packages as a side effect.

#### Scenario: A newer CLI does not upgrade through add

- **WHEN** the lockfile records CLI version `2.1.0` and `catalyst add reporting` runs with CLI `2.2.0`
- **THEN** the command exits non-zero naming `2.1.0`, `2.2.0` and `catalyst upgrade`, and nothing changes

### Requirement: Composition files SHALL be generated whole from the installed manifests

Every rendering SHALL generate the project's composition files from the manifests of the resolved package set: backend module wiring, the Drizzle schema and field-schema aggregators, the cross-BC Drizzle relations, the bridges module and its providers barrel, the frontend routes, navigation and navigation icons, the widget providers, the port/adapter bindings, and the package-level npm dependencies of `backend/package.json` and `frontend/package.json`. Each generated composition file SHALL carry the `@aurora-catalyst-generated` header. A rendering with no package SHALL produce the scaffold's composition files. The cross-BC Drizzle relations the manifests declare SHALL be generated in `backend/src/@config/drizzle/aurora-drizzle-schema.ts`, and generated files SHALL import package modules through their barrels (HR-BARRELS-002).

The generated frontend set SHALL be `src/app/domains/admin/routes.ts`, `src/app/domains/admin/navigation-data.ts` (exporting `navigationData` and `navigationIcons`), `src/app/aurora-widget.providers.ts` and `src/app/aurora-port.providers.ts` (exporting `auroraPortProviders`). `nav-main.ts` SHALL read the icons from `navigationIcons`, and `aurora.provider.ts` SHALL spread `auroraPortProviders`; no rendering step edits either file. The generator SHALL hold the table of the scaffold's default adapters (`CurrentAccountService` → `AnonymousCurrentAccountAdapter`) and SHALL render exactly one provider per token: the manifest binding when one of the set declares it, the default otherwise. A port with no default and no binding (`CustomFieldCatalogService` without `tools`) SHALL get no provider. The rendering SHALL write `public/i18n/navigation/{lang}.json` as the scaffold dictionary plus the missing keys of each package's navigation-i18n fragment.

#### Scenario: No package keeps the anonymous current account

- **WHEN** the resolved set is empty
- **THEN** `aurora-port.providers.ts` binds `CurrentAccountService` to `AnonymousCurrentAccountAdapter` and binds nothing else

#### Scenario: Identity replaces the default binding

- **WHEN** `identity` is in the resolved set
- **THEN** `aurora-port.providers.ts` binds `CurrentAccountService` to `CurrentAccountIamAdapter` only once, and `AnonymousCurrentAccountAdapter` is absent

#### Scenario: Composition follows the package set

- **WHEN** the resolved set is `identity` and `reporting`
- **THEN** the generated composition files register exactly the modules, aggregates, relations, routes, navigation entries, widgets, bindings and dependencies those two manifests declare

#### Scenario: Composition is deterministic

- **WHEN** the same package set is rendered twice with the same CLI
- **THEN** the two renderings are byte-identical

### Requirement: The developer SHALL register project wiring in one developer-owned composition file per stack

The scaffold SHALL ship exactly one developer-owned composition file per stack. The backend file is `backend/src/project.composition.ts` and SHALL export `projectModules`, `projectDrizzleSchema`, `projectDrizzleRelations`, `projectFieldSchemas` and `projectBridges`. The frontend file is `frontend/src/app/project.composition.ts` and SHALL export `projectRoutes`, `projectNavigation` (`projects`, `navMain`, `navSecondary`, `packages`), `projectNavigationIcons`, `projectWidgetProviders` and `projectProviders`. Each generated composition file SHALL import from it only the exports it needs and include their entries after the packages' entries, except `routes.ts`, which SHALL include `projectRoutes` first among the layout's children, before the scaffold's placeholder home route and the package routes, so a project route can claim `/`. `catalyst new` SHALL write each file empty: the scaffold SHALL NOT carry the monorepo's own registrations. The generated barrels `@bridges/providers/index.ts` and `@config/bullmq/index.ts` SHALL have no developer counterpart: the developer imports their own provider and queue files directly. The developer-owned file SHALL NOT carry the `@aurora-catalyst-generated` header and SHALL never be rewritten by a rendering after `catalyst new` creates it. Generated composition files stay editable (HR-CODEGEN-001): an edit survives the merge or surfaces as a conflict. Cross-BC Drizzle relations of project modules SHALL live in `backend/src/project.composition.ts`.

#### Scenario: A custom module survives a package install

- **WHEN** the developer registered a custom module in `backend/src/project.composition.ts` and then runs `catalyst add reporting`
- **THEN** the merge completes without conflict and the custom module is still registered

### Requirement: `catalyst generate` SHALL register a bounded context by its owner

`catalyst generate` SHALL read the owner of each bounded context from `aurora.lock.yaml`, the manifests the CLI ships and the manifests under the project's `blueprint/packages/`, never from the project's folders. A render SHALL write the manifest of every `source` entry to `blueprint/packages/<package>.yaml` of the rendering. A bounded context that a locked package ships (its backend `@api/<bc>` or `@app/<bc>` paths, or its frontend `apps/<bc>` paths) is package-owned; any other is project-owned. Without `aurora.lock.yaml`, `catalyst generate` SHALL refuse with the message shared with `catalyst add` and `catalyst upgrade`, which names the adoption guide, and write nothing. A lockfile that locks a package whose manifest neither the CLI nor the project's `blueprint/packages/` carries SHALL make `catalyst generate` refuse, naming the package.

For a project-owned bounded context, `catalyst generate` SHALL register the module, the aggregate field schemas and the Drizzle schema and relations spreads in `backend/src/project.composition.ts`, and the route in `projectRoutes`, the navigation in `projectNavigation.navMain` and the icons in `projectNavigationIcons` of `frontend/src/app/project.composition.ts`, each once per bounded context. A cross-BC relation of a project-owned module SHALL be written in `backend/src/project.composition.ts`: an entry in `projectCrossBcRelations`, a `defineRelationsPart` over `projectDrizzleSchema` plus the target bounded context's schema, and an override of the owner in `projectDrizzleRelations` that merges its own relations with `projectCrossBcRelations.<owner>.relations`.

For a package-owned bounded context, `catalyst generate` SHALL register nothing in any composition file, except the field schema of an aggregate the owner's manifest does not declare, which it SHALL register in `projectFieldSchemas`. A cross-BC relation whose owner is package-owned SHALL be skipped with a log line that names the package.

`catalyst generate` SHALL NOT edit a generated composition file (`@aurora-catalyst-generated` header).

#### Scenario: Generating a module leaves generated composition files unchanged

- **WHEN** `catalyst generate` creates a module with no cross-BC relation on a fresh scaffold
- **THEN** every composition file with the `@aurora-catalyst-generated` header is byte-identical to before, and `project.composition.ts` registers the module

#### Scenario: A project module's cross-BC relation lands in project.composition.ts

- **WHEN** `identity` is installed and `catalyst generate` creates `sales/order` with a many-to-one relation to `iam/account`
- **THEN** `backend/src/project.composition.ts` holds `projectCrossBcRelations` over `projectDrizzleSchema` and `iamSchema` with the `account` relation of `salesOrder`, and a `salesOrder` override in `projectDrizzleRelations`
- **AND** every generated composition file is byte-identical to before, and a second run changes nothing

#### Scenario: An undeclared aggregate of a package-owned bounded context registers only its field schema

- **WHEN** `identity` is installed and `catalyst generate` creates `iam/badge`, an aggregate the `identity` manifest does not declare
- **THEN** `projectFieldSchemas` registers `IamBadge`, no module, schema, relation, route, navigation or icon of `iam` is registered, and every generated composition file is byte-identical to before

#### Scenario: A declared aggregate of a package-owned bounded context changes no composition file

- **WHEN** `identity` is installed and `catalyst generate` regenerates `iam/tag`, an aggregate the `identity` manifest declares
- **THEN** no composition file changes

#### Scenario: A cross-BC relation owned by a package-owned bounded context is skipped

- **WHEN** `catalyst generate` creates `iam/badge` with a many-to-one relation to `tools/key-value`
- **THEN** no cross-BC relation is written and the log names the package `identity`

#### Scenario: No lockfile

- **WHEN** `catalyst generate` runs in a project without `aurora.lock.yaml`
- **THEN** it refuses with the shared message that names the adoption guide, and writes nothing

#### Scenario: A project route claims the landing path

- **WHEN** `projectRoutes` declares `{ path: '', redirectTo: 'hub/launchpad', pathMatch: 'full' }`
- **THEN** the generated `routes.ts` includes `projectRoutes` before the placeholder home route, so `/` redirects to `hub/launchpad`

#### Scenario: A framework solution from a repository is package-owned

- **WHEN** the lockfile lists a `source` entry for `business-partner-portal`, its rendered manifest sits at `blueprint/packages/business-partner-portal.yaml`, and `catalyst generate` creates a module of the project-owned bounded context `acme`
- **THEN** the command does not refuse, `business-partner-portal` is package-owned, `acme` registers in `project.composition.ts`, and no network access happens

#### Scenario: The monorepo resolves the framework solution it develops

- **WHEN** `catalyst generate` runs in catalyst, whose lockfile lists `business-partner-portal` by name and whose `blueprint/packages/business-partner-portal.yaml` is the source manifest
- **THEN** `business-partner-portal` is package-owned and the command does not refuse

### Requirement: Package-specific composition SHALL be declared, never scripted

Every composition change a package needs SHALL be expressed by a manifest field (module, aggregate, relation, route, navigation, widget, queue, bridge, binding, dependency, environment value) or by a composition point the scaffold provides. A default-adapter swap SHALL be a binding declared in the manifest. The selection of the authentication guards and of the local authentication defaults SHALL be a scaffold composition point outside `@aurora/modules/authentication/authentication.module.ts`, which stays a leaf (HR-MODGRAPH-001).

#### Scenario: Identity binds the current-account adapter by declaration

- **WHEN** `identity` is in the resolved set
- **THEN** the generated frontend provider composition binds the IAM current-account adapter to its port, and no rendering step edits `aurora.provider.ts` by script

#### Scenario: Identity enables the authentication guards through the composition point

- **WHEN** `identity` is in the resolved set
- **THEN** the rendered project protects `@Auth` endpoints with the JWT and permissions guards and resolves the IAM account loader and access-token state reader instead of the scaffold's local defaults

#### Scenario: Without identity the scaffold defaults hold

- **WHEN** the resolved set does not contain `identity`
- **THEN** the rendered project keeps the scaffold's disabled guards and local authentication defaults

### Requirement: The CLI SHALL run the post-merge steps after a clean merge

After a merge that completes without conflict, `catalyst add` and `catalyst upgrade` SHALL run the steps that live outside the branch: install the workspace dependencies, write each `.env` key a newly installed package declares when the key is absent from `backend/.env` (an existing value is kept), and regenerate the GraphQL types. A key declared `null` is required and has no valid default: the CLI SHALL NOT write it. They SHALL then print a banner that names `pnpm db:generate --name <package>` for every package whose backend rendering changed, every required (`null`) key of the installed packages that is missing or empty in `backend/.env`, and the tools SQL scripts the merge added. The scripts are the `src/database/migrations/*.sql` files and the `src/database/procedures/*` directories that the copy paths of the installed manifests brought in; the banner SHALL name each of them and one common step: activate each registered record and run `POST /tools/migration/run-scripts` (migrations) and `POST /tools/procedure/run-scripts` (procedures), naming both endpoints. The banner SHALL name only those post-merge steps; it SHALL carry no free-text package guidance, and the scripts line SHALL be computed, never written per package. The CLI SHALL NOT run a schema migration. After a conflicted merge, the CLI SHALL run none of these steps and SHALL name them in its output, to be run after the resolution.

#### Scenario: A clean add ends with the migration banner

- **WHEN** `catalyst add reporting` merges without conflict
- **THEN** dependencies are installed, GraphQL types are regenerated, and the banner names `pnpm db:generate --name reporting`
- **AND** no migration is generated or applied

#### Scenario: The banner lists the required keys still missing

- **WHEN** `catalyst add reporting` merges without conflict and `backend/.env` holds no `REPORTS_DATABASE_USER` or `REPORTS_DATABASE_PASSWORD`
- **THEN** the banner names `pnpm db:generate --name reporting` and lists `REPORTS_DATABASE_USER` and `REPORTS_DATABASE_PASSWORD` as required keys, with no other package guidance
- **AND** once both keys have a value in `backend/.env`, a later banner no longer lists them

#### Scenario: The banner names the tools SQL scripts the merge added

- **WHEN** `catalyst add business-partner-portal --from <its repository>` merges without conflict
- **THEN** the banner names `0005_create_purchase_invoice_header_invoice_number_sequence`, `business_partner_portal_set_purchase_invoice_header_invoice_number` and `business_partner_portal_trg_set_purchase_invoice_header_invoice_number`
- **AND** it names `POST /tools/migration/run-scripts` and `POST /tools/procedure/run-scripts` with the step to activate each record first
- **AND** a package whose merge added no such file adds no scripts line

#### Scenario: An existing env value is kept

- **WHEN** a newly installed package declares `OAUTH_STRATEGY=local-provider` and `backend/.env` already sets `OAUTH_STRATEGY`
- **THEN** the existing value is unchanged

### Requirement: Packages SHALL change the database only through the three declared channels

A package SHALL ship no schema migration. Schema changes SHALL reach the database through migrations the project generates after the merge. Permissions, queues and configuration SHALL keep reaching it through the package's boot seeders and declarations. Data changes between versions SHALL ship as tools `.sql` migrations inside the package's copied paths and run through the tools migrations capability.

#### Scenario: The published package carries no schema migration

- **WHEN** the packager publishes any package
- **THEN** the published tree contains no file under the project's schema-migration output directory

### Requirement: No imperative per-package installer SHALL remain

`catalyst add` installs every catalog package through its manifest and the vendor branch; no imperative per-package installer SHALL remain.

#### Scenario: No imperative installer remains

- **WHEN** `catalyst add` installs through the vendor branch
- **THEN** `packages/cli/src/generator/packages/installers/` contains no installer of a catalog package

### Requirement: The lockfile SHALL declare the source of a package the CLI does not ship

A lockfile `packages` entry SHALL be either a package name, for a package the CLI ships, or a mapping with exactly `name` and `source`, `source` being the git URL the package is fetched from. A mapping without `source`, with an empty one, or with any other field SHALL be rejected naming the field. The CLI SHALL keep each entry's form when it rewrites the lockfile, sorted by name.

#### Scenario: A source entry is accepted and kept

- **WHEN** the lockfile lists `identity` and `{ name: business-partner-portal, source: git@github.com:org/aurora-business-partner-portal.git }` and a render rewrites it
- **THEN** the rewritten lockfile holds both entries in the same forms, sorted by name

#### Scenario: A mapping without source is rejected

- **WHEN** the lockfile lists `{ name: business-partner-portal }`
- **THEN** every command that reads the lockfile fails naming `aurora.lock.yaml` and `source`, and nothing changes

#### Scenario: An unknown field in an entry is rejected

- **WHEN** the lockfile lists `{ name: business-partner-portal, source: git@host:org/x.git, version: 3.2.0 }`
- **THEN** every command that reads the lockfile fails naming `aurora.lock.yaml` and `version`, and nothing changes

### Requirement: `catalyst add --from` SHALL install a package from its repository

`catalyst add <package> --from <url>` SHALL fetch `<url>` at the tag equal to the lockfile's `cliVersion`, require the fetched tree to carry the manifest of `<package>` and no other, resolve its `requires` against the packages the CLI ships and the other `source` entries, render and merge as `catalyst add` does, and record `{ name: <package>, source: <url> }`. A name the CLI also ships SHALL fail before any git write.

#### Scenario: A framework solution is added from its repository

- **WHEN** `catalyst add business-partner-portal --from git@github.com:org/aurora-business-partner-portal.git` runs on a project whose lockfile records `cliVersion: 3.2.0`
- **THEN** the package tree is fetched at tag `3.2.0`, its missing framework requirements are added in the same rendering and merge, and the lockfile lists `{ name: business-partner-portal, source: git@github.com:org/aurora-business-partner-portal.git }`

#### Scenario: A missing tag fails before any write

- **WHEN** the repository given to `--from` has no tag equal to `cliVersion`
- **THEN** the command fails naming the URL and the tag, and neither `aurora/scaffold` nor the working tree changes

#### Scenario: A tree without the requested manifest fails before any write

- **WHEN** the fetched tree carries no `package.yaml` named `<package>`, or carries another package as well
- **THEN** the command fails naming the URL and the package, and nothing changes

#### Scenario: A name the CLI ships cannot come from a repository

- **WHEN** `catalyst add identity --from git@host:org/x.git` runs
- **THEN** the command fails naming `identity` as a package the CLI ships, and nothing changes

#### Scenario: The CLI names no solution

- **WHEN** `catalyst add` runs without a package and offers its picker
- **THEN** the picker lists only the packages the CLI ships

### Requirement: `catalyst add` and `catalyst upgrade` SHALL fetch every source entry at the CLI version

Every render of `catalyst add` and `catalyst upgrade` SHALL fetch each `source` entry of the lockfile at the tag equal to the CLI version it renders with, and render that package with the framework packages from the same rendering, as one package set. A failed fetch, a missing tag or a tree without that package's manifest SHALL stop the command before any git write, naming the entry, the URL and the tag.

#### Scenario: Upgrade renders the solution at the new version

- **WHEN** the lockfile lists `identity` and a `source` entry for `business-partner-portal`, and `catalyst upgrade` runs with CLI `3.3.0`
- **THEN** the rendering carries `business-partner-portal` as published at tag `3.3.0` of its `source`, with composition files generated for the whole set, and the lockfile names `3.3.0` and keeps the `source` entry

#### Scenario: An unreachable source stops the upgrade

- **WHEN** a `source` entry's repository cannot be read with the developer's git credentials
- **THEN** `catalyst upgrade` fails naming the entry, the URL and the tag, and neither `aurora/scaffold` nor the working tree changes

#### Scenario: A plain entry the CLI no longer ships is still refused

- **WHEN** the lockfile lists `production-planning` as a plain name and the running CLI does not ship it
- **THEN** `catalyst upgrade` refuses naming `production-planning`, and nothing changes

### Requirement: The lockfile SHALL declare the pipeline set a project installed

The lockfile MAY hold a `pipeline` field whose value is `<ci-platform>/<hosting-platform>`, naming the pipeline set `catalyst pipeline` installed. Without the field the project has no pipeline set. A `pipeline` value that is not a non-empty string of exactly two non-empty segments SHALL be rejected naming the field. Any other unknown top-level field SHALL still be rejected naming it.

#### Scenario: A lockfile without the field

- **WHEN** the lockfile holds only `cliVersion` and `packages`
- **THEN** every command that reads it treats the project as having no pipeline set

#### Scenario: A malformed pipeline value

- **WHEN** the lockfile holds `pipeline: github`
- **THEN** every command that reads the lockfile fails naming `aurora.lock.yaml` and `pipeline`, and nothing changes

#### Scenario: The field survives a rewrite

- **WHEN** the lockfile holds `pipeline: github/coolify` and `catalyst add reporting` renders it
- **THEN** the rewritten lockfile still holds `pipeline: github/coolify`

### Requirement: Every render SHALL carry the declared pipeline set

Every render of `catalyst add`, `catalyst upgrade` and `catalyst pipeline` SHALL add the files of the pipeline set its lockfile declares, from the CLI it renders with, at their project paths. A render whose lockfile declares no set SHALL carry no pipeline file. The CLI SHALL decide this only from the lockfile, never from the files present in the project. A declared set the running CLI does not ship SHALL stop the command before any git write, naming the set.

#### Scenario: Adding a package keeps the pipeline files

- **WHEN** the lockfile declares `pipeline: github/coolify` and `catalyst add reporting` merges without conflict
- **THEN** the `aurora/scaffold` commit holds the five files of the `github/coolify` set and the project still holds them unchanged

#### Scenario: Present files do not declare a set

- **WHEN** the project commits `.github/workflows/deploy.yml` but its lockfile has no `pipeline` field
- **THEN** the rendering holds no pipeline file and the merge leaves `.github/workflows/deploy.yml` untouched

#### Scenario: Unknown pipeline set

- **WHEN** the lockfile declares `pipeline: gitlab/coolify` and the running CLI ships no such set
- **THEN** the command exits non-zero naming `gitlab/coolify`, and creates no commit

### Requirement: The lockfile SHALL declare the mobile application of a project
The lockfile MAY hold a `mobile` field with exactly two values: `id`, the application identifier, and `name`, the application name. Without the field the project has no mobile application. A `mobile` value with a missing, invalid or unknown entry SHALL be rejected naming the field.

#### Scenario: A lockfile without the field
- **WHEN** the lockfile holds no `mobile` field
- **THEN** every command that reads it treats the project as having no mobile application

#### Scenario: A malformed mobile value
- **WHEN** the lockfile holds `mobile: true`
- **THEN** every command that reads the lockfile fails naming `aurora.lock.yaml` and `mobile`, and nothing changes

#### Scenario: The field survives a rewrite
- **WHEN** the lockfile declares the mobile application and `catalyst add reporting` renders it
- **THEN** the rewritten lockfile declares the same identifier and name

### Requirement: Every render SHALL carry the declared mobile application
Every render of `catalyst add`, `catalyst upgrade` and `catalyst pipeline` SHALL include the mobile application when the lockfile declares it, with the declared identifier and name, and SHALL include no mobile file otherwise. The CLI SHALL decide this only from the lockfile, never from the files present in the project.

#### Scenario: Upgrade of a project with mobile
- **WHEN** the lockfile declares the mobile application and `catalyst upgrade` runs with a CLI whose mobile template changed
- **THEN** the project receives the change in `mobile/`, and its identifier and name do not change

#### Scenario: Upgrade of a project without mobile
- **WHEN** the lockfile has no `mobile` field and `catalyst upgrade` runs
- **THEN** the project receives no mobile file, script or skill

#### Scenario: Adding a package keeps the mobile application
- **WHEN** the lockfile declares the mobile application and `catalyst add reporting` merges without conflict
- **THEN** `mobile/` is unchanged

#### Scenario: A present folder does not declare the application
- **WHEN** the project commits its own `mobile/` folder but its lockfile has no `mobile` field
- **THEN** the rendering holds no mobile file and the merge leaves that folder untouched
