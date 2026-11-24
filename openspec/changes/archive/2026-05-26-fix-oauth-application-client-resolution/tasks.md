## 1. Domain error

- [x] 1.1 Add `UnauthorizedClientError` to `backend/src/@app/o-auth/flows/domain/errors/` (mirror `InvalidClientError`: HTTP 400, body `{ error: 'unauthorized_client' }`, RFC 6749 §5.2). Export from `errors/index.ts`.

## 2. Shared resolution helper

- [x] 2.1 Create `backend/src/@app/o-auth/shared/functions/o-auth-resolve-application-client.function.ts`. Pure async function `oAuthResolveApplicationClient({ findApplication, findClient? }, { clientId, clientSecret, grantType })` returning the resolved `OAuthClient` (`{ id, ... }`) or throwing `InvalidClientError` / `UnauthorizedClientError`.
- [x] 2.2 Implementation:
  - Query `findApplication.main({ where: { code: clientId }, include: [{ association: 'clients' }] })` (LEFT JOIN, all clients eager-loaded). Wrap in try/catch → treat thrown/NotFound as "not found".
  - If no application → dummy `safeStringCompare` against a constant (timing equalization), then throw `InvalidClientError`.
  - `safeStringCompare(application.secret, clientSecret)` → false → `InvalidClientError`.
  - Filter `application.clients` by `grantType`. Zero → `UnauthorizedClientError`. Exactly one → use it. More than one → `Logger.error` (app code + grant) and throw `InternalServerErrorException` ("ambiguous client configuration"); NEVER select by heuristic (design Decision 5).
  - Return the resolved client.
- [x] 2.3 Move `safeStringCompare` to the shared functions folder (it currently lives privately in the password service; the helper + both services now need it). Export it; keep it timing-safe (`timingSafeEqual`).
- [x] 2.4 Export the helper from `@app/o-auth/shared/index.ts`.

## 3. Refactor password service

- [x] 3.1 In `o-auth-create-token-password.service.ts`: replace the `OAuthFindClientByIdService` constructor dep with `OAuthFindApplicationService` and `OAuthFindClientService` (or pass the application's eager-loaded clients straight through — prefer single-query per design Decision 2).
- [x] 3.2 Replace step-1 (`tryFindClient` + secret compare) with `const client = await oAuthResolveApplicationClient({ findApplication }, { clientId: payload.clientId, clientSecret: payload.clientSecret, grantType: 'PASSWORD' })`.
- [x] 3.3 Delete the now-unused private `tryFindClient` and local `safeStringCompare` (moved to shared in 2.3).
- [x] 3.4 Verify downstream: `createAccessToken.main({ clientId: client.id, ... })` still receives the resolved `OAuthClient.id`. No change to persistence.

## 4. Refactor refresh service

- [x] 4.1 Same dependency swap as 3.1 in `o-auth-create-token-refresh.service.ts`.
- [x] 4.2 Replace step-1 with `oAuthResolveApplicationClient(..., { grantType: 'REFRESH_TOKEN' })`.
- [x] 4.3 Delete the duplicated `tryFindClient` + `safeStringCompare` in the refresh service.
- [x] 4.4 Verify the refresh-token lookup + rotation logic downstream is untouched.

## 5. Module wiring

- [x] 5.1 Ensure `OAuthFindApplicationService` (and `OAuthFindClientService` if used) are resolvable in the `o-auth.module.ts` provider graph for the flow services. They are Catalyst-generated services exported from `@app/o-auth/application` / `@app/o-auth/client` — confirm the barrels export them and the module imports resolve.
- [x] 5.2 Remove `OAuthFindClientByIdService` from the flow services' imports if no longer referenced anywhere in `flows/`.

## 6. Tests — resolution helper

- [x] 6.1 Unit test `oAuthResolveApplicationClient`: application not found → `InvalidClientError` (+ dummy compare ran).
- [x] 6.2 Application found, secret mismatch → `InvalidClientError`.
- [x] 6.3 Application found, secret OK, zero clients for grant → `UnauthorizedClientError`.
- [x] 6.4 Multiple clients for grant → throws `InternalServerErrorException` + `Logger.error`; no client returned, no heuristic selection.
- [x] 6.5 `findApplication` repository throws → treated as not-found → `InvalidClientError`.

## 7. Tests — services

- [x] 7.1 Update `o-auth-create-token-password.service.spec.ts`: mocks return `OAuthApplication` (with `clients`) from `findApplication`. Existing scenarios re-expressed: invalid-client-secret → application-secret-mismatch; client-not-found → application-not-found. Add: app-without-PASSWORD-client → `UnauthorizedClientError` and `ICredentialVerifier.verify` NOT called.
- [x] 7.2 Update `o-auth-create-token-refresh.service.spec.ts` analogously with `REFRESH_TOKEN`.
- [x] 7.3 Verify happy paths still assert `clientId: <resolved OAuthClient.id>` on `createAccessToken` / `createCredential` calls.
- [x] 7.4 Run `pnpm jest` — all suites green (target: 101 existing + new resolution/service tests).

## 8. OpenSpec + cross-change reconciliation

- [x] 8.1 `openspec validate fix-oauth-application-client-resolution --strict` passes.
- [x] 8.2 Update `add-local-provider-graphql-login/tasks.md` smoke note (12.5) + `backend/README.md` "Local Provider Setup" §3 to describe seeding `OAuthApplication` (`code` + `secret`) + an `OAuthApplicationClient` pivot row, NOT a bare `OAuthClient`. (Do this here so the smoke instructions are correct the moment this change lands.)
- [x] 8.3 Add a code comment on `OAuthClient.secret` (and a note in this change's design.md, already present) flagging it vestigial for Phase-3 removal.

## 9. Manual smoke (operator)

- [ ] 9.1 Seed `OAuthApplication { code: 'aurora', secret: '<plaintext>', isMaster: true }`.
- [ ] 9.2 Seed `OAuthClient { id: <uuid>, grantType: 'PASSWORD', ... }` and an `OAuthApplicationClient { applicationId, clientId }` pivot row. (For refresh, either the same client if it carries both grants in your config, or a second `OAuthClient` with `grantType: 'REFRESH_TOKEN'` + its own pivot row.)
- [ ] 9.3 Set `environment.oAuth.applicationCode = 'aurora'`, `applicationSecret = '<plaintext>'`. Rebuild frontend.
- [ ] 9.4 Log in from the browser; verify token issuance + redirect to `/`. Verify refresh path. Verify wrong-secret → `invalid_client`, app-without-grant → `unauthorized_client`.
