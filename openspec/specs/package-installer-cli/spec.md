# package-installer-cli Specification

## Purpose

Defines the structure and behavior of the Identity meta-package installer, which bundles the IAM and OAuth bounded contexts into a single, cohesive installation unit. The Identity (IAM + OAuth) package is indivisible because the iam-client-reader bridge binds an iam-owned token to an o-auth adapter — a standalone install of either would leave dangling cross-bounded-context imports. This spec freezes the catalog structure (exposing a single `identity` entry instead of standalone `iam` or `o-auth` entries), the template tree expansion logic (copying member directories before running the meta-installer), the composition-root wiring (editing `@bridges/bridges.module.ts` with static bridge providers), and the idempotency guarantees for re-running the installer.

## Requirements

### Requirement: `catalyst add backend` SHALL offer a combined "Identity (IAM + OAuth)" package

The `BACK_PACKAGES` catalog SHALL expose exactly one identity-related entry,
`{ name: 'Identity (IAM + OAuth)', packageFolder: 'identity', members: ['iam', 'o-auth'] }`,
and SHALL NOT expose standalone `iam` or `o-auth` entries. local-provider is indivisible:
the `iam-client-reader` bridge binds an iam-owned token to an o-auth adapter, so a
standalone install would leave dangling cross-bounded-context imports.

#### Scenario: Identity entry surfaces in the select prompt

- **WHEN** the user runs `catalyst add backend`
- **THEN** the interactive select lists "Identity (IAM + OAuth)" as a choice
- **AND** no "IAM" or "OAuth" standalone choice is offered

#### Scenario: No standalone identity entries are registered

- **WHEN** `BACK_PACKAGES` is inspected
- **THEN** it contains the `identity` meta-package entry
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
- **AND** the `identity` installer runs exactly once after both copies complete

#### Scenario: Single-member packages keep the legacy copy behavior

- **WHEN** `addBackPackage` resolves a definition with no `members`
- **THEN** only `packages/<packageFolder>` is copied
- **AND** the installer named `<packageFolder>` runs once

### Requirement: The package templates SHALL ship the `@bridges/providers` bridge files statically

The `iam` package template MUST ship `account-loader.bridge.ts`,
`credential-verifier.bridge.ts`, `iam-bounded-context-seeder.bridge.ts`, and
`iam-permission-seeder.bridge.ts` under `src/@bridges/providers/`. The `o-auth` package
template MUST ship `iam-client-reader.bridge.ts` under `src/@bridges/providers/`. Each
bridge file MUST be a static `Provider` const matching the golden reference (correct token
import, correct adapter import path, `useExisting`). The installer MUST NOT generate these
files imperatively.

#### Scenario: iam ships its four bridge files

- **WHEN** the `iam` package tree is copied
- **THEN** `src/@bridges/providers/account-loader.bridge.ts` exists and binds `ACCOUNT_LOADER` to `IamAccountLoaderAdapter` via `useExisting`
- **AND** `credential-verifier.bridge.ts` binds `CREDENTIAL_VERIFIER` to `IamCredentialVerifierAdapter`
- **AND** `iam-bounded-context-seeder.bridge.ts` binds `IAM_BOUNDED_CONTEXT_SEEDER` to `IamBoundedContextSeederAdapter`
- **AND** `iam-permission-seeder.bridge.ts` binds `IAM_PERMISSION_SEEDER` to `IamPermissionSeederAdapter`

#### Scenario: o-auth ships the cross-BC client-reader bridge

- **WHEN** the `o-auth` package tree is copied
- **THEN** `src/@bridges/providers/iam-client-reader.bridge.ts` exists
- **AND** it imports `IAM_CLIENT_READER` from `@bridges/iam/client/ports/iam-client-reader.token`
- **AND** it binds it to `OAuthClientReaderAdapter` (imported from `@bridges/o-auth/client/adapters`) via `useExisting`

### Requirement: The Identity installer SHALL wire the `@bridges/bridges.module.ts` composition root

The `identity` installer MUST edit the existing (empty) `@bridges/bridges.module.ts` so
its `@Global() @Module` decorator declares `imports: [OAuthModule, IamModule]`;
`providers: [iamClientReaderBridge, credentialVerifierBridge, accountLoaderBridge,
iamBoundedContextSeederBridge, iamPermissionSeederBridge]`; and `exports:
[IAM_CLIENT_READER, CREDENTIAL_VERIFIER, ACCOUNT_LOADER, IAM_BOUNDED_CONTEXT_SEEDER,
IAM_PERMISSION_SEEDER]`. The installer MUST author `@bridges/providers/index.ts` as a
barrel re-exporting the five bridge consts. The resulting module MUST match the
golden-reference shape.

#### Scenario: bridges.module.ts ends in the golden-reference shape

- **WHEN** the `identity` installer finishes
- **THEN** `@bridges/bridges.module.ts` imports `IamModule` from `@api/iam/iam.module` and `OAuthModule` from `@api/o-auth/o-auth.module`
- **AND** its `@Module.providers` lists the five bridge consts imported from `@bridges/providers`
- **AND** its `@Module.exports` lists exactly the five Symbol tokens, with `ACCOUNT_LOADER` and `CREDENTIAL_VERIFIER` imported from `@aurora/modules/authentication/domain/ports` and the three iam tokens from `@bridges/iam`
- **AND** the module retains its `@Global()` decorator

