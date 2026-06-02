## MODIFIED Requirements

### Requirement: `AuthenticationStrategyFactory` selects the active adapter from the `OAUTH_STRATEGY` env var

A factory provider MUST resolve the active authentication mode from `OAUTH_STRATEGY` and, for a JWT mode, bind a single instance of `IAuthenticationStrategy` under the `AUTHENTICATION_STRATEGY` DI token. The factory SHALL accept three valid values: `none`, `aurora-hub`, and `local-provider`. It SHALL default to `none` when the variable is unset or empty (a clean install boots without a configured provider); this is a **BREAKING** change from the previous `aurora-hub` default. For `aurora-hub` it binds `AuroraHubConsumerAdapter`; for `local-provider` it binds `LocalProviderAdapter`; for `none` it binds a dormant `none` strategy whose `validate` is never invoked because the guard short-circuits, and the key-reading adapters are constructed but read no key file (the none-mode behavior is defined in the requirements below). Any other value SHALL cause the module to throw a clear bootstrap-time error that enumerates the three valid values; the failure MUST occur at bootstrap, never deferred to the first request. The mode MUST be resolved at runtime (via `ConfigService` / `forRootAsync`), never at module-eval time, so that `.env` load order is respected.

#### Scenario: Missing env var defaults to none

- **WHEN** the application bootstraps without `OAUTH_STRATEGY` set
- **THEN** the mode resolves to `none`
- **AND** the application starts successfully even when no key files are present

#### Scenario: Explicit aurora-hub value

- **WHEN** `OAUTH_STRATEGY=aurora-hub` is set
- **THEN** the factory binds `AuroraHubConsumerAdapter`

#### Scenario: Explicit local-provider value

- **WHEN** `OAUTH_STRATEGY=local-provider` is set
- **THEN** the factory binds `LocalProviderAdapter`

#### Scenario: Explicit none value binds a dormant strategy and reads no keys

- **WHEN** `OAUTH_STRATEGY=none` is set
- **THEN** the factory binds a dormant `none` strategy under `AUTHENTICATION_STRATEGY` whose `validate` is never invoked
- **AND** neither `LocalProviderAdapter` nor `JwtSignerAdapter` reads a key file (mode-aware construction)

#### Scenario: Invalid value fails fast at bootstrap

- **WHEN** `OAUTH_STRATEGY=does-not-exist` is set
- **THEN** the application throws at bootstrap
- **AND** the error message lists the valid values (`none`, `aurora-hub`, `local-provider`)
- **AND** no HTTP request is served before the failure

### Requirement: End-to-end authentication behavior is unchanged

