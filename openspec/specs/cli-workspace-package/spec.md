# cli-workspace-package Specification

## Purpose
TBD - created by archiving change consolidate-cli-into-monorepo. Update Purpose after archive.
## Requirements
### Requirement: The CLI's package directory is not a pnpm workspace member

`packages/cli` MUST live inside this repository but MUST NOT be listed as a member in the root
`pnpm-workspace.yaml`. Bringing the CLI's dependency graph (oclif → `debug` → `supports-color`)
into the same peer resolution as `core-back` and `core-front` measurably forked four of
`core-back`'s declared peers (`@nestjs/cache-manager`, `@nestjs/graphql`, `@nestjs/swagger`,
`@nestjs/testing`) into two physical copies each — the exact class of failure the
`core-back-workspace-package` and `core-front-workspace-package` consolidations exist to prevent.
Excluding the CLI from workspace membership is what preserves their single-copy property while
still keeping the CLI's source, including its hand-written `.eta` templates, inside this repository
— the reason this phase exists at all.

#### Scenario: The root workspace file does not list the CLI

- **WHEN** the root `pnpm-workspace.yaml`'s `packages:` list is inspected
- **THEN** it contains no entry — glob or explicit path — that resolves to `packages/cli`

#### Scenario: The CLI installs its own dependencies, isolated from the root

- **WHEN** `packages/cli` needs its dependencies installed
- **THEN** it is installed via its own `pnpm-workspace.yaml` (marking it the root of a single-package
  workspace) and its own `pnpm-lock.yaml`, never by the root's `pnpm install`

#### Scenario: Excluding the CLI restores the single-copy property for core-back's peers

- **WHEN** `packages/cli` is excluded from the root workspace and `pnpm test:peer-singleton` runs
- **THEN** every peer `core-back` declares that the backend can also resolve is SHARED, matching the
  measurement from before the CLI joined this repository

### Requirement: The packager writes only inside this repository

The packager MUST write its generated template mirror to a path inside this repository and MUST NOT
reference a sibling repository. Before this change, `scripts/packager/**` carried 12 hardcoded
`../aurora-catalyst-cli/...` destinations, so the two repositories had to be checked out as siblings
at exact relative paths for the tooling to work at all.

#### Scenario: No packager destination escapes the repository

- **WHEN** `scripts/packager/**` is inspected for destination paths
- **THEN** every destination resolves inside `packages/cli/src/templates/`, and no `../aurora-catalyst-cli`
  path remains anywhere in the repository

#### Scenario: The packager runs without a sibling checkout

- **WHEN** the packager runs in a clone that has no sibling `aurora-catalyst-cli` directory present
- **THEN** it completes and writes the mirror under `packages/cli/src/templates/`

### Requirement: A stale template mirror fails CI

Continuous integration MUST fail when the committed template mirror no longer matches what the
packager would emit from the current `backend/`, `frontend/` and workspace root. The mirror was last
regenerated on 2026-07-14 and silently drifted across two consolidations; that drift is what this
requirement makes impossible to ignore.

#### Scenario: A change that invalidates the mirror without regenerating it fails

- **WHEN** a pull request modifies a file under `backend/` or `frontend/` that the packager mirrors,
  and does not include the regenerated mirror
- **THEN** the drift check runs the packager, finds a difference against the committed mirror, and
  fails the pull request

#### Scenario: A regenerated mirror passes

- **WHEN** the same pull request includes the regenerated mirror
- **THEN** the drift check finds no difference and passes

#### Scenario: The check is deterministic across runs

- **WHEN** the packager runs twice over an unchanged tree
- **THEN** both runs produce byte-identical output, so the check cannot fail spuriously

### Requirement: No publish path can ship an unbuilt dist

Publishing `@aurorajs.dev/catalyst-cli` MUST rebuild `dist/` first, on every path that produces a
tarball. Before this change the manual path (`make publish` → `scripts/deployments/publish.sh`)
never built at all, and `prepack` only generated the oclif manifest and README — so whatever `dist/`
happened to be on disk was published.

#### Scenario: Packing rebuilds before producing the tarball

- **WHEN** `npm pack` or `pnpm publish` runs against the package
- **THEN** the build runs as part of `prepack`, and the resulting tarball's `dist/templates/`
  contains both the hand-written `codegen/` templates and the generated scaffold mirror

#### Scenario: The published package can scaffold

