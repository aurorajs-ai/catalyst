# Spec Delta

## MODIFIED Requirements

### Requirement: The CLI SHALL keep one package catalog in which each package declares its halves

The package catalog SHALL be the set of package manifests the CLI ships. Each manifest SHALL declare
its name, its label, its `requires` and its copy paths per half; a package installs exactly the halves
for which it declares copy paths. The CLI SHALL NOT infer a half by probing whether a template
directory exists. A package that declares both halves installs the backend and the frontend of each of
its bounded contexts, so a bounded context installed in the backend always has its frontend installed
too (owner rule). The catalog SHALL be:

| Package | Halves | `requires` |
| --- | --- | --- |
| `automation` | back, front | `identity` |
| `business-partner-portal` | back, front | `identity`, `queue-manager`, `common`, `storage-account`, `automation`, `fiscal`, `sap-integration` |
| `common` | back, front | `identity` |
| `dashboard` | back, front | `identity` |
| `fiscal` | back, front | `identity`, `common` |
| `hub` | back, front | `identity` |
| `identity` | back, front | `tools` |
| `production-planning` | back, front | `identity` |
| `queue-manager` | back, front | — |
| `reporting` | back, front | `identity` |
| `sap-integration` | back, front | `identity`, `queue-manager` |
| `storage-account` | back | `identity` |
| `tools` | back, front | — |

The catalog SHALL expose no standalone `iam` or `o-auth` package; the `identity` manifest copies the
`iam` and `o-auth` trees. local-provider is indivisible, on both halves:

- in the backend, the `iam-client-reader` bridge binds an iam-owned token to an o-auth adapter;
- in the frontend, the o-auth admin UI is inert without iam's `CurrentAccountIamAdapter`.

`identity` requires `tools` because `o-auth` reads the `tools` key-value store at runtime; `tools` is
also installable on its own. No manifest declares members: grouping is expressed only through
`requires`. `storage-account` has no frontend, so it declares only backend copy paths.

#### Scenario: One catalog with declared halves

- **WHEN** the catalog is inspected
- **THEN** it contains exactly the thirteen packages of the table, each declaring copy paths for at
  least one half
- **AND** it contains no package named `iam` or `o-auth`

#### Scenario: Halves are declared, not probed

- **WHEN** a test manifest declares only backend copy paths and a `frontend/packages/<name>` template
  directory exists
- **THEN** `catalyst add <name>` installs only the backend half

#### Scenario: Requirements are declared in the manifest

- **WHEN** the `fiscal` manifest is inspected
- **THEN** its `requires` lists `identity` and `common`

#### Scenario: The supplier portal is not a meta-package

- **WHEN** the manifests of `common`, `storage-account`, `fiscal`, `automation`, `sap-integration` and
  `business-partner-portal` are inspected
- **THEN** each copies only its own bounded context and expresses its prerequisites only through
  `requires`

## ADDED Requirements

### Requirement: A package without a frontend half SHALL install only its backend half

A package that declares `halves: ['back']` SHALL copy and wire only the backend, and SHALL NOT require a
`frontend/` workspace.

#### Scenario: storage-account installs only the backend

- **WHEN** `catalyst add storage-account` runs on an application with `identity`
- **THEN** only `templates/backend/packages/storage-account` is copied and its backend installer runs
- **AND** nothing under `frontend/` is read, created or changed

## REMOVED Requirements

### Requirement: A back-only package SHALL install only its backend half

**Reason**: its scenario installs `authorization-code`, a package that this change retires.

**Migration**: "A package without a frontend half SHALL install only its backend half" keeps the behaviour, with `storage-account` as the example.