#### Scenario: providers barrel re-exports all five bridges

- **WHEN** the `identity` installer finishes
- **THEN** `@bridges/providers/index.ts` re-exports `accountLoaderBridge`, `credentialVerifierBridge`, `iamBoundedContextSeederBridge`, `iamClientReaderBridge`, and `iamPermissionSeederBridge`

### Requirement: The composition root SHALL export only Symbol tokens (HR-BRIDGES-001)

The wired `@bridges/bridges.module.ts` `exports` array MUST contain only Symbol DI tokens
and MUST NOT contain any concrete adapter class. This complies with HR-BRIDGES-001:
cross-bounded-context ports/adapters live under `@bridges/<bc>/`, and the composition root
exposes only tokens.

#### Scenario: No adapter class leaks through exports

- **WHEN** the wired `bridges.module.ts` is inspected
- **THEN** every element of its `@Module.exports` array is a SCREAMING_SNAKE_CASE token (e.g. `ACCOUNT_LOADER`)
- **AND** no element is a `*Adapter` class

### Requirement: The Identity installer SHALL set `OAUTH_STRATEGY=local-provider` idempotently

The `identity` installer MUST set `OAUTH_STRATEGY` to `local-provider` in the consumer's
`.env`. If an `OAUTH_STRATEGY` line exists, its value MUST be replaced in place, preserving
any inline `# options: ...` comment; if absent, the line MUST be appended. Re-running the
installer MUST leave `.env` unchanged.

#### Scenario: Existing strategy line is rewritten

- **WHEN** the consumer `.env` contains `OAUTH_STRATEGY = none # options: none | aurora-hub | local-provider`
- **AND** the `identity` installer runs
- **THEN** the line becomes `OAUTH_STRATEGY = local-provider # options: none | aurora-hub | local-provider`

#### Scenario: Re-running the installer is a no-op on .env

- **WHEN** the installer has already set `OAUTH_STRATEGY = local-provider`
- **AND** the installer runs a second time
- **THEN** the `.env` content is byte-identical to after the first run

### Requirement: The Identity installer SHALL be idempotent on the composition root

The `identity` installer MUST be safe to run more than once (e.g. via `catalyst add
backend --force` or after a partial failure) and MUST NOT duplicate imports, provider
entries, or export entries in `@bridges/bridges.module.ts`.

#### Scenario: Second run does not duplicate wiring

- **WHEN** the `identity` installer has wired `bridges.module.ts` once
- **AND** it runs again
- **THEN** each of `IamModule`/`OAuthModule` appears exactly once in `imports`
- **AND** each of the five bridge consts appears exactly once in `providers`
- **AND** each of the five tokens appears exactly once in `exports`

### Requirement: The Identity installer SHALL install the union of iam and o-auth runtime dependencies

The `identity` installer MUST install `nestjs-i18n`, `@nestjs/jwt`, `@nestjs/passport`,
`passport`, and `passport-jwt` into the backend workspace before the install completes.

#### Scenario: Combined dependency set is installed

- **WHEN** the `identity` installer runs
- **THEN** `nestjs-i18n`, `@nestjs/jwt`, `@nestjs/passport`, `passport`, and `passport-jwt` are added to the backend workspace package

### Requirement: The Identity installer SHALL regenerate GraphQL types after copying schemas

The `identity` installer MUST run the GraphQL typings regeneration (`runGraphqlTypes`)
after both member trees are copied and after the composition root and `.env` are wired, so
that `@api/graphql` resolves the new `@api/iam` and `@api/o-auth` schemas for the cross-BC
adapters.

#### Scenario: Typings regen runs last

- **WHEN** the `identity` installer executes its steps
- **THEN** `runGraphqlTypes` runs after the member trees are copied and after `bridges.module.ts`/`.env` are wired

### Requirement: The Identity installer SHALL NOT modify `auth.decorator.ts` or run keys/seeders

The `identity` installer MUST NOT edit `@aurora/decorators/auth.decorator.ts` (guards are
resolved by the authentication strategy-factory). The installer MUST NOT auto-run
`catalyst keys` or the `iam`/`o-auth` seeders; these MUST be documented as post-install
steps surfaced to the user.

#### Scenario: auth.decorator.ts is untouched

- **WHEN** the `identity` installer finishes
- **THEN** `@aurora/decorators/auth.decorator.ts` is byte-identical to its scaffolded content

#### Scenario: Post-install steps are surfaced, not executed

- **WHEN** the `identity` installer finishes
- **THEN** the install does NOT generate RSA keys and does NOT run any seeder
- **AND** the user is told to run `catalyst keys` and the `iam`/`o-auth` seeders as next steps

### Requirement: The stale `iam` and `o-auth` installers SHALL be removed

The CLI MUST NOT retain `src/generator/packages/installers/iam.ts` or
`src/generator/packages/installers/o-auth.ts` after this change. They target a dead
pre-`auth-restructure` layout and crash on `ctx.sourceFile()`; their useful logic is
absorbed into the `identity` installer.

#### Scenario: Stale installers are gone

- **WHEN** the `src/generator/packages/installers/` directory is listed
- **THEN** neither `iam.ts` nor `o-auth.ts` is present
- **AND** `identity.ts` is present
