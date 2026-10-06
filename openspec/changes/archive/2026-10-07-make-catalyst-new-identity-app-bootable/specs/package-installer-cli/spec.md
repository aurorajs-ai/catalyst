## REMOVED Requirements

### Requirement: The Identity installer SHALL NOT modify `auth.decorator.ts` or run keys/seeders

**Reason**: Its premise is false. Guards are not resolved by a strategy factory: the application
packager writes `AuthenticationDisabledAdapterGuard` and `AuthorizationDisabledAdapterGuard` into the
scaffold's `auth.decorator.ts`, so an installer that leaves the file untouched leaves every `@Auth`
endpoint open after identity is installed (measured on a scratch app, 2026-10-02).
**Migration**: Replaced by "The Identity installer SHALL restore the authentication guards and SHALL
NOT run keys or seeders" below, which keeps the no-keys / no-seeders part.

## ADDED Requirements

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

## MODIFIED Requirements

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
