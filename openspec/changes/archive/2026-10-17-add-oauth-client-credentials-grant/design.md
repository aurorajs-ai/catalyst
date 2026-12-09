## Context

See `proposal.md` for the motivation. The state of the code the design builds on:

- **Transport.** `OAuthCreateTokenController` (`backend/src/@api/o-auth/flows/controllers/o-auth-create-token.controller.ts`) parses the form body, identifies the client with `oAuthIdentifyClient` (`@app/o-auth/shared/functions/o-auth-identify-client.function.ts:14-27`: Basic header → `clientAuthMethod: 'basic'`, otherwise `client_id` form parameter → `'none'`) and maps the wire `grant_type` in `normalizeGrantType` (`:80-84`), which knows only `refresh_token` and `authorization_code`; everything else becomes `'UNSUPPORTED'`.
- **Dispatch.** `OAuthCreateTokenHandler` (`@app/o-auth/flows/application/create-token/o-auth-create-token.handler.ts:38-82`) is the composite handler: it rejects an empty `clientId`, validates per-grant fields and dispatches to one sub-service per grant (`services/`). Services are registered in `OAuthFlowsServices` (`@app/o-auth/flows/index.ts:43-51`).
- **Client authentication.** `oAuthAuthenticateApplication` (`@app/o-auth/shared/functions/o-auth-authenticate-application.function.ts:49-80`) decides from the application's declared `tokenEndpointAuthMethod`: a `NONE` application passes with a body-only `client_id` (`:60-62`), a confidential one requires Basic and a bcrypt match, every failure is the same `InvalidClientError` with a dummy compare. `oAuthResolveApplicationClient` (`o-auth-resolve-application-client.function.ts:85-91`) adds the grant→client selection, whose private `selectClientByGrantType` (`:22-40`) throws `UnauthorizedClientError` on zero matches and logs + throws `InternalServerErrorException` on more than one.
- **Access-token-only issuance already exists.** `OAuthCreateImpersonateTokenService` (`@app/o-auth/flows/application/impersonate-token/services/o-auth-create-impersonate-token.service.ts`) loads the account with the refresh options (`:58-61`), signs one access token, catches only `TokenIssuanceDisabledError` (`:113-123`), and writes the access-token row plus a credential row with `refreshTokenId: null` (`:125-147`).
- **Response type.** `OAuthCreateTokenResponse` (`@app/o-auth/flows/domain/flows.types.ts:16-21`) declares `refresh_token: string` as required; the grant union (`:79`) has no `CLIENT_CREDENTIALS`.
- **IAM access.** `IAccountLoader` (`@aurora/modules/authentication/domain/ports/account-loader.port.ts:98-103`) has only `loadById(accountId, options)`. Its implementations are `IamAccountLoaderAdapter` (`@bridges/iam/account/adapters/iam-account-loader.adapter.ts`, registered zero-leak in `@api/iam/iam.module.ts:108`) and the scaffold default `AnonymousAccountLoaderAdapter` (`@aurora/modules/authentication/infrastructure/strategies/local-provider/anonymous-account-loader.adapter.ts`, injected into the scaffold by `scripts/packager/backend/application.mjs` and `packages/cli/src/generator/packages/package-helpers.ts:433-445`).
- **Guard.** `AccessTokenLivenessService.assertLive` (`@aurora/modules/authentication/infrastructure/strategies/access-token-liveness.service.ts:36-46`) rejects a row whose `accountId !== sub`; `LocalProviderAdapter.validate` reads only `sub`, `jti`, `act` and `aud`; `AuthorizationPermissionsGuard` reads only `user.dPermissions.all`. `AuthenticatedAccount.user` is already nullable (`account-loader.port.ts:41`). Nothing in the guard path assumes a USER account.
- **Data.** `iam_account.type` is the enum `USER | SERVICE` and `clientId` is NOT NULL (`blueprint/iam/account.aurora.yaml:29-80`). `o_auth_credential.grant_type` is `varchar` (`@app/o-auth/credential/infrastructure/drizzle/o-auth-drizzle-credential.schema.ts:12`). `OAuthClient.accessTokenLifetimeSeconds` is written by the provisioner and the bootstrap seeder but read by no token service. `JwtSignerAdapter.signAccess` throws `TokenIssuanceDisabledError` outside `local-provider` mode (`jwt-signer.adapter.ts:129-133`) and otherwise uses `JWT_ACCESS_TTL_SECONDS` when no `act` and no `ttlSeconds` are given (`:137-138`).
- **Tests that assert today's refusal** and must change: `o-auth-create-token.handler.spec.ts:199-210` and `o-auth-create-token.controller.spec.ts:258-271` use `client_credentials` as the example of an unsupported grant.

