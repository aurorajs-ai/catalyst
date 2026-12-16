# scaffold-build-verification Specification

## Purpose

What `catalyst new`, `catalyst add identity` and `catalyst add production-planning` assemble compiles with no hand edit, and continuous
integration proves it on every pull request that touches the packager or what those commands read.
The packager decides what does not ship from the real tree and its imports, never from a list of
bounded-context names, and aborts naming the file and the element when a removal finds nothing to
remove.

## Requirements

### Requirement: The backend assembled by `catalyst new` builds and its module graph loads

A backend assembled with `catalyst new` MUST compile with `nest build` and its compiled module graph
MUST load with `node -e "await import('./dist/src/app.module.js')"`, with no hand edit in between.

#### Scenario: A fresh scaffold backend compiles

- **WHEN** `catalyst new <app>` finishes and `pnpm --filter aurora-back build` runs inside `<app>`
- **THEN** the build exits 0

#### Scenario: The compiled backend graph loads

- **WHEN** `node -e "await import('./dist/src/app.module.js')"` runs inside `<app>/backend` after the
  build
- **THEN** it exits 0

### Requirement: Both stacks of `catalyst new` plus the identity package build

A project assembled with `catalyst new` and then `catalyst add identity` MUST compile on both stacks
with no hand edit. This is the frontend
unit that must compile: the scaffold frontend's authentication module consumes the
`OAuthCreateTokenInput`, `OAuthRevokeTokenInput` and `OAuthCreateImpersonateTokenInput` GraphQL types,
which only the identity package ships, so a frontend assembled by `catalyst new` alone is not a unit
that compiles.

#### Scenario: The backend compiles with identity installed

- **WHEN** `catalyst add identity` runs with no TTY in a project assembled by `catalyst new`
- **THEN** `pnpm --filter aurora-back build` exits 0

#### Scenario: The frontend compiles with identity installed

- **WHEN** `catalyst add identity` has installed both halves
- **THEN** `pnpm --filter aurora-front build` exits 0, its `prebuild` GraphQL codegen included

#### Scenario: The frontend dependency floor resolves a core-front that carries the Query DSL

- **WHEN** the scaffold frontend's `package.json` is read
- **THEN** it requires `@aurorajs.dev/core-front` at `^2.0.1` or higher — the 1.x line does not export
  the Query DSL symbols (`QueryStatement`, `WHERE_OPERATOR`, …) the copied sources import, and 2.0.0
  was never published

### Requirement: Continuous integration assembles the scaffold and builds it

A CI job MUST, on every pull request that touches the packager or what `catalyst new` and
`catalyst add` read, build the CLI from the repository, assemble a project with it outside the
repository tree, and run, in this order: backend build of the `new` project, graph load,
`add identity`, backend build, frontend build, `add reporting`, backend build, graph load, frontend
build; then `add queue-manager`, `add common`, `add storage-account`, `add automation`, `add fiscal`,
`add sap-integration` and `add mcp`, each one followed by a backend build, a graph load and, when the
package declares a frontend half, a frontend build; then `add business-partner-portal --from <local
repository>`, followed by a backend build, a graph load and a frontend build. Any failing step fails
the job. The job installs no client solution. It installs the framework solution
`business-partner-portal` from a local git repository, built in the job from the packager's output for
that solution and tagged with the CLI version, so it needs no credential for the solution's private
repository.

#### Scenario: A pull request that touches the scaffold runs the job

- **WHEN** a pull request modifies `scripts/packager/**`, `packages/cli/src/templates/{backend,frontend,monorepo}/**`,
  `packages/cli/src/commands/{new,add}/**`, `packages/cli/src/generator/**`,
  `packages/cli/package.json`, `packages/cli/pnpm-lock.yaml`, the manifest
  `blueprint/packages/business-partner-portal.yaml`, a source path that manifest declares or the workflow itself
- **THEN** the job runs on that pull request

#### Scenario: A scaffold that does not compile fails the job

- **WHEN** any build or the graph load fails
- **THEN** the job fails at that named step, so an install failure, an assembly failure and a build
  failure are told apart

#### Scenario: The job uses the CLI it builds

- **WHEN** the job starts
- **THEN** it installs the CLI with `pnpm --dir packages/cli install --frozen-lockfile`, builds it
  with `pnpm cli:build`, packs it with `npm pack` and installs that tarball outside the repository,
  and runs the installed `catalyst` with standard input closed, never a published version, so a
  prompt opened by mistake fails the step instead of hanging it

#### Scenario: The job needs no service and no secret

- **WHEN** the job runs
- **THEN** it provisions no database, decrypts no secret and starts neither application

