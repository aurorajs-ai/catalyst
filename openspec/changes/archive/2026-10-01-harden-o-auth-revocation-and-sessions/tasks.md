Test runner (backend): `pnpm --filter aurora-back test <path>` scoped to the file under test.
Frontend: `npx ng test --include='src/<path>/**/*.spec.ts' --watch=false` from `frontend/`.
E2E: `pnpm back:test:e2e` — run by the owner against the shared DB.

## 1. Schema (YAML → generate → migrate)

- [x] 1.1 Edit `blueprint/o-auth/access-token.aurora.yaml`: remove `token`, `name`, `deletedAt`; update `description`s; verify with `catalyst-schema` review (no `token` property, `rowId` kept)
- [x] 1.2 Edit `blueprint/o-auth/refresh-token.aurora.yaml`: remove `token`, `deletedAt`; add `tokenHash` (`char`, `length: 64`, `index: unique`, not null) and `familyId` (`id`, `index: index`, not null) with WHY descriptions; verify generated index names ≤ 63 chars
- [x] 1.3 Edit `blueprint/o-auth/credential.aurora.yaml`: remove `deletedAt`
- [x] 1.4 Create `blueprint/o-auth/session.aurora.yaml` (`OAuthSession`: `id`, `accountId` indexed, `isRevoked` default false, `expiresAt`, `createdAt`, `updatedAt`; every operation in `excludedOperations`; module description); verify the YAML validates against the schema
- [x] 1.5 Edit `blueprint/iam/user.aurora.yaml`: add `failedLoginAttempts` (`int`, `defaultValue: 0`, not null, `readOnly: true`) and `lockedUntil` (`dateTime`, nullable, `readOnly: true`) with WHY descriptions
- [x] 1.6 `pnpm cli:build`, then `catalyst generate back module --name=<bc>/<module> --force` for `o-auth/access-token`, `o-auth/refresh-token`, `o-auth/credential`, `o-auth/session`, `iam/user`; front `--force` for `o-auth/access-token`, `o-auth/refresh-token`, `iam/user`; verify `catalyst origin list` is empty after 1.7
- [x] 1.7 Reconcile every `.origin` file one by one (`catalyst origin diff <path>`, relevance first, never a directory accept); revert unrelated hunks in `o-auth.seed.ts`, `*.navigation.ts`, `*-icons.providers.ts` (no `session` permissions or nav entry); verify `git status` shows only change-related files and the backend compiles (`pnpm --filter aurora-back build`)
- [x] 1.8 Verify `OAuthSession` is registered in `backend/src/@config/drizzle/aurora-field-schemas.ts` and update the count in `aurora-field-schemas.spec.ts`; run that spec green
- [x] 1.9 `pnpm db:generate --name harden-o-auth-revocation-and-sessions`; if the NOT NULL `token_hash`/`family_id` columns cannot be added over existing rows, prepend `DELETE FROM o_auth_refresh_token` via a chained `--custom` migration; verify zero rename hints and `pnpm db:check` exit 0
- [x] 1.10 Remove the `OAuthAccessToken`/`OAuthRefreshToken` `token` exemptions from `scripts/contracts/masked-property-guard.test.ts` allowlist; verify that contract test passes

## 2. Shared issuer, header and claim set (signer)

- [x] 2.1 RED: `jwt-signer.adapter.spec.ts` — access token has exactly `sub, jti, client_id, aud, iss, iat, exp` (+ `act.sub` for impersonation), header `typ: at+jwt` and `kid` equal to the JWKS kid; hub_session has `sub, jti, iss, iat, exp`, header `typ: hub-session+jwt`, no `type` claim; verify the spec fails
- [x] 2.2 GREEN: export one issuer constant and one `kid` function from `@aurora/modules/authentication/domain`; reuse the `kid` function in `o-auth-get-jwks.handler.ts`; change `IJwtSigner.signAccess({ sub, jti, clientId, act? })` and `IHubSessionManager` (`signHubSession(sessionId, accountId)`, `verifyHubSession → { sessionId, accountId }`, `verifyAccessToken → { jti, accountId, actorId }`, both checking header `typ`); verify 2.1 and `o-auth-get-jwks.handler.spec.ts` pass