## Goals / Non-Goals

**Goals:**

- One more sub-service behind the existing composite handler, reusing client authentication, grant→client selection and the access-token-only issuance shape of impersonation.
- SERVICE account resolution through the existing `ACCOUNT_LOADER` port, with the cardinality decision (0 / 1 / >1) taken by o-auth, not by IAM.
- Correct RFC 6749 §5.2 `WWW-Authenticate` on `invalid_client` at the token endpoint.

**Non-Goals:**

- No GraphQL transport for the token endpoint.
- No scope model: `scope` is neither validated nor emitted.
- No per-client token lifetime: `accessTokenLifetimeSeconds` stays unread.
- No uniqueness constraint (index or validation) for "one SERVICE account per client".
- No change to the refresh and authorization-code services beyond what the shared controller change implies; their handling of `TokenIssuanceDisabledError` is untouched.
- No change to the revocation endpoint (`POST /api/o-auth/revoke`), which keeps its current `invalid_client` response.
- No database migration and no frontend module.

## Decisions

### D1 — REST only, form-urlencoded, client authenticated with HTTP Basic

`POST /api/o-auth/token` with `grant_type=client_credentials` (RFC 6749 §4.4.2), client credentials in the Basic header (§2.3.1). The controller only gains `'client_credentials' → 'CLIENT_CREDENTIALS'` in `normalizeGrantType`; the handler gains one branch that validates nothing extra (the grant has no required parameter beyond the client) and calls the new `OAuthCreateTokenClientCredentialsService`. The `scope` body field is not read.

HR-FLOWS-001: the dispatch stays in the composite handler; the controller never branches on the grant.

*Rejected:* a GraphQL mutation. The token endpoint has no GraphQL transport today and an OAuth client library speaks the RFC wire format, not GraphQL; adding one is surface with no consumer.

### D2 — Public clients are refused, decided from the declared method

RFC 6749 §4.4: "The client credentials grant type MUST only be used by confidential clients." Today a `NONE` application passes authentication with a body-only `client_id` (`o-auth-authenticate-application.function.ts:60-62`), so without a new check a public client would get a service token with no secret at all.

The service authenticates with `oAuthAuthenticateApplication`, then refuses with `UnauthorizedClientError` when `application.tokenEndpointAuthMethod === NONE`, then selects the `CLIENT_CREDENTIALS` client. To select without duplicating the 0/>1 logic, `selectClientByGrantType` is exported from `o-auth-resolve-application-client.function.ts` as `oAuthSelectApplicationClient` (one function, same body, same callers plus this one) and re-exported from `@app/o-auth/shared/index.ts`.

Resulting outcomes: Basic credentials for a `NONE` application → `invalid_client` (unchanged, BR-OAUTH-APPLICATION-002); body-only `client_id` for a `NONE` application → `unauthorized_client`; body-only `client_id` for a `CLIENT_SECRET_BASIC` application → `invalid_client` (unchanged).

*Rejected:* inferring "public client" from `clientAuthMethod === 'none'` after a successful `oAuthResolveApplicationClient`. It is equivalent today, but it decides from what the request carried instead of from the declaration (golden rule 1; BR-OAUTH-APPLICATION-002 says the declared method is the only authority). *Rejected:* checking the method in the controller — business logic in the transport (HR-FLOWS-001).

