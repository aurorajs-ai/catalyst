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

### Requirement: `catalyst add frontend` SHALL offer a combined "Identity (IAM + OAuth)" package

The `FRONT_PACKAGES` catalog SHALL expose exactly one identity-related entry,
`{ name: 'Identity (IAM + OAuth)', packageFolder: 'identity', members: ['iam', 'o-auth'] }`,
and SHALL NOT expose standalone `iam` or `o-auth` entries. local-provider is indivisible on the
frontend: the o-auth admin UI is inert without iam's `CurrentAccountIamAdapter` (wired into
`aurora.provider.ts`), so a standalone o-auth install would leave a broken, account-less shell.

#### Scenario: Identity entry surfaces in the frontend select prompt

- **WHEN** the user runs `catalyst add frontend`
- **THEN** the interactive select lists "Identity (IAM + OAuth)" as a choice
- **AND** no "IAM" or "OAuth" standalone choice is offered

#### Scenario: No standalone identity entries are registered in FRONT_PACKAGES

- **WHEN** `FRONT_PACKAGES` is inspected
- **THEN** it contains the `identity` meta-package entry with `members: ['iam', 'o-auth']`
- **AND** it contains no entry whose `packageFolder` is `iam` or `o-auth`

### Requirement: The front handler SHALL dispatch a meta-package by copying every member template tree

`addFrontPackage` MUST resolve the selected `packageFolder` to its `PackageDefinition`. When the
definition declares `members`, it MUST copy each member template directory
(`frontend/packages/<member>`) into the resolved frontend workspace directory before running the
frontend meta-package installer exactly once. When `members` is absent, it MUST copy the single
`frontend/packages/<packageFolder>` directory as before. The copy MUST honor the existing
skip-existing-by-default semantics of `copyDirRecursive` (preserve existing files unless `--force`
is passed) and aggregate the skipped paths for the post-install report.

#### Scenario: Identity expands to iam and o-auth trees

- **WHEN** `addFrontPackage('identity', flags)` runs against a clean frontend install
- **THEN** the `iam` package tree is copied (producing `src/app/domains/admin/bounded-contexts/iam/**` and `public/i18n/iam/**`)
- **AND** the `o-auth` package tree is copied (producing `src/app/domains/admin/bounded-contexts/o-auth/**` and `public/i18n/o-auth/**`)
- **AND** the frontend `identity` installer runs exactly once after both copies complete

#### Scenario: Single-member packages keep the legacy copy behavior

- **WHEN** `addFrontPackage` resolves a definition with no `members`
- **THEN** only `frontend/packages/<packageFolder>` is copied
- **AND** if a frontend installer named `<packageFolder>` exists it runs once, otherwise the copy alone completes the install

### Requirement: `catalyst add frontend` SHALL run from the monorepo root and resolve a single frontend workspace directory

`addFrontPackage` MUST resolve `<process.cwd()>/frontend` as the single workspace directory used
for BOTH the template copy destination AND the frontend installer's `srcDirectory`. It MUST
validate that `<frontend>/src` exists before copying or wiring, and on failure MUST throw a clear
error instructing the operator to run the command from the monorepo root (the directory that
contains the `frontend/` folder). This eliminates the legacy copy-to-`.` ambiguity where the copy
target and the wiring target could diverge.

#### Scenario: Copy target and installer srcDirectory are the same directory

- **WHEN** `catalyst add frontend` runs from the monorepo root
- **THEN** the member trees are copied into `<root>/frontend`
- **AND** the frontend installer wires files under that same `<root>/frontend/src` tree

#### Scenario: Running outside the monorepo root fails fast

- **WHEN** `catalyst add frontend` runs from a directory that has no `frontend/src` child
- **THEN** the command throws an error naming the expected `frontend/` workspace location
- **AND** no partial copy or wiring is performed

### Requirement: The frontend Identity installer SHALL register routes, navigation, and icons for both members

The frontend `identity` installer MUST, for EACH member bounded context (`iam` and `o-auth`),
reuse the existing idempotent `CodeWriter` wiring methods to merge the four shared composition-root
files the copy step skips:

- `declareFrontBoundedContext()` — add a lazy child route for the bounded context to the admin
  `routes.ts` `children[]`.
- `registerFrontNavigation()` — add the `import { <bc>Navigation }` and spread `...<bc>Navigation`
  into `navMain[]` in `navigation-data.ts`.
- `registerBcAggregatorInNavMain(srcDirectory, boundedContextName)` — add the
  `import { <bc>Icons }` and spread `...<bc>Icons` into `provideIcons({})` in the sidebar
  `nav-main.ts`.

The installer MUST NOT reimplement route/navigation/icon registration logic; it MUST drive the
existing methods.

#### Scenario: Both members are routed

- **WHEN** the frontend `identity` installer finishes
- **THEN** the admin `routes.ts` `children[]` contains a `{ path: 'iam', loadChildren: … iamRoutes }` entry
- **AND** it contains a `{ path: 'o-auth', loadChildren: … oAuthRoutes }` entry

