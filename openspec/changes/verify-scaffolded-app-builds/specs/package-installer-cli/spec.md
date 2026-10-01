## MODIFIED Requirements

### Requirement: `catalyst add backend` SHALL offer a combined "Identity (IAM + OAuth)" package

The `BACK_PACKAGES` catalog SHALL expose exactly one identity-related entry,
`{ name: 'Identity (IAM + OAuth)', packageFolder: 'identity', members: ['iam', 'o-auth', 'tools'] }`,
and SHALL NOT expose standalone `iam` or `o-auth` entries. local-provider is indivisible:
the `iam-client-reader` bridge binds an iam-owned token to an o-auth adapter, so a
standalone install would leave dangling cross-bounded-context imports. `tools` is a member because
`o-auth` imports the `tools` key-value port (`@bridges/tools/key-value/ports`) and its
`ToolsKeyValueTypeEnum` GraphQL type, and `tools` imports from `@bridges/iam`: none of the three
compiles without the others.

#### Scenario: Identity entry surfaces in the select prompt

- **WHEN** the user runs `catalyst add backend`
- **THEN** the interactive select lists "Identity (IAM + OAuth)" as a choice
- **AND** no "IAM" or "OAuth" standalone choice is offered

#### Scenario: No standalone identity entries are registered

- **WHEN** `BACK_PACKAGES` is inspected
- **THEN** it contains the `identity` meta-package entry with `members: ['iam', 'o-auth', 'tools']`
- **AND** it contains no entry whose `packageFolder` is `iam` or `o-auth`

### Requirement: The back handler SHALL dispatch a meta-package by copying every member template tree

A `PackageDefinition` MUST support an optional `members: string[]` field. When
`addBackPackage` resolves a selected `packageFolder` to a definition that declares
`members`, it MUST copy each member template directory (`packages/<member>`) into the
target before running the meta-package installer exactly once. When `members` is absent,
it MUST copy the single `packages/<packageFolder>` directory as before.

#### Scenario: Identity expands to iam and o-auth trees

- **WHEN** `addBackPackage('identity', flags)` runs against a clean install
- **THEN** the `iam` package tree is copied (producing `src/@api/iam`, `src/@app/iam`, `src/@bridges/iam`)
- **AND** the `o-auth` package tree is copied (producing `src/@api/o-auth`, `src/@app/o-auth`, `src/@bridges/o-auth`)
- **AND** the `identity` installer runs exactly once after every member copy completes

#### Scenario: Identity also expands to the tools tree

- **WHEN** `addBackPackage('identity', flags)` runs against a clean install
- **THEN** the `tools` package tree is copied (producing `src/@api/tools`, `src/@app/tools`, `src/@bridges/tools`)
- **AND** the `identity` installer runs only after it

#### Scenario: Single-member packages keep the legacy copy behavior

- **WHEN** `addBackPackage` resolves a definition with no `members`
- **THEN** only `packages/<packageFolder>` is copied
- **AND** the installer named `<packageFolder>` runs once

### Requirement: The Identity installer SHALL wire the `@bridges/bridges.module.ts` composition root

The `identity` installer MUST edit the existing (empty) `@bridges/bridges.module.ts` so
its `@Global() @Module` decorator declares `imports: [OAuthModule, IamModule]`;
`providers: [iamClientReaderBridge, credentialVerifierBridge, accountLoaderBridge,
iamBoundedContextSeederBridge, iamPermissionSeederBridge]`; and `exports:
[IAM_CLIENT_READER, CREDENTIAL_VERIFIER, ACCOUNT_LOADER, IAM_BOUNDED_CONTEXT_SEEDER,
IAM_PERMISSION_SEEDER]`. The installer MUST author `@bridges/providers/index.ts` as a
barrel re-exporting the five bridge consts. Every module specifier the installer writes MUST resolve
to a file the base template or the copied member trees contain. The resulting module MUST match the
golden-reference shape.

#### Scenario: bridges.module.ts ends in the golden-reference shape

- **WHEN** the `identity` installer finishes
- **THEN** `@bridges/bridges.module.ts` imports `IamModule` from `@api/iam/iam.module` and `OAuthModule` from `@api/o-auth/o-auth.module`
- **AND** its `@Module.providers` lists the five bridge consts imported from `@bridges/providers`
- **AND** its `@Module.exports` lists exactly the five Symbol tokens, with `ACCOUNT_LOADER` and `CREDENTIAL_VERIFIER` imported from `@aurora/modules/authentication/domain/ports`, `IAM_BOUNDED_CONTEXT_SEEDER` from `@bridges/iam/bounded-context`, `IAM_CLIENT_READER` from `@bridges/iam/client` and `IAM_PERMISSION_SEEDER` from `@bridges/iam/permission`
- **AND** the module retains its `@Global()` decorator

#### Scenario: Every written specifier resolves

- **WHEN** the `identity` installer finishes
- **THEN** each import it wrote into `@bridges/bridges.module.ts` resolves to an existing file —
  there is no import from `@bridges/iam/index.js`, which the `iam` package does not ship

#### Scenario: providers barrel re-exports all five bridges

- **WHEN** the `identity` installer finishes
- **THEN** `@bridges/providers/index.ts` re-exports `accountLoaderBridge`, `credentialVerifierBridge`, `iamBoundedContextSeederBridge`, `iamClientReaderBridge`, and `iamPermissionSeederBridge`

## ADDED Requirements

### Requirement: `catalyst add` installs a named package without a prompt

`catalyst add <scope> [package]` MUST accept an optional package argument after the scope, matched
against the `packageFolder` values of `BACK_PACKAGES` (scope `back`) or `FRONT_PACKAGES` (scope
`front`). When the argument is given, the command MUST NOT open the interactive select, so it runs
without a TTY. When it is omitted, the command MUST behave as before and prompt.

#### Scenario: A named package installs without a TTY

- **WHEN** `catalyst add back identity` runs from the monorepo root with no TTY attached
- **THEN** it installs the identity package exactly as choosing it in the select would, and no prompt
  is opened

#### Scenario: An unknown package fails before copying anything

- **WHEN** `catalyst add front authorization-code` runs
- **THEN** the command fails before copying any file, naming the valid packages for the `front` scope

#### Scenario: Without a package the prompt is unchanged

- **WHEN** `catalyst add back` runs with a TTY
- **THEN** the interactive select opens with the `BACK_PACKAGES` choices
