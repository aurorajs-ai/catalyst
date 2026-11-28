# Spec Delta

## MODIFIED Requirements

### Requirement: The packager SHALL publish every package from its manifest through one generic pipeline

`pnpm` packaging of a `framework` package SHALL copy exactly the backend and frontend paths its manifest declares into `packages/cli/src/templates/{backend,frontend}/packages/<package>`, together with the manifest itself, the business-rule sidecar, the manual sidecar and the module-definitions sidecar of its bounded contexts. A `framework-solution` package SHALL go through the same pipeline into its own repository tree instead, never into `packages/cli/src/templates`. Only the bounded contexts the package owns SHALL ship sidecars; the manual sidecar SHALL carry the bounded context's `CONTEXT.md`, `processes.yaml` and `actions.yaml` byte-identical at its root, and `catalyst add` and `catalyst upgrade` SHALL copy them to `blueprint/<bc>/CONTEXT.md`, `blueprint/<bc>/processes.yaml` and `blueprint/<bc>/actions.yaml` of the project. The module-definitions sidecar SHALL carry, at `templates/backend/module-definitions/<bc>/`, every `blueprint/<bc>/*.module.yaml` directly under the bounded-context folder, byte-identical, and nothing else; every publish SHALL replace that folder, so a module definition deleted from `blueprint/` leaves the mirror, and an owned bounded context without module definitions SHALL produce no folder. No per-package packager script SHALL remain once every package is migrated. The published tree SHALL stay under the CI drift gate that already covers `packages/cli/src/templates/` (HR-ARTIFACTS-001), and that gate SHALL run on a pull request that changes only one of those root files or only one module definition.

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

#### Scenario: The module definitions of an owned bounded context are published

- **WHEN** a package owns the bounded context `alpha` and `blueprint/alpha/` holds `thing.module.yaml`, `CONTEXT.md` and a `business-rules/` folder
- **THEN** `templates/backend/module-definitions/alpha/` holds exactly `thing.module.yaml`, byte-identical to its source
- **AND** no `module-definitions/` folder is published for a bounded context the package does not own

#### Scenario: A deleted module definition leaves the mirror

- **WHEN** a `*.module.yaml` is removed from `blueprint/<bc>/` and the packager runs again
- **THEN** `templates/backend/module-definitions/<bc>/` no longer contains it

#### Scenario: The committed module-definitions mirror matches the catalog

- **WHEN** `node scripts/packager/publish.mjs` runs
- **THEN** `packages/cli/src/templates/backend/module-definitions/` holds a folder for exactly the bounded contexts owned by a `framework` package that have at least one `blueprint/<bc>/*.module.yaml`, each byte-identical to its sources
- **AND** it holds no folder for `storage-account` or `authorization-code`, which have no module definitions

#### Scenario: A module-definition-only change runs the drift gate

- **WHEN** a pull request changes only `blueprint/iam/account.module.yaml`
- **THEN** the drift-check workflow runs for it

#### Scenario: The mirror holds framework packages only

- **WHEN** the packager regenerates `packages/cli/src/templates`
- **THEN** `templates/{backend,frontend}/packages/` holds no `business-partner-portal` or `production-planning` folder, and `templates/backend/{business-rules,manual,module-definitions}/` and `templates/frontend/navigation-i18n/` hold none either

### Requirement: The packager SHALL publish a framework solution only to its own repository tree

The packager SHALL publish a `framework-solution` package with the same layout the CLI templates use (`{backend,frontend}/packages/<package>`, the business-rules, manual and module-definitions sidecars of its bounded contexts and its navigation i18n fragment) into a tree given explicitly by the caller, and SHALL refuse to publish it into the CLI template mirror, naming the manifest. At each CLI release, the tree of every `framework-solution` SHALL be committed to its `repository` and tagged with the released CLI version.

#### Scenario: A framework solution cannot reach the CLI mirror

- **WHEN** the packager is asked to publish `business-partner-portal` into `packages/cli/src/templates`
- **THEN** it fails naming `blueprint/packages/business-partner-portal.yaml` and writes nothing under the mirror

#### Scenario: A framework solution is published to the tree it is given

- **WHEN** the packager publishes `business-partner-portal` into an explicit tree
- **THEN** that tree holds `backend/packages/business-partner-portal/package.yaml`, its declared backend and frontend paths, `backend/business-rules/business-partner-portal/`, `backend/manual/business-partner-portal/`, `backend/module-definitions/business-partner-portal/` and `frontend/navigation-i18n/business-partner-portal/`
- **AND** `backend/module-definitions/business-partner-portal/` holds every `blueprint/business-partner-portal/*.module.yaml`, byte-identical

#### Scenario: A release tags the solution repository with the CLI version

- **WHEN** CLI version `3.2.0` is released
- **THEN** the repository declared by `business-partner-portal` holds a tag `3.2.0` whose tree is that package's published tree
