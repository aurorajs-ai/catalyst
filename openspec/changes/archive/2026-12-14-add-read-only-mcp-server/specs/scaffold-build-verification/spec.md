## MODIFIED Requirements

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