When `OAUTH_STRATEGY` resolves to a JWT mode (`aurora-hub` or `local-provider`), the system MUST continue to validate incoming Bearer tokens exactly as it does today. A request whose token validates today SHALL still validate after the change; a request whose token is rejected today SHALL still be rejected with the same HTTP status (401 from `AuthenticationJwtGuard`'s `handleRequest`, with message `'OAuthAccessToken not allowed'`). `AuthenticationJwtGuard.handleRequest` MUST NOT be weakened by the addition of the `none` mode. No environment variable other than `OAUTH_STRATEGY` SHALL need to change for the JWT modes.

#### Scenario: Valid token end-to-end

- **WHEN** a request with a HUB-signed Bearer token whose `aci` resolves to an active account is sent to any `@Auth`-protected endpoint under `OAUTH_STRATEGY=aurora-hub`
- **THEN** the request is processed normally
- **AND** the response contains the same body shape as before this change

#### Scenario: Invalid token end-to-end

- **WHEN** a request with an expired, malformed, or missing Bearer token is sent to any `@Auth`-protected endpoint under a JWT mode
- **THEN** the response is HTTP 401 with body containing `{ "statusCode": 401, "message": "OAuthAccessToken not allowed" }`
- **AND** the rejection is produced by `AuthenticationJwtGuard.handleRequest` at the same point as before

## ADDED Requirements

### Requirement: `OAUTH_STRATEGY=none` disables authentication with an anonymous principal

In `none` mode the system MUST allow requests through without any Bearer token by short-circuiting `AuthenticationJwtGuard.canActivate`: the guard SHALL inject a synthetic anonymous account into `request.user` and return `true` WITHOUT invoking passport. The anonymous account MUST conform to the `AuthenticatedAccount` shape with `dPermissions.all` equal to an empty array, so that `AuthorizationPermissionsGuard` (which remains unchanged) lets through endpoints that declare no permissions and rejects `@Auth('<permission>')` endpoints with 403. "No authentication" therefore means "no identity, no authority", never a synthetic super-account. The anonymous account MUST be produced fresh per request (a factory, not a shared frozen constant).

#### Scenario: Unprotected endpoint is reachable anonymously

- **WHEN** `OAUTH_STRATEGY=none` and a request with no Bearer token hits an endpoint that declares no permissions
- **THEN** the request is processed with `request.user` set to the anonymous account
- **AND** `request.user.dPermissions.all` is an empty array

#### Scenario: Permission-gated endpoint is rejected anonymously

- **WHEN** `OAUTH_STRATEGY=none` and a request hits an endpoint protected with `@Auth('some.permission')`
- **THEN** the request is rejected by `AuthorizationPermissionsGuard` exactly as for any account lacking the permission — HTTP 401 with body `{ statusCode: 403, error: 'Forbidden' }` (the pre-existing guard behavior; `none` mode does not change it)

#### Scenario: Passport is never invoked in none mode

- **WHEN** `OAUTH_STRATEGY=none`
- **THEN** `AuthenticationJwtGuard` does not delegate to `super.canActivate` (no passport-jwt strategy runs)
- **AND** `handleRequest`'s rejection path is unchanged for the JWT modes

### Requirement: A clean install boots without keys in none mode

In `none` mode the application MUST boot with no `.keys/` files present, WITHOUT changing the module's static provider graph. The key-reading providers SHALL resolve the mode at construction time (runtime, via `ConfigService`) and SHALL NOT read any key file when the mode is `none`: `JwtSignerAdapter` and `LocalProviderAdapter` skip their `readFileSync`. `JwtSignerAdapter` additionally SHALL throw a clear error from `signAccess`/`signRefresh` when invoked in `none` mode — it is itself the disabled signer (no separate provider). The strategy factory SHALL bind a dormant `none` strategy whose `validate` is never invoked because the guard short-circuits. `AuthenticationModule` keeps an unchanged `imports:` and remains a leaf per HR-MODGRAPH-001, and introduces no `@aurora → @app` inversion per HR-PORTS-001.

#### Scenario: Boot succeeds without keys in none mode

- **WHEN** the application bootstraps with `OAUTH_STRATEGY=none` and no `.keys/` directory
- **THEN** the application starts successfully
- **AND** no constructor reads a private or public key file

#### Scenario: Token issuance is disabled in none mode

- **WHEN** code resolves `JWT_SIGNER` and calls `signAccess` or `signRefresh` while `OAUTH_STRATEGY=none`
- **THEN** a clear error is thrown stating that token issuance is disabled in `none` mode

#### Scenario: JWT modes behave exactly as before

- **WHEN** the application bootstraps with `OAUTH_STRATEGY=aurora-hub` or `local-provider`
- **THEN** the key-reading adapters read their key files and `JWT_SIGNER` signs tokens exactly as before this change

### Requirement: Boot emits a prominent warning when authentication is disabled

When the resolved mode is `none`, the application SHALL emit a prominent warning during boot stating that authentication is disabled and access is anonymous. This mitigates the footgun introduced by defaulting to `none`.

#### Scenario: Warning logged on disabled-auth boot

- **WHEN** the application bootstraps with the mode resolving to `none`
- **THEN** a prominent warning is logged that names `OAUTH_STRATEGY=none` and indicates anonymous, no-identity access