## 3. Guard: per-request row check, RFC 6750 (AC #1, #3)

- [x] 3.1 Add port `access-token-state-reader.port.ts` + `.token.ts` in `@aurora/modules/authentication/domain/ports/` and re-export from its barrel; verify `tsc` passes
- [x] 3.2 RED: `local-provider.adapter.spec.ts` — rejects wrong `typ`, missing `sub`/`jti`, missing row, revoked row, expired row, row of another account, inactive account (cached or loaded); loads the row on every call even when the account is cached; `impersonatedBy` from `act.sub`, per-request `audience` from `aud`, neither written to the cache; verify it fails
- [x] 3.3 GREEN: implement in `local-provider.adapter.ts` (shared issuer; header read after passport verification); add `audience` to `AuthenticatedAccount`; verify 3.2 passes
- [x] 3.4 RED: `authentication-jwt.guard.spec.ts` — rejection is `{ statusCode: 401, error: 'invalid_token', error_description }` and sets `WWW-Authenticate: Bearer error="invalid_token"` on HTTP context (dual-context test); verify it fails
- [x] 3.5 GREEN: implement in `authentication-jwt.guard.ts`; verify 3.4 passes
- [x] 3.6 RED: `o-auth-access-token-state-reader.adapter.spec.ts` — maps the row to `{ accountId, isRevoked, expiresAt }`, `null` when absent, no caching; verify it fails
- [x] 3.7 GREEN: adapter at `@bridges/o-auth/access-token/adapters/` (+ `adapters/index.ts`), zero-leak registration in `o-auth.module.ts`, bridge `@bridges/providers/access-token-state-reader.bridge.ts`, provide/export in `bridges.module.ts`; verify 3.6 passes and the app boots (`app.e2e-spec.ts` DI probe)
- [x] 3.8 RED → GREEN: `aurora-hub-consumer.adapter.spec.ts` — shared issuer, `audience: OAUTH_APPLICATION_CODE`, rejects `typ` ≠ `at+jwt`, reads `sub`; implement; verify the spec passes
- [x] 3.9 RED: `aurora-hub-consumer.adapter.spec.ts` — the account cache key is derived from the token's `jti` (two tokens of the same account use two entries; same token within 5 min hits the cache without a hub call); a token whose entry has expired re-queries the hub and is rejected when the hub refuses it (revocation bound ≤ 5 min, design D12); verify it fails
- [x] 3.10 GREEN: add the `jti`-based key builder next to `buildJwtAccountCacheKey` and use it in `AuroraHubConsumerAdapter` only (the hub keeps the account-keyed cache and its invalidator); verify 3.9 passes and `authentication-cache-invalidator.adapter.spec.ts` stays green

## 4. Grants: hash, family, atomic rotation, inactive account (AC #1, #2, #6)

- [x] 4.1 RED: repository specs for `OAuthDrizzleRefreshTokenRepository.revokeIfActive` (true once, false on second call) and `revokeFamily` (returns paired access ids), `OAuthDrizzleAccessTokenRepository.revokeByIds`; verify they fail
- [x] 4.2 GREEN: implement the three methods modelled on `consumeCode`; verify 4.1 passes
- [x] 4.3 RED: `o-auth-create-token-refresh.service.spec.ts` — lookup by sha256 digest (no masked exemption); revoked row ⇒ family + paired access rows revoked and `invalid_grant`; `revokeIfActive` false ⇒ `invalid_grant`, no family revocation, nothing issued; inactive account ⇒ `invalid_grant`, no rotation; new refresh row inherits `familyId`, stores only `tokenHash`; access row id equals signed `jti`, JWT `client_id`/`aud` = Basic code, row `clientId` = issuing `OAuthClient.id`; verify it fails
- [x] 4.4 GREEN: implement in `o-auth-create-token-refresh.service.ts`; verify 4.3 passes
- [x] 4.5 RED: `o-auth-create-token-password.service.spec.ts` — new family, digest stored, no access value stored, `jti`/`client_id` signed; verify it fails
- [x] 4.6 GREEN: implement in the password service; verify 4.5 passes
- [x] 4.7 RED: `o-auth-create-token-authorization-code.service.spec.ts` — inactive bound account ⇒ `invalid_grant`, no tokens, no credential row; new family, digest, `jti`/`client_id`; verify it fails
- [x] 4.8 GREEN: implement in the authorization_code service; verify 4.7 passes
- [x] 4.9 RED → GREEN: `o-auth-revoke-token.service.spec.ts` — lookup by digest, no exemption, idempotent; implement; verify the spec passes
- [x] 4.10 RED → GREEN: every OAuth flow error carries `error_description`; `invalid_grant` has one description for all causes; implement in `@app/o-auth/flows/domain/errors/`; verify the error specs pass