#### Scenario: Both members appear in the sidebar navigation

- **WHEN** the frontend `identity` installer finishes
- **THEN** `navigation-data.ts` imports `iamNavigation` and `oAuthNavigation` and spreads both into `navMain[]`
- **AND** `nav-main.ts` imports `iamIcons` and `oAuthIcons` and spreads both into `provideIcons({})`

### Requirement: The frontend Identity installer SHALL swap `aurora.provider.ts` to the IAM current-account adapter

The frontend `identity` installer MUST edit the consumer's `src/app/aurora.provider.ts` so the
`{ provide: CurrentAccountService, useClass: … }` provider uses `CurrentAccountIamAdapter` instead
of `AnonymousCurrentAccountAdapter`. It MUST add the import of `CurrentAccountIamAdapter` from
`./domains/admin/bounded-contexts/iam/account` and MUST remove the now-unused
`AnonymousCurrentAccountAdapter` named import from `@aurora`. This op runs once (iam-specific), not
per member.

#### Scenario: CurrentAccountService binds to the IAM adapter

- **WHEN** the frontend `identity` installer finishes
- **THEN** `aurora.provider.ts` declares `{ provide: CurrentAccountService, useClass: CurrentAccountIamAdapter }`
- **AND** `CurrentAccountIamAdapter` is imported from `./domains/admin/bounded-contexts/iam/account`
- **AND** the `@aurora` import no longer names `AnonymousCurrentAccountAdapter`

#### Scenario: The other Aurora providers are preserved

- **WHEN** the swap completes
- **THEN** `provideAuthentication()`, `provideApollo()`, the `AuthenticationService` provider, `provideAuthenticatedInitializer(...)`, the `AUTH_GUARD` binding, `provideValidationMessages(...)`, and the `LangService` initializer remain present and unchanged

### Requirement: The frontend Identity installer SHALL be idempotent on all wiring

The frontend `identity` installer MUST be safe to run more than once (e.g. via `catalyst add
frontend --force` or after a partial failure) and MUST NOT duplicate route entries, navigation
imports/spreads, icon imports/spreads, or the `aurora.provider.ts` adapter swap.

#### Scenario: Second run does not duplicate route/nav/icon wiring

- **WHEN** the frontend `identity` installer has wired the four shared files once
- **AND** it runs again
- **THEN** each member route appears exactly once in `routes.ts`
- **AND** each `...<bc>Navigation` spread appears exactly once in `navMain[]`
- **AND** each `...<bc>Icons` spread appears exactly once in `provideIcons({})`

#### Scenario: Second run does not re-mangle aurora.provider.ts

- **WHEN** `aurora.provider.ts` already binds `CurrentAccountIamAdapter`
- **AND** the installer runs a second time
- **THEN** the provider still binds `CurrentAccountIamAdapter` exactly once
- **AND** no duplicate `CurrentAccountIamAdapter` import is added
- **AND** `AnonymousCurrentAccountAdapter` is not reintroduced

### Requirement: The frontend Identity installer SHALL format the wired files with the consumer's Prettier

After saving the ts-morph edits, the frontend `identity` installer MUST run the consumer's own
Prettier (`npx prettier --write`) over the four shared files it touched (`routes.ts`,
`navigation-data.ts`, `nav-main.ts`, `aurora.provider.ts`), so that the consumer's
`eslint-plugin-prettier` + `prettier-plugin-organize-imports` configuration passes without further
changes. A Prettier failure MUST NOT abort an otherwise-correct install (warn and continue).

#### Scenario: Wired files match the consumer's formatting

- **WHEN** the frontend `identity` installer finishes on a consumer that uses eslint-plugin-prettier
- **THEN** the four touched files are formatted with the consumer's Prettier config
- **AND** the install does not abort if the format pass fails

### Requirement: The frontend Identity installer SHALL NOT add login UI, dependencies, or touch navigation i18n

The frontend `identity` installer MUST NOT add any npm dependency, MUST NOT scaffold login UI
(the `domains/auth/` sign-in flow and the `authenticationPasswordGuard` `AUTH_GUARD` binding ship
in the application scaffold already), and MUST NOT modify the eager navigation i18n files
(`public/i18n/navigation/{en,es}.json`) — every navigation key the installed bounded contexts
reference is already present there, and each BC ships its own lazy `public/i18n/<bc>/{en,es}.json`
via the copy step.

#### Scenario: No dependencies and no login UI are added

- **WHEN** the frontend `identity` installer finishes
- **THEN** the consumer's frontend `package.json` dependencies are unchanged
- **AND** no files under `domains/auth/` are created or modified

#### Scenario: Navigation i18n is untouched

- **WHEN** the frontend `identity` installer finishes
- **THEN** `public/i18n/navigation/en.json` and `public/i18n/navigation/es.json` are byte-identical to their scaffolded content
- **AND** `public/i18n/iam/` and `public/i18n/o-auth/` exist (copied by the member trees)