#### Scenario: Each supplier-portal package is built on its own step

- **WHEN** `catalyst add fiscal` has run in the job
- **THEN** a backend build, a graph load and a frontend build run before `catalyst add sap-integration` starts

#### Scenario: The mcp package is built on its own step

- **WHEN** `catalyst add sap-integration` and its builds have passed
- **THEN** `catalyst add mcp` runs, followed by a backend build and a graph load, and no frontend
  build because the package declares no frontend half

#### Scenario: No client solution is installed

- **WHEN** the job runs
- **THEN** it never runs `catalyst add production-planning`
- **AND** it needs no credential and no network access to a private repository

#### Scenario: The framework solution is installed from a local repository

- **WHEN** `catalyst add mcp` and its builds have passed
- **THEN** the job publishes `business-partner-portal` with the packager into a directory under `$RUNNER_TEMP`, makes it a git repository with one commit tagged with the version of `packages/cli/package.json`, and runs `catalyst add business-partner-portal --from file://<that repository>` with standard input closed
- **AND** a backend build, a graph load and a frontend build pass after it
- **AND** the working tree of the checkout stays unmodified

### Requirement: The application packager derives what does not ship from structure and imports

The packager that emits `templates/backend/application` MUST decide what to leave out without any
bounded-context name written in it. A bounded context is a directory of `backend/src/@app/`; the
application template ships none. Its subtrees (`src/@app/<bc>`, `src/@api/<bc>`, `src/@bridges/<bc>`,
`src/@config/<bc>`) are not copied, and neither is `src/@bridges/providers`, which the package
installers write. In the composition files — `src/app.module.ts`, `src/@bridges/bridges.module.ts`,
`src/@config/drizzle/aurora-drizzle-schema.ts`, `src/@config/drizzle/aurora-field-schemas.ts` and
every barrel — each imported name that no longer resolves to a shipped declaration is removed together
with the top-level array or object member that uses it.

#### Scenario: A new bounded context needs no packager edit

- **WHEN** a bounded context is added under `backend/src/@app/` and wired into the composition files,
  and the mirror is regenerated
- **THEN** the emitted template carries no subtree of it and no reference to it, without anyone
  editing the packager

#### Scenario: A pruned name leaves no use behind

- **WHEN** an import into a subtree that did not ship is removed from a composition file
- **THEN** every `imports`/`providers`/`exports` element, spread and object property that used one of
  its names is removed too, and no identifier is left without a declaration

#### Scenario: An identifier with no declaration and no import is pruned

- **WHEN** a composition file lists, in a top-level array or object, an identifier that is neither
  declared nor imported in it (such as a bridge const whose `@bridges/providers` import was removed)
- **THEN** that member is removed as if its import had been pruned

#### Scenario: Cross-BC relation entries follow the pruned schema

- **WHEN** `aurora-drizzle-schema.ts` is pruned
- **THEN** every `crossBcRelations` entry that names a table no surviving `auroraDrizzleSchema` spread
  provides is removed

#### Scenario: The generator's anchors survive pruning

- **WHEN** every entry of an aggregator is pruned
- **THEN** `auroraDrizzleSchema`, `auroraDrizzleRelations`, `crossBcRelations` and `auroraFieldSchemas`
  remain declared as object literals, so `catalyst generate` can still register a bounded context in
  them

#### Scenario: A use outside a composition position aborts the packager

- **WHEN** a name to prune is used in a type position, a call argument or a function body of a
  composition file
- **THEN** the packager throws an error naming the file and the identifier, and `publish.mjs` aborts

#### Scenario: Every specifier of the emitted template resolves

- **WHEN** `pnpm test:packager` runs
- **THEN** it asserts that every relative and aliased specifier under the application template's
  `src/` resolves to a file in the template; the only files accepted as absent are those
  `catalyst new` writes after copying the template, each named in the test together with the
  command that produces it

### Requirement: A package ships no adapter for a bounded context the CLI does not distribute

