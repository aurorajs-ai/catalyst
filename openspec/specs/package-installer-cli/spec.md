# package-installer-cli Specification

## Purpose

Defines the structure and behavior of the Identity meta-package installer, which bundles the IAM and OAuth bounded contexts into a single, cohesive installation unit. The Identity (IAM + OAuth) package is indivisible because the iam-client-reader bridge binds an iam-owned token to an o-auth adapter — a standalone install of either would leave dangling cross-bounded-context imports. This spec freezes the catalog structure (exposing a single `identity` entry instead of standalone `iam` or `o-auth` entries), the template tree expansion logic (copying member directories before running the meta-installer), the composition-root wiring (editing `@bridges/bridges.module.ts` with static bridge providers), and the idempotency guarantees for re-running the installer.

## Requirements

### Requirement: The back handler SHALL dispatch a meta-package by copying every member template tree

The backend half of a package install MUST copy member template trees from
`templates/backend/packages/`. A `PackageDefinition` MUST support an optional `members: string[]`
field. When the selected definition declares `members`, the backend half MUST copy each member's backend
template directory (`backend/packages/<member>`) into the backend workspace, and then run the backend
meta-package installer exactly once. When `members` is absent, it MUST copy the single
`backend/packages/<packageFolder>` directory. The copy keeps the skip-existing semantics of
`copyDirRecursive`. If `tools` was installed before identity, its files are skipped, not overwritten.

#### Scenario: Identity expands to iam and o-auth trees

- **WHEN** the backend half of `catalyst add identity` runs against a clean install
- **THEN** the `iam` package tree is copied (producing `src/@api/iam`, `src/@app/iam`, `src/@bridges/iam`)
- **AND** the `o-auth` package tree is copied (producing `src/@api/o-auth`, `src/@app/o-auth`, `src/@bridges/o-auth`)
- **AND** the `tools` package tree is copied (producing `src/@api/tools`, `src/@app/tools`, `src/@bridges/tools`)
- **AND** the backend `identity` installer runs exactly once after the three copies complete

#### Scenario: Single-member packages keep the legacy copy behavior

- **WHEN** the backend half runs for a definition with no `members`
- **THEN** only `backend/packages/<packageFolder>` is copied
- **AND** the backend installer named `<packageFolder>` runs once

#### Scenario: Tools installed first is not overwritten by identity

- **WHEN** `tools` was installed and the user later runs `catalyst add identity` without `--force`
- **THEN** every existing `tools` file is reported as skipped and left byte-identical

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

The backend `identity` installer MUST be safe to run more than once, for example through
`catalyst add identity --force` or after a partial failure. It MUST NOT duplicate any of the following:

- imports, provider entries or export entries in `@bridges/bridges.module.ts`;
- export lines in `@bridges/providers/index.ts`;
- Drizzle aggregator entries.

#### Scenario: Second run does not duplicate wiring

- **WHEN** the `identity` installer has wired `bridges.module.ts` once
- **AND** it runs again
- **THEN** each of `IamModule`/`OAuthModule`/`ToolsModule` appears exactly once in `imports`
- **AND** each of the seven bridge consts appears exactly once in `providers`
- **AND** each of the seven tokens appears exactly once in `exports`
- **AND** each re-export line of `@bridges/providers/index.ts` appears exactly once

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

### Requirement: The stale `iam` and `o-auth` installers SHALL be removed

The CLI MUST NOT retain `src/generator/packages/installers/iam.ts` or
`src/generator/packages/installers/o-auth.ts` after this change. They target a dead
pre-`auth-restructure` layout and crash on `ctx.sourceFile()`; their useful logic is
absorbed into the `identity` installer.

#### Scenario: Stale installers are gone

- **WHEN** the `src/generator/packages/installers/` directory is listed
- **THEN** neither `iam.ts` nor `o-auth.ts` is present
- **AND** `identity.ts` is present

### Requirement: The front handler SHALL dispatch a meta-package by copying every member template tree

The frontend half of a package install MUST copy member template trees from
`templates/frontend/packages/`. When the selected definition declares `members`, the frontend half MUST
copy each member's frontend template directory (`frontend/packages/<member>`) into the frontend
workspace, and then run the frontend meta-package installer exactly once. When `members` is absent, it
MUST copy the single `frontend/packages/<packageFolder>` directory. The copy MUST honor the
skip-existing-by-default semantics of `copyDirRecursive`: existing files are preserved unless `--force`
is passed. The skipped paths MUST be aggregated for the post-install report. If `tools` was installed
before identity, its files are skipped, not overwritten.

#### Scenario: Identity expands to iam and o-auth trees

- **WHEN** the frontend half of `catalyst add identity` runs against a clean frontend install
- **THEN** the `iam` package tree is copied (producing `src/app/domains/admin/apps/iam/**` and `public/i18n/iam/**`)
- **AND** the `o-auth` package tree is copied (producing `src/app/domains/admin/apps/o-auth/**` and `public/i18n/o-auth/**`)
- **AND** the `tools` package tree is copied (producing `src/app/domains/admin/apps/tools/**` and `public/i18n/tools/**`)
- **AND** the frontend `identity` installer runs exactly once after the three copies complete

#### Scenario: Single-member packages keep the legacy copy behavior

- **WHEN** the frontend half runs for a definition with no `members`
- **THEN** only `frontend/packages/<packageFolder>` is copied
- **AND** if a frontend installer named `<packageFolder>` exists, it runs once; otherwise the copy alone completes the install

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

The frontend `identity` installer MUST be safe to run more than once, for example through
`catalyst add identity --force` or after a partial failure. It MUST NOT duplicate any of the following:

- route entries;
- navigation imports or spreads;
- icon imports or spreads;
- the `aurora.provider.ts` adapter swap;
- the `CustomFieldCatalogService` binding added by the frontend Tools wiring.

#### Scenario: Second run does not duplicate route/nav/icon wiring

- **WHEN** the frontend `identity` installer has wired the four shared files once
- **AND** it runs again
- **THEN** each member route (`iam`, `o-auth`, `tools`) appears exactly once in `routes.ts`
- **AND** each `...<bc>Navigation` spread appears exactly once in `navMain[]`
- **AND** each `...<bc>Icons` spread appears exactly once in `provideIcons({})`

#### Scenario: Second run does not re-mangle aurora.provider.ts

