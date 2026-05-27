## REMOVED Requirements

### Requirement: `AuthenticationStrategyFactory` selects the active adapter from the `AUTH_STRATEGY` env var

**Reason**: Renamed to `OAUTH_STRATEGY` and reworked to accept `local-provider` alongside `aurora-hub`. The OAuth2-specific name reflects that the choice selects how OAuth2 tokens are validated/issued, and avoids confusion with generic "auth" naming. Superseded by the ADDED requirement below.

**Migration**: Deployments that set `AUTH_STRATEGY` MUST rename the variable to `OAUTH_STRATEGY`. Unset/empty continues to default to `aurora-hub`, so default deployments need no action.

## ADDED Requirements

### Requirement: `AuthenticationStrategyFactory` selects the active adapter from the `OAUTH_STRATEGY` env var

A factory provider MUST read `process.env.OAUTH_STRATEGY` at module construction time and resolve a single instance of `IAuthenticationStrategy` to bind under the `AUTHENTICATION_STRATEGY` DI token. The factory SHALL accept two valid values: `aurora-hub` and `local-provider`. It SHALL default to `aurora-hub` when the variable is unset or empty (preserving backwards-compatibility for deployments that existed before this phase). Any other value SHALL cause the module to throw a clear bootstrap-time error that enumerates the valid values; the failure MUST occur at module construction, never deferred to the first request.

#### Scenario: Missing env var defaults to aurora-hub

- **WHEN** the application bootstraps without `OAUTH_STRATEGY` set
- **THEN** the factory binds `AuroraHubConsumerAdapter` under `AUTHENTICATION_STRATEGY`
- **AND** the application starts successfully

#### Scenario: Explicit aurora-hub value

- **WHEN** `OAUTH_STRATEGY=aurora-hub` is set
- **THEN** the factory binds `AuroraHubConsumerAdapter`

#### Scenario: Explicit local-provider value

- **WHEN** `OAUTH_STRATEGY=local-provider` is set
- **THEN** the factory binds `LocalProviderAdapter`

#### Scenario: Invalid value fails fast at bootstrap

- **WHEN** `OAUTH_STRATEGY=does-not-exist` is set
- **THEN** the application throws at module construction
- **AND** the error message lists the valid values (`aurora-hub`, `local-provider`)
- **AND** no HTTP request is served before the failure

## ADDED Requirements

### Requirement: Three cross-BC ports define what `LocalProviderAdapter` needs from other bounded contexts

The module `@aurora/modules/authentication/domain/ports/` MUST declare three additional port interfaces beyond `IAuthenticationStrategy`, following the canonical pattern from the `cross-bc-ports` skill:

- `ICredentialVerifier` — `verify(username: string, password: string): Promise<{ accountId: string } | null>`. Returns `null` for user-not-found, password-mismatch, OR inactive-account (the three cases collapse to one return shape to prevent enumeration).
- `IAccountLoader` — `loadById(accountId: string): Promise<AuthenticatedAccount | null>`. Returns the same `iamMeAccount`-shaped object that `AuroraHubConsumerAdapter` produces (with `dPermissions`, `dApplicationCodes`, `dTenants`, `roles`, etc.), so the downstream guards see an indistinguishable shape regardless of which adapter ran.
- `IJwtSigner` — `signAccess(payload: { aci: string }): Promise<{ token: string; expiresAt: Date }>` and `signRefresh(): Promise<{ token: string; expiresAt: Date }>`. The signer reads `OAUTH_PRIVATE_KEY_PATH`, `JWT_ACCESS_TTL_SECONDS`, `JWT_REFRESH_TTL_SECONDS` from configuration.

Each port MUST have a `Symbol` DI token co-located in a sibling file (`*-port.token.ts`) and MUST be re-exported from the `domain/ports/` barrel.

#### Scenario: Three ports declared with their tokens

- **WHEN** the codebase is inspected after this change is applied
- **THEN** `backend/src/@aurora/modules/authentication/domain/ports/` contains files for `credential-verifier.port.ts`, `account-loader.port.ts`, `jwt-signer.port.ts` and their `*.token.ts` siblings
- **AND** the `index.ts` barrel re-exports all six

