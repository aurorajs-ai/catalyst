## ADDED Requirements

### Requirement: `catalyst add identity` SHALL install iam and o-auth and require tools

One `catalyst add identity` SHALL install the backend and the frontend trees of `iam` and `o-auth`
from the `identity` manifest, and SHALL install `tools` as a requirement in the same merge when the
lockfile does not list it.

#### Scenario: Identity installs six trees in one merge

- **WHEN** `catalyst add identity` finishes on a clean scaffold
- **THEN** `backend/src/@{api,app,bridges}/{iam,o-auth,tools}` and
  `frontend/src/app/domains/admin/apps/{iam,o-auth,tools}` exist
- **AND** the lockfile lists `identity` and `tools`

## MODIFIED Requirements

### Requirement: `catalyst add` SHALL take the package, not a scope, and install every declared half

The command SHALL be `catalyst add [PACKAGE] [-v|--verbose]`. It has no `scope` argument and no
`--force` flag: installed files are updated through the merge of `aurora/scaffold`, never overwritten.
To restore a package file to its pristine rendering, the developer runs
`git checkout aurora/scaffold -- <path>`.

- `PACKAGE` is optional and positional. When it is given, no prompt opens.
- When it is omitted, the command prompts once, from the single package catalog.
- A `PACKAGE` that is not in the catalog fails before any file is copied or any git write. The message
  lists the valid packages.
- One invocation installs every half the package declares, and every half of each package added as a
  requirement.
- `catalyst add back` and `catalyst add front` no longer exist. `back` and `front` are not package
  names, so `catalyst add back` fails as an unknown package and lists the valid ones.

#### Scenario: Positional package installs without a prompt

- **WHEN** the user runs `catalyst add tools` in a non-interactive shell
- **THEN** no prompt opens and the `tools` package is installed

#### Scenario: No package prompts from the single catalog

- **WHEN** the user runs `catalyst add` with no argument
- **THEN** one select lists every package of the single catalog, each once

#### Scenario: Unknown package fails before copying

- **WHEN** the user runs `catalyst add back`
- **THEN** the command fails, naming the valid packages
- **AND** no file under `backend/` or `frontend/` is created or changed, and `aurora/scaffold` does not
  move

#### Scenario: The force flag no longer exists

- **WHEN** the user runs `catalyst add tools --force`
- **THEN** the command fails as an unknown flag and changes nothing

### Requirement: The CLI SHALL keep one package catalog in which each package declares its halves

The package catalog SHALL be the set of package manifests the CLI ships. Each manifest SHALL declare
its name, its label, its `requires` and its copy paths per half; a package installs exactly the halves
for which it declares copy paths. The CLI SHALL NOT infer a half by probing whether a template
directory exists. A package that declares both halves installs the backend and the frontend of each of
its bounded contexts, so a bounded context installed in the backend always has its frontend installed
too (owner rule). The catalog SHALL be:

| Package | Halves | `requires` |
| --- | --- | --- |
| `authorization-code` | back | none declared today; measured from its imports when its manifest is written |
| `automation` | back, front | `identity` |
| `business-partner-portal` | back, front | `identity`, `queue-manager`, `common`, `storage-account`, `automation`, `fiscal`, `sap-integration` |
| `common` | back, front | `identity` |
| `dashboard` | back, front | `identity` |
| `fiscal` | back, front | `identity`, `common` |
| `identity` | back, front | `tools` |
| `production-planning` | back, front | `identity` |
| `queue-manager` | back, front | none declared today; measured from its imports when its manifest is written |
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

### Requirement: `catalyst add tools` SHALL install both halves of tools without identity

`catalyst add tools` SHALL install the backend and the frontend halves of `tools` on an application
without identity, and SHALL touch no `iam` or `o-auth` path. Measured: no `tools` file, in backend or
frontend, imports `iam` or `o-auth`.

#### Scenario: Tools installs without identity

- **WHEN** `catalyst add tools` runs on an application that has no identity package
- **THEN** the `tools` backend and frontend trees are installed and the lockfile lists only `tools`
- **AND** no `iam` or `o-auth` path is created or changed

### Requirement: The business-partner-portal package SHALL ship its invoice-number SQL and tell the operator to run it

The `business-partner-portal` backend package SHALL carry
`src/database/migrations/0005_create_purchase_invoice_header_invoice_number_sequence.sql` and the
procedure directories `src/database/procedures/business_partner_portal_set_purchase_invoice_header_invoice_number`
and `src/database/procedures/business_partner_portal_trg_set_purchase_invoice_header_invoice_number`,
inside its manifest copy paths. The CLI SHALL NOT run or activate them. The post-merge banner SHALL name
them through the generic scripts line computed from the copy paths of the installed manifests (the
`bc-package-installation` banner requirement): the three SQL objects, the step to activate each record,
and `POST /tools/migration/run-scripts` and `POST /tools/procedure/run-scripts`. The package SHALL have no
banner text of its own.

The package SHALL ship `@config/business-partner-portal/business-partner-portal.providers.ts` as the
reference holds it: the archiver and sender ports bound to their empty implementations, importing no
`acme` code.

#### Scenario: The SQL travels with the package

- **WHEN** the packages are published
- **THEN** the `business-partner-portal` backend tree carries the migration file and both procedure directories
- **AND** no other package tree carries them

#### Scenario: The banner names the three SQL objects

- **WHEN** `catalyst add business-partner-portal` merges without conflict
- **THEN** the banner names `0005_create_purchase_invoice_header_invoice_number_sequence`, `business_partner_portal_set_purchase_invoice_header_invoice_number` and `business_partner_portal_trg_set_purchase_invoice_header_invoice_number`, together with `/tools/migration/run-scripts` and `/tools/procedure/run-scripts`
- **AND** the text comes from the generic scripts line, not from a package-specific message

## REMOVED Requirements

### Requirement: `catalyst add identity` SHALL install both halves of iam, o-auth and tools

**Reason**: It specified the run of the backend and frontend identity installers, which no longer
exist; the outcome is restated without installers.
**Migration**: See "`catalyst add identity` SHALL install iam and o-auth and require tools" in this
delta.

### Requirement: The back handler SHALL dispatch a meta-package by copying every member template tree

**Reason**: Packages no longer declare members, and installation no longer copies into the working
tree with skip-existing semantics. Grouping is expressed with `requires`, and every package reaches
the project through the render and merge of `aurora/scaffold`.
**Migration**: The `identity` manifest copies the `iam` and `o-auth` trees and requires `tools`; see
`bc-package-installation`.

### Requirement: The front handler SHALL dispatch a meta-package by copying every member template tree

**Reason**: Same as the backend half: no members, no skip-existing copy into the working tree.
**Migration**: See `bc-package-installation`.

### Requirement: The Identity installer SHALL be idempotent on the composition root

**Reason**: No installer edits the composition root. Composition files are generated whole from the
installed manifests, so a repeated rendering is byte-identical by construction.
**Migration**: See "Composition files SHALL be generated whole from the installed manifests" in
`bc-package-installation`.

### Requirement: The frontend Identity installer SHALL be idempotent on all wiring

**Reason**: Same as the backend: routes, navigation, icons and provider bindings are generated whole.
**Migration**: See `bc-package-installation`.

### Requirement: A supplier-portal package SHALL declare its prerequisites in its banner and the CLI SHALL NOT check them

**Reason**: Prerequisites are declared as `requires` in each manifest and resolved by `catalyst add`,
which installs the missing ones in the same merge.
**Migration**: See "`catalyst add` SHALL resolve requirements transitively and show the plan first" in
`bc-package-installation`.