### D3 — Account resolution: the single ACTIVE SERVICE account on the resolved client (option A)

The client IS the identity (RFC 6749 §1.3.4), so the token acts as the SERVICE account bound to the `CLIENT_CREDENTIALS` client: `type = SERVICE`, `isActive = true`, `clientId = <resolved OAuthClient.id>`.

- 0 accounts → `UnauthorizedClientError` (the client is authenticated but cannot use the grant).
- 1 account → issue.
- \>1 accounts → `logger.error` naming the application code, the client id and the count, then `InternalServerErrorException` — the same fail-closed shape as `selectClientByGrantType` for two clients with one grant. Never a heuristic pick.
- After the issuance load, a missing or inactive account (deactivated between lookup and load) → `UnauthorizedClientError`, same as 0, before anything is signed.

No uniqueness constraint is added (YAGNI, golden rule 3): the >1 branch makes a misconfiguration visible at the first request, which is where an operator can fix it.

This is a new derived invariant: it becomes the new rule declared under `Nuevas` in the proposal (`o-auth/access-token`). The inactive-account outcome extends BR-OAUTH-ACCESSTOKEN-006 with a case row instead of derogating it: the invariant ("no tokens for an inactive account") is unchanged, the existing rows keep their results, and the rule's Enunciado is explicitly scoped to the two other grants. A derogation would only be needed if an existing row's result changed, which none does. The refusal code differs from those rows (`unauthorized_client`, not `invalid_grant`) because this grant has no grant artifact that could be invalid — the client itself is what was refused.

*Rejected — B, a non-standard `username` body parameter* naming the account (what legacy Aurora did): RFC 6749 §4.4.2 defines no such parameter, every off-the-shelf client library would need a custom field, and it lets one client act as any account it can name. *Rejected — C, a `serviceAccountId` column on the o-auth side:* it duplicates `IamAccount.clientId` in the opposite direction and the two can drift apart with nothing reconciling them.

### D4 — One new method on the existing `ACCOUNT_LOADER` port, with a discriminated result

`IAccountLoader` gains:

```ts
loadServiceAccountByClientId(clientId: string, options?: IAccountLoaderOptions): Promise<ServiceAccountLookup>;

type ServiceAccountLookup =
  | { kind: 'found'; account: AuthenticatedAccount }
  | { kind: 'none' }
  | { kind: 'ambiguous'; count: number };
```

`IamAccountLoaderAdapter` queries `IamGetAccountsService` (already provided by `IamModule`, exported by `@app/iam/account/index.ts:65`) with `where: { type: SERVICE, clientId, isActive: true }`, `limit: 2` — two rows are enough to tell one from many. On exactly one it delegates to its own `loadById(id, options)`, so the `dPermissions`/`dTenants` refresh, the change-only write and the cache eviction are the ones already specified by `account-loader-permission-refresh`, not a second copy. If that load returns `null` (row deleted in between) it answers `none`. `AnonymousAccountLoaderAdapter` answers `{ kind: 'none' }`.

The o-auth service maps the outcome to the error (D3) — the cardinality policy is an OAuth decision, the adapter only reports. The result type keeps the three outcomes in the type system (HR-ACL-001: no cast); a `null` could not tell "none" from "ambiguous", and a thrown error would push the OAuth error taxonomy into IAM.

HR-PORTS-001 / HR-BRIDGES-003: the port stays in `@aurora`, the IAM query stays in the adapter under `@bridges/iam/account/adapters/`, already registered in `IamModule`; no wiring changes, no new token, no new bridge. HR-MODGRAPH-001: `AuthenticationModule` gains no import. HR-BARRELS-002: the adapter stays out of any module barrel.

*Rejected:* a new port (e.g. `SERVICE_ACCOUNT_RESOLVER`). It would duplicate the refresh path and the `AuthenticatedAccount` mapping that `ACCOUNT_LOADER` already owns, and add a token, a bridge and a scaffold default for one method. *Rejected:* returning `AuthenticatedAccount[]` — refreshing several accounts only to refuse them writes to IAM for nothing.