## 5. Impersonation (AC #7 groundwork, REST shape)

- [x] 5.1 RED: `o-auth-create-impersonate-token.service.spec.ts` — signs `{ sub, jti, clientId: caller audience, act: { sub } }`, persists the access row with that id and no token value; verify it fails
- [x] 5.2 GREEN: implement; verify 5.1 passes
- [x] 5.3 RED → GREEN: `o-auth-create-impersonate-token.controller` spec — REST body is exactly `{ access_token, token_type, expires_in }`; resolver keeps camelCase; implement the mapping; verify the specs pass

## 6. Hub session row, Origin check, logout (AC #7, #9, #10)

- [x] 6.1 RED: `o-auth-is-allowed-origin.function.spec.ts` — allowlist match, unset allowlist ⇒ own origin only, absent origin ⇒ false; verify it fails
- [x] 6.2 GREEN: implement `oAuthIsAllowedOrigin` in `@app/o-auth/shared/` and export from its barrel; verify 6.1 passes
- [x] 6.3 RED: `o-auth-session.controller.spec.ts` — foreign/missing Origin ⇒ 403, no cookie, no row; token with `act` ⇒ 401 `invalid_token`; revoked/missing access row ⇒ 401; valid ⇒ row inserted and cookie `jti` = row id; verify it fails
- [x] 6.4 GREEN: implement in `o-auth-session.controller.ts` and `o-auth-hub-session.service.ts`; verify 6.3 passes
- [x] 6.5 RED: `o-auth-authorize.controller.spec.ts` — signature-valid cookie whose row is revoked/missing/expired ⇒ unauthenticated redirect, no code; access JWT as cookie ⇒ unauthenticated; verify it fails
- [x] 6.6 GREEN: implement the row load in the cookie read path; verify 6.5 passes
- [x] 6.7 RED → GREEN: `o-auth-logout.controller.spec.ts` — revokes the row named by `jti`, clears the cookie, idempotent without cookie/row; implement; verify the spec passes
- [x] 6.8 RED → GREEN: `token-retention.service.spec.ts` — fourth DELETE on `o_auth_session` by `expires_at` with `OAUTH_SESSION_RETENTION_DAYS` (default 7) inside the same transaction; returns `{ access, refresh, session, credential }`; implement; verify the spec passes
- [x] 6.9 RED: `production-planning-production-dashboard.gateway.spec.ts` — with the real liveness service over mocked state reader/account loader/cache: revoked row ⇒ handshake refused; missing or expired row ⇒ refused; inactive account ⇒ refused; live row ⇒ accepted with `accountId` on the socket; verify it fails
- [x] 6.10 GREEN: extract the row and account checks of `LocalProviderAdapter.validate` into one injectable (`AccessTokenLivenessService`) of the authentication module, exported from the module and the strategies barrel; `LocalProviderAdapter` and the gateway handshake both call it (no copy); verify 6.9 and `local-provider.adapter.spec.ts` pass

## 7. Account-wide revocation IAM → o-auth (AC #1, #4)

