# core-front-workspace-package Specification

## Purpose
TBD - created by archiving change consolidate-core-front-into-monorepo. Update Purpose after archive.
## Requirements
### Requirement: Shared dependencies resolve to a single copy

Every dependency declared as a peer by `packages/core-front` MUST resolve to exactly one physical
file whenever both `frontend` and the package can resolve it. `scripts/check-peer-singleton.ts`
generalizes from a single hardcoded package to iterate every publishable workspace package, so the
same guard that already covers `core-back` covers `core-front` without a parallel script.

#### Scenario: Both sides resolve a peer to the same file

- **WHEN** a peer declared by `packages/core-front` that `frontend` can resolve is looked up by
  walking `node_modules` upward by hand (not `require.resolve`, which honours `NODE_PATH` and
  falsifies the result through pnpm's global fallback) — once from `frontend/src` and once from
  `packages/core-front/dist`
- **THEN** both walks return the same absolute path

#### Scenario: A version-range skew that forks a peer fails the check

- **WHEN** `frontend` and `core-front` declare ranges that resolve a shared peer to two different
  files
- **THEN** the check classifies it as duplicated and exits non-zero

#### Scenario: `@angular/core` is declared and checked, not silently skipped

- **WHEN** `check-peer-singleton.ts` runs against `packages/core-front`
- **THEN** `@angular/core` appears among its declared peers and is classified SHARED or DUPLICATED
  like `@angular/common` and `@angular/compiler` — before this change it was used by the package's
  source but absent from `peerDependencies`, so the generalized check would have had nothing to
  resolve for it

### Requirement: The frontend consumes the built dist through the workspace protocol

`frontend` SHALL depend on `@aurorajs.dev/core-front` with the `workspace:*` protocol and MUST
consume its built `dist` output, not its sources. Resolution to `dist` is achieved through
`publishConfig.directory` on `packages/core-front/package.json`, not by hand-declaring
`main`/`module`/`exports` at the package root: `ng-packagr` already generates a correct
`dist/package.json` (Angular Package Format), and mirroring those fields by hand would drift from
what the build tool actually emits.

#### Scenario: The dependency is declared as a workspace package

- **WHEN** `frontend/package.json` is inspected
- **THEN** `@aurorajs.dev/core-front` is declared as `workspace:*` and no `link:` or `file:`
  specifier to a sibling repository remains

#### Scenario: Installing the workspace symlinks to the built directory

- **WHEN** `pnpm install` runs at the workspace root
- **THEN** `frontend/node_modules/@aurorajs.dev/core-front` resolves to
  `packages/core-front/dist`, and that directory's own `package.json` (not the package root's)
  supplies `module`, `exports` and `typings`

### Requirement: The published artifact keeps its shape and excludes development files

The npm package published for `@aurorajs.dev/core-front` MUST contain only the `ng-packagr`
build output, and MUST NOT contain source files, `CLAUDE.md`, `.claude/`, or any other
development-only tooling from the monorepo package directory. The standalone repository's real
publish flow (a bespoke `publish.sh` script, since deleted) already achieved this by construction
(`npm publish dist/`); a naive `npm publish`/`npm pack` from the repository root would NOT have
(no `files` field, `.npmignore` absent, falling back to `.gitignore` — verified with
`npm pack --dry-run` against the pre-migration repository), which is the risk this requirement
closes by making the guarantee declarative (`publishConfig.directory`) instead of dependent on a
hand-maintained script always being used correctly.

#### Scenario: The published tarball contains only the built package

- **WHEN** `pnpm publish` runs from `packages/core-front`, redirected by `publishConfig.directory`
  to `dist`
- **THEN** the resulting tarball's contents are exactly `dist`'s own files, and `module`,
  `typings` and `exports` resolve inside it exactly as `ng-packagr` produced them

#### Scenario: Development-only files never reach a consumer

- **WHEN** a downstream project installs `@aurorajs.dev/core-front` from the registry
- **THEN** its `node_modules/@aurorajs.dev/core-front` contains no `CLAUDE.md`, no `.claude/`, and
  no `src/` — the instructions written for whoever develops the package inside the monorepo never
  surface to a downstream consumer

### Requirement: The product and library version lines stay separate