### D5 — Issuance: access token only, `sub` = SERVICE account, global TTL

Mirrors `OAuthCreateImpersonateTokenService`: generate the row id first (it is the `jti`), `signAccess({ sub: account.id, jti, clientId: <application code> })` with no `ttlSeconds` (so `JWT_ACCESS_TTL_SECONDS`), then persist:

- `OAuthAccessToken { id: jti, clientId: <resolved CLIENT_CREDENTIALS client id>, accountId: account.id, isRevoked: false, expiresAt }`. `accountId` must be the SERVICE id: `assertLive` rejects any row whose `accountId !== sub`, so the `NULL` the YAML description promises is not usable — that description is corrected (D8), the column's nullability is not touched.
- `OAuthCredential { grantType: CLIENT_CREDENTIALS, accountId, accessTokenId, refreshTokenId: null, ipAddress (≤45), userAgent (≤255) }`.

No refresh token (RFC 6749 §4.4.3) and no `OAuthRefreshToken` row. The writes are sequential and non-transactional, like every sibling; an orphan access row after a failed credential insert is collected by the retention job.

`OAuthCreateTokenResponse.refresh_token` becomes optional (`refresh_token?: string`, documented as absent for `client_credentials`). The two existing services keep returning it; the new one omits the key. *Rejected:* a separate response type plus a union return on the handler — the three grants share one wire shape (RFC 6749 §5.1, where `refresh_token` is OPTIONAL), and a union would force every consumer to narrow for no behavior difference.

*Rejected:* `OAuthClient.accessTokenLifetimeSeconds` as TTL. No token service reads it today; reading it for one grant only would make lifetimes inconsistent across grants of the same client.

### D6 — `TokenIssuanceDisabledError` translated to a typed 503

The token controller is registered whatever `OAUTH_STRATEGY` is, so outside `local-provider` mode `signAccess` throws `TokenIssuanceDisabledError`. The service catches ONLY that type and throws a new `TokenIssuanceUnavailableError` (`@app/o-auth/flows/domain/errors/token-issuance-unavailable.error.ts`, `ServiceUnavailableException`, body `{ statusCode: 503, error: 'token_issuance_unavailable', error_description }`), following the `ImpersonationUnavailableError` precedent; any other signing error is logged with its stack and rethrown (genuine 500). The signing happens after the account lookup and before any write, so the refusal persists nothing.