- [x] 7.1 Add port `@bridges/iam/account-session/ports/iam-account-session-revoker.port.ts` + `.token.ts` + `ports/index.ts` + module `index.ts`; verify `tsc` and `pnpm back:lint` (boundaries) pass
- [x] 7.2 RED: `o-auth-revoke-account-sessions.service.spec.ts` — revokes access rows by account, their refresh rows, and session rows, in one transaction; idempotent; verify it fails
- [x] 7.3 GREEN: implement the service in `@app/o-auth/flows/application/revoke-token/services/`, adapter `@bridges/o-auth/session/adapters/o-auth-account-session-revoker.adapter.ts` (+ `adapters/index.ts`), zero-leak registration, bridge `@bridges/providers/iam-account-session-revoker.bridge.ts`, `bridges.module.ts`; verify 7.2 passes and the DI probe boots
- [x] 7.4 RED: `iam-update-account-by-id.handler.spec.ts` — revoker called with the id when `isActive` true→false or `payload.user.password` non-empty; not called otherwise; verify it fails
- [x] 7.5 GREEN: implement; verify 7.4 passes
- [x] 7.6 RED → GREEN: `iam-update-accounts.handler.spec.ts` — `isActive: false` revokes every matched id; implement; verify the spec passes
- [x] 7.7 RED → GREEN: `iam-update-user-by-id.handler.spec.ts` and `iam-update-users.handler.spec.ts` — non-empty `password` revokes the users' `accountId`s; implement; verify the specs pass

## 8. Login timing and lockout (AC #5, #8)

- [x] 8.1 RED: `iam-find-user-by-username-password.service.spec.ts` — exactly one `bcrypt.compare` (async, spied) on unknown/inactive/locked/wrong/right paths, dummy hash on the first three; `compareSync` never called; failure on unlocked user calls `recordFailure`; success resets non-zero counters; locked + correct password ⇒ `null`, counter untouched; verify it fails
- [x] 8.2 GREEN: implement the service, `DUMMY_HASH` constant, env-read parameters (`OAUTH_LOGIN_MAX_ATTEMPTS`, `OAUTH_LOGIN_LOCK_SECONDS`); verify 8.1 passes
- [x] 8.3 RED → GREEN: `IamDrizzleUserRepository.reserveLoginAttempt` / `resetFailedLogins` — one conditional statement reserves the attempt before the comparison (no row = locked), locks at N and resets the counter; implement; verify the repository spec passes
- [x] 8.4 Add the new env vars (and `OAUTH_SESSION_RETENTION_DAYS`) to the backend env example and `backend/README.md` env table; verify `grep` finds each documented once

## 9. Frontend (standard claims, invalid_token)

- [x] 9.1 RED: `authentication.spec.ts` / `token-store.service.spec.ts` — `getAccountId` reads `sub`, `getActorAccountId` reads `act.sub`, no `aci` fallback; verify it fails
- [x] 9.2 GREEN: implement in `frontend/src/@aurora/modules/authentication/shared/authentication.ts`; verify 9.1 passes
- [x] 9.3 RED → GREEN: `apollo.factory` spec — `{ statusCode: 401, error: 'invalid_token' }` triggers access-token recovery, independent of `message`; implement at `apollo.factory.ts:138`; verify the spec passes
- [x] 9.4 Reconcile regenerated `o-auth/access-token`, `o-auth/refresh-token`, `iam/user` admin modules (no `token`/`name`/`deletedAt`; lockout fields not editable); verify `pnpm --filter aurora-front build` passes

## 10. Scaffold packager and CLI mirror

- [x] 10.1 Add `null-access-token-state-reader.adapter.ts` under `@aurora/modules/authentication/infrastructure/strategies/local-provider/` with its spec (returns `null`); verify the spec passes
- [x] 10.2 Patch `scripts/packager/backend/application.mjs`: strip `accessTokenStateReaderBridge`, `iamAccountSessionRevokerBridge` and their exported tokens from the scaffold `bridges.module.ts`; bind `ACCESS_TOKEN_STATE_READER` to the null reader in the scaffold `authentication.module.ts`; verify a packager dry run shows no scaffold `tsc` error caused by this change's pieces (baseline leftovers are owned by `verify-scaffolded-app-builds`)
- [x] 10.3 Regenerate the mirror `packages/cli/src/templates/{backend,frontend}/**` with the packager; verify `cli-template-drift-check` passes locally (no diff after a second run)

## 11. E2E (acceptance)