#### Scenario: Port methods are async and explicitly typed

- **WHEN** TypeScript compiles a consumer importing `ICredentialVerifier`
- **THEN** `verify(username, password)` is typed as `Promise<{ accountId: string } | null>`
- **AND** no parameter is `any` or `unknown`

### Requirement: Cross-BC adapters implement the ports in the supplier bounded contexts

The implementations of the three ports MUST live under `backend/src/@bridges/oauth/` (the `oauth` bridges feature folder), one adapter per port:

- `credential-verifier.adapter.ts` calls into `@app/iam/user` — specifically the (newly ported or created) service `IamFindUserByUsernamePasswordService` — and translates `IamUser | null` into the port's return shape.
- `account-loader.adapter.ts` calls into `@app/iam/account` and returns the consolidated `iamMeAccount` payload.
- `jwt-signer.adapter.ts` is implemented within the authentication module itself (it does not cross BC boundaries; it just reads keys and signs); it lives in `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/jwt-signer.adapter.ts` and is bound via the module's providers.

Each adapter MUST be `@Injectable()`, MUST implement its port interface, MUST NOT leak supplier-internal types (e.g., raw `IamUser` aggregate) to the consumer, and MUST be wired in `BridgesModule` (for the cross-BC ones) or `AuthenticationModule` (for `jwt-signer`).

#### Scenario: Cross-BC adapter wired in BridgesModule

- **WHEN** the application boots with `OAUTH_STRATEGY=local-provider`
- **THEN** the `CredentialVerifierAdapter` is registered as the provider for the `ICredentialVerifier` token in `BridgesModule`
- **AND** the `AccountLoaderAdapter` is registered as the provider for the `IAccountLoader` token

#### Scenario: Adapters do not leak supplier types

- **WHEN** TypeScript compiles a consumer that imports `ICredentialVerifier`
- **THEN** the consumer cannot import `IamUser` from the port (the port exposes only `{ accountId: string }`)

### Requirement: `LocalProviderAdapter` implements `IAuthenticationStrategy` for the local issuance flow

A new adapter `LocalProviderAdapter` MUST live at `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider.adapter.ts`. It MUST implement `IAuthenticationStrategy` and inject `IAccountLoader` plus the configuration needed to load the public key for verification:

- `getPassportOptions(): StrategyOptionsWithRequest` returns Passport-JWT options with `secretOrKey` set to the PEM content read from `OAUTH_PUBLIC_KEY_PATH`, `algorithms: ['RS256']`, `issuer: 'Aurora Catalyst'`, `jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken()`, `passReqToCallback: true`.
- `validate(req, payload): Promise<object>` reads `payload.aci`, looks up the cache (key `jwt-account:${accountId}`, 5-min TTL — identical pattern to `AuroraHubConsumerAdapter`), and on miss calls `IAccountLoader.loadById(payload.aci)` and caches the result.

The adapter is wired into the factory under the `local-provider` case (see the `OAUTH_STRATEGY` requirement above).

#### Scenario: LocalProviderAdapter validates tokens issued by the same instance

- **WHEN** the application boots with `OAUTH_STRATEGY=local-provider`
- **AND** a token issued via `POST /api/oauth/token` is sent in an Authorization Bearer header to any `@Auth`-protected endpoint
- **THEN** the request is processed normally with the authenticated account on `req.user`

#### Scenario: LocalProviderAdapter caches hydrated account

- **WHEN** two consecutive requests with the same valid token arrive within 5 minutes
- **THEN** the second request resolves the account from `cache-manager` without calling `IAccountLoader.loadById` again

#### Scenario: LocalProviderAdapter rejects token signed by a different issuer

- **WHEN** a request arrives with a Bearer token whose `iss` claim is not `"Aurora Catalyst"`
- **THEN** the token is rejected at signature/issuer verification, before `validate()` is invoked
- **AND** the response is HTTP 401 with the standard `OAuthAccessToken not allowed` body