The class is a sibling of the existing `/token` errors (no `message`/`translation`: the token endpoint is not consumed by the admin UI's global error toast). *Rejected:* reusing `ImpersonationUnavailableError` — its code and translation name a different flow.

### D7 — `WWW-Authenticate: Basic` on `invalid_client`, set by the controller

RFC 6749 §5.2: when the client attempted to authenticate via the `Authorization` header, the 401 MUST include `WWW-Authenticate` matching the scheme used. This is an HTTP rendering concern, so it lives in the transport: the controller takes `@Res({ passthrough: true })`, wraps `handler.main(input)` and, on `InvalidClientError` with `input.clientAuthMethod === 'basic'`, sets `WWW-Authenticate: Basic realm="o-auth"` (RFC 7617 §2 requires the `realm` parameter) before rethrowing. The header therefore applies to every grant of the token endpoint, which is what §5.2 asks. A body-only identification gets no header (there was no HTTP authentication scheme to challenge).

*Rejected:* a global exception filter — it would have to rediscover how the request authenticated, and it would also act on the revocation endpoint, which is out of scope.

### D8 — Audit enum through the generator; no migration

`CLIENT_CREDENTIALS` is appended to `grantType.enumOptions` in `blueprint/o-auth/credential.aurora.yaml`, and the `grantType` / `refreshTokenId` descriptions stop calling client credentials hypothetical. The access-token `accountId` description is corrected in `blueprint/o-auth/access-token.aurora.yaml`. Both modules are regenerated with `catalyst generate back module --name=o-auth/<module> --force` (after `pnpm cli:build`) and their `.origin` files reconciled hunk by hunk; the BC-scope files (`o-auth.seed.ts`, navigation, icons) are reverted unless the diff belongs to this change. HR-CODEGEN-001.

Enums are `varchar` plus application validation in this project and `o_auth_credential.grant_type` is `varchar('grant_type')`, so the value needs no DDL; `pnpm db:check` must stay clean. The frontend has no credential module; its `aurora.types.ts` follows through `pnpm front:graphql:types`.

### D9 — Test strategy

Runner: `pnpm --filter aurora-back test src/@app/o-auth/` for the o-auth units, plus the scoped specs of the touched files outside it (`pnpm --filter aurora-back test src/@bridges/iam/account/adapters/iam-account-loader.adapter.spec.ts`, `... src/@aurora/modules/authentication/infrastructure/strategies/local-provider/anonymous-account-loader.adapter.spec.ts`, `... src/@api/o-auth/flows/controllers/o-auth-create-token.controller.spec.ts`). E2E: `pnpm --filter aurora-back test:e2e test/acceptance/o-auth/client-credentials.e2e-spec.ts` (launched from the main session: sub-agents are denied the shared database).

Test-first for every hand-written file; generated files (`@aurora-catalyst-generated`) are not unit-tested.

- **Service unit spec** (`o-auth-create-token-client-credentials.service.spec.ts`), with a mocked `OAuthFindApplicationService`, `ACCOUNT_LOADER`, `JWT_SIGNER` and write services: happy path (signer `sub`, access row `accountId`/`clientId`, credential row `CLIENT_CREDENTIALS` + `refreshTokenId: null`, no refresh signer call, response without `refresh_token`); `NONE` application → `unauthorized_client` with no lookup; no CC client → `unauthorized_client`; lookup `none` → `unauthorized_client`; `ambiguous` → 500 and nothing signed; `found` but inactive → `unauthorized_client`, nothing signed; `TokenIssuanceDisabledError` → 503, nothing written; other signer error → rethrown as is; lookup called with `{ refreshPermissions: true, refreshTenants: true }`.
- **Handler spec**: the `CLIENT_CREDENTIALS` branch dispatches to the new service with the client identification and request metadata only; the UNSUPPORTED example changes to another grant string.
- **Controller spec**: `client_credentials` maps to `CLIENT_CREDENTIALS`; `scope` is not forwarded; `WWW-Authenticate` set on `InvalidClientError` for `basic`, not for `none`, not for other errors.
- **Adapter spec** (IAM): the query filters (type, clientId, isActive, limit 2); 0 → `none` with no refresh query; 2 → `ambiguous` with no load; 1 → delegates to `loadById` with the same options.
- **Anonymous adapter spec**: answers `none`.
- **E2E** (`backend/test/acceptance/o-auth/client-credentials.e2e-spec.ts`, raw-SQL fixtures, `THROTTLE_OAUTH_TOKEN_LIMIT=1000` like its siblings): a `CLIENT_SECRET_BASIC` application with a bcrypt secret, a `CLIENT_CREDENTIALS` client, a SERVICE account with no user whose **role** holds the permission of a real `@Auth` endpoint (the issuance recomputes `dPermissions` from roles, so a raw `d_permissions` seed alone is overwritten to empty). It obtains a token over the real route and calls the protected endpoint (200) and one it lacks (403) — the evidence for acceptance criterion 2 — and covers wrong secret vs unknown client (same body, `WWW-Authenticate`), no CC client, `NONE` application, no SERVICE account, two SERVICE accounts (500), the credential and access-token rows, and the absent `refresh_token`.

Each new test must fail when the logic it covers is broken (e.g. the 403 assertion fails if the guard ignored permissions; the "no refresh" assertion fails if a refresh row is written).

### D10 — Business-rule citations

The new service's `main()` cites `@rule BR-IAM-ACCOUNT-007` (refresh at issuance) and `@rule BR-OAUTH-ACCESSTOKEN-006` (no token for an inactive account), and `@rule BR-OAUTH-APPLICATION-002` for the declared-method check. The SERVICE-account resolution rule has no identifier until `/business-rules:promote` assigns one; the service's JSDoc describes it and the promote follow-up adds the citation together with the catalog entry.

### D11 — Inactive client = nonexistent

`OAuthClient.isActive` is declared in `blueprint/o-auth/client.aurora.yaml` as "Inactive clients are rejected in OAuth flows", yet no token flow read it: a deactivated client kept issuing tokens. The security review confirmed it as a finding and the owner decided that **an inactive client is treated exactly as if it did not exist**, for every grant of the token endpoint, not only this one.

- `oAuthSelectApplicationClient` discards inactive clients BEFORE counting candidates: only inactive candidates → `UnauthorizedClientError` (as no client); one active plus one inactive for the same grant → the active one, never the ambiguous 500. This covers `client_credentials`, `authorization_code` (`/token` and `/authorize`, both go through it) and the grant→client resolution in general.
- `GET /o-auth/logout` resolves the `AUTHORIZATION_CODE` client through the same selector, so an application whose only such client is inactive gets `unauthorized_client` (400) instead of the redirect. Accepted: it is only reachable when a client is deactivated while a user still holds a session, the controller revokes the hub session and clears the cookie BEFORE the resolution so the session is still terminated, and it matches the 400 an unknown `client_id` already gets at logout.
- The refresh grant checks that the token's issuing client belongs to the authenticated application; an inactive issuing client counts as one that does not belong and reuses that branch's `UnauthorizedClientError`, before any rotation or revocation.
- The check is `isActive` truthy, not `!== false`: a row that does not say it is active is not active.

Measured on the dev database (2026-10-17): 409 `AUTHORIZATION_CODE` and 1 `CLIENT_CREDENTIALS` clients, all active; the seed, the bootstrap seeder and the HUB provisioner all create clients with `isActive: true`, so no existing flow regresses.

The rule has no identifier until `/business-rules:promote` assigns one (declared in the proposal under `o-auth/client`).

*Rejected:* a client-credentials-only check. The YAML contract names every OAuth flow, and leaving the other grants open would keep the finding alive.

## Risks / Trade-offs

- [Two active SERVICE accounts on one client make the grant unusable for that client] → fail-closed 500 with an error log naming the client and the count; the operator deactivates one. Accepted instead of a constraint (YAGNI).
- [A `NONE` application now learns `unauthorized_client` instead of a token for this grant] → the response reveals only that the application exists and is public, which the `NONE` identification already reveals for the other grants.
- [`WWW-Authenticate` is added to `invalid_client` for the two existing grants too] → it is an RFC MUST and an additive header; existing clients ignore it. The controller spec covers both grants.
- [The service account's permissions are recomputed from roles on every issuance] → a SERVICE account seeded only with a raw `d_permissions` and no roles ends with no permissions; this is the existing BR-IAM-ACCOUNT-007 behavior, called out in `blueprint/o-auth/CONTEXT.md` and in the e2e fixture.
- [Sequential, non-transactional writes] → same posture as the sibling grants; the retention job collects orphans, and nothing is written before signing succeeds.

## Migration Plan

No data migration. Deploy is a normal backend release. To enable the integrator: create (or reuse) an `OAuthApplication` declaring `CLIENT_SECRET_BASIC`, link an `OAuthClient` with grant `CLIENT_CREDENTIALS`, and create one active `IamAccount` of type `SERVICE` on that client with roles carrying the needed permissions. Rollback: revert the release. Rows written with `CLIENT_CREDENTIALS` stay in the `varchar` column, but the reverted GraphQL enum no longer lists the value — the reason `PASSWORD` was kept in the enum after its grant was removed — so a rollback after use also purges those audit rows or waits for retention (`OAUTH_CREDENTIAL_RETENTION_DAYS`) before the credential list is read again.
