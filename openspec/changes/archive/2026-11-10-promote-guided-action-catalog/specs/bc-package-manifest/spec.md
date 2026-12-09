## MODIFIED Requirements

### Requirement: The packager SHALL publish every package from its manifest through one generic pipeline

`pnpm` packaging of a package SHALL copy exactly the backend and frontend paths its manifest declares into `packages/cli/src/templates/{backend,frontend}/packages/<package>`, together with the manifest itself, the business-rule sidecar, and the manual sidecar of its bounded contexts. Only the bounded contexts the package owns SHALL ship sidecars; the manual sidecar SHALL carry the bounded context's `CONTEXT.md`, `processes.yaml` and `actions.yaml` byte-identical at its root, and `catalyst add` and `catalyst upgrade` SHALL copy them to `blueprint/<bc>/CONTEXT.md`, `blueprint/<bc>/processes.yaml` and `blueprint/<bc>/actions.yaml` of the project. No per-package packager script SHALL remain once every package is migrated. The published tree SHALL stay under the CI drift gate that already covers `packages/cli/src/templates/` (HR-ARTIFACTS-001), and that gate SHALL run on a pull request that changes only one of those root files.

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
