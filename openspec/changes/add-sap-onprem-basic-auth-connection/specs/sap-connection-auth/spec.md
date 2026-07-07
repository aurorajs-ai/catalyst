## ADDED Requirements

### Requirement: Header-level SAP connection port

The `SapConnectionPort` SHALL expose authentication as a complete authorization header, not as a raw token, so the SAP OData client stays agnostic of the auth scheme. The contract MUST be `getAuthorizationHeader(): Promise<string>`, `getBaseUrl(): string`, and `invalidate(): Promise<void>`. The port lives in `backend/src/@app/sap-integration/infrastructure/ports/` as an intra-BC hexagonal port (HR-PORTS-001 COMPLY).

#### Scenario: Port returns a ready-to-use authorization header

- **WHEN** a consumer calls `getAuthorizationHeader()` on any adapter
- **THEN** it resolves to a complete header string (e.g. `Bearer <token>` or `Basic <base64>`) that can be assigned directly to the request `Authorization` header without further composition

#### Scenario: Port exposes invalidate for cache reset

- **WHEN** a consumer calls `invalidate()`
- **THEN** the adapter clears any cached credential state it holds (a no-op for adapters with no cache) and resolves without throwing

### Requirement: SapClient uses the authorization header from the port

The `SapClient` SHALL obtain the `Authorization` header from `getAuthorizationHeader()` and MUST NOT hardcode the `Bearer` scheme. Every outbound OData request sets `Authorization` to the value returned by the port.

#### Scenario: Client delegates header construction to the port

- **WHEN** `SapClient` issues an OData GET
- **THEN** the request `Authorization` header equals the string returned by `port.getAuthorizationHeader()`, and no literal `Bearer ` prefix appears in the client source

### Requirement: Public Cloud adapter returns a Bearer header

The `SapPublicCloudAdapter` SHALL implement the refactored port returning `Bearer <token>` from `getAuthorizationHeader()`, preserving its existing OAuth2 Client Credentials behavior (token caching with TTL floor, refresh, bootstrap). Its `invalidate()` MUST clear the cached access token.

#### Scenario: Authorization header carries the cached OAuth token

- **WHEN** `getAuthorizationHeader()` is called and a valid token is cached
- **THEN** it returns `Bearer ` concatenated with the cached access token, without issuing a new token request

#### Scenario: invalidate clears the cached token

- **WHEN** `invalidate()` is called
- **THEN** the cached access token is deleted so the next `getAuthorizationHeader()` forces a fresh token request

### Requirement: On-premise adapter authenticates with basic auth

The `SapOnPremiseAdapter` SHALL implement the refactored port returning `Basic <base64(username:password)>` from `getAuthorizationHeader()`, reading `SAP_CONNECTION_USERNAME` and `SAP_CONNECTION_PASSWORD` (SOPS-encrypted outbound secret, never bcrypt). It MUST NOT cache any token, and its `invalidate()` MUST be a no-op.

#### Scenario: Authorization header carries base64 basic credentials

- **WHEN** `getAuthorizationHeader()` is called with `SAP_CONNECTION_USERNAME=tech` and `SAP_CONNECTION_PASSWORD=secret`
- **THEN** it returns `Basic ` concatenated with the base64 encoding of `tech:secret`

#### Scenario: invalidate is a no-op for basic auth

- **WHEN** `invalidate()` is called on the on-premise adapter
- **THEN** it resolves without throwing and the next `getAuthorizationHeader()` still returns the same basic credentials

### Requirement: On-premise adapter inert-or-fail-fast bootstrap

The `SapOnPremiseAdapter` SHALL validate its required env vars at bootstrap with the same inert-or-fail-fast policy as the Public Cloud adapter. When ALL required vars (`SAP_CONNECTION_USERNAME`, `SAP_CONNECTION_PASSWORD`, `SAP_CONNECTION_BASE_URL`) are absent the adapter MUST become inert with a warning and not crash boot; when SOME are present and others missing it MUST fail-fast at boot.

#### Scenario: All vars absent makes the adapter inert

- **WHEN** the app boots with none of the on-premise SAP connection vars set
- **THEN** `onModuleInit` logs a warning and the adapter stays disabled without throwing, and a later use of the adapter throws a clear "not configured" error

#### Scenario: Partial configuration fails fast at boot

- **WHEN** the app boots with `SAP_CONNECTION_USERNAME` set but `SAP_CONNECTION_PASSWORD` missing
- **THEN** `onModuleInit` throws an error naming the missing var, aborting boot

### Requirement: Adapter selection by SAP_CONNECTION_TYPE

The connection adapter bound to `SAP_CONNECTION_PORT` SHALL be selected at bootstrap by the env var `SAP_CONNECTION_TYPE` (`public-cloud` | `on-premise`) through a factory provider registered by barrel-and-spread in the generated `sap-integration.module.ts` (HR-MODULES-001 COMPLY). A single connection is active per environment; when `SAP_CONNECTION_TYPE` is unset the factory MUST default to `public-cloud`.

#### Scenario: on-premise selects the basic-auth adapter

- **WHEN** the app boots with `SAP_CONNECTION_TYPE=on-premise`
- **THEN** `SAP_CONNECTION_PORT` resolves to the `SapOnPremiseAdapter` instance

#### Scenario: Default selects the Public Cloud adapter

- **WHEN** the app boots with `SAP_CONNECTION_TYPE` unset
- **THEN** `SAP_CONNECTION_PORT` resolves to the `SapPublicCloudAdapter` instance, preserving prior behavior

### Requirement: 401 under basic auth is treated as bad credentials

The existing retry-on-401 in `SapClient` SHALL remain unchanged and scheme-agnostic; under basic auth a 401 means bad credentials, so the no-op `invalidate()` makes the single retry harmless but ineffective, and the client then normalizes the error. The client MUST NOT add scheme-specific branching.

#### Scenario: Persistent 401 under basic auth normalizes to an OData error

- **WHEN** an OData GET returns 401 while the on-premise (basic) adapter is active
- **THEN** the client calls `invalidate()` (no-op), retries once, receives 401 again, and surfaces a normalized `SapODataError` rather than looping