- **WHEN** the published tarball is installed and `catalyst new` runs from it
- **THEN** the scaffold templates resolve from `dist/templates/`, because `files` ships `./dist` and
  the build copies `src/templates` into it

### Requirement: The CLI releases through the shared orchestration under its own tag namespace

Releasing the CLI MUST use the same `releasePackage(...)` orchestration already shared by
`core-back` and `core-front`, and MUST tag under a package-scoped namespace. The retired
`publish.sh` tagged `v$VERSION`, which is the PRODUCT version line's namespace in this monorepo
(`bump-version.ts`) — the same collision already corrected for `core-back` in phase 1.

#### Scenario: The release entry point delegates rather than reimplementing

- **WHEN** `release-cli.ts` runs
- **THEN** it resolves `packages/cli` and calls the shared `releasePackage(...)`, implementing no
  copy of the bump-tag-publish sequence

#### Scenario: The tag does not collide with the product version line

- **WHEN** the CLI is released at version `X.Y.Z`
- **THEN** the git tag is `catalyst-cli-vX.Y.Z`, never the bare `vX.Y.Z` the product line uses

#### Scenario: The product bump leaves the CLI untouched

- **WHEN** the product version bump script runs
- **THEN** `packages/cli/package.json` keeps its own version unchanged

### Requirement: Hand-written codegen templates remain committed source

The `.eta` templates under `packages/cli/src/templates/codegen/` MUST remain committed and MUST NOT
be treated as packager output. They are the CLI's own source — 944 KB across 146 files that encode
the emission rules — and are regenerated into user projects on every `catalyst generate`, unlike the
init-only scaffold mirror the packager produces.

#### Scenario: The drift check ignores hand-written templates

- **WHEN** the drift check compares the committed tree against packager output
- **THEN** it compares only the generated scaffold directories, and a hand-edited `.eta` under
  `codegen/` never registers as drift

### Requirement: The install-time build hazard is not reintroduced

`packages/cli` MUST NOT declare a `prepare` script. `core-back` and `core-front` both declare
`"prepare": "pnpm run build"`, which makes their build run on every `pnpm install` of the whole
monorepo — accepted debt from phases 1 and 2. The CLI does not carry it today and must not acquire
it for symmetry with its two sibling packages.

#### Scenario: Installing the workspace does not build the CLI

- **WHEN** `pnpm install` runs at the workspace root
- **THEN** no build of `packages/cli` is triggered, and its `package.json` declares no `prepare`
  script

### Requirement: The repository has a single planning home

OpenSpec planning artifacts MUST live in one `openspec/` directory at the workspace root. The CLI
contributed 13 specs (zero name collisions against the root's 161 specs) and 59 archived changes (one
name collision against the root's archive — see the companion-pair scenario below), so the merge is a
copy with, at most, a folder rename to reconcile — never a content overwrite.

#### Scenario: No nested planning home survives

- **WHEN** the repository is inspected for OpenSpec configuration
- **THEN** only the root `openspec/` exists, and `packages/cli/openspec/` is gone

#### Scenario: The CLI's specs are reachable from the root

- **WHEN** the 13 capabilities the CLI contributed are looked up under `openspec/specs/`
- **THEN** each resolves, and none overwrote a pre-existing spec of the same name

#### Scenario: A cross-repo companion pair sharing one archived-change name is renamed, not overwritten

- **WHEN** an archived change name exists in both the CLI's `openspec/changes/archive/` and the
  root's, and the two `proposal.md` files each describe themselves as the other's mirror (e.g. one
  covers the frontend-side rename, the other the CLI-scaffold-side rename of the same convention)
- **THEN** neither folder is overwritten by the other; both are moved into the root's
  `openspec/changes/archive/`, each renamed with the suffix that its own `proposal.md` already uses
  to describe itself (`-frontend`, `-cli`, …), preserving both halves of the historical record

### Requirement: The CLI suite runs in CI on its own paths

Continuous integration MUST run the CLI's mocha suite when its files change, using the same
path-filtered pattern already used for `core-back` and `core-front`, so unrelated changes do not
trigger it.

#### Scenario: A change inside the package triggers its suite

- **WHEN** a pull request modifies files under `packages/cli/`
- **THEN** the workflow running the CLI's mocha suite is triggered

#### Scenario: An unrelated change does not trigger it

- **WHEN** a pull request modifies only backend files
- **THEN** the workflow running the CLI's suite is not triggered
