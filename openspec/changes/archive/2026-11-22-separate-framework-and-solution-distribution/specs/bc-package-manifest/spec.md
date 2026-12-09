# Spec Delta

## ADDED Requirements

### Requirement: Each manifest SHALL declare its kind

Every manifest SHALL declare `kind`, either `framework` or `framework-solution`. A `framework-solution` manifest SHALL also declare `repository`, the git URL of its private repository; a `framework` manifest SHALL NOT declare it. A manifest without `kind`, with another value, or breaking the `repository` rule SHALL fail validation, naming the manifest and the field. Nothing defaults the kind.

#### Scenario: A manifest without kind is rejected

- **WHEN** a manifest declares no `kind`
- **THEN** manifest validation fails, naming the manifest file and `kind`

#### Scenario: A framework solution without repository is rejected

- **WHEN** a manifest declares `kind: framework-solution` and no `repository`
- **THEN** manifest validation fails, naming the manifest file and `repository`

#### Scenario: A framework package with a repository is rejected

- **WHEN** a manifest declares `kind: framework` and `repository: git@github.com:org/x.git`
- **THEN** manifest validation fails, naming the manifest file and `repository`

#### Scenario: An unknown kind is rejected

- **WHEN** a manifest declares `kind: client-solution`
- **THEN** manifest validation fails, naming the manifest file and `kind`

### Requirement: A package's kind SHALL follow the written classification rule

The owner SHALL decide the kind with two questions in order. First: does a framework package need it, in its `requires` or through a port? Then it is `framework`, because a framework package never depends on a solution. Otherwise: a sector-independent capability is `framework`; a complete business process for a kind of business is a solution, `framework-solution` when catalyst owns it and distributes it to several clients. A client solution has no manifest in catalyst.

#### Scenario: No framework package requires a framework solution

- **WHEN** the manifest set is validated
- **THEN** validation fails, naming both manifests, if a `framework` manifest lists a `framework-solution` manifest in its `requires`

#### Scenario: The catalog is classified

- **WHEN** the manifests of `blueprint/packages/` are read
- **THEN** `authorization-code`, `automation`, `common`, `dashboard`, `fiscal`, `hub`, `identity`, `queue-manager`, `reporting`, `sap-integration`, `storage-account` and `tools` declare `kind: framework`, `business-partner-portal` declares `kind: framework-solution`, and no `production-planning` manifest exists

### Requirement: The packager SHALL publish a framework solution only to its own repository tree

The packager SHALL publish a `framework-solution` package with the same layout the CLI templates use (`{backend,frontend}/packages/<package>`, the sidecars of its bounded contexts and its navigation i18n fragment) into a tree given explicitly by the caller, and SHALL refuse to publish it into the CLI template mirror, naming the manifest. At each CLI release, the tree of every `framework-solution` SHALL be committed to its `repository` and tagged with the released CLI version.

#### Scenario: A framework solution cannot reach the CLI mirror

- **WHEN** the packager is asked to publish `business-partner-portal` into `packages/cli/src/templates`
- **THEN** it fails naming `blueprint/packages/business-partner-portal.yaml` and writes nothing under the mirror

#### Scenario: A framework solution is published to the tree it is given

- **WHEN** the packager publishes `business-partner-portal` into an explicit tree
- **THEN** that tree holds `backend/packages/business-partner-portal/package.yaml`, its declared backend and frontend paths, `backend/business-rules/business-partner-portal/`, `backend/manual/business-partner-portal/` and `frontend/navigation-i18n/business-partner-portal/`

#### Scenario: A release tags the solution repository with the CLI version

- **WHEN** CLI version `3.2.0` is released
- **THEN** the repository declared by `business-partner-portal` holds a tag `3.2.0` whose tree is that package's published tree

### Requirement: The published CLI SHALL carry no solution package

The npm tarball of `@aurorajs.dev/catalyst-cli` SHALL carry the monorepo scaffold, the harness and the `framework` packages only: no file of a `framework-solution` package and no file of a client solution.

#### Scenario: The tarball carries neither solution

- **WHEN** `npm pack --dry-run` lists the tarball of a built `packages/cli`
- **THEN** no listed path contains `production-planning` or `business-partner-portal`

## MODIFIED Requirements

### Requirement: The packager SHALL publish every package from its manifest through one generic pipeline

`pnpm` packaging of a `framework` package SHALL copy exactly the backend and frontend paths its manifest declares into `packages/cli/src/templates/{backend,frontend}/packages/<package>`, together with the manifest itself, the business-rule sidecar, and the manual sidecar of its bounded contexts. A `framework-solution` package SHALL go through the same pipeline into its own repository tree instead, never into `packages/cli/src/templates`. Only the bounded contexts the package owns SHALL ship sidecars; the manual sidecar SHALL carry the bounded context's `CONTEXT.md`, `processes.yaml` and `actions.yaml` byte-identical at its root, and `catalyst add` and `catalyst upgrade` SHALL copy them to `blueprint/<bc>/CONTEXT.md`, `blueprint/<bc>/processes.yaml` and `blueprint/<bc>/actions.yaml` of the project. No per-package packager script SHALL remain once every package is migrated. The published tree SHALL stay under the CI drift gate that already covers `packages/cli/src/templates/` (HR-ARTIFACTS-001), and that gate SHALL run on a pull request that changes only one of those root files.

#### Scenario: A declared path is published

- **WHEN** a manifest declares the backend path `src/@bridges/storage-account` and the packager runs
- **THEN** `packages/cli/src/templates/backend/packages/storage-account/src/@bridges/storage-account` equals the source directory

#### Scenario: An undeclared path is not published

- **WHEN** a bounded context gains a source directory that its manifest does not declare
- **THEN** the packager does not publish it, and the drift gate shows no difference caused by it

#### Scenario: The manifest travels with the package

- **WHEN** the packager publishes a package
- **THEN** the published package directory contains the manifest the installer reads

#### Scenario: The developer context and the process catalog are published when present

- **WHEN** a package owns the bounded context `alpha` and `blueprint/alpha/CONTEXT.md`, `blueprint/alpha/processes.yaml` and `blueprint/alpha/actions.yaml` exist
- **THEN** the packager publishes the three byte-identical at the root of `templates/backend/manual/alpha/`, and publishes nothing for a bounded context the package does not own

#### Scenario: A missing CONTEXT.md or processes.yaml publishes nothing

- **WHEN** an owned bounded context has no `processes.yaml`
- **THEN** the packager publishes no `processes.yaml` in `manual/<bc>/`, and removes one left by an earlier run

#### Scenario: The installer copies both files into the project

- **WHEN** `catalyst add` or `catalyst upgrade` renders a package whose bounded context carries any of the three root files
- **THEN** the render holds `blueprint/<bc>/CONTEXT.md`, `blueprint/<bc>/processes.yaml` and `blueprint/<bc>/actions.yaml` (those present) with the published bytes, and none of them under `blueprint/<bc>/manual/`

#### Scenario: A catalog-only change runs the drift gate

- **WHEN** a pull request changes only `blueprint/tools/actions.yaml`
- **THEN** the drift-check workflow runs for it

#### Scenario: The mirror holds framework packages only

- **WHEN** the packager regenerates `packages/cli/src/templates`
- **THEN** `templates/{backend,frontend}/packages/` holds no `business-partner-portal` or `production-planning` folder, and `templates/backend/{business-rules,manual}/` and `templates/frontend/navigation-i18n/` hold none either
