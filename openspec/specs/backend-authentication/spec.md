# backend-authentication Specification

## Purpose
TBD - created by archiving change redistribute-authentication-as-aurora-module. Update Purpose after archive.

## Requirements

### Requirement: Backend authentication lives in `@aurora/modules/authentication/`

The backend authentication module MUST reside at `backend/src/@aurora/modules/authentication/` and SHALL follow a hexagonal layout with `domain/ports/`, `infrastructure/strategies/`, `infrastructure/guards/`, `infrastructure/factory/`, and a top-level `authentication.module.ts` plus barrel `index.ts`. The legacy folder `backend/src/@app/authorization-code/` SHALL be removed in full after the migration completes; no file in `backend/src/` may import from that path.

#### Scenario: New module location exists with hexagonal layout

- **WHEN** the codebase is inspected after the change is applied
- **THEN** `backend/src/@aurora/modules/authentication/domain/ports/` exists
- **AND** `backend/src/@aurora/modules/authentication/infrastructure/strategies/` exists
- **AND** `backend/src/@aurora/modules/authentication/infrastructure/guards/` exists
- **AND** `backend/src/@aurora/modules/authentication/infrastructure/factory/` exists
- **AND** `backend/src/@aurora/modules/authentication/authentication.module.ts` exists

#### Scenario: Legacy folder is deleted

- **WHEN** the migration completes
- **THEN** `backend/src/@app/authorization-code/` does NOT exist
- **AND** `grep -r "@app/authorization-code" backend/src/` returns zero results

### Requirement: `AuthenticationStrategyPort` is the contract every strategy implements