- **WHEN** `aurora.provider.ts` already binds `CurrentAccountIamAdapter` and `CustomFieldCatalogToolsAdapter`
- **AND** the installer runs a second time
- **THEN** the provider still binds `CurrentAccountIamAdapter` exactly once and `CustomFieldCatalogToolsAdapter` exactly once
- **AND** no duplicate import is added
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
(`public/i18n/navigation/{en,es}.json`) — the navigation keys of the installed bounded contexts
reach them through the generic fragment merge of the front handler (see "A frontend package SHALL
ship the navigation i18n fragment of its bounded contexts"), never through an installer, and each BC
ships its own lazy `public/i18n/<bc>/{en,es}.json` via the copy step.

#### Scenario: No dependencies and no login UI are added

- **WHEN** the frontend `identity` installer finishes
- **THEN** the consumer's frontend `package.json` dependencies are unchanged
- **AND** no files under `domains/auth/` are created or modified

#### Scenario: The installer leaves navigation i18n untouched

- **WHEN** the frontend `identity` installer runs on its own
- **THEN** `public/i18n/navigation/en.json` and `public/i18n/navigation/es.json` are byte-identical to their scaffolded content
- **AND** `public/i18n/iam/` and `public/i18n/o-auth/` exist (copied by the member trees)

### Requirement: `catalyst add` SHALL take the package, not a scope, and install every declared half

The command SHALL be `catalyst add [PACKAGE] [-f|--force] [-v|--verbose]`. It has no `scope` argument.

- `PACKAGE` is optional and positional. When it is given, no prompt opens.
- When it is omitted, the command prompts once, from the single package catalog.
- A `PACKAGE` that is not in the catalog fails before any file is copied. The message lists the valid
  packages.
- One invocation installs every half the package declares.
- `--force` and `--verbose` keep their current meaning, for every half.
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
- **AND** no file under `backend/` or `frontend/` is created or changed

### Requirement: The CLI SHALL keep one package catalog in which each package declares its halves

`packages/cli/src/generator/domain/config.ts` SHALL hold one catalog, `PACKAGES`, replacing
`BACK_PACKAGES` and `FRONT_PACKAGES`. Each `PackageDefinition` SHALL declare `name`, `packageFolder`,
optional `members`, and a required `halves` field, a non-empty list of `'back'` and/or `'front'`. The
CLI SHALL install exactly the halves a package declares. It SHALL NOT infer a half by probing whether a
template directory exists. A package that declares both halves installs the backend and the frontend of
each member bounded context, so a bounded context installed in the backend always has its frontend
installed too (owner rule). The catalog SHALL be:

| `packageFolder` | `members` | `halves` |
| --- | --- | --- |
| `authorization-code` | — | `['back']` |
| `automation` | — | `['back', 'front']` |
| `business-partner-portal` | — | `['back', 'front']` |
| `common` | — | `['back', 'front']` |
| `dashboard` | — | `['back', 'front']` |
| `fiscal` | — | `['back', 'front']` |
| `identity` | `['iam', 'o-auth', 'tools']` | `['back', 'front']` |
| `production-planning` | — | `['back', 'front']` |
| `queue-manager` | — | `['back', 'front']` |
| `reporting` | — | `['back', 'front']` |
| `sap-integration` | — | `['back', 'front']` |
| `storage-account` | — | `['back']` |
| `tools` | — | `['back', 'front']` |

The catalog SHALL expose no standalone `iam` or `o-auth` entry. local-provider is indivisible, on both
halves:

- in the backend, the `iam-client-reader` bridge binds an iam-owned token to an o-auth adapter;
- in the frontend, the o-auth admin UI is inert without iam's `CurrentAccountIamAdapter`.

`tools` is a member of identity because `o-auth` reads the `tools` key-value store at runtime. `tools`
is also its own package. `production-planning` and `reporting` are not members of identity and require
it. Each bounded context of the supplier portal is its own package, never grouped in a meta-package:
`common`, `storage-account`, `fiscal`, `automation`, `sap-integration` and `business-partner-portal`.
`storage-account` has no frontend, so it declares only the backend half. `dashboard` is its own
package and is not a member of any other: it ships the dashboard host page and the bounded context that
stores each user's layout, and it requires `identity`.

#### Scenario: One catalog with declared halves

- **WHEN** `PACKAGES` is inspected
- **THEN** it contains exactly the thirteen entries of the table, each with a non-empty `halves`
- **AND** `BACK_PACKAGES` and `FRONT_PACKAGES` no longer exist
- **AND** it contains no entry whose `packageFolder` is `iam` or `o-auth`

#### Scenario: Halves are declared, not probed

- **WHEN** a test adds an entry declaring `halves: ['back']` whose `frontend/packages/<folder>` template directory exists
- **THEN** `catalyst add <folder>` installs only the backend half

#### Scenario: The supplier portal is not a meta-package

- **WHEN** `PACKAGES` is inspected
- **THEN** none of `common`, `storage-account`, `fiscal`, `automation`, `sap-integration` and `business-partner-portal` declares `members`

### Requirement: A package install SHALL validate its workspaces first, then run the backend half before the frontend half

`catalyst add` SHALL run from the monorepo root. Before copying anything, it SHALL validate the
workspace of every half the package declares:

- for `back`, `<cwd>/backend/src` must exist;
- for `front`, `<cwd>/frontend/src` and `<cwd>/frontend/tsconfig.json` must exist.

If any check fails, the command throws an error naming the expected location and telling the operator
to run `catalyst add` from the monorepo root. Nothing is copied or wired.

The halves then run in this order: the backend half, then the frontend half. The frontend's
`graphql-codegen` reads `../backend/src/**/*.graphql`, and those schemas arrive with the backend half,
whose installer also regenerates the backend typings. If the backend half fails, the frontend half does
not run. A re-run with the same package converges, because copies skip existing files and every
installer is idempotent. Each half resolves a single workspace directory, used both as its copy
destination and as its installer's working directory.

#### Scenario: Backend half runs first

- **WHEN** `catalyst add tools` runs
- **THEN** the backend tree is copied and the backend installer finishes before any file is copied into `frontend/`

#### Scenario: A failing backend half stops the install

- **WHEN** the backend installer of a package throws
- **THEN** the frontend half does not run and the command exits with the backend error

#### Scenario: Running outside the monorepo root fails fast

- **WHEN** `catalyst add identity` runs from a directory with no `backend/src` or no `frontend/src` child
- **THEN** the command throws an error naming the expected workspace location
- **AND** no partial copy or wiring is performed in either workspace

### Requirement: A back-only package SHALL install only its backend half

A package that declares `halves: ['back']` SHALL copy and wire only the backend, and SHALL NOT require a
`frontend/` workspace.

#### Scenario: authorization-code installs only the backend

- **WHEN** `catalyst add authorization-code` runs
- **THEN** only `templates/backend/packages/authorization-code` is copied and its backend installer runs
- **AND** nothing under `frontend/` is read, created or changed

### Requirement: `catalyst add identity` SHALL install both halves of iam, o-auth and tools

One `catalyst add identity` SHALL copy the backend and the frontend template trees of `iam`, `o-auth` and
`tools`. It SHALL run the backend `identity` installer (which includes the Tools backend wiring), then
the frontend `identity` installer (which includes the frontend Tools wiring).

#### Scenario: Identity installs six trees and two installers

- **WHEN** `catalyst add identity` finishes on a clean scaffold
- **THEN** `backend/src/@{api,app,bridges}/{iam,o-auth,tools}` and `frontend/src/app/domains/admin/apps/{iam,o-auth,tools}` exist
- **AND** the backend `identity` installer ran once and the frontend `identity` installer ran once, in that order

### Requirement: `catalyst add tools` SHALL install both halves of tools without identity

`catalyst add tools` SHALL install the backend and the frontend halves of `tools` on an application
without identity, and SHALL touch no `iam` or `o-auth` path. Measured: no `tools` file, in backend or
frontend, imports `iam` or `o-auth`.

#### Scenario: Tools installs without identity

- **WHEN** `catalyst add tools` runs on an application that has no identity package
- **THEN** `templates/backend/packages/tools` and `templates/frontend/packages/tools` are copied, the backend `tools` installer and then the frontend `tools` installer run once each
- **AND** no `iam` or `o-auth` path is created or changed

### Requirement: The frontend Identity installer SHALL run the frontend Tools wiring

The frontend `identity` installer MUST run the same frontend Tools wiring as the frontend `tools`
installer, through one shared function. That wiring covers:

- the `tools` route, navigation and icon registration;
- the `CustomFieldCatalogService` → `CustomFieldCatalogToolsAdapter` binding in `aurora.provider.ts`.

It runs after the `iam`/`o-auth` per-member wiring and the current-account adapter swap, and before the
format pass.

#### Scenario: Identity frontend alone wires tools

- **WHEN** the frontend `identity` installer finishes on an application where frontend `tools` was never installed
- **THEN** `routes.ts` has a `tools` child route, `navigation-data.ts` spreads `toolsNavigation`, `nav-main.ts` spreads `toolsIcons`
- **AND** `aurora.provider.ts` binds `CustomFieldCatalogService` to `CustomFieldCatalogToolsAdapter`

#### Scenario: Tools then identity converges on one frontend wiring

- **WHEN** `catalyst add tools` runs and then `catalyst add identity`
- **THEN** the `tools` route, the two spreads and the provider binding each appear exactly once

### Requirement: Package templates SHALL ship their bridge provider files statically, with no IAM seeder bridge

The bridge provider files live under `src/@bridges/providers/` in each package template:

- The `iam` package template MUST ship `account-loader.bridge.ts` and `credential-verifier.bridge.ts`.
  It MUST NOT ship `iam-bounded-context-seeder.bridge.ts` or `iam-permission-seeder.bridge.ts`.
- The `o-auth` package template MUST ship `iam-client-reader.bridge.ts`,
  `account-cache-invalidator.bridge.ts`, `iam-account-session-revoker.bridge.ts`,
  `access-token-state-reader.bridge.ts` and `o-auth-second-factor.bridge.ts`.
- The `tools` package template MUST ship `tools-key-value-config.bridge.ts`,
  `tools-key-value-seeder.bridge.ts`, `tools-custom-field-definition-reader.bridge.ts` and
  `tools-custom-field-entity-registrar.bridge.ts`.

Each bridge file MUST be a static `Provider` const matching the golden reference: correct token import,
correct adapter import path, `useExisting`. The installers MUST NOT generate these files imperatively.

#### Scenario: iam ships its two bridge files and no seeder bridge

- **WHEN** the `iam` package tree is copied
- **THEN** `src/@bridges/providers/account-loader.bridge.ts` exists and binds `ACCOUNT_LOADER` to `IamAccountLoaderAdapter` via `useExisting`
- **AND** `credential-verifier.bridge.ts` binds `CREDENTIAL_VERIFIER` to `IamCredentialVerifierAdapter`
- **AND** no `iam-*-seeder.bridge.ts` file is copied

#### Scenario: o-auth ships the cross-BC client-reader bridge

- **WHEN** the `o-auth` package tree is copied
- **THEN** `src/@bridges/providers/iam-client-reader.bridge.ts` exists
- **AND** it imports `IAM_CLIENT_READER` from `@bridges/iam/client/index.js`
- **AND** it binds it to `OAuthClientReaderAdapter` (imported from `@bridges/o-auth/client/adapters`) via `useExisting`

#### Scenario: o-auth ships the session and token-state bridges

- **WHEN** the `o-auth` package tree is copied
- **THEN** `account-cache-invalidator.bridge.ts` binds `ACCOUNT_CACHE_INVALIDATOR` to `AuthenticationCacheInvalidatorAdapter` via `useExisting`
- **AND** `iam-account-session-revoker.bridge.ts` binds `IAM_ACCOUNT_SESSION_REVOKER` (from `@bridges/iam/account-session/index.js`) to `OAuthAccountSessionRevokerAdapter` (from `@bridges/o-auth/session/adapters/index.js`) via `useExisting`
- **AND** `access-token-state-reader.bridge.ts` binds `ACCESS_TOKEN_STATE_READER` to `OAuthAccessTokenStateReaderAdapter` (from `@bridges/o-auth/access-token/adapters/index.js`) via `useExisting`
- **AND** `o-auth-second-factor.bridge.ts` binds `OAUTH_SECOND_FACTOR` (from `@bridges/o-auth/second-factor/index.js`) to `IamSecondFactorAdapter` (from `@bridges/iam/user/adapters/index.js`) via `useExisting`

#### Scenario: tools ships its four bridge files

- **WHEN** the `tools` package tree is copied
- **THEN** the four `tools-*.bridge.ts` files exist under `src/@bridges/providers/`, each binding its `TOOLS_*` token to its `Tools*Adapter` via `useExisting`

### Requirement: The Identity installer SHALL wire `@bridges/bridges.module.ts` with no IAM seeder bridge

The backend `identity` installer MUST edit `@bridges/bridges.module.ts` so that its
`@Global() @Module` decorator declares the following:

- `imports: [OAuthModule, IamModule]`;
- `providers: [iamClientReaderBridge, credentialVerifierBridge, accountLoaderBridge,
  accountCacheInvalidatorBridge, iamAccountSessionRevokerBridge, accessTokenStateReaderBridge,
  oAuthSecondFactorBridge]`;
- `exports: [IAM_CLIENT_READER, CREDENTIAL_VERIFIER, ACCOUNT_LOADER, ACCOUNT_CACHE_INVALIDATOR,
  IAM_ACCOUNT_SESSION_REVOKER, ACCESS_TOKEN_STATE_READER, OAUTH_SECOND_FACTOR]`;
- everything the Tools backend wiring adds.

The imports come from specific barrels:

- `IAM_CLIENT_READER` MUST be imported from `@bridges/iam/client/index.js`, a barrel the `iam` package
  distributes.
- `IAM_ACCOUNT_SESSION_REVOKER` MUST be imported from `@bridges/iam/account-session/index.js`, a barrel
  the `iam` package distributes.
- `OAUTH_SECOND_FACTOR` MUST be imported from `@bridges/o-auth/second-factor/index.js`, a barrel the
  `o-auth` package distributes.
- `ACCOUNT_LOADER`, `CREDENTIAL_VERIFIER`, `ACCOUNT_CACHE_INVALIDATOR` and `ACCESS_TOKEN_STATE_READER`
  MUST be imported from the authentication module's public surface, as the golden reference does.

The installer MUST make `@bridges/providers/index.ts` re-export its seven bridge consts, following the
additive barrel rule. The resulting module MUST match the golden-reference shape, and the application
MUST boot with no unresolved provider (HR-BRIDGES-002).

#### Scenario: bridges.module.ts ends in the golden-reference shape

- **WHEN** the backend `identity` installer finishes
- **THEN** `@bridges/bridges.module.ts` imports `IamModule` from `@api/iam/iam.module`, `OAuthModule` from `@api/o-auth/o-auth.module` and `ToolsModule` from `@api/tools/tools.module`
- **AND** its `@Module.providers` lists the seven identity bridge consts and the four tools bridge consts, imported from `@bridges/providers`
- **AND** its `@Module.exports` lists exactly the seven identity tokens and the four tools tokens
- **AND** no specifier names `@bridges/iam/index.js`, `IAM_BOUNDED_CONTEXT_SEEDER` or `IAM_PERMISSION_SEEDER`
- **AND** the module retains its `@Global()` decorator

#### Scenario: providers barrel re-exports the identity and tools bridges

- **WHEN** the backend `identity` installer finishes
- **THEN** `@bridges/providers/index.ts` re-exports `accountLoaderBridge`, `credentialVerifierBridge`, `iamClientReaderBridge`, `accountCacheInvalidatorBridge`, `iamAccountSessionRevokerBridge`, `accessTokenStateReaderBridge` and `oAuthSecondFactorBridge`, plus the four tools bridges

#### Scenario: The application resolves every identity dependency at boot

- **WHEN** an application assembled by `catalyst new` and `catalyst add identity` creates its NestJS application context
- **THEN** no `UnknownDependenciesException` is raised

### Requirement: The Tools backend installer SHALL wire tools into the composition root, the providers barrel and the Drizzle aggregators

The backend `tools` installer MUST be rewritten, because the current one targets the dead
`@app/modules/tools/tools.module.js` path. It does its wiring through one shared function, which the
backend `identity` installer also runs. That function MUST do the following, idempotently:

- add `ToolsModule` (from `@api/tools/tools.module.js`) to the `imports` of `@bridges/bridges.module.ts`;
- add `toolsKeyValueConfigBridge`, `toolsKeyValueSeederBridge`, `toolsCustomFieldDefinitionReaderBridge`
  and `toolsCustomFieldEntityRegistrarBridge` to its `providers`;
- add `TOOLS_KEY_VALUE_CONFIG`, `TOOLS_KEY_VALUE_SEEDER`, `TOOLS_CUSTOM_FIELD_DEFINITION_READER` and
  `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR` to its `exports`, each imported from its module barrel under
  `@bridges/tools/<module>/index.js` (HR-BARRELS-002);
- make `@bridges/providers/index.ts` re-export the four tools bridge files;
- register `toolsSchema` and `toolsRelations` in `@config/drizzle/aurora-drizzle-schema.ts`, and the
  seven `tools` aggregates in `@config/drizzle/aurora-field-schemas.ts`, through the generator's
  existing registration primitives.

After the wiring, the installer formats the touched files with the consumer's Prettier (non-fatal) and
regenerates the GraphQL typings last. It MUST NOT install npm dependencies: every runtime dependency of
`tools` is already in the scaffold's `package.json`.

#### Scenario: Tools wiring on a scaffold without identity

- **WHEN** the backend `tools` installer finishes on an application without identity
- **THEN** `bridges.module.ts` imports `ToolsModule` and contains the four tools bridges and the four tools tokens, each once
- **AND** the Drizzle schema aggregation spreads `toolsSchema` and `toolsRelations`, and the field-schema registry holds the seven `Tools*` entries
- **AND** no specifier in any touched file names `iam` or `o-auth`

#### Scenario: Re-running the tools installer is a no-op

- **WHEN** the backend `tools` installer runs a second time
- **THEN** no import, provider, export, barrel line or aggregator entry is duplicated

### Requirement: The Identity installer SHALL run the Tools backend wiring

The backend `identity` installer MUST run the same Tools backend wiring as the backend `tools`
installer, through one shared function. This way `o-auth` finds `TOOLS_KEY_VALUE_CONFIG` and
`TOOLS_KEY_VALUE_SEEDER` whatever the install order.

#### Scenario: Identity alone provides the tools tokens o-auth needs

- **WHEN** `catalyst add identity` runs on an application where `tools` was never installed
- **THEN** `bridges.module.ts` exports `TOOLS_KEY_VALUE_CONFIG` and `TOOLS_KEY_VALUE_SEEDER`

#### Scenario: Tools then identity converges on one wiring

- **WHEN** `catalyst add tools` runs and then `catalyst add identity`
- **THEN** the tools wiring appears exactly once in `bridges.module.ts`, `@bridges/providers/index.ts` and the Drizzle aggregators

### Requirement: The `@bridges/providers` barrel SHALL be extended, never overwritten

Every backend installer that ships bridge files MUST add only its own missing
`export * from './<file>.js';` lines to `@bridges/providers/index.ts`. It MUST create the file when it
is absent. It MUST NOT rewrite or drop the lines of another package.

#### Scenario: Identity after tools keeps the tools re-exports

- **WHEN** `@bridges/providers/index.ts` already re-exports the four tools bridges
- **AND** the backend identity installer runs
- **THEN** the four tools lines are still present and the three identity lines are added once

### Requirement: The Tools frontend installer SHALL route the tools bounded context and bind its catalog adapter

The frontend `tools` installer works through the shared frontend Tools wiring, which the frontend
`identity` installer also runs. It MUST do the following, idempotently:

- drive `declareFrontBoundedContext()`, `registerFrontNavigation()` and
  `registerBcAggregatorInNavMain(srcDirectory, 'tools')` for `tools`;
- bind `{ provide: CustomFieldCatalogService, useClass: CustomFieldCatalogToolsAdapter }` in
  `src/app/aurora.provider.ts`, importing the port from
  `@aurora/components/custom-field-capture-form/custom-field-catalog.service` and the adapter from
  `./domains/admin/apps/tools/custom-field-definition/data-access/custom-field-catalog.adapter`;
- format the touched files with the consumer's Prettier (non-fatal).

The packager strips that binding from the scaffold, so before this change an application that installed
`tools` had to add it by hand. The installer MUST NOT add npm dependencies.

#### Scenario: Tools is routed, in the sidebar and its catalog adapter is bound

- **WHEN** the frontend `tools` installer finishes
- **THEN** `routes.ts` has a `tools` child route, `navigation-data.ts` spreads `toolsNavigation`, `nav-main.ts` spreads `toolsIcons`
- **AND** `aurora.provider.ts` binds `CustomFieldCatalogService` to `CustomFieldCatalogToolsAdapter` exactly once

#### Scenario: Re-running the frontend tools installer is a no-op

- **WHEN** the frontend `tools` installer runs a second time
- **THEN** the route, the navigation and icon spreads and the provider binding each appear exactly once

### Requirement: The tools bounded context SHALL be published by its own packager scripts

Two packager scripts publish the `tools` templates:

- `scripts/packager/backend/tools.mjs` SHALL publish
  `packages/cli/src/templates/backend/packages/tools`. It copies `backend/src/@api/tools`,
  `backend/src/@app/tools`, `backend/src/@bridges/tools` and the four
  `backend/src/@bridges/providers/tools-*.bridge.ts` files, plus the optional acceptance tests and
  Postman collection.
- `scripts/packager/frontend/tools.mjs` SHALL publish
  `packages/cli/src/templates/frontend/packages/tools` from `frontend/src/app/domains/admin/apps/tools`
  and `frontend/public/i18n/tools`.

`publish.mjs` discovers both through its existing glob. The published mirrors SHALL stay in sync under
the existing drift gate (HR-ARTIFACTS-001).

#### Scenario: The tools mirrors are produced by the packager

- **WHEN** `node scripts/packager/publish.mjs` runs
- **THEN** `packages/cli/src/templates/backend/packages/tools/src/@api/tools/tools.module.ts` and `packages/cli/src/templates/frontend/packages/tools/src/app/domains/admin/apps/tools/tools.routes.ts` exist
- **AND** a second run leaves `git status --porcelain packages/cli/src/templates` empty

### Requirement: The Identity installer SHALL restore the authentication guards and SHALL NOT run keys or seeders

The backend `identity` installer MUST rewrite the `@Auth` composite in
`@aurora/decorators/auth.decorator.ts` so that it applies `AuthenticationJwtGuard` and
`AuthorizationPermissionsGuard`, the guards of the golden reference, instead of the disabled guards the
scaffold ships. The rewrite MUST be idempotent. The installer MUST NOT auto-run `catalyst keys`, and it
MUST NOT run any seeder. Its post-install message MUST tell the user, as next steps, to run
`catalyst keys` from the project root and to run `pnpm db:generate` in the backend workspace before the
first boot. Bounded-context and permission registration needs no post-install step, because IAM
collects the declarations at boot.

#### Scenario: auth.decorator.ts ends in the golden-reference shape

- **WHEN** the backend `identity` installer finishes
- **THEN** `@Auth` applies `AuthenticationJwtGuard` and `AuthorizationPermissionsGuard`
- **AND** no specifier in `auth.decorator.ts` names `AuthenticationDisabledAdapterGuard` or `AuthorizationDisabledAdapterGuard`

#### Scenario: An anonymous request is rejected once identity is installed

- **WHEN** a request without a bearer token reaches an endpoint decorated with `@Auth('<permission>')` in an application with identity installed
- **THEN** the request is rejected as unauthorized

#### Scenario: Re-running the installer leaves the decorator unchanged

- **WHEN** the backend `identity` installer runs a second time
- **THEN** `auth.decorator.ts` is byte-identical to its content after the first run

#### Scenario: Post-install steps are surfaced, not executed

- **WHEN** the `identity` installer finishes
- **THEN** the install does NOT generate RSA keys, does NOT generate a migration and does NOT run any seeder
- **AND** the user is told to run `catalyst keys` from the project root and `pnpm db:generate` in the backend workspace

### Requirement: The Identity installer SHALL replace the scaffold's no-IAM authentication defaults

The scaffold's `AuthenticationModule` binds `ACCOUNT_LOADER` to an anonymous account loader and
`ACCESS_TOKEN_STATE_READER` to a null reader that rejects every token. A provider bound inside the
module wins over the one the global `BridgesModule` exports, so the backend `identity` installer MUST
remove both local bindings and their adapter registrations from `AuthenticationModule`. After the
install, `ACCOUNT_LOADER` resolves to the iam account loader and `ACCESS_TOKEN_STATE_READER` resolves to
the o-auth access-token state reader, both through `BridgesModule`. This keeps `AuthenticationModule` a
leaf (HR-MODGRAPH-001) and makes BR-OAUTH-ACCESSTOKEN-003 hold in a new application.

#### Scenario: A valid bearer token is accepted

- **WHEN** a client obtains an access token through the OAuth authorization-code flow with the seeded administrator and calls an `@Auth` endpoint the administrator holds the permission for
- **THEN** the request succeeds

#### Scenario: The module keeps no local default

- **WHEN** the backend `identity` installer finishes
- **THEN** `AuthenticationModule` neither registers `AnonymousAccountLoaderAdapter` nor `NullAccessTokenStateReaderAdapter`, nor binds `ACCOUNT_LOADER` or `ACCESS_TOKEN_STATE_READER`
- **AND** `AuthenticationModule` imports no module it did not import before the install

#### Scenario: Re-running the installer is a no-op on the module

- **WHEN** the backend `identity` installer runs a second time
- **THEN** `AuthenticationModule` is byte-identical to its content after the first run

### Requirement: The Identity installer SHALL register iam and o-auth in both Drizzle aggregators

The backend `identity` installer MUST register the `iam` and `o-auth` schemas and relations in
`@config/drizzle/aurora-drizzle-schema.ts`, and every `iam` and `o-auth` aggregate in
`@config/drizzle/aurora-field-schemas.ts`, through the same registration primitives the Tools wiring
uses, idempotently. The first registration lets the repositories of both bounded contexts query.
The second feeds the masked-property query guard: an aggregate missing from it is not walked, so a
masked property reachable by relation from it becomes queryable again (BR-IAM-USER-002,
BR-OAUTH-APPLICATION-003).

#### Scenario: The seeders of a new application read and write iam and o-auth

- **WHEN** an application with identity installed boots against a migrated, empty database
- **THEN** the iam and o-auth bootstrap seeders complete without error

#### Scenario: Every iam and o-auth aggregate is in the masked-property registry

- **WHEN** the backend `identity` installer finishes
- **THEN** `aurora-field-schemas.ts` holds one entry per `iam` and `o-auth` aggregate the package ships, keyed by its repository's aggregate name

#### Scenario: Re-running the installer duplicates no aggregator entry

- **WHEN** the backend `identity` installer runs a second time
- **THEN** no schema spread, relation spread or field-schema entry is duplicated

### Requirement: The iam package template SHALL ship the assets of the password-recovery email

`IamSendPasswordResetEmailService` injects `MailerService`, which the application registers only when
`MAILER_ENABLED=true`; the mailer then loads `src/i18n/` and renders MJML templates from
`src/assets/email/templates/`. The application template excludes both directories, so the `iam`
package template MUST ship `src/i18n/en/iam.json`, `src/i18n/es/iam.json`,
`src/assets/email/templates/base-layout.mjml` and `src/assets/email/templates/forgot-password.mjml`.
It MUST NOT ship the translations or templates of other bounded contexts. The backend `identity`
install banner MUST state that identity requires the mailer: `MAILER_ENABLED=true` and the
`MAILER_HOST`, `MAILER_PORT`, `MAILER_USER`, `MAILER_PASSWORD`, `MAILER_SECURE` and `MAILER_FROM`
keys in `backend/.env`.

#### Scenario: iam ships the password-recovery email assets

- **WHEN** the `iam` package tree is copied
- **THEN** `src/i18n/{en,es}/iam.json`, `src/assets/email/templates/base-layout.mjml` and `src/assets/email/templates/forgot-password.mjml` exist
- **AND** no `tools.json` and no `business-partner-portal-notice.mjml` is copied

#### Scenario: The identity banner names the mailer requirement

- **WHEN** the backend `identity` installer finishes
- **THEN** its banner lists `MAILER_ENABLED=true` and every `MAILER_*` SMTP key before the restart step

#### Scenario: The application boots with the mailer configured

- **WHEN** an application assembled by `catalyst new` and `catalyst add identity` boots with `MAILER_ENABLED=true` and the `MAILER_*` keys set
- **THEN** the mailer finds `src/i18n/` and the MJML templates, and the application starts

### Requirement: The production-planning package SHALL install on top of identity and carry its own cross-BC adapter

The `production-planning` package SHALL be published by `scripts/packager/backend/production-planning.mjs`
(`packages/cli/src/templates/backend/packages/production-planning`) and
`scripts/packager/frontend/production-planning.mjs`
(`packages/cli/src/templates/frontend/packages/production-planning`). The backend tree SHALL carry
`@api/production-planning` (the module and the operator-panel websocket gateway),
`@app/production-planning` (the `production-performance` cube included), `@bridges/production-planning`
(the operator-account port AND the `IamOperatorAccountReaderAdapter` that reads `iam`, HR-BRIDGES-003 E3),
`@bridges/providers/production-planning-operator-account-reader.bridge.ts`, the four
`production_planning_*` procedures, the `0003_create_production_order_header_code_sequence.sql`
migration, and the optional acceptance tests and Postman collection. The `identity` package SHALL import
nothing from `production-planning`.

The backend installer SHALL declare `ProductionPlanningModule` in `app.module.ts`; register the adapter
and its bridge in `BridgesModule` `providers` and export only the port token; add the bridge file to the
`@bridges/providers/index.ts` barrel; register the bounded context in both Drizzle aggregators with its
twelve aggregates; declare its three relations to `iamAccount` in `crossBcRelations`, the many-to-many one
through the pivot included; format the touched files and regenerate the GraphQL typings last. The frontend
installer SHALL route the bounded context, add its navigation and register its icons. Neither installer
SHALL check that `identity` is installed: the backend banner SHALL state that the package requires
`identity` and must be installed after it, and list the steps the app owner still performs (the Drizzle
migration with `pnpm db:generate`, the activation and run of the SQL through the `tools` run-scripts API,
the `productionPlanning.operatorAccount.roleId` key-value, and the permissions of the roles).

#### Scenario: The adapter ships with the consumer, not with iam

- **WHEN** the packages are published
- **THEN** `packages/production-planning/src/@bridges/production-planning/operator-account/adapters/iam-operator-account-reader.adapter.ts` exists
- **AND** no `.ts` file of the `iam`, `o-auth` or `tools` package trees imports `production-planning`

#### Scenario: Installing on top of identity wires the composition root

- **WHEN** `catalyst add production-planning` runs on a project that already has `identity`
- **THEN** `BridgesModule.providers` lists `IamOperatorAccountReaderAdapter` and `productionPlanningOperatorAccountReaderBridge`, and `exports` lists `PRODUCTION_PLANNING_OPERATOR_ACCOUNT_READER` and no adapter class
- **AND** `crossBcRelations` declares `account` on two production-planning tables and `accounts` through the pivot on `productionPlanningProductionOrderPosition`
- **AND** a second run leaves every touched file unchanged

#### Scenario: The banner documents the identity requirement

- **WHEN** the backend `production-planning` installer finishes
- **THEN** its banner states that the package requires the identity package and names `catalyst add identity`
- **AND** it lists `pnpm db:generate`, `/tools/migration/run-scripts`, `/tools/procedure/run-scripts`, `productionPlanning.operatorAccount.roleId` and `productionPlanning.access`

### Requirement: A frontend package SHALL ship the navigation i18n fragment of its bounded contexts

The scaffold prunes `public/i18n/navigation/{en,es}.json` to the keys it references itself, so a
bounded context installed by `catalyst add` would show raw `navigation.<Key>` keys in the sidebar. Each
frontend package (`iam`, `o-auth`, `tools`, `queue-manager`, `production-planning`) SHALL therefore ship
`templates/frontend/navigation-i18n/<folder>/{en,es}.json`, beside its template tree and never inside
it. The packager SHALL build each fragment from the monorepo dictionaries with ONLY the
`navigation.<Key>` keys referenced, as string literals, by the non-spec `.ts` and `.html` files of the
package's bounded contexts, with their real values; a referenced key missing from a dictionary SHALL
fail the publish. After copying the template trees and before running the frontend installer, the
front handler SHALL merge the fragment of every member (or of the package folder when there are no
members) into the consumer's `public/i18n/navigation/{lang}.json`: it SHALL add only the missing keys,
append them after the existing ones, and never overwrite an existing value, with or without `--force`.
The merge SHALL write only a dictionary the consumer already has, write nothing when no key is
missing, and write 2-space JSON with a trailing newline. No installer SHALL take part in it.

#### Scenario: The fragment holds only the referenced keys

- **WHEN** the packager publishes the `production-planning` package
- **THEN** `templates/frontend/navigation-i18n/production-planning/es.json` holds `ProductionPlanning` with its Spanish value
- **AND** it holds no key that no `production-planning` source file references
- **AND** a file name such as `production-planning.navigation.ts` in an import specifier produces no key

#### Scenario: A referenced key without a translation fails the publish

- **WHEN** a bounded context references `navigation.Foo` and a monorepo navigation dictionary has no `Foo`
- **THEN** the packager exits with an error naming the key and the dictionary

#### Scenario: Adding a package restores its sidebar labels

- **WHEN** `catalyst add identity` and then `catalyst add production-planning` run on a fresh scaffold
- **THEN** `public/i18n/navigation/es.json` contains `IAM`, `Tools` and `ProductionPlanning` with their real Spanish values

#### Scenario: The developer's translations are never overwritten

- **WHEN** the consumer's dictionary already holds a value for a key of the fragment
- **THEN** that value is kept, also under `--force`
- **AND** the missing keys are appended after the existing ones

#### Scenario: A second run changes nothing

- **WHEN** `catalyst add production-planning` runs again
- **THEN** `public/i18n/navigation/{en,es}.json` are byte-identical and are not written

### Requirement: A package SHALL ship the business-rule files of its bounded contexts

The packager SHALL publish, for every bounded context a catalog package installs — its `members`, or
its `packageFolder` when it has no members, the same set the navigation i18n fragment uses — the
business-rule files of that bounded context as a sidecar at
`packages/cli/src/templates/backend/business-rules/<bc>/<aggregate>.md`, beside the package template
trees and never inside them. Each file SHALL be identical to
`cliter/<bc>/business-rules/<aggregate>.md` except that every `### Implementa` section (from that
heading up to the next `## ` or `### ` heading, or the end of the file) is removed, because its
evidence paths resolve only in aurora-catalyst; the code keeps its `@rule` citations.

- Selection is by directory: a bounded context ships exactly the `*.md` files of its own
  `cliter/<bc>/business-rules/` directory. The frontmatter `bounded_contexts` of a rule SHALL NOT add
  or remove a file.
- A bounded context without a `cliter/<bc>/business-rules/` directory SHALL produce no sidecar folder.
- A bounded context that no catalog package installs SHALL produce no sidecar folder, whatever rule
  files it has.
- Every publish SHALL replace the sidecar folder of a bounded context, so a rule file deleted from
  `cliter/` disappears from the mirror.

The sidecar is a generated mirror an external consumer reads, so it SHALL sit under a template root
the CLI template drift gate regenerates and compares, and the gate SHALL trigger on a pull request
that changes only a rule file (HR-ARTIFACTS-001).

#### Scenario: The identity sidecar carries the rules of its three members

- **WHEN** `node scripts/packager/publish.mjs` runs
- **THEN** `packages/cli/src/templates/backend/business-rules/` contains the folders `iam`, `o-auth`
  and `tools`
- **AND** each holds the same file names as `cliter/<bc>/business-rules/`, each identical to its
  source once its `### Implementa` sections are removed
- **AND** no sidecar file contains a `### Implementa` heading

#### Scenario: A package whose bounded context has no rules ships none

- **WHEN** the packager publishes the `queue-manager` package
- **THEN** `packages/cli/src/templates/backend/business-rules/queue-manager/` does not exist

#### Scenario: A bounded context without a package ships nothing

- **WHEN** `node scripts/packager/publish.mjs` runs
- **THEN** `packages/cli/src/templates/backend/business-rules/` contains no folder for `hub`, `common`,
  `automation`, `business-partner-portal`, `northwind` or `sap-integration`

#### Scenario: A deleted rule file leaves the mirror

- **WHEN** a rule file is removed from `cliter/<bc>/business-rules/` and the packager runs again
- **THEN** the sidecar folder of `<bc>` no longer contains that file

#### Scenario: A rule-only pull request triggers the drift gate

- **WHEN** a pull request changes only `cliter/<bc>/business-rules/<aggregate>.md`
- **THEN** the `paths:` filter of `cli-template-drift-check.yml` matches it and the drift check runs

#### Scenario: The mirror stays in sync

- **WHEN** `node scripts/packager/publish.mjs` runs a second time over the same source tree
- **THEN** `git status --porcelain -- packages/cli/src/templates` is empty

### Requirement: `catalyst add` SHALL install the package's business rules and regenerate the project's index

After the halves a package declares have installed, `catalyst add <package>` SHALL copy the sidecar
of every bounded context of the package (`members`, or `packageFolder` when there are no members) into
`<monorepo root>/cliter/<bc>/business-rules/`, with the same semantics as the rest of the package copy:

- without `--force`, a rule file that already exists in the project is kept and reported as skipped;
- with `--force`, it is overwritten.

A bounded context with no sidecar folder copies nothing. Then, whether or not any file was copied,
the command SHALL regenerate the project's business-rules index by running `pnpm br:generate` with
the monorepo root as its working directory, so `cliter/business-rules-index.json` and
`docs/business-rules/INDEX.md` describe exactly the rule files on the project's disk. If a half fails,
neither the copy nor the regeneration runs. If the regeneration fails, the command fails with that
error; a re-run converges.

#### Scenario: Adding identity installs its rules and indexes only them

- **WHEN** `catalyst add identity` runs on a project created by `catalyst new`
- **THEN** `cliter/iam/business-rules/`, `cliter/o-auth/business-rules/` and
  `cliter/tools/business-rules/` hold the rule files of the identity sidecar
- **AND** every rule in `cliter/business-rules-index.json` belongs to a file under one of those three
  directories

#### Scenario: An existing rule file is kept without --force

- **WHEN** the project already has `cliter/iam/business-rules/account.md` with local edits and
  `catalyst add identity` runs without `--force`
- **THEN** that file is byte-identical to its content before the command
- **AND** the command output counts it among the skipped existing files, as the package halves report
  their own skips

#### Scenario: An existing rule file is overwritten with --force

- **WHEN** the same command runs with `--force`
- **THEN** `cliter/iam/business-rules/account.md` is byte-identical to the sidecar file

#### Scenario: A package without rules still regenerates the index

- **WHEN** `catalyst add queue-manager` runs
- **THEN** no file is created under `cliter/queue-manager/business-rules/`
- **AND** `pnpm br:generate` runs at the monorepo root

#### Scenario: The regeneration runs at the monorepo root, after both halves

- **WHEN** `catalyst add tools` runs
- **THEN** the business-rules step starts after the frontend half has finished
- **AND** `pnpm br:generate` runs with the monorepo root, not `backend/` or `frontend/`, as its working
  directory

#### Scenario: A failing half installs no rules

- **WHEN** the backend installer of a package throws
- **THEN** no rule file is copied into `cliter/` and `pnpm br:generate` does not run

### Requirement: A package SHALL ship the manual of its bounded contexts

The packager SHALL publish, for every bounded context a catalog package installs (its `members`, or
its `packageFolder` when it has no members), the manual files of that bounded context as a sidecar at
`packages/cli/src/templates/backend/manual/<bc>/<lang>/<module>.md`, beside the package template trees and
never inside them, identical to `cliter/<bc>/manual/<lang>/<module>.md`. A bounded context without a `cliter/<bc>/manual/` directory, or that no catalog
package installs, SHALL produce no sidecar folder. Every publish SHALL replace the sidecar folder of a
bounded context. The sidecar SHALL sit under a template root that the CLI template drift gate
regenerates and compares (HR-ARTIFACTS-001).

#### Scenario: The identity sidecar carries the manuals of its members

- **WHEN** `node scripts/packager/publish.mjs` runs and `cliter/iam/manual/es/account.md` exists
- **THEN** `packages/cli/src/templates/backend/manual/iam/es/account.md` is identical to it

#### Scenario: The mirror stays in sync

- **WHEN** `node scripts/packager/publish.mjs` runs a second time over the same source tree
- **THEN** `git status --porcelain -- packages/cli/src/templates` is empty

### Requirement: `catalyst add` SHALL install the package's manual

After the halves a package declares have installed, `catalyst add <package>` SHALL copy the manual
sidecar of every bounded context of the package into `<monorepo root>/cliter/<bc>/manual/`, with the
same semantics as the business-rules copy: without `--force`, an existing manual file is kept and
reported as skipped; with `--force`, it is overwritten. A bounded context with no sidecar copies
nothing. If a half fails, the copy does not run.

#### Scenario: Adding identity installs its manuals

- **WHEN** `catalyst add identity` runs on a project created by `catalyst new`
- **THEN** `cliter/iam/manual/`, `cliter/o-auth/manual/` and `cliter/tools/manual/` hold the files of
  the identity manual sidecar, for the bounded contexts that have one

#### Scenario: A customised manual file is kept without --force

- **WHEN** the project already has `cliter/iam/manual/es/account.md` with local edits and
  `catalyst add identity` runs without `--force`
- **THEN** that file is byte-identical to its content before the command
- **AND** the command output counts it among the skipped existing files

#### Scenario: A project file the sidecar does not carry is never touched

- **WHEN** the project has `cliter/iam/manual/es/notes.md`, which the sidecar does not carry, and `catalyst add identity --force` runs
- **THEN** that file is byte-identical to its content before the command

### Requirement: A supplier-portal package SHALL declare its prerequisites in its banner and the CLI SHALL NOT check them

Each backend installer of `common`, `storage-account`, `fiscal`, `automation`, `sap-integration` and
`business-partner-portal` SHALL return a banner that names, as `catalyst add <package>` commands, the
packages that must be installed with it, in install order. The prerequisites SHALL be:

| Package | Prerequisites, in install order |
| --- | --- |
| `common` | `identity` |
| `storage-account` | `identity` |
| `automation` | `identity` |
| `fiscal` | `identity`, `common` |
| `sap-integration` | `identity`, `queue-manager` |
| `business-partner-portal` | `identity`, `queue-manager`, `common`, `storage-account`, `automation`, `fiscal`, `sap-integration` |

`queue-manager` is a prerequisite of `sap-integration` and `business-partner-portal` because it owns the
only global queue connection both bounded contexts register their queues against (`queue-connection`).
It is the one prerequisite whose position is free: the banners of `sap-integration` and
`business-partner-portal` SHALL state that `queue-manager` may be installed before or after them, and
that without it the backend fails at boot because their workers have no connection.
No installer SHALL inspect the project to detect whether a prerequisite is installed, and none SHALL
skip a step because a prerequisite is missing: a missing prerequisite surfaces as a compile error of the
project, or, for `queue-manager`, as a boot error of the backend.

#### Scenario: The portal banner lists every prerequisite in order

- **WHEN** the backend `business-partner-portal` installer finishes
- **THEN** its banner names `catalyst add identity`, `catalyst add queue-manager`, `catalyst add common`, `catalyst add storage-account`, `catalyst add automation`, `catalyst add fiscal` and `catalyst add sap-integration`, in that order
- **AND** it states that `queue-manager` may be installed before or after it

#### Scenario: The sap-integration banner frees the position of queue-manager

- **WHEN** the backend `sap-integration` installer finishes
- **THEN** its banner names `catalyst add identity` and `catalyst add queue-manager`, and states that `queue-manager` may be installed before or after it and that without it the backend fails at boot

#### Scenario: An installer does not probe for its prerequisites

- **WHEN** `catalyst add fiscal` runs on a project that has `identity` but not `common`
- **THEN** the installer performs every wiring step and prints its banner
- **AND** it neither fails nor skips a step on account of the missing `common`

### Requirement: Each supplier-portal package SHALL ship its bounded context and wire it into the composition roots

Each of the six packages SHALL be published by `scripts/packager/backend/<bc>.mjs` and, except
`storage-account`, by `scripts/packager/frontend/<bc>.mjs`, into
`packages/cli/src/templates/{backend,frontend}/packages/<bc>`. The backend tree SHALL carry
`@api/<bc>`, `@app/<bc>`, `@bridges/<bc>` when it exists, the `@bridges/providers/*.bridge.ts` files whose
port token belongs to the package (see the next requirement for the relocated adapters), the
`@config/<bc>` composition point when the bounded context has one, and the optional acceptance tests and
Postman collection; the frontend tree SHALL carry the admin app of the bounded context and its
`public/i18n/<bc>` dictionaries. Each package SHALL ship the business-rule files and the navigation i18n
fragment of its bounded context as the existing sidecar requirements state.

The backend installer SHALL: declare the bounded context's root module in `app.module.ts`; register in
`BridgesModule` the supplier modules, bridge providers and port tokens of the bridges the package ships,
exporting only tokens; add the package's bridge files to the `@bridges/providers/index.ts` barrel;
register the bounded context in both Drizzle aggregators with every aggregate the reference
`aurora-field-schemas.ts` registers for it (custom-field value schemas included); declare in
`crossBcRelations` every relation the reference `aurora-drizzle-schema.ts` declares with a table of the
bounded context as owner; format the touched files with the consumer's Prettier; and regenerate the
GraphQL typings last. The frontend installer SHALL route the bounded context, add its navigation and
register its icons. A second run of either installer SHALL leave every touched file unchanged.

Every banner SHALL list the steps the app owner still performs: the Drizzle migration
(`pnpm db:generate --name <bc>`) when the bounded context owns tables, the restart that seeds the
bounded context, and the grant to roles of the permissions its seed defines (`<bcCamelCase>.access`
and its modules' permissions when the seed defines them), which the package does not assign.

#### Scenario: Installing automation wires its ports and its relations to iam

- **WHEN** `catalyst add automation` runs on a project that has `identity`
- **THEN** `BridgesModule.imports` lists `AutomationModule`, `providers` lists the five `automation*Bridge` providers and `exports` lists the five `AUTOMATION_*` tokens and no adapter class
- **AND** `crossBcRelations` declares the `account` relation of `automationStateMachineHistory`, the `roles` relation of `automationStateMachineTransition` and the `role` relation of `automationStateMachineTransitionRole`

#### Scenario: Installing storage-account installs only the backend

- **WHEN** `catalyst add storage-account` runs
- **THEN** `BridgesModule` wires `STORAGE_ACCOUNT_FILE_MANAGER` and `STORAGE_ACCOUNT_SIGNED_URL`
- **AND** no file under `frontend/` is created or changed

#### Scenario: A second run changes nothing

- **WHEN** any of the six backend or five frontend installers runs twice on the same project
- **THEN** the second run leaves `app.module.ts`, `bridges.module.ts`, `@bridges/providers/index.ts`, both Drizzle aggregators, `routes.ts`, `navigation-data.ts` and `nav-main.ts` byte-identical

#### Scenario: The banner names the owner's remaining steps

- **WHEN** a supplier-portal backend installer of a bounded context that owns tables finishes
- **THEN** its banner contains `pnpm db:generate` and the `<bcCamelCase>.access` permission name

#### Scenario: A bounded context without tables omits the migration step

- **WHEN** `catalyst add storage-account` finishes
- **THEN** its banner does not contain `pnpm db:generate`
- **AND** it names the `storageAccount.fileManager.*` permissions its seed defines

### Requirement: An adapter whose supplier ships in another installable package SHALL ship with the consumer package

When the supplier bounded context of a cross-BC adapter ships in a package that can be installed without
the consumer, the adapter SHALL live in the consumer's `@bridges/<consumer-bc>/<feature>/adapters/` and
ship in the consumer's package; the supplier module SHALL export only the services the adapter injects
and SHALL NOT register or export the adapter (HR-BRIDGES-003, E3). This SHALL hold for:

| Port token | Consumer package that ships the adapter | Supplier |
| --- | --- | --- |
| `FISCAL_GEOGRAPHY_READER` | `fiscal` | `common` |
| `BUSINESS_PARTNER_PORTAL_COUNTRY_READER` | `business-partner-portal` | `common` |
| `BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER` | `business-partner-portal` | `fiscal` |
| `BUSINESS_PARTNER_PORTAL_SAP_PULL_QUEUE` | `business-partner-portal` | `sap-integration` |

The consumer's installer SHALL register the adapter and its bridge in `BridgesModule.providers`, add
the supplier module to `BridgesModule.imports`, and export only the port token. No file of the
`common`, `fiscal` or `sap-integration` package trees SHALL import `@bridges/business-partner-portal`,
and no file of the `common` package tree SHALL import `@bridges/fiscal`.

#### Scenario: The base packages import none of their consumers

- **WHEN** the packages are published
- **THEN** no `.ts` file of the `common` package tree imports `@bridges/fiscal` or `@bridges/business-partner-portal`
- **AND** no `.ts` file of the `fiscal` or `sap-integration` package trees imports `@bridges/business-partner-portal`

#### Scenario: The portal installer registers the adapters it carries

- **WHEN** `catalyst add business-partner-portal` runs
- **THEN** `BridgesModule.providers` lists the country-reader, purchase-tax-reader and sap-pull-queue adapters with their bridges, `imports` lists `CommonModule`, `FiscalModule` and `SapIntegrationModule`, and `exports` lists the three port tokens and no adapter class

### Requirement: The business-partner-portal package SHALL ship its invoice-number SQL and tell the operator to run it

The `business-partner-portal` backend package SHALL carry
`src/database/migrations/0005_create_purchase_invoice_header_invoice_number_sequence.sql` and the
procedure directories `src/database/procedures/business_partner_portal_set_purchase_invoice_header_invoice_number`
and `src/database/procedures/business_partner_portal_trg_set_purchase_invoice_header_invoice_number`. The
installer SHALL NOT run or activate them. Its banner SHALL tell the operator, once the tables of the
Drizzle migration exist, to activate each record and run it through
`POST /tools/migration/run-scripts` (the migration) and `POST /tools/procedure/run-scripts` (the two
procedures), naming all three, and SHALL state that without them every purchase invoice insert fails.

The package SHALL ship `@config/business-partner-portal/business-partner-portal.providers.ts` as the
reference holds it: the archiver and sender ports bound to their empty implementations, importing no
`acme` code.

#### Scenario: The SQL travels with the package

- **WHEN** the packages are published
- **THEN** the `business-partner-portal` backend tree carries the migration file and both procedure directories
- **AND** no other package tree carries them

#### Scenario: The banner names the three SQL objects

- **WHEN** the backend `business-partner-portal` installer finishes
- **THEN** its banner names `0005_create_purchase_invoice_header_invoice_number_sequence`, `business_partner_portal_set_purchase_invoice_header_invoice_number` and `business_partner_portal_trg_set_purchase_invoice_header_invoice_number`, together with `/tools/migration/run-scripts` and `/tools/procedure/run-scripts`
- **AND** it states that without them every purchase invoice insert fails

### Requirement: The legacy common installer SHALL be replaced

The `common` backend installer SHALL wire the `common` bounded context of the current layout
(`@api/common/common.module.js`). It SHALL NOT swap the language adapter in `SharedModule` or
`@config/lang`: the JSON adapter stays wired, and adopting the `CommonLang` table adapter remains the
project's decision.

#### Scenario: Installing common leaves the language adapter alone

- **WHEN** `catalyst add common` runs
- **THEN** `app.module.ts` imports `CommonModule` from `@api/common/common.module.js`
- **AND** `@config/lang/lang.providers.ts` and `@aurora/shared.module.ts` are unchanged

### Requirement: A frontend installer SHALL register the widgets its bounded contexts publish

Widget registration belongs to the framework, not to the dashboard. The frontend installer of every
package whose bounded contexts ship a `<bc>.widgets.ts` SHALL add, for each such bounded context, the
named import of `<bcCamel>WidgetProviders` from `./domains/admin/apps/<bc>/widgets/<bc>.widgets` and
the spread `...<bcCamel>WidgetProviders` to the `auroraWidgetProviders` array of the consumer's
`src/app/aurora-widget.providers.ts`. Today those bounded contexts are `iam` and `o-auth` (installed by
`identity`), `queue-manager` and `reporting`; a package that ships no widgets file registers nothing.

- Registration SHALL NOT depend on whether the `dashboard` package is installed, nor on the order in
  which packages are installed.
- Registration SHALL be idempotent: a second install adds neither a second import nor a second spread,
  and leaves the file byte-identical.
- A missing `aurora-widget.providers.ts`, or a file without an `auroraWidgetProviders` array, SHALL
  fail the install at that step with an error naming the file. It SHALL NOT be skipped with a warning.
- An `aurora-widget.providers.ts` marked with the `ignored file` sentinel (`catalyst origin ignore`)
  SHALL be left untouched, as every patcher of a shared file does: the developer declared it
  hand-maintained.
- Entries already in the array, including ones the developer added, SHALL be kept unchanged and in
  order; the new spread is appended after them.

#### Scenario: Installing a widget-publishing package registers its widgets

- **WHEN** `catalyst add queue-manager` runs on a fresh scaffold
- **THEN** `src/app/aurora-widget.providers.ts` imports `queueManagerWidgetProviders` from `./domains/admin/apps/queue-manager/widgets/queue-manager.widgets`
- **AND** `auroraWidgetProviders` contains `...queueManagerWidgetProviders`

#### Scenario: Identity registers both of its widget-publishing members

- **WHEN** `catalyst add identity` runs on a fresh scaffold
- **THEN** `auroraWidgetProviders` contains `...iamWidgetProviders` and `...oAuthWidgetProviders`
- **AND** it contains no spread for `tools`, which ships no widgets

#### Scenario: Reporting registers its widgets

- **WHEN** `catalyst add reporting` runs
- **THEN** `auroraWidgetProviders` contains `...reportingWidgetProviders` with its import

#### Scenario: A second install does not duplicate the entry

- **WHEN** `catalyst add queue-manager` runs a second time
- **THEN** `aurora-widget.providers.ts` holds exactly one import of `queueManagerWidgetProviders` and exactly one `...queueManagerWidgetProviders`
- **AND** the file is byte-identical to the first run's result

#### Scenario: Registration does not depend on the dashboard

- **WHEN** `catalyst add queue-manager` runs on a project without the `dashboard` package, and on another where `catalyst add dashboard` ran first
- **THEN** both projects end with the same `...queueManagerWidgetProviders` entry
- **AND** once the dashboard is installed in the first project, its widget catalog lists the queue-manager widgets in both

#### Scenario: A missing aggregator fails loudly

- **WHEN** a widget-publishing frontend installer runs on a project whose `src/app/aurora-widget.providers.ts` does not exist
- **THEN** the install fails with an error naming that file
- **AND** no warning-and-continue path hides the failure

### Requirement: `catalyst add dashboard` SHALL install the dashboard host and its layout storage without registering widgets

The `dashboard` package SHALL ship both halves.

- Backend: the `dashboard` bounded context (`layout`, `layout-item`), its API module, and its acceptance
  tests and Postman collection when the monorepo has them. The installer SHALL declare the dashboard
  module in `app.module.ts`, register the bounded context in both Drizzle aggregators and each aggregate
  in the field-schema registry, format the touched files and regenerate the GraphQL typings. It SHALL
  NOT run `pnpm db:generate`. The layout keeps its owner rule (implements BR-DASHBOARD-LAYOUT-001) and
  stores widget config opaquely (BR-DASHBOARD-LAYOUT-002).
- Frontend: the host page under `src/app/domains/admin/apps/dashboard/` and the `dashboard` i18n scope.
  The installer SHALL route the page lazily at `/dashboard`, add its sidebar item (`navigation.Dashboard`,
  permission `dashboard.layout.access`) and register its icons, with the same idempotent wiring every
  other frontend package uses.
- The dashboard installers SHALL NOT add, remove or read any entry of `auroraWidgetProviders`, and
  SHALL NOT check which other packages are installed.
- The banner SHALL say that the package requires `identity`, that the migration is generated by the
  developer, and that `dashboard.layout.access` and the layout permissions are granted to roles by hand.

#### Scenario: Both halves are installed and wired

- **WHEN** `catalyst add identity` and then `catalyst add dashboard` run on a fresh scaffold
- **THEN** `app.module.ts` declares the dashboard module and both Drizzle aggregators spread the dashboard schema and relations
- **AND** the admin `routes.ts` routes `dashboard` to `dashboardRoutes`
- **AND** the sidebar shows the Dashboard item with its translated label and icon
- **AND** both workspaces compile

#### Scenario: The dashboard installer leaves the widget aggregator alone

- **WHEN** `catalyst add dashboard` runs on a project with or without other packages installed
- **THEN** `src/app/aurora-widget.providers.ts` is byte-identical before and after

#### Scenario: Install order does not matter

- **WHEN** one project runs `catalyst add queue-manager` before `catalyst add dashboard` and another runs them in the reverse order
- **THEN** the dashboard widget catalog of both applications lists the queue-manager widgets

#### Scenario: A second run changes nothing

- **WHEN** `catalyst add dashboard` runs a second time
- **THEN** the wired composition-root files of both workspaces are byte-identical to the first run's result

### Requirement: The queue-owning packages SHALL ship their queue declaration and install the BullMQ runtime they import

The backend packages `sap-integration` and `business-partner-portal` SHALL ship their queue module,
its spec and their queue constants under `@config/bullmq/`, with the queue module declaring every
queue of the bounded context (`queue-declaration`). Their installers SHALL re-export the queue module
and constants from the `@config/bullmq/index.ts` barrel by appending lines (never rewriting the
barrel), and SHALL install the BullMQ runtime the package imports (`@nestjs/bullmq` and
`bullmq@^6.5.1`) with the same specifiers the `queue-manager` installer uses. They SHALL NOT read,
create or edit any file of the `queue-manager` bounded context. The `queue-manager` package SHALL
ship its registry providers exactly as the reference backend holds them, with no packager rewrite.

#### Scenario: No installer edits a queue-manager file

- **WHEN** `catalyst add sap-integration` or `catalyst add business-partner-portal` runs
- **THEN** no file under `src/@app/queue-manager/` or `src/@api/queue-manager/` is read, created or modified by the installer
- **AND** the CLI exposes no helper that edits `queue-registry.providers.ts`

#### Scenario: sap-integration installs before queue-manager

- **WHEN** `catalyst add sap-integration` runs on a project that has `identity` and not `queue-manager`, and `catalyst add queue-manager` runs afterwards
- **THEN** both installers finish without error, `@config/bullmq/index.ts` re-exports the SAP queue files and the load sweep constants, each once
- **AND** the backend `package.json` lists `@nestjs/bullmq` and `bullmq` once each

#### Scenario: sap-integration installs after queue-manager

- **WHEN** `catalyst add queue-manager` runs and then `catalyst add sap-integration`
- **THEN** both installers finish without error and the resulting `@config/bullmq/index.ts` holds the same lines as in the opposite order

#### Scenario: business-partner-portal installs in either order relative to queue-manager

- **WHEN** `catalyst add business-partner-portal` runs before `catalyst add queue-manager`, or after it
- **THEN** both installers finish without error and neither edits a file of the other package

#### Scenario: The queue-owning installers install the BullMQ runtime

- **WHEN** the `sap-integration` or the `business-partner-portal` installer runs
- **THEN** it installs `@nestjs/bullmq` and `bullmq@^6.5.1`, the same specifiers the `queue-manager` installer installs
- **AND** it does not install `ioredis` or `@bull-board/api`, which the package does not import

#### Scenario: The barrel edit is idempotent

- **WHEN** the `business-partner-portal` installer runs twice
- **THEN** the `@config/bullmq/index.ts` barrel is byte-identical after the second run

#### Scenario: The queue-manager package ships its registry unchanged

- **WHEN** the packager publishes the `queue-manager` package
- **THEN** its `@app/queue-manager/queue-registry.providers.ts` is byte-identical to the reference backend's and imports no `@config/bullmq` file
