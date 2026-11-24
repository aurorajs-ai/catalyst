## ADDED Requirements

### Requirement: A package SHALL ship the business-rule files of its bounded contexts

The packager SHALL publish, for every bounded context a catalog package installs — its `members`, or
its `packageFolder` when it has no members, the same set the navigation i18n fragment uses — the
business-rule files of that bounded context as a sidecar at
`packages/cli/src/templates/backend/business-rules/<bc>/<aggregate>.md`, beside the package template
trees and never inside them. Each file SHALL be identical to
`blueprint/<bc>/business-rules/<aggregate>.md` except that every `### Implementa` section (from that
heading up to the next `## ` or `### ` heading, or the end of the file) is removed, because its
evidence paths resolve only in aurora-catalyst; the code keeps its `@rule` citations.

- Selection is by directory: a bounded context ships exactly the `*.md` files of its own
  `blueprint/<bc>/business-rules/` directory. The frontmatter `bounded_contexts` of a rule SHALL NOT add
  or remove a file.
- A bounded context without a `blueprint/<bc>/business-rules/` directory SHALL produce no sidecar folder.
- A bounded context that no catalog package installs SHALL produce no sidecar folder, whatever rule
  files it has.
- Every publish SHALL replace the sidecar folder of a bounded context, so a rule file deleted from
  `blueprint/` disappears from the mirror.

The sidecar is a generated mirror an external consumer reads, so it SHALL sit under a template root
the CLI template drift gate regenerates and compares, and the gate SHALL trigger on a pull request
that changes only a rule file (HR-ARTIFACTS-001).

#### Scenario: The identity sidecar carries the rules of its three members

- **WHEN** `node scripts/packager/publish.mjs` runs
- **THEN** `packages/cli/src/templates/backend/business-rules/` contains the folders `iam`, `o-auth`
  and `tools`
- **AND** each holds the same file names as `blueprint/<bc>/business-rules/`, each identical to its
  source once its `### Implementa` sections are removed
- **AND** no sidecar file contains a `### Implementa` heading

#### Scenario: A package whose bounded context has no rules ships none

- **WHEN** the packager publishes the `queue-manager` package
- **THEN** `packages/cli/src/templates/backend/business-rules/queue-manager/` does not exist

#### Scenario: A bounded context without a package ships nothing

- **WHEN** `node scripts/packager/publish.mjs` runs
- **THEN** `packages/cli/src/templates/backend/business-rules/` contains no folder for `hub`, `common`,
  `dashboard`, `automation`, `business-partner-portal`, `northwind` or `sap-integration`

#### Scenario: A deleted rule file leaves the mirror

- **WHEN** a rule file is removed from `blueprint/<bc>/business-rules/` and the packager runs again
- **THEN** the sidecar folder of `<bc>` no longer contains that file

#### Scenario: A rule-only pull request triggers the drift gate

- **WHEN** a pull request changes only `blueprint/<bc>/business-rules/<aggregate>.md`
- **THEN** the `paths:` filter of `cli-template-drift-check.yml` matches it and the drift check runs

#### Scenario: The mirror stays in sync

- **WHEN** `node scripts/packager/publish.mjs` runs a second time over the same source tree
- **THEN** `git status --porcelain -- packages/cli/src/templates` is empty

### Requirement: `catalyst add` SHALL install the package's business rules and regenerate the project's index

After the halves a package declares have installed, `catalyst add <package>` SHALL copy the sidecar
of every bounded context of the package (`members`, or `packageFolder` when there are no members) into
`<monorepo root>/blueprint/<bc>/business-rules/`, with the same semantics as the rest of the package copy:

- without `--force`, a rule file that already exists in the project is kept and reported as skipped;
- with `--force`, it is overwritten.

A bounded context with no sidecar folder copies nothing. Then, whether or not any file was copied,
the command SHALL regenerate the project's business-rules index by running `pnpm br:generate` with
the monorepo root as its working directory, so `blueprint/business-rules-index.json` and
`docs/business-rules/INDEX.md` describe exactly the rule files on the project's disk. If a half fails,
neither the copy nor the regeneration runs. If the regeneration fails, the command fails with that
error; a re-run converges.

#### Scenario: Adding identity installs its rules and indexes only them

- **WHEN** `catalyst add identity` runs on a project created by `catalyst new`
- **THEN** `blueprint/iam/business-rules/`, `blueprint/o-auth/business-rules/` and
  `blueprint/tools/business-rules/` hold the rule files of the identity sidecar
- **AND** every rule in `blueprint/business-rules-index.json` belongs to a file under one of those three
  directories

#### Scenario: An existing rule file is kept without --force

- **WHEN** the project already has `blueprint/iam/business-rules/account.md` with local edits and
  `catalyst add identity` runs without `--force`
- **THEN** that file is byte-identical to its content before the command
- **AND** the command output counts it among the skipped existing files, as the package halves report
  their own skips

#### Scenario: An existing rule file is overwritten with --force

- **WHEN** the same command runs with `--force`
- **THEN** `blueprint/iam/business-rules/account.md` is byte-identical to the sidecar file

#### Scenario: A package without rules still regenerates the index

- **WHEN** `catalyst add queue-manager` runs
- **THEN** no file is created under `blueprint/queue-manager/business-rules/`
- **AND** `pnpm br:generate` runs at the monorepo root

#### Scenario: The regeneration runs at the monorepo root, after both halves

- **WHEN** `catalyst add tools` runs
- **THEN** the business-rules step starts after the frontend half has finished
- **AND** `pnpm br:generate` runs with the monorepo root, not `backend/` or `frontend/`, as its working
  directory

#### Scenario: A failing half installs no rules

- **WHEN** the backend installer of a package throws
- **THEN** no rule file is copied into `blueprint/` and `pnpm br:generate` does not run