A bounded context is distributed when it has its own publisher under `scripts/packager/backend/`.
A backend package publisher MUST NOT copy a file that imports from a bounded context the CLI does
not distribute, and MUST prune the names that file provided from the package's composition files and
barrels, logging each file it leaves out. Such a file is the supplier side of a cross-BC port whose
consumer never ships (HR-BRIDGES-003 places it under the supplier's `@bridges/`). A consumer that does
ship, in a package of its own, carries its adapter itself (HR-BRIDGES-003, E3), so the base package
imports nothing from it.

#### Scenario: The iam package imports no production-planning code

- **WHEN** the `iam` package is published
- **THEN** no file of the package imports `production-planning`, `src/@api/iam/iam.module.ts` registers
  no `IamOperatorAccountReaderAdapter`, and it exports `IamGetAccountsService` for the adapter the
  `production-planning` package carries

#### Scenario: The identity overlay resolves

- **WHEN** `pnpm test:packager` runs
- **THEN** it asserts that every relative and aliased specifier of the application template overlaid
  with the `iam`, `o-auth` and `tools` package trees resolves inside that overlay

### Requirement: No packager helper ignores an element it was told to remove

Every helper in `scripts/packager/lib/code-writer.mjs` that receives a named element to remove or
rewrite MUST throw when the element is not there, naming the file and the element, as
`removeImport` already does. This covers `removeDecoratorProperty`, `changeProviderUseClass`,
`removeCallExpressionArgument`, `removeProviderFromArray`, `removeObjectProperty`,
`removeArrayItemsByValue`, `removeSpreadAssignmentsFromObjectLiteral`,
`removeObjectItemsByPropertyValue` and `removeBcEntriesFromNavObject`.

#### Scenario: A missing element aborts the publish

- **WHEN** a packager script asks one of these helpers to remove an element the file does not contain
- **THEN** the helper throws an error naming the file and the element, the script exits non-zero and
  `publish.mjs` aborts

#### Scenario: A present element is removed as before

- **WHEN** the element is present
- **THEN** the helper removes or rewrites it and leaves its siblings untouched

#### Scenario: A navigation removal fails only when no array holds the name

- **WHEN** `removeBcEntriesFromNavObject` is asked to remove a spread or URL
- **THEN** it throws only if no array of the navigation object contains it

#### Scenario: The publish run has no dead removal

- **WHEN** `node scripts/packager/publish.mjs` runs over the current tree
- **THEN** it completes, which means every named removal found its target — the `msEntraId` removal
  runs only on the environment files that declare it

### Requirement: The CLI release script carries no do-not-publish notice

`scripts/release-cli.ts` MUST NOT contain the `NO PUBLICAR TODAVÍA` notice. Whether the scaffold
compiles is checked by the CI job of this capability, not by a comment a person has to read.

#### Scenario: The notice is gone

- **WHEN** `scripts/release-cli.ts` is searched for `NO PUBLICAR`
- **THEN** there is no match

### Requirement: The application template ships no migrations and no procedures

The CLI distributes schema definitions, never migrations. The application template that `catalyst new`
copies MUST NOT contain any file under `src/database/migrations/` (neither drizzle-kit migration
folders nor flat `*.sql` migrations) nor under `src/database/procedures/`. A project's migration
history starts with the first `pnpm db:generate` its developer runs over the schemas the project
actually contains.

#### Scenario: A new project carries no reference-app migration

- **WHEN** `catalyst new` creates a project
- **THEN** `backend/src/database/migrations/` contains no migration folder and no `*.sql` file
- **AND** `backend/src/database/procedures/` contains no `*.sql` file

#### Scenario: A new bounded context in the reference app adds nothing to the template

- **WHEN** a migration or a procedure is added to the reference application and the mirror is regenerated
- **THEN** the emitted application template does not contain it

### Requirement: `catalyst new` documents every step between creation and the first boot

A project created by `catalyst new` MUST reach its first boot with no undocumented manual step. The
backend `.env` that `catalyst new` writes MUST carry an explicit placeholder for every `DATABASE_*`
value the developer has to fill. When `catalyst new` finishes, it MUST print the next steps: create an
empty PostgreSQL database and fill the `DATABASE_*` values, install a package such as identity, run
`pnpm db:generate`, then boot. The backend `README.md` the template ships MUST describe the same steps
and MUST NOT document an endpoint or a framework version the template does not have.

#### Scenario: The creation output lists the next steps

- **WHEN** `catalyst new <name>` finishes
- **THEN** its output names the database preparation, the `DATABASE_*` values in `backend/.env`, `pnpm db:generate` and the boot command

#### Scenario: Every database value the developer fills is visible in .env

- **WHEN** a developer opens the `backend/.env` written by `catalyst new`
- **THEN** each `DATABASE_*` key the backend needs to connect is present with a placeholder value

### Requirement: A project assembled by `catalyst new` and `catalyst add identity` migrates from zero and boots

A project assembled by `catalyst new` and then `catalyst add identity`, after only the documented
steps, MUST migrate an empty PostgreSQL database, provision base IAM through its bootstrap seeders and
boot. In the `iam`, `o-auth` and `tools` packages that identity installs, every `rowId` column
declared `autoIncrement: true` MUST be generated by the database, and every `ON CONFLICT` target a
service of those packages uses MUST be backed by a declared unique index.

#### Scenario: The full chain reaches an authenticated request

- **WHEN** `catalyst new` runs, then `catalyst add identity`, then `catalyst keys` from the project root, then `pnpm db:generate`, against an empty database whose values are filled in `backend/.env`
- **THEN** the backend applies the generated migration, the iam and o-auth bootstrap seeders complete, and the application listens
- **AND** the seeded administrator obtains an access token through the OAuth authorization-code flow with PKCE
- **AND** that token is accepted by an `@Auth` endpoint the administrator holds the permission for
- **AND** the same endpoint rejects a request without a token

#### Scenario: The bootstrap seeders insert without supplying rowId

- **WHEN** a seeder inserts into a table of a shipped bounded context without a `rowId` value
- **THEN** the database generates the `rowId` and the insert succeeds

#### Scenario: Procedure loading finds its conflict target

- **WHEN** the tools procedure loader upserts a procedure by name and version on a database migrated from zero
- **THEN** the upsert succeeds against the declared unique index on (name, version)

### Requirement: The supplier-portal packages install in dependency order, build and boot

A project assembled with `catalyst new` and then `catalyst add` of `identity`, `queue-manager`,
`common`, `storage-account`, `automation`, `fiscal` and `sap-integration`, in that order, and then
`catalyst add business-partner-portal --from <its repository>`, MUST compile on both stacks with no
hand edit after each package, and its compiled backend module graph MUST load. With PostgreSQL and
Redis available and only the steps the banners list performed, the backend MUST boot, and Bull Board
MUST list the two `sap-integration` queues and the seven `business-partner-portal` queues. Every
manual step the assembly needs MUST be named in a banner of `catalyst new` or of one of the installed
packages, or in the backend README that `catalyst new` ships, which documents the `.env` of the
scaffold.

#### Scenario: Both stacks compile after each package

- **WHEN** each package of the list is installed, in order, with no TTY
- **THEN** `pnpm --filter aurora-back build` exits 0 and the graph load inside `backend` exits 0
- **AND** `pnpm --filter aurora-front build` exits 0 for every package that declares a frontend half

#### Scenario: The assembled backend boots and shows the queues

- **WHEN** the owner performs the banner steps (Drizzle migration, restart) against a fresh database and a running Redis
- **THEN** the backend reaches its listening state with no bootstrap error
- **AND** the queue list of the queue-manager panel contains the nine registered queues

#### Scenario: No undocumented manual step

- **WHEN** the assembly needs any action besides `catalyst new`, `catalyst add` and the build commands
- **THEN** that action is named in the banner of `catalyst new` or of an installed package, or in the
  backend README that `catalyst new` ships

### Requirement: Each package overlay resolves without the packages that depend on it

For every package of the catalog that has prerequisites, the application template overlaid with the
`identity` member trees, the package's prerequisite trees and the package tree itself MUST resolve every
relative and aliased specifier of every `.ts` file to a file of the overlay (the files generated at
assembly excepted). The overlay of a package MUST NOT include the trees of the packages that list it as
a prerequisite, so a base package that imports one of its consumers fails the check. A framework
solution's tree is taken from the packager's output for it, since the CLI mirror does not carry it.

#### Scenario: common resolves without fiscal and the portal

- **WHEN** `pnpm test:packager` builds the overlay of the application, `identity` and `common`
- **THEN** every specifier of the overlay resolves

#### Scenario: The full supplier-portal overlay resolves

- **WHEN** `pnpm test:packager` builds the overlay of the application, `identity`, `queue-manager`, the five framework supplier-portal packages and the tree the packager publishes for `business-partner-portal`
- **THEN** every specifier of the overlay resolves

### Requirement: Continuous integration verifies a project with the mobile application
CI MUST, on every pull request that touches the mobile workspace, its template or what `catalyst new` reads, assemble a project with `--mobile` using the CLI built from that commit, install `identity`, and run the mobile build and the mobile tests. The job that assembles a project without the option MUST check that it has no mobile workspace.

#### Scenario: The mobile application does not compile
- **WHEN** the mobile build of the assembled project fails
- **THEN** the job fails at that named step

#### Scenario: The choice survives an upgrade
- **WHEN** `catalyst upgrade` runs in the assembled project with the same CLI
- **THEN** it reports that the project is up to date and `mobile/` is still present

#### Scenario: The committed mobile template is stale
- **WHEN** a pull request changes `mobile/` and does not regenerate its template
- **THEN** the template drift check fails
