# Spec Delta

## ADDED Requirements

### Requirement: The render SHALL install the module definitions of every rendered package

`catalyst add` and `catalyst upgrade` SHALL copy the module-definitions sidecar of every bounded context a rendered package owns into `blueprint/<bc>/` of the rendering, byte-identical, so the files reach the project through the vendor-branch merge. A package outside the rendered set SHALL copy nothing. A framework solution SHALL be read from its own fetched clone, never from the CLI templates.

#### Scenario: The identity module definitions land at the bounded-context root

- **WHEN** the project renders the package set `identity`, `tools`
- **THEN** the rendering holds `blueprint/iam/account.module.yaml` and `blueprint/tools/key-value.module.yaml`, each byte-identical to the sidecar file
- **AND** no `*.module.yaml` sits under a `module-definitions/` folder of the rendering

#### Scenario: Only the rendered packages install module definitions

- **WHEN** the project renders the package set `tools` alone
- **THEN** the rendering holds `blueprint/tools/key-value.module.yaml`
- **AND** the rendering holds no `blueprint/iam/` folder

#### Scenario: A framework solution installs the module definitions of its own clone

- **WHEN** the project renders a framework solution fetched into its own clone, whose sidecar carries `<bc>/<module>.module.yaml`
- **THEN** the rendering holds `blueprint/<bc>/<module>.module.yaml` with the bytes of the clone's file
- **AND** nothing is read from `module-definitions/` of the CLI templates for that package

#### Scenario: A project edit to a shipped module definition survives the upgrade

- **WHEN** the project has edited `blueprint/iam/account.module.yaml` and `catalyst upgrade` renders a sidecar that did not change that file
- **THEN** after the merge the file keeps the project's edit, as any package file does

### Requirement: `catalyst generate` SHALL resolve a relation to a bounded context of an installed package

In a project whose rendered packages own the target bounded context, generating a project module whose `relationship.modulePath` names a module of that package SHALL succeed, reading the target's module definition installed by the render. A `relationship.modulePath` whose target YAML is absent from `blueprint/` SHALL keep failing before anything is written, with the existing "does not name an existing schema" error.

#### Scenario: A project module relates many-to-one to iam/account

- **GIVEN** a project rendered with `identity` and `tools`, with no `*.module.yaml` copied by hand
- **WHEN** the developer generates the backend and the frontend of a project module that declares a many-to-one relation with `modulePath: iam/account`
- **THEN** generation finishes without error

#### Scenario: A missing project target still fails

- **GIVEN** a project rendered with `identity` and `tools`
- **WHEN** the developer generates a project module whose relation declares `modulePath: sales/customer` and `blueprint/sales/customer.module.yaml` does not exist
- **THEN** generation fails with `relationship.modulePath "sales/customer" does not name an existing schema`, naming the expected file
