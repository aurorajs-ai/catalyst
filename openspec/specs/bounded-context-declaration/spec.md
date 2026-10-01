# bounded-context-declaration Specification

## Purpose

Lets every bounded context declare its own IAM bounded context and permissions without depending on the
IAM package, so that IAM, when installed, registers them all at boot and an application without IAM
still compiles and boots.

## Requirements

### Requirement: The framework publishes a bounded-context declaration contract

`@aurorajs.dev/core-back` SHALL export a `BoundedContextDeclaration` class whose instances carry two
readonly lists: `boundedContexts`, typed `SeederBoundedContext[]`, and `permissions`, typed
`SeederPermission[]`. The contract SHALL carry only bounded contexts and permissions. It SHALL NOT carry
role assignments beyond the `roleIds` a seed already declares, business or catalog data, or key-value
configuration. The class's doc comment SHALL state when to use a declaration and when to use a port
(see the `cross-bc-ports` capability).

#### Scenario: The contract is importable from the framework package

- **WHEN** a backend file imports `BoundedContextDeclaration` from `@aurorajs.dev/core-back`
- **THEN** the import resolves
- **AND** `new BoundedContextDeclaration(boundedContexts, permissions)` exposes both lists unchanged as readonly properties

#### Scenario: The contract carries nothing but bounded contexts and permissions

- **WHEN** the public surface of `BoundedContextDeclaration` is inspected
- **THEN** it exposes exactly `boundedContexts` and `permissions`
- **AND** it exposes no field for key-values, catalog rows or role grants

### Requirement: Each bounded context declares its bounded context and permissions in its own module

Every backend bounded context that today registers itself in IAM SHALL provide, in its own
`@api/<bc>/<bc>.module.ts`, exactly one provider
`{ provide: BoundedContextDeclaration, useValue: new BoundedContextDeclaration(boundedContexts, permissions) }`,
built from the `boundedContexts` and `permissions` exported by `@app/<bc>/<bc>.seed.ts`. The bounded
context SHALL NOT import anything from `@bridges/iam` to register its bounded context or its permissions.
This applies to generated and hand-written bounded contexts alike (`storage-account` included). No
dependency from a bounded context to IAM is created (HR-BRIDGES-002).

#### Scenario: A bounded context module provides its declaration

- **WHEN** `backend/src/@api/tools/tools.module.ts` is inspected
- **THEN** its `providers` contain a `BoundedContextDeclaration` built from `@app/tools/tools.seed.ts`
- **AND** no file under `backend/src/@api/tools/`, `backend/src/@app/tools/` or `backend/src/@bridges/tools/` imports from `@bridges/iam`

#### Scenario: No seeder registers a bounded context through IAM ports

- **WHEN** `backend/src/` is searched for `IAM_BOUNDED_CONTEXT_SEEDER` or `IAM_PERMISSION_SEEDER`
- **THEN** there are no matches

### Requirement: IAM registers every declared bounded context and permission at boot

When the IAM package is installed, the application SHALL discover, during `onApplicationBootstrap`,
every `BoundedContextDeclaration` provided by any module of the application, whatever the import graph.
It SHALL then upsert all declared bounded contexts in one awaited write, with conflict target `root`
and update fields `name`, `sort` and `isActive`. After that write completes, it SHALL upsert all declared
permissions in one awaited write, with conflict target `name` and update field `boundedContextId`. The
registration SHALL NOT be fire-and-forget. A failed write SHALL propagate and fail the boot, never be
swallowed. When no declaration exists, the collector SHALL issue no write. Permission-to-role
assignment stays manual, and the collector passes `roleIds` exactly as declared (BR-IAM-ROLE-003
mantiene).

#### Scenario: Boot registers every installed bounded context

- **WHEN** the reference backend boots with IAM installed against an empty IAM schema
- **THEN** after `onApplicationBootstrap` completes, IAM holds one bounded context per declaring bounded context, keyed by `root`
- **AND** IAM holds every declared permission, each linked to its declared bounded context

#### Scenario: Re-boot is idempotent

- **WHEN** the application boots a second time with the same declarations
- **THEN** no bounded context and no permission is duplicated

#### Scenario: Bounded contexts are written before permissions

- **WHEN** the collector runs
- **THEN** the permission upsert starts only after the bounded-context upsert has resolved

#### Scenario: A write failure fails the boot

- **WHEN** either upsert rejects
- **THEN** the rejection propagates out of `onApplicationBootstrap` and the application does not finish booting

### Requirement: Without IAM, declarations are inert

An application that does not install the IAM package SHALL compile and boot with every installed
bounded context still providing its declaration. Nothing collects the declarations, and nothing fails
because of them. No optional injection, no no-op adapter and no fallback registry SHALL be added to
make this work.

#### Scenario: Tools without identity carries no IAM import

- **WHEN** the `tools` backend package tree (`packages/cli/src/templates/backend/packages/tools`) is searched
- **THEN** no file imports from `@bridges/iam`, `@app/iam` or `@api/iam`

#### Scenario: An application without IAM registers nothing and does not fail

- **WHEN** an application without the IAM package boots with `ToolsModule` installed
- **THEN** the `tools` declaration is instantiated and no registration is attempted
- **AND** boot does not fail because of the declaration

### Requirement: The generator emits a declaration, not a seeder

For a new bounded context, the backend generator SHALL emit a `<bc>.module.ts` that provides the
`BoundedContextDeclaration` built from `@app/<bc>/<bc>.seed.js`. It SHALL NOT emit
`@api/<bc>/<bc>.seeder.ts`. The `<bc>.seed.ts` template SHALL keep exporting `boundedContexts` and
`permissions` with its deterministic ids. A seeder file left on disk by an earlier generation is not
deleted by `catalyst generate`.

#### Scenario: The module template provides the declaration

- **WHEN** the BC module template is rendered for bounded context `tools`
- **THEN** the output imports `BoundedContextDeclaration` from `@aurorajs.dev/core-back` and `boundedContexts`, `permissions` from `@app/tools/tools.seed.js`
- **AND** it provides `{ provide: BoundedContextDeclaration, useValue: new BoundedContextDeclaration(boundedContexts, permissions) }`
- **AND** it does not import or provide any `ToolsSeeder`

#### Scenario: No seeder template is rendered

- **WHEN** a new bounded context is generated
- **THEN** no file named `<bc>.seeder.ts` is written under `@api/<bc>/`

### Requirement: Seeders keep only data that is not BC or permission registration

A bounded context that seeds data other than its bounded context and permissions SHALL keep that
seeding in its own seeder, without any IAM injection. That data includes key-values through
`TOOLS_KEY_VALUE_SEEDER`, catalog rows and system reports. A seeder that this change leaves with no
generated content SHALL NOT carry the `@aurora-catalyst-generated` header.

#### Scenario: The o-auth seeder keeps only its key-value seeding

- **WHEN** `backend/src/@api/o-auth/o-auth.seeder.ts` is inspected
- **THEN** it injects `TOOLS_KEY_VALUE_SEEDER` and seeds the `oAuth.impersonation.privilegeDenylist` key with conflict target `id` and update fields `key`, `type`, `description`
- **AND** it injects neither IAM seeder port and carries no `@aurora-catalyst-generated` header
