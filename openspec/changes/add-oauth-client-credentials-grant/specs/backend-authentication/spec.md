## MODIFIED Requirements

### Requirement: Three cross-BC ports define what `LocalProviderAdapter` needs from other bounded contexts

The module `@aurora/modules/authentication/domain/ports/` MUST declare three additional port interfaces beyond `IAuthenticationStrategy`, following the canonical pattern from the `cross-bc-ports` skill:

- `ICredentialVerifier` — `verify(username: string, password: string): Promise<{ accountId: string } | null>`. Returns `null` for user-not-found, password-mismatch, inactive-account OR locked-account (the cases collapse to one return shape to prevent enumeration; timing and lockout per `iam-login-protection`).
- `IAccountLoader` — `loadById(accountId: string, options?): Promise<AuthenticatedAccount | null>`. Returns the same `iamMeAccount`-shaped object that `AuroraHubConsumerAdapter` produces (with `dPermissions`, `dApplicationCodes`, `dTenants`, `roles`, etc.), so the downstream guards see an indistinguishable shape regardless of which adapter ran. It SHALL also expose a lookup of the SERVICE account of an OAuth client: given an `OAuthClient` id and the same load options as `loadById`, it SHALL answer exactly one of three outcomes — the single active SERVICE account bound to that client (loaded as `loadById` would load it, refresh options honored), no such account, or more than one such account (with their count). The port SHALL NOT pick one account when several match, and the outcome type SHALL be a typed discriminated result, not a nullable or a thrown error, so the consumer decides how each outcome is refused.
- `IJwtSigner` — `signAccess(payload: { sub: string; jti: string; clientId: string; act?: { sub: string } }): Promise<{ token: string; expiresAt: Date }>` and `signRefresh(): Promise<{ token: string; expiresAt: Date }>`. The signer reads `OAUTH_PRIVATE_KEY_PATH`, `JWT_ACCESS_TTL_SECONDS`, `JWT_REFRESH_TTL_SECONDS` from configuration and emits the claim set and header of `oauth-token-issuance`.

Each port MUST have a `Symbol` DI token co-located in a sibling file (`*-port.token.ts`) and MUST be re-exported from the `domain/ports/` barrel.

#### Scenario: Three ports declared with their tokens

- **WHEN** the codebase is inspected after this change is applied
- **THEN** `backend/src/@aurora/modules/authentication/domain/ports/` contains files for `credential-verifier.port.ts`, `account-loader.port.ts`, `jwt-signer.port.ts` and their `*.token.ts` siblings
- **AND** the `index.ts` barrel re-exports all six

#### Scenario: Port methods are async and explicitly typed

- **WHEN** TypeScript compiles a consumer importing `ICredentialVerifier`
- **THEN** `verify(username, password)` is typed as `Promise<{ accountId: string } | null>`
- **AND** no parameter is `any` or `unknown`

#### Scenario: Service account lookup finds the single active SERVICE account

- **GIVEN** an OAuth client with exactly one active `IamAccount` of type `SERVICE`, plus an inactive SERVICE account and a USER account on the same client
- **WHEN** the IAM account loader is asked for that client's service account with `refreshPermissions: true`
- **THEN** it answers the found outcome carrying the active SERVICE account, with its `dPermissions` refreshed exactly as `loadById` would refresh them

#### Scenario: Service account lookup reports none and ambiguity without choosing

- **WHEN** the IAM account loader is asked for the service account of a client that has no active SERVICE account
- **THEN** it answers the none outcome and runs no permission or tenant refresh
- **AND** when the client has two active SERVICE accounts it answers the ambiguous outcome with a count of 2, loading and refreshing neither

### Requirement: A clean scaffold provides a framework-default `ACCOUNT_LOADER` so `none` mode boots without IAM

The published backend scaffold MUST provide a framework-default implementation of `IAccountLoader`, bound to the `ACCOUNT_LOADER` DI token, so that `AuthenticationModule` resolves its full dependency graph at bootstrap when no IAM bounded context is installed. The default adapter `AnonymousAccountLoaderAdapter` SHALL live at `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/anonymous-account-loader.adapter.ts`, SHALL implement `IAccountLoader`, and its `loadById()` SHALL return the value of `createAnonymousAccount()` for any `accountId`. Its service-account lookup SHALL answer the none outcome for any client: without IAM no SERVICE account exists, so no client credentials token can be issued for one. The adapter MUST have zero imports from `@app/`, `@api/`, or any bounded context. The provider `{ provide: ACCOUNT_LOADER, useExisting: AnonymousAccountLoaderAdapter }` MUST be present in the scaffold's `authentication.module.ts` `providers` array.

#### Scenario: Clean scaffold boots in none mode without IAM

- **WHEN** the published scaffold's `AuthenticationModule` is compiled in a `TestingModule` with `OAUTH_STRATEGY=none`, no IAM module imported, and no `ACCOUNT_LOADER` override
- **THEN** the module instantiates without a NestJS dependency-resolution error
- **AND** `LocalProviderAdapter` receives `AnonymousAccountLoaderAdapter` for its `ACCOUNT_LOADER` constructor parameter

#### Scenario: The default loader yields the anonymous account

- **WHEN** `AnonymousAccountLoaderAdapter.loadById()` is called with any `accountId`
- **THEN** it resolves to the object produced by `createAnonymousAccount()`

#### Scenario: The default loader has no service account

- **WHEN** `AnonymousAccountLoaderAdapter` is asked for the service account of any client
- **THEN** it resolves to the none outcome
- **AND** it never returns the anonymous account as a service account
