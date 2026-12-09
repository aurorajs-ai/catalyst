# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: An installed project SHALL record its packages in a lockfile

An installed project SHALL keep one lockfile at its root, under version control, that records the installed packages and the CLI version that rendered the current tip of `aurora/scaffold`. A package the CLI ships is recorded by name; a package fetched from a repository is recorded with its `source`. The CLI SHALL write the lockfile; it SHALL be part of every rendered tree, so it reaches the project's branch through the merge. The CLI SHALL determine the installed packages only from the lockfile of the checked-out branch, never by inspecting folders. The lockfile records no per-package version: CLI version, core version and package version are one version, and a `source` entry is fetched at the tag equal to that version.

#### Scenario: A new project starts with an empty package list

- **WHEN** `catalyst new <app>` finishes
- **THEN** the lockfile exists at the root of `<app>`, lists no package, records the CLI version, and is part of the `aurora/scaffold` commit

#### Scenario: Folders do not declare a package

- **WHEN** the project contains `backend/src/@app/reporting` but its lockfile does not list `reporting`
- **THEN** every render treats `reporting` as not installed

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

- **WHEN** the lockfile lists a `source` entry for `business-partner-portal`, its rendered manifest sits at `blueprint/packages/business-partner-portal.yaml`, and `catalyst generate` creates a module of the project-owned bounded context `iag7`
- **THEN** the command does not refuse, `business-partner-portal` is package-owned, `iag7` registers in `project.composition.ts`, and no network access happens

#### Scenario: The monorepo resolves the framework solution it develops

- **WHEN** `catalyst generate` runs in catalyst, whose lockfile lists `business-partner-portal` by name and whose `blueprint/packages/business-partner-portal.yaml` is the source manifest
- **THEN** `business-partner-portal` is package-owned and the command does not refuse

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