- [x] 11.1 Create `backend/test/acceptance/authentication/authentication-access-token.fixture.ts` (test support, not TDD'd, design D13): inserts the `o_auth_access_token` row (id = `jti`, account, issuing client, `expiresAt`) and signs `{ sub, jti, clientId }` through the real `JWT_SIGNER`; verify it compiles under `vitest.config.e2e.ts`
- [x] 11.2 Migrate the 13 specs that call `signAccess({ aci })` (`grep -rl signAccess backend/test`) to the fixture; verify `grep -rn "aci" backend/test` finds no token claim and each migrated spec compiles
- [x] 11.3 Add ONE line to the E2E section of `backend/.claude/skills/catalyst-backend-testing/SKILL.md` pointing e2e specs that need a bearer to `authentication-access-token.fixture.ts`; verify the line resolves to the file
- [x] 11.4 Run the `catalyst-update-skill-registry` skill; verify `.claude/skills/REGISTRY.md` is regenerated with no drift
- [x] 11.5 Add `backend/test/acceptance/o-auth/revocation-and-sessions.e2e-spec.ts` (bearers minted with the fixture of 11.1); satellite cache bound covered by unit tasks 3.9–3.10: logout ⇒ next request 401 (AC #3); concurrent refresh ⇒ one pair, reuse ⇒ family dead (AC #2); deactivation and password change ⇒ token 401 and session unauthenticated (AC #1, #4); inactive refresh/code ⇒ `invalid_grant` (AC #1); impersonation token on `/o-auth/session` ⇒ 401 (AC #7); foreign/missing Origin ⇒ 403 (AC #9); logout ⇒ copied cookie dead (AC #10); N failures ⇒ locked, same body (AC #8); DB holds digest only (AC #6); verify the owner's `pnpm back:test:e2e` run is green

## 12. Documentation and rules

- [x] 12.1 Update `blueprint/o-auth/CONTEXT.md` (session module, token storage, revocation model, claim set) and `blueprint/hub/CONTEXT.md` (satellite `aud`, issuer); verify no statement contradicts the specs (present state only)
- [x] 12.2 Update `backend/README.md` (auth section: claims, env vars, Origin rule); verify links resolve
- [ ] 12.3 (Optional) Add `@rule` JSDoc citations once the new rule ids exist (after promote)

## 12b. Review fixes

- [x] 12b.1 Frontend: refresh serialized across tabs with a Web Lock and a re-read of stored credentials (adopt a newer stored pair, else refresh once and persist)
- [x] 12b.2 Revoke flow accepts access tokens (hint or `at+jwt` verification); frontend revokes the impersonation token on stop/sign-out/unwind
- [x] 12b.3 Origin 403 carries `error: access_denied` and `error_description`
- [x] 12b.4 e2e AC #2: the winner's new access and refresh tokens are proven usable after the race
- [x] 12b.5 Retention purge keeps an access row that a live refresh token references (refresh DELETE first, access DELETE guarded by NOT EXISTS), so an idle user's refresh grant does not fail with `invalid_grant`

## 13. Verification gates

- [x] 13.1 Run every scoped backend and frontend spec touched above, `pnpm --filter aurora-back build`, `pnpm back:lint`, Prettier on the diff; verify all green
- [x] 13.2 SPEC CONFORMITY — fresh-context, read-only verifier walks every requirement and scenario of the delta specs and classifies implemented / partial / missing with file:line and covering test; partial/missing go back to implementation before 13.3
- [x] 13.3 `/security-review` over the change diff in fresh context (auth surface, guards, public endpoint, crypto/session handling); fix confirmed findings
- [x] 13.4 `judgment-day` (two blind judges, orchestrator-verified findings, fix, one scoped re-judge) plus `/code-review high` because the diff touches `packages/`; verify the final verdict is clean
- [x] 13.5 Tick every T-227 acceptance criterion (#1..#10) with evidence before opening the PR

## 14. After archive

- [x] 14.1 After `/opsx:archive`, run `/business-rules:promote` to derogate BR-OAUTH-ACCESSTOKEN-002, BR-OAUTH-HUBSESSION-001, BR-OAUTH-CREDENTIAL-002 and scaffold the new rules declared in the proposal; fill their bodies in Spanish; verify `pnpm br:generate && pnpm br:validate`
