## MODIFIED Requirements

### Requirement: Continuous integration assembles the scaffold and builds it

A CI job MUST, on every pull request that touches the packager or what `catalyst new` and
`catalyst add` read, build the CLI from the repository, assemble a project with it outside the
repository tree, and run, in this order: backend build of the `new` project, graph load,
`add identity`, backend build, frontend build, `add reporting`, backend build, graph load, frontend
build, `add production-planning`, backend build, graph load, frontend build; then `add queue-manager`,
`add common`, `add storage-account`, `add automation`, `add fiscal`, `add sap-integration` and
`add business-partner-portal`, each one followed by a backend build, a graph load and, when the package
declares a frontend half, a frontend build. Any failing step fails the job.

#### Scenario: A pull request that touches the scaffold runs the job

- **WHEN** a pull request modifies `scripts/packager/**`, `packages/cli/src/templates/{backend,frontend,monorepo}/**`,
  `packages/cli/src/commands/{new,add}/**`, `packages/cli/src/generator/**`,
  `packages/cli/package.json`, `packages/cli/pnpm-lock.yaml` or the workflow itself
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

## ADDED Requirements

### Requirement: The supplier-portal packages install in dependency order, build and boot

A project assembled with `catalyst new` and then `catalyst add` of `identity`, `queue-manager`,
`common`, `storage-account`, `automation`, `fiscal`, `sap-integration` and `business-partner-portal`,
in that order, MUST compile on both stacks with no hand edit after each package, and its compiled
backend module graph MUST load. With PostgreSQL and Redis available and only the steps the banners
list performed, the backend MUST boot, and Bull Board MUST list the two `sap-integration` queues and the
seven `business-partner-portal` queues. Every manual step the assembly needs MUST be named in a banner
of `catalyst new` or of one of the installed packages, or in the backend README that `catalyst new`
ships, which documents the `.env` of the scaffold.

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
a prerequisite, so a base package that imports one of its consumers fails the check.

#### Scenario: common resolves without fiscal and the portal

- **WHEN** `pnpm test:packager` builds the overlay of the application, `identity` and `common`
- **THEN** every specifier of the overlay resolves

#### Scenario: The full supplier-portal overlay resolves

- **WHEN** `pnpm test:packager` builds the overlay of the application, `identity`, `queue-manager` and the six supplier-portal packages
- **THEN** every specifier of the overlay resolves

### Requirement: The mirror carries no installation-specific iag7 code

No file or directory under `packages/cli/src/templates/{backend,frontend}/` MUST have a path segment
`iag7`, and no `.ts` file there MUST hold a module specifier that starts with `@app/iag7` or
`@bridges/iag7`. `iag7` is an installation of the product, not part of it.

#### Scenario: The published mirror holds no iag7 code

- **WHEN** `pnpm test:packager` runs after `node scripts/packager/publish.mjs`
- **THEN** no path under the backend or frontend templates contains an `iag7` segment
- **AND** no `.ts` file there imports, re-exports or mocks a module under `@app/iag7` or `@bridges/iag7`
