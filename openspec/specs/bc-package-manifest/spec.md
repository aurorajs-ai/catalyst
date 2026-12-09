# bc-package-manifest Specification

## Purpose
Defines the declarative manifest of an installable package in the source monorepo and the generic packager pipeline it drives, so packaging and installing a package are governed by one declaration instead of per-package scripts.

## Requirements

### Requirement: Each installable package SHALL have exactly one hand-written manifest

Every package of the `catalyst add` catalog SHALL be described by exactly one hand-written manifest at `blueprint/packages/<package>.yaml` in the source monorepo. `blueprint/packages/` is not a bounded context: every reader that iterates `blueprint/*` as bounded contexts SHALL skip it. The manifest SHALL be the single declaration that both the packager and the installer read. It SHALL declare only the following, and nothing the CLI infers:

- the package name and its human-readable label;
- the backend copy paths and the frontend copy paths; a half with no copy paths is not installed;
- `requires`: the names of the packages that must be installed with it, without version ranges;
- npm dependencies per half, each with a pinned exact version, and only those the application scaffold does not already ship (a dependency present in the scaffold `package.json` is never declared, so the scaffold stays the single source of its version);
- the `.env` keys the package needs, applied after the merge: a string is a development default, written when the key is absent; `null` marks a required key with no valid default, which the CLI never writes and reports when missing;
- the routes, navigation entries, widgets, queues, bridges and port/adapter bindings the package contributes to composition;
- the aggregates and the cross-BC relations the composition files register.

The manifest SHALL NOT accept free-form hooks, scripts or code. A manifest that names an unknown field, an unknown package in `requires`, or a dependency without an exact version SHALL fail validation with a message naming the manifest and the field.

#### Scenario: A manifest with an unpinned dependency is rejected

- **WHEN** a manifest declares the npm dependency `bullmq@^6.5.1`
- **THEN** manifest validation fails, naming the manifest file and the dependency

#### Scenario: A manifest with a script field is rejected

- **WHEN** a manifest declares a field that is not part of the manifest contract (for example `postInstall`)
- **THEN** manifest validation fails, naming the manifest file and the unknown field

#### Scenario: A requires entry naming no package is rejected

- **WHEN** a manifest declares `requires: [identty]` and no manifest named `identty` exists
- **THEN** manifest validation fails, naming the manifest and the unknown package

### Requirement: The backend half SHALL declare its composition with five fields

The `backend` half of a manifest SHALL declare its contribution to backend composition only through these fields:

- `modules`: the bounded contexts whose module `<Pascal(bc)>Module` from `@api/<bc>/<bc>.module.js` the application module imports;
- `aggregates`: per bounded context, its module names, each either a plain name or `{name, customFields: true}`; the aggregate name is `Pascal(bc) + Pascal(module)`, the naming convention `catalyst generate` uses;
- `relations`: per owning schema key, per relation label, either `{one, from, to}`, `{many, from, to}` (a to-many joined on a column of the target) or `{many, from, to, through: {table, from, to}}` (through a pivot table); no code expression;
- `bridges`: `imports`, the bounded contexts whose modules the bridges module imports, and `providers`, each `{name, token: {name, from}, adapter?: {name, from}}`;
- `queues`: the file stems under `src/@config/bullmq/` the queue barrel exports.

Validation SHALL fail, naming the manifest and the field, when:

- a bounded context in `modules` or `aggregates` is not owned by the package;
- a `relations` key is not the schema key of an aggregate the manifest declares;
- a bounded context in `bridges.imports` is owned neither by the package nor by a package in its transitive `requires` closure;
- the file `src/@bridges/providers/<name>.bridge.ts` of a provider, or `src/@config/bullmq/<stem>.ts` of a queue, is not among the backend copy paths;
- an `adapter.from` does not end in `/adapters/index.js`, or a `token.from` does (HR-BARRELS-002).

#### Scenario: A module of a bounded context the package does not own is rejected

- **WHEN** the `reporting` manifest declares `modules: [iam]`
- **THEN** manifest validation fails, naming the `reporting` manifest, `modules` and `iam`

#### Scenario: A bridge import outside the requires closure is rejected

- **WHEN** the `production-planning` manifest, whose `requires` closure is `identity` and `tools`, declares `bridges.imports: [common]`
- **THEN** manifest validation fails, naming the manifest, `bridges.imports` and `common`

#### Scenario: A bridge import inside the requires closure is accepted

- **WHEN** the `business-partner-portal` manifest, which requires `common`, declares `bridges.imports: [common]`
- **THEN** manifest validation passes for that entry

#### Scenario: A provider file not shipped by the package is rejected

- **WHEN** a manifest declares the bridge provider `account-loader` and its backend paths do not include `src/@bridges/providers/account-loader.bridge.ts`
- **THEN** manifest validation fails, naming the manifest, `bridges.providers` and the missing file

#### Scenario: A queue file not shipped by the package is rejected

- **WHEN** a manifest declares `queues: [sap-queue.constants]` and its backend paths do not include `src/@config/bullmq/sap-queue.constants.ts`
- **THEN** manifest validation fails, naming the manifest, `queues` and the missing file

