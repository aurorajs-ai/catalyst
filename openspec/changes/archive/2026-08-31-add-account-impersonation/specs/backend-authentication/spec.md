## MODIFIED Requirements

### Requirement: `LocalProviderAdapter` implements `IAuthenticationStrategy` for the local issuance flow

A new adapter `LocalProviderAdapter` MUST live at `backend/src/@aurora/modules/authentication/infrastructure/strategies/local-provider/local-provider.adapter.ts`. It MUST implement `IAuthenticationStrategy` and inject `IAccountLoader` plus the configuration needed to load the public key for verification:

- `getPassportOptions(): StrategyOptionsWithRequest` returns Passport-JWT options with `secretOrKey` set to the PEM content read from `OAUTH_PUBLIC_KEY_PATH`, `algorithms: ['RS256']`, `issuer: 'Aurora Catalyst'`, `jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken()`, `passReqToCallback: true`.
- `validate(req, payload): Promise<object>` reads `payload.aci`, looks up the cache (key `jwt-account:${accountId}`, 5-min TTL — identical pattern to `AuroraHubConsumerAdapter`), and on miss calls `IAccountLoader.loadById(payload.aci)` and caches the result.
- `validate` additionally reads the optional actor claim `payload.act.aci`. The resolved principal MUST expose `impersonatedBy`: the actor's account id when the presented token carries the claim, and `null` otherwise. Because the cache entry is keyed by account id alone and is therefore shared across every session for that account, the value written to the cache MUST be the undecorated account; the `impersonatedBy` field MUST be applied to a per-request copy of the account returned to the caller, never to the object stored in or read back from the cache.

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

#### Scenario: Normal token yields a principal with no actor

- **WHEN** a request presents a token that carries no `act` claim
- **THEN** `req.user.impersonatedBy` is `null`

#### Scenario: Impersonation token yields a principal naming the actor

- **WHEN** a request presents a token whose `act.aci` is `"admin-9"` and whose `aci` is `"abc-123"`
- **THEN** `req.user` is the account `"abc-123"`
- **AND** `req.user.impersonatedBy` is `"admin-9"`

#### Scenario: The shared cache entry is never marked as impersonated

- **WHEN** a request presents an impersonation token for an account whose principal is not yet cached
- **THEN** the value stored in `cache-manager` under `jwt-account:${accountId}` carries no `impersonatedBy` actor
- **AND** a subsequent request for the same account presenting a normal token resolves a principal whose `impersonatedBy` is `null`