A product version bump MUST NOT alter the version of `packages/core-front`. The product line
covers root, backend and frontend in lockstep and is tagged `vX.Y.Z` without publishing;
`core-front` carries an independent library semver that is published to npm — the same guarantee
`core-back` already has, extended to a second publishable package.

#### Scenario: Bumping the product leaves the library untouched

- **WHEN** the version bump script runs against the product
- **THEN** `packages/core-front/package.json` keeps its own version unchanged

### Requirement: Releasing either publishable package uses the same tool and shares its logic

Releasing `core-back` or `core-front` MUST use `pnpm publish` and MUST share the same
release orchestration logic (version bump prompt, clean-tree check, build, test, tag, publish,
push), so the two release scripts differ only in which package they target.

#### Scenario: Both release entry points delegate to the same orchestration

- **WHEN** `release-core-back.ts` or `release-core-front.ts` runs
- **THEN** each resolves its own package directory and calls the same shared
  `releasePackage(...)` orchestration, which invokes `pnpm publish` — neither script implements
  its own copy of the bump-tag-publish sequence

#### Scenario: A private package refuses to be released

- **WHEN** `assertPublishablePackage` is called against a `package.json` with `private: true`
- **THEN** it throws, refusing to publish root, backend or frontend through either release script

### Requirement: The package suite runs in CI on its own paths

Continuous integration MUST run `core-front`'s test suite when its files change, using the same
path-filtered workflow pattern already used for `core-back`, so unrelated changes do not trigger
it.

#### Scenario: A change inside the package triggers its suite

- **WHEN** a pull request modifies files under `packages/core-front/`
- **THEN** the workflow running that package's tests is triggered

#### Scenario: An unrelated change does not trigger it

- **WHEN** a pull request modifies only backend files
- **THEN** the workflow running core-front's tests is not triggered

### Requirement: The framework/solution boundary is enforced for core-front

`packages/core-front` MUST NOT import from `frontend/src/app/`. The framework layer (`@aurora/`
equivalents shipped by the package) must not depend on solution-specific code, mirroring the
boundary already enforced for `core-back` against `backend/src/@app/`.

#### Scenario: An import from the solution app is rejected

- **WHEN** a file under `packages/core-front/src/` imports from `frontend/src/app/`
- **THEN** the boundary lint rule fails, the same way `HR`-equivalent enforcement already fails an
  analogous import from `packages/core-back/src/` into `backend/src/@app/`

### Requirement: The CLI-scaffolded template never receives monorepo wiring

Application scaffolds generated by `aurora-catalyst-cli` MUST NOT contain any reference to
`packages/core-front`, its workspace scripts, or its guard tooling — the packager strips them the
same way it already strips `core-back`'s equivalents. The template's declared version of
`@aurorajs.dev/core-front` MUST match a version range that actually resolves the published
package.

#### Scenario: The packager removes core-front wiring from the template

- **WHEN** `scripts/packager/monorepo.mjs` copies the monorepo root into the CLI template
- **THEN** the resulting template's `package.json` and `pnpm-workspace.yaml` contain no reference
  to `packages/core-front`, `core-front:*` scripts, or its guard test commands

#### Scenario: The template's declared range resolves the real published version

- **WHEN** the CLI template's `package.json` is inspected
- **THEN** its `@aurorajs.dev/core-front` version range is satisfied by the version actually
  published to the registry

### Requirement: The package serves the web and mobile applications
`packages/core-front` SHALL contain the code that both `frontend` and `mobile` use, and MUST NOT depend on a UI library, on browser storage or on the configuration of an application.

#### Scenario: Forbidden dependency
- **WHEN** a file of the package imports Spartan, Ionic, Capacitor or an application `environment`
- **THEN** an automated check fails and names the file

#### Scenario: Web surface unchanged
- **WHEN** code moves from `frontend/src/@aurora` to the package
- **THEN** every existing `@aurora` import of the web application still resolves

### Requirement: Peers resolve once for each consumer
Every peer declared by `packages/core-front` MUST resolve to one physical copy when it is checked from `frontend` and when it is checked from `mobile`.

#### Scenario: Fork in the mobile application
- **WHEN** `mobile` declares a range that resolves a shared peer to a second copy
- **THEN** the peer check fails and names the peer and the consumer