#### Scenario: A many relation without a through table is accepted

- **WHEN** a manifest declares the relation `{many: automationStateMachineHistory, from: id, to: itemId}` with no `through`
- **THEN** manifest validation passes for that entry

#### Scenario: A relation written as code is rejected

- **WHEN** a manifest declares a relation as the string `r.one.iamAccount({ from: r.reportingReportFavorite.accountId, to: r.iamAccount.id })`
- **THEN** manifest validation fails, naming the manifest and the relation

### Requirement: The frontend half SHALL declare its composition with four fields

The `frontend` half of a manifest SHALL declare its contribution to frontend composition only through these fields:

- `routes`: the bounded contexts whose lazy route `{ path: '<kebab(bc)>', loadChildren: ... <camel(bc)>Routes }` the admin routes register;
- `navigation`: per sidebar section, `projects` or `navMain`, the bounded contexts whose `<camel(bc)>Navigation` that section spreads; the bounded context's `<camel(bc)>Icons` join the navigation icons;
- `widgets`: the bounded contexts whose `<camel(bc)>WidgetProviders` the widget providers aggregate;
- `bindings`: port/adapter bindings, each `{token: {name, from}, adapter: {name, from}}`.

Validation SHALL fail, naming the manifest and the field, when:

- a bounded context in `routes`, `navigation` or `widgets` has no `src/app/domains/admin/apps/<bc>` among the frontend copy paths;
- a bounded context in `navigation` is not in `routes`;
- `navigation` declares a section other than `projects` or `navMain`;
- a `token.from` does not start with `@aurora` (HR-PORTS-001), or an `adapter.from` does not start with `./domains/admin/apps/<bc>/` for a bounded context the package owns;
- two manifests of the same set bind the same token, naming both manifests.

#### Scenario: A route of a bounded context the package does not ship is rejected

- **WHEN** the `reporting` manifest declares `routes: [iam]`
- **THEN** manifest validation fails, naming the `reporting` manifest, `routes` and `iam`

#### Scenario: A navigation entry without a route is rejected

- **WHEN** a manifest declares `navigation: { navMain: [reporting] }` and `routes: []`
- **THEN** manifest validation fails, naming the manifest, `navigation` and `reporting`

#### Scenario: An unknown navigation section is rejected

- **WHEN** a manifest declares `navigation: { navSecondary: [reporting] }`
- **THEN** manifest validation fails, naming the manifest and `navigation.navSecondary`

#### Scenario: A binding whose token is not a framework port is rejected

- **WHEN** a manifest declares a binding with `token.from: './domains/admin/apps/iam/account'`
- **THEN** manifest validation fails, naming the manifest and `bindings`

#### Scenario: Two packages binding the same token are rejected

- **WHEN** two manifests of the resolved set both bind `CurrentAccountService`
- **THEN** validation fails, naming both manifests and the token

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

### Requirement: A package SHALL ship only its own bounded contexts and shared zones

A manifest SHALL declare copy paths only inside the subtrees of the bounded contexts the package owns, or inside shared zones (`@config`, `assets`, and the migrations and procedures directories used today). It SHALL NOT declare a path inside another bounded context's subtree (`@bridges/<other>`, `public/i18n/<other>`, frontend `apps/<other>`), so a package never ships or modifies another bounded context's files. A cross-BC need SHALL go through a port and adapter under `@bridges/` (HR-BRIDGES-003); an adapter whose consumer ships in another package ships with that consumer (E3). A bounded context is a directory of `backend/src/@app/`. A package owns the bounded contexts named by the `@api/<bc>` and `@app/<bc>` paths of its backend copy paths, and a bounded context SHALL be owned by at most one manifest: the packager fails, naming the bounded context and both manifests, when two manifests declare `@api/<bc>` or `@app/<bc>` for the same `<bc>`. The packager SHALL reject a manifest that declares a path inside another bounded context's subtree, naming the manifest and the path. No packaging-time pruning SHALL remain: a file that imports a bounded context its package does not ship fails compilation, and the fix is to move it to its consumer.

#### Scenario: A path in another bounded context is rejected

- **WHEN** the `identity` manifest declares the backend path `src/@bridges/production-planning/operator-account`
- **THEN** the packager fails, naming the `identity` manifest and that path, and publishes nothing for it

#### Scenario: A shared-zone path is accepted

- **WHEN** the `storage-account` manifest declares the backend path `src/@config/storage-account`
- **THEN** the packager publishes it

#### Scenario: No pruning step runs

- **WHEN** the packager publishes `identity`
- **THEN** the published tree equals the declared source paths, with no file removed by an import analysis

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

### Requirement: The published CLI SHALL carry no solution package

The npm tarball of `@aurorajs.dev/catalyst-cli` SHALL carry the monorepo scaffold, the harness and the `framework` packages only: no file of a `framework-solution` package and no file of a client solution.

#### Scenario: The tarball carries neither solution

- **WHEN** `npm pack --dry-run` lists the tarball of a built `packages/cli`
- **THEN** no listed path contains `production-planning` or `business-partner-portal`