The module MUST declare an interface `IAuthenticationStrategy` in `backend/src/@aurora/modules/authentication/domain/ports/authentication-strategy.port.ts` with exactly two methods: `getPassportOptions(): StrategyOptions` (returning the options object expected by `passport-jwt`'s `Strategy` constructor) and `validate(req: Request, payload: Record<string, unknown>): Promise<object>` (returning the authenticated account shape consumed downstream by the guards). A DI token `AUTHENTICATION_STRATEGY` SHALL be exported as a `Symbol` from a sibling file `authentication-strategy.token.ts`.

#### Scenario: Port interface and token exist and are decoupled

- **WHEN** TypeScript compiles a consumer that imports only the token
- **THEN** the consumer can import `AUTHENTICATION_STRATEGY` from `authentication-strategy.token.ts` without pulling the interface
- **AND** the interface `IAuthenticationStrategy` is available from `authentication-strategy.port.ts` for consumers that need it

#### Scenario: Port surface is exactly the two methods

- **WHEN** TypeScript compiles an adapter that implements `IAuthenticationStrategy` but defines extra public methods
- **THEN** the compilation succeeds (additional methods are not forbidden)
- **WHEN** an adapter omits `getPassportOptions()` or `validate()`
- **THEN** the compiler reports a missing-implementation error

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

### Requirement: `AuroraHubConsumerAdapter` preserves today's HUB validation behavior

The adapter at `backend/src/@aurora/modules/authentication/infrastructure/strategies/aurora-hub/aurora-hub-consumer.adapter.ts` SHALL implement `IAuthenticationStrategy`. `getPassportOptions()` returns the `passport-jwt` options with `jwtFromRequest` = the shared token extractor ("The access token of a request comes from the header or from the session cookie"), `secretOrKeyProvider = passportJwtSecret({ jwksUri: ${OAUTH_HUB_SERVER_URL}/.well-known/jwks.json, cache: true, cacheMaxAge: 600_000, rateLimit: true, jwksRequestsPerMinute: 5 })`, `algorithms = ['RS256']`, `issuer` = the single shared issuer value also used by the signer and by `LocalProviderAdapter` (the literal `'Aurora Catalyst'`, declared once), `audience` = the satellite's own `OAUTH_APPLICATION_CODE`, and `passReqToCallback = true`. The adapter MUST reject a token whose header `typ` is not `at+jwt` or whose `aud` differs from `OAUTH_APPLICATION_CODE`. The `validate(req, payload)` method MUST extract `payload.sub` as the account id, take the access token of the request from the same extractor, call `POST ${OAUTH_HUB_SERVER_URL}/graphql` with that token as Bearer and the same `iamMeAccount` query that exists today, cache the result for 5 minutes (300_000 ms) under a key built from the token's `jti` in `cache-manager`, and return the account on success. Revocation of a hub-issued token is enforced by the hub when that query reaches it. Because the satellite cannot read the hub's token rows, a revoked hub token SHALL stop being accepted by a satellite no later than 5 minutes after revocation (the cache TTL); keying the entry by `jti` ensures a revoked token never rides an entry filled by another token of the same account.

#### Scenario: Adapter signs requests against the HUB JWKS

- **WHEN** a request arrives with a valid Bearer token signed by the HUB's private key, issued for this satellite's application code
- **THEN** the adapter verifies the signature using the public key fetched from `${OAUTH_HUB_SERVER_URL}/.well-known/jwks.json`
- **AND** the verification succeeds

#### Scenario: Token issued for another application is rejected

- **WHEN** a request presents a hub-signed access token whose `aud` is a different application code than `OAUTH_APPLICATION_CODE`
- **THEN** the request is rejected with HTTP 401 `invalid_token`

#### Scenario: Hub and satellite agree on the issuer

- **WHEN** a hub in `local-provider` mode issues a token for the satellite's application code and the satellite runs in `aurora-hub` mode
- **THEN** the satellite accepts the token's `iss`

#### Scenario: Account hydration is cached for 5 minutes

- **WHEN** two consecutive requests with the same token (same `jti`) arrive within 5 minutes
- **THEN** the second request resolves the account from `cache-manager` without re-issuing the GraphQL call to the HUB
- **AND** the cache key is derived from the token's `jti`, not from the account id

#### Scenario: A revoked hub token stops working on the satellite within 5 minutes

- **GIVEN** a hub token that a satellite accepted and cached
- **WHEN** the token is revoked at the hub
- **THEN** the satellite rejects it with HTTP 401 at the latest on the first request after its cache entry expires (≤ 5 minutes)
- **AND** a different token of the same account sharing no `jti` does not keep the revoked token's entry alive

#### Scenario: HUB GraphQL error surfaces as authentication failure

- **WHEN** the GraphQL response from the HUB contains an `errors` array
- **THEN** the adapter throws an error whose message is the first GraphQL error message (or `'Failed to fetch user data.'` if none)
- **AND** the request is rejected with 401 by downstream guards

#### Scenario: Cookie session reaches the hub as Bearer

- **WHEN** a request authenticated by the session cookie needs the account from the hub
- **THEN** the satellite sends the access token of the session to the hub as `Authorization: Bearer`
- **AND** it does not forward the cookie

### Requirement: A single `JwtPassportStrategy` delegates to the factory-resolved adapter

The module MUST register exactly one Passport strategy class, `JwtPassportStrategy`, that extends `PassportStrategy(Strategy, 'jwt')` and is registered globally so that any guard using `AuthGuard('jwt')` resolves it. The strategy SHALL inject the `AUTHENTICATION_STRATEGY` token in its constructor and call `super(strategy.getPassportOptions())`. Its `validate(req, payload)` SHALL delegate verbatim to `strategy.validate(req, payload)`. No other class in the codebase MAY register a Passport strategy with name `'jwt'`.

#### Scenario: Single jwt strategy registration

- **WHEN** the application bootstraps
- **THEN** exactly one class extending `PassportStrategy(Strategy, 'jwt')` is registered

#### Scenario: Validate delegates to the active adapter

- **WHEN** a request triggers `JwtPassportStrategy.validate(req, payload)` at runtime
- **THEN** it calls `strategy.validate(req, payload)` on the adapter injected via `AUTHENTICATION_STRATEGY`
- **AND** returns the same value that the adapter returns

### Requirement: Guards live in the module's `infrastructure/guards/`, not in `@aurora/decorators/`

The two guards `AuthenticationJwtGuard` and `AuthorizationPermissionsGuard` MUST live in `backend/src/@aurora/modules/authentication/infrastructure/guards/` and SHALL be re-exported from the module's barrel. The folder `@aurora/decorators/` MUST contain only decorators (currently the composite `Auth()`); placing guards there is forbidden because guards are a NestJS primitive distinct from decorators. The behavior of both guards (dual REST/GraphQL `ExecutionContext` via `Api.getRequestFromExecutionContext`, permission check against `user.dPermissions.all`) MUST remain identical to today.

#### Scenario: Guards exported from the module barrel

- **WHEN** a consumer imports from `@aurora/modules/authentication`
- **THEN** `AuthenticationJwtGuard` and `AuthorizationPermissionsGuard` are available as named exports

#### Scenario: REST and GraphQL contexts both resolve the request

- **WHEN** a request flows through `AuthenticationJwtGuard` from a NestJS REST controller
- **THEN** `Api.getRequestFromExecutionContext(context)` returns the Express request
- **WHEN** the same guard runs from a GraphQL resolver
- **THEN** the same call returns the GraphQL request object
- **AND** both paths reach `JwtPassportStrategy.validate()` with the same shape

### Requirement: `@aurora/decorators/auth.decorator.ts` imports guards from the new module, removing the `@aurora → @app` inversion

The composite `Auth()` decorator at `backend/src/@aurora/decorators/auth.decorator.ts` SHALL import `AuthenticationJwtGuard` and `AuthorizationPermissionsGuard` from `@aurora/modules/authentication`. The file MUST NOT import anything from any path beginning with `@app/`. The decorator's external signature (`Auth(...permissions: string[]): MethodDecorator & ClassDecorator`) MUST remain unchanged so that callers are not affected.

#### Scenario: No @app import remains in `@aurora/`

- **WHEN** the codebase is scanned for imports from `@app/` inside `backend/src/@aurora/`
- **THEN** zero results are returned

#### Scenario: Auth() decorator signature unchanged

- **WHEN** a controller method is decorated with `@Auth('iam.account.update')`
- **THEN** the application registers `Permissions('iam.account.update')`, `AuthenticationJwtGuard`, and `AuthorizationPermissionsGuard` in that order
- **AND** behavior end-to-end is indistinguishable from the previous implementation

### Requirement: End-to-end authentication behavior is unchanged

When `OAUTH_STRATEGY` resolves to a JWT mode (`aurora-hub` or `local-provider`), the system MUST validate incoming Bearer tokens against the claim set and header defined by `oauth-token-issuance` ("JWT payload contains only minimal claims"); tokens in the previous `aci` format are no longer accepted. Every rejection of an access token by `AuthenticationJwtGuard` MUST follow RFC 6750 §3: HTTP 401, body `{ "statusCode": 401, "error": "invalid_token", "error_description": <string> }`, and on REST responses the header `WWW-Authenticate: Bearer error="invalid_token"`. A request that the session cookie authenticates can also be refused with HTTP 403, 409 or 503, as `oauth-browser-session` defines. The `error_description` MUST be the fixed text `The access token is missing or invalid.` unless the rejection is an `InvalidTokenError`, whose own description is used; the guard MUST NOT echo the passport library's raw message (it can disclose internals such as the expected audience). `AuthenticationJwtGuard.handleRequest` MUST NOT be weakened by the `none` mode. No environment variable other than `OAUTH_STRATEGY` SHALL need to change for the hub's JWT modes; a satellite additionally relies on `OAUTH_APPLICATION_CODE` for the `aud` check.

#### Scenario: Valid token end-to-end

- **WHEN** a request with a HUB-signed Bearer token whose `sub` resolves to an active account and whose row is live is sent to any `@Auth`-protected endpoint
- **THEN** the request is processed normally
- **AND** the response contains the same body shape as before this change

#### Scenario: Invalid token end-to-end

- **WHEN** a request with an expired, malformed, revoked, or missing Bearer token is sent to any `@Auth`-protected REST endpoint under a JWT mode
- **THEN** the response is HTTP 401 with body containing `{ "statusCode": 401, "error": "invalid_token" }` and an `error_description`
- **AND** the response carries `WWW-Authenticate: Bearer error="invalid_token"`
- **AND** the rejection is produced by `AuthenticationJwtGuard.handleRequest`
- **AND** the `error_description` does not contain any text produced by the passport library

#### Scenario: GraphQL rejection carries the same error code

- **WHEN** the same invalid token is sent to a protected GraphQL operation
- **THEN** the GraphQL error's original error carries `statusCode: 401` and `error: "invalid_token"`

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

A new adapter `LocalProviderAdapter` MUST live at `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter.ts`. It MUST implement `IAuthenticationStrategy` and inject `IAccountLoader`, the access-token state port, plus the configuration needed to load the public key for verification:

- `getPassportOptions(): StrategyOptionsWithRequest` returns Passport-JWT options with `secretOrKey` set to the PEM content read from `OAUTH_PUBLIC_KEY_PATH`, `algorithms: ['RS256']`, `issuer` = the single shared issuer value, `jwtFromRequest` = the shared token extractor ("The access token of a request comes from the header or from the session cookie"), `passReqToCallback: true`. The hub does NOT check `aud`.
- `validate(req, payload)` MUST reject a token whose header `typ` is not `at+jwt` or that lacks `sub` or `jti`. It MUST then load the access-token state by primary key `jti` on EVERY request, with no cache, and reject when the row is missing, `isRevoked`, past `expiresAt`, or bound to a different account than `sub`. It then reads the account from the cache (key `jwt-account:${accountId}`, 5-min TTL — identical pattern to `AuroraHubConsumerAdapter`) or, on miss, from `IAccountLoader.loadById(payload.sub)` and caches it; it MUST reject when the account is missing or `isActive` is `false`.
- `validate` additionally reads the optional actor claim `payload.act.sub`. The resolved principal MUST expose `impersonatedBy`: the actor's account id when the presented token carries the claim, and `null` otherwise. Because the cache entry is keyed by account id alone and is therefore shared across every session for that account, the value written to the cache MUST be the undecorated account; the `impersonatedBy` field MUST be applied to a per-request copy of the account returned to the caller, never to the object stored in or read back from the cache.

The adapter is wired into the factory under the `local-provider` case (see the `OAUTH_STRATEGY` requirement above).

#### Scenario: LocalProviderAdapter validates tokens issued by the same instance

- **WHEN** the application boots with `OAUTH_STRATEGY=local-provider`
- **AND** a token issued via `POST /api/oauth/token` is sent in an Authorization Bearer header to any `@Auth`-protected endpoint
- **THEN** the request is processed normally with the authenticated account on `req.user`

#### Scenario: LocalProviderAdapter caches hydrated account

- **WHEN** two consecutive requests with the same valid token arrive within 5 minutes
- **THEN** the second request resolves the account from `cache-manager` without calling `IAccountLoader.loadById` again
- **AND** both requests load the access-token row by `jti`

#### Scenario: Revoked access token rejected on the next request

- **GIVEN** a request with a valid token succeeded and cached the account
- **WHEN** the token's row is set `isRevoked = true` and the same token is presented again
- **THEN** the response is HTTP 401 `invalid_token`

#### Scenario: Token without a row rejected

- **WHEN** a correctly signed `at+jwt` token is presented whose `jti` matches no `o_auth_access_token` row
- **THEN** the response is HTTP 401 `invalid_token`

#### Scenario: Inactive account's token rejected

- **WHEN** a token with a live row is presented for an account whose `isActive` is `false`
- **THEN** the response is HTTP 401 `invalid_token`

#### Scenario: LocalProviderAdapter rejects token signed by a different issuer

- **WHEN** a request arrives with a Bearer token whose `iss` claim is not the shared issuer value
- **THEN** the token is rejected at signature/issuer verification, before `validate()` is invoked
- **AND** the response is HTTP 401 `invalid_token`

#### Scenario: Normal token yields a principal with no actor

- **WHEN** a request presents a token that carries no `act` claim
- **THEN** `req.user.impersonatedBy` is `null`

#### Scenario: Impersonation token yields a principal naming the actor

- **WHEN** a request presents a token whose `act.sub` is `"admin-9"` and whose `sub` is `"abc-123"`
- **THEN** `req.user` is the account `"abc-123"`
- **AND** `req.user.impersonatedBy` is `"admin-9"`

#### Scenario: The shared cache entry is never marked as impersonated

- **WHEN** a request presents an impersonation token for an account whose principal is not yet cached
- **THEN** the value stored in `cache-manager` under `jwt-account:${accountId}` carries no `impersonatedBy` actor
- **AND** a subsequent request for the same account presenting a normal token resolves a principal whose `impersonatedBy` is `null`

### Requirement: `OAUTH_STRATEGY=none` disables authentication with an anonymous principal

In `none` mode the system MUST allow requests through without any Bearer token by short-circuiting `AuthenticationJwtGuard.canActivate`: the guard SHALL inject a synthetic anonymous account into `request.user` and return `true` WITHOUT invoking passport. The anonymous account MUST conform to the `AuthenticatedAccount` shape with `dPermissions.all` equal to an empty array, so that `AuthorizationPermissionsGuard` (which remains unchanged) lets through endpoints that declare no permissions and rejects `@Auth('<permission>')` endpoints with 403. "No authentication" therefore means "no identity, no authority", never a synthetic super-account. The anonymous account MUST be produced fresh per request (a factory, not a shared frozen constant).

#### Scenario: Unprotected endpoint is reachable anonymously

- **WHEN** `OAUTH_STRATEGY=none` and a request with no Bearer token hits an endpoint that declares no permissions
- **THEN** the request is processed with `request.user` set to the anonymous account
- **AND** `request.user.dPermissions.all` is an empty array

#### Scenario: Permission-gated endpoint is rejected anonymously

- **WHEN** `OAUTH_STRATEGY=none` and a request hits an endpoint protected with `@Auth('some.permission')`
- **THEN** the request is rejected by `AuthorizationPermissionsGuard` exactly as for any account lacking the permission — REST answers HTTP 403 with body `{ statusCode: 403, error: 'Forbidden' }`; over GraphQL `originalError.statusCode` is 403 and `extensions.code` is `FORBIDDEN` (`none` mode does not change it)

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

### Requirement: The framework-default account loader is scaffold-only and never registered in the catalyst source module

The catalyst source `backend/src/@aurora/modules/authentication/authentication.module.ts` MUST NOT register the `{ provide: ACCOUNT_LOADER, useExisting: AnonymousAccountLoaderAdapter }` provider; that binding SHALL exist only in the published scaffold, inserted by the packager step in `scripts/packager/backend/application.mjs`. In a full install the IAM bridge SHALL remain the sole provider of `ACCOUNT_LOADER` via the `@Global() BridgesModule`. `AuthenticationModule` MUST remain a leaf module — its `imports` array SHALL NOT change — preserving HR-MODGRAPH-001.

#### Scenario: Source module has no anonymous provider

- **WHEN** the catalyst repo's `authentication.module.ts` is inspected after this change
- **THEN** its `providers` array does NOT contain an `ACCOUNT_LOADER` anonymous binding
- **AND** its `imports` array is unchanged (still a leaf)

#### Scenario: Full install under a JWT mode still resolves the IAM loader

- **WHEN** a full install (IAM bridge present) runs under `OAUTH_STRATEGY=local-provider`
- **THEN** `LocalProviderAdapter` resolves `ACCOUNT_LOADER` to the IAM account loader
- **AND** never to the anonymous default

#### Scenario: Packager injects the provider into the scaffold only

- **WHEN** the packager publishes the backend application template
- **THEN** the scaffold `authentication.module.ts` contains the anonymous `ACCOUNT_LOADER` provider and the import for `AnonymousAccountLoaderAdapter`
- **AND** the catalyst source `authentication.module.ts` remains unchanged

### Requirement: A disabled-issuance refusal is signalled by a typed error at every signing entry point

`JwtSignerAdapter` SHALL refuse token issuance with a TYPED error — distinct from the errors raised by a genuine signing failure — from EVERY signing entry point, not only from `signAccess`. The refusal states a MODE LIMITATION, and a caller must be able to tell it apart from a key-, payload- or library-level failure in order to react correctly. Today that distinction rests on the error MESSAGE alone, which any caller must parse and any refactor can reproduce by accident, so the contract SHALL be carried by the error TYPE.

The typed contract SHALL be asserted by the tests at the PRODUCING end, by the error's class and not by a match on its message. A message assertion does not hold this contract: the typed error reproduces the previous untyped message byte for byte, so replacing the typed throw with an untyped one leaves such a test green and silently removes the guarantee. This requirement therefore constrains the assertions as well as the implementation — a contract nothing can fail to uphold is not a contract.

Leaving any signing entry point untyped SHALL be treated as a violation of this requirement, because a caller that must handle one entry point by type and another by message has no uniform way to recognize the same refusal.

#### Scenario: Every signing entry point refuses with the typed error

- **WHEN** code resolves `JWT_SIGNER` and calls any signing entry point while the active mode disables token issuance
- **THEN** the rejection is an instance of the disabled-issuance error type
- **AND** the message continues to state that token issuance is disabled and to name the active mode

#### Scenario: A revert to an untyped error fails the tests

- **WHEN** a signing entry point is changed to throw an untyped error carrying the same message
- **THEN** the test suite fails, because the assertion is on the error's class rather than on its message

#### Scenario: A genuine signing failure is distinguishable from the refusal

- **WHEN** a signing call fails for a reason unrelated to the active mode
- **THEN** the raised error is NOT an instance of the disabled-issuance error type

### Requirement: Access-token state reaches the guard through an `@aurora` port

The authentication module SHALL declare in `@aurora/modules/authentication/domain/ports/` a port that returns, for an access-token id, the minimal state the guard needs (`accountId`, `isRevoked`, `expiresAt`) or `null`, with a `Symbol` token re-exported from the `domain/ports` barrel. Its adapter SHALL live in `@bridges/o-auth/` and read `o_auth_access_token` by primary key, and the token SHALL be mapped in the `@Global()` `BridgesModule`, so `@aurora` never imports `@app/o-auth` (HR-PORTS-001) and `authentication.module.ts` stays a leaf (HR-MODGRAPH-001). The adapter MUST NOT cache.

#### Scenario: No framework-to-app import

- **WHEN** the files under `backend/src/@aurora/**` are inspected
- **THEN** none imports from `@app/o-auth/**`

#### Scenario: The guard reads the row through the port

- **WHEN** `LocalProviderAdapter.validate` runs for a token with `jti = X`
- **THEN** it calls the port with `X` exactly once

### Requirement: The WebSocket handshake applies the same liveness check as the HTTP guard

Every WebSocket gateway that authenticates a handshake with a bearer access token SHALL apply the same liveness check as `LocalProviderAdapter.validate` after the signature and `typ` verification: the access-token row (by `jti`, through the access-token state port, never cached) MUST exist, not be revoked, not be expired and belong to the token's `sub`, and the account MUST exist and be active. The check SHALL live in ONE injectable of the authentication module used by both the HTTP strategy and the gateways, not be copied. A handshake failing it SHALL be refused exactly as an invalid token is: `next(new Error('unauthorized'))`, no account id on the socket and no room joined.

#### Scenario: Revoked token is refused at the handshake

- **GIVEN** a signature-valid access token whose row is `is_revoked = true` (logout, deactivation or password change)
- **WHEN** a socket handshake presents it
- **THEN** the connection is refused as `unauthorized`

#### Scenario: Token without a live row is refused at the handshake

- **WHEN** a signature-valid access token whose `jti` matches no row, or whose row is expired, is presented in a handshake
- **THEN** the connection is refused as `unauthorized`

#### Scenario: Token of an inactive account is refused at the handshake

- **WHEN** a token with a live row is presented in a handshake for an account whose `isActive` is `false`
- **THEN** the connection is refused as `unauthorized`

#### Scenario: Live token is accepted at the handshake

- **WHEN** a token with a live row of an active account is presented in a handshake
- **THEN** the connection proceeds and the socket carries the account id

### Requirement: A clean scaffold provides a fail-closed default for the access-token state port

The published backend scaffold, which ships without the `o-auth` and `iam` bounded contexts or their bridges, MUST bind the access-token state token to a framework-default adapter that lives under `@aurora/modules/authentication/`, has zero imports from `@app/`, `@api/` or any bounded context, and returns `null` for every id, so `AuthenticationModule` resolves at bootstrap and any `local-provider` token is rejected rather than accepted. As with the default `ACCOUNT_LOADER`, the binding SHALL be inserted only by the packager into the scaffold's `authentication.module.ts`; the catalyst source module MUST NOT register it, and the scaffold's `bridges.module.ts` MUST NOT reference the o-auth/iam bridge providers introduced by this change.

#### Scenario: Clean scaffold boots with the default reader

- **WHEN** the published scaffold's `AuthenticationModule` is compiled with no `o-auth` module and no bridge override
- **THEN** the module instantiates without a dependency-resolution error
- **AND** the default reader returns `null` for any id

#### Scenario: Source module has no default binding

- **WHEN** the catalyst repo's `authentication.module.ts` is inspected
- **THEN** it does not bind the access-token state token, and its `imports` array is unchanged

### Requirement: Every authenticated principal carries `dAncestorTenants`

The authenticated principal SHALL carry `dAncestorTenants` (the ancestors of the account's direct
tenants, capability `iam-account-tenant-denormalization`) on every principal-building path: the IAM
account loader, the framework-default loader of a clean scaffold and the anonymous principal of
`none` mode (both an empty list).

#### Scenario: The local-provider principal carries the stored ancestors

- **GIVEN** the local-provider strategy and an account whose stored `dAncestorTenants` is `{P}`
- **WHEN** a request authenticates with that account's token
- **THEN** the principal's `dAncestorTenants` is `{P}`

#### Scenario: A principal without IAM carries no ancestors

- **WHEN** a request is served in `none` mode, or by the framework-default loader of a clean scaffold
- **THEN** the principal's `dAncestorTenants` is the empty list

### Requirement: The Aurora Hub consumer requests `dAncestorTenants` from the hub

In `aurora-hub` mode the satellite SHALL request `dAncestorTenants` in its `iamMeAccount` query and
SHALL put it on the principal, so a satellite resolves tenant ancestors without any local tenant
row.

#### Scenario: A satellite principal carries the hub's ancestors

- **GIVEN** a hub whose `iamMeAccount` returns `dAncestorTenants` `{P, R}` for an account
- **WHEN** a satellite in `aurora-hub` mode validates that account's token
- **THEN** the principal's `dAncestorTenants` is `{P, R}`

### Requirement: The access token of a request comes from the header or from the session cookie

The backend SHALL read the access token of a request through one mechanism, used by every reader of the token. If the request has an `Authorization` header, the header SHALL be the only source and the session cookie SHALL be ignored. Otherwise the token SHALL come from the browser session of the cookie, through a port declared in `@aurora/modules/authentication` and implemented in `@bridges/o-auth` (HR-PORTS-001, HR-BRIDGES-004).

#### Scenario: Bearer clients do not change

- **WHEN** the mobile application, an MCP client or an integration sends `Authorization: Bearer <token>`
- **THEN** the request is authenticated as before, with no custom header and no origin check

#### Scenario: Invalid header with a valid cookie

- **WHEN** a request has an invalid Bearer token and the cookie of a live session
- **THEN** the response is HTTP 401 `invalid_token`

#### Scenario: Cookie session

- **WHEN** a request has the cookie of a live session and passes the checks of `oauth-browser-session`
- **THEN** the token of the session passes the same validation as a Bearer token and `req.user` holds the account

#### Scenario: One resolution per request

- **WHEN** a GraphQL request has several protected root fields
- **THEN** the session is resolved once for that request

### Requirement: A clean scaffold resolves no browser session

If no adapter of the session port is installed, the default SHALL report that there is no session, so a cookie never authenticates a request.

#### Scenario: Application without the o-auth package

- **WHEN** an application without `o-auth` receives a request with a session cookie and no `Authorization` header
- **THEN** a protected endpoint answers as it does for a request with no credential

### Requirement: The MCP endpoint accepts only Bearer tokens

The MCP endpoint SHALL NOT accept the session cookie as a credential.

#### Scenario: Cookie on the MCP endpoint

- **WHEN** a request reaches the MCP endpoint with a session cookie and no `Authorization` header
- **THEN** the response is the same HTTP 401 as for a request with no credential
