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

### Requirement: `AuthenticationStrategyFactory` selects the active adapter from the `AUTH_STRATEGY` env var

A factory provider MUST read `process.env.AUTH_STRATEGY` at module construction time and resolve a single instance of `IAuthenticationStrategy` to bind under the `AUTHENTICATION_STRATEGY` DI token. The factory SHALL accept `aurora-hub` as a valid value in this phase and SHALL default to `aurora-hub` when the variable is unset or empty. Any other value SHALL cause the module to throw a clear bootstrap-time error that enumerates the valid values; the failure MUST occur at module construction, never deferred to the first request.

#### Scenario: Missing env var defaults to aurora-hub

- **WHEN** the application bootstraps without `AUTH_STRATEGY` set
- **THEN** the factory binds `AuroraHubConsumerAdapter` under `AUTHENTICATION_STRATEGY`
- **AND** the application starts successfully

#### Scenario: Explicit aurora-hub value

- **WHEN** `AUTH_STRATEGY=aurora-hub` is set
- **THEN** the factory binds `AuroraHubConsumerAdapter`
- **AND** the application starts successfully

#### Scenario: Invalid value fails fast at bootstrap

- **WHEN** `AUTH_STRATEGY=does-not-exist` is set
- **THEN** the application throws at module construction
- **AND** the error message lists the valid values (currently `aurora-hub`)
- **AND** no HTTP request is served before the failure

### Requirement: `AuroraHubConsumerAdapter` preserves today's HUB validation behavior

The adapter at `backend/src/@aurora/modules/authentication/infrastructure/strategies/aurora-hub-consumer.adapter.ts` SHALL implement `IAuthenticationStrategy` and MUST reproduce the current `jwt.strategy.ts` behavior verbatim: `getPassportOptions()` returns the `passport-jwt` options with `jwtFromRequest = ExtractJwt.fromAuthHeaderAsBearerToken()`, `secretOrKeyProvider = passportJwtSecret({ jwksUri: ${HUB_API_URL}/.well-known/jwks.json, cache: true, cacheMaxAge: 600_000, rateLimit: true, jwksRequestsPerMinute: 5 })`, `algorithms = ['RS256']`, `issuer = 'Aurora OAuth'`, and `passReqToCallback = true`. The `validate(req, payload)` method MUST extract `payload.aci` as the account id, read the request's `Authorization` header, call `POST ${HUB_API_URL}/graphql` with the same `iamMeAccount` query that exists today, cache the result for 5 minutes (300_000 ms) under key `jwt-account:${accountId}` in `cache-manager`, and return the account on success.

#### Scenario: Adapter signs requests against the HUB JWKS

- **WHEN** a request arrives with a valid Bearer token signed by the HUB's private key
- **THEN** the adapter verifies the signature using the public key fetched from `${HUB_API_URL}/.well-known/jwks.json`
- **AND** the verification succeeds

#### Scenario: Account hydration is cached for 5 minutes

- **WHEN** two consecutive requests arrive for the same `accountId` within 5 minutes
- **THEN** the second request resolves the account from `cache-manager` without re-issuing the GraphQL call to the HUB
- **AND** the cache key used is `jwt-account:${accountId}`

#### Scenario: HUB GraphQL error surfaces as authentication failure

- **WHEN** the GraphQL response from the HUB contains an `errors` array
- **THEN** the adapter throws an error whose message is the first GraphQL error message (or `'Failed to fetch user data.'` if none)
- **AND** the request is rejected with 401 by downstream guards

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

The system MUST continue to validate incoming Bearer tokens against the legacy aurora HUB exactly as it does today. A request whose token validates today SHALL still validate after the change; a request whose token is rejected today SHALL still be rejected with the same HTTP status (401 from `AuthenticationJwtGuard`'s `handleRequest`, with message `'OAuthAccessToken not allowed'`). No environment variable other than the new optional `AUTH_STRATEGY` SHALL need to change.

#### Scenario: Valid token end-to-end

- **WHEN** a request with a HUB-signed Bearer token whose `aci` resolves to an active account is sent to any `@Auth`-protected endpoint
- **THEN** the request is processed normally
- **AND** the response contains the same body shape as before the refactor

#### Scenario: Invalid token end-to-end

- **WHEN** a request with an expired, malformed, or missing Bearer token is sent to any `@Auth`-protected endpoint
- **THEN** the response is HTTP 401 with body containing `{ "statusCode": 401, "message": "OAuthAccessToken not allowed" }`
- **AND** the rejection is produced by `AuthenticationJwtGuard.handleRequest` at the same point as before

