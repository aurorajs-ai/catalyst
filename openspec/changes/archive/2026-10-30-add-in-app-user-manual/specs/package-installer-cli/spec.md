## ADDED Requirements

### Requirement: A package SHALL ship the manual of its bounded contexts

The packager SHALL publish, for every bounded context a catalog package installs (its `members`, or
its `packageFolder` when it has no members), the manual files of that bounded context as a sidecar at
`packages/cli/src/templates/backend/manual/<bc>/<lang>/<module>.md`, beside the package template trees and
never inside them, identical to `blueprint/<bc>/manual/<lang>/<module>.md`. A bounded context without a `blueprint/<bc>/manual/` directory, or that no catalog
package installs, SHALL produce no sidecar folder. Every publish SHALL replace the sidecar folder of a
bounded context. The sidecar SHALL sit under a template root that the CLI template drift gate
regenerates and compares (HR-ARTIFACTS-001).

#### Scenario: The identity sidecar carries the manuals of its members

- **WHEN** `node scripts/packager/publish.mjs` runs and `blueprint/iam/manual/es/account.md` exists
- **THEN** `packages/cli/src/templates/backend/manual/iam/es/account.md` is identical to it

#### Scenario: The mirror stays in sync

- **WHEN** `node scripts/packager/publish.mjs` runs a second time over the same source tree
- **THEN** `git status --porcelain -- packages/cli/src/templates` is empty

### Requirement: `catalyst add` SHALL install the package's manual

After the halves a package declares have installed, `catalyst add <package>` SHALL copy the manual
sidecar of every bounded context of the package into `<monorepo root>/blueprint/<bc>/manual/`, with the
same semantics as the business-rules copy: without `--force`, an existing manual file is kept and
reported as skipped; with `--force`, it is overwritten. A bounded context with no sidecar copies
nothing. If a half fails, the copy does not run.

#### Scenario: Adding identity installs its manuals

- **WHEN** `catalyst add identity` runs on a project created by `catalyst new`
- **THEN** `blueprint/iam/manual/`, `blueprint/o-auth/manual/` and `blueprint/tools/manual/` hold the files of
  the identity manual sidecar, for the bounded contexts that have one

#### Scenario: A customised manual file is kept without --force

- **WHEN** the project already has `blueprint/iam/manual/es/account.md` with local edits and
  `catalyst add identity` runs without `--force`
- **THEN** that file is byte-identical to its content before the command
- **AND** the command output counts it among the skipped existing files

#### Scenario: The project's release log is never touched

- **WHEN** the project has `blueprint/iam/manual/es/releases.md` and `catalyst add identity --force` runs
- **THEN** that file is byte-identical to its content before the command
