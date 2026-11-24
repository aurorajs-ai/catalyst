## Context

See proposal.md (Why) for the defects and their evidence. Constraints that shape the approach:

- The bearer guard lives in `@aurora/modules/authentication` (framework layer). It already reaches
  IAM through `@aurora` ports (`ACCOUNT_LOADER`, `CREDENTIAL_VERIFIER`) bound in the `@Global()`
  `BridgesModule`; `authentication.module.ts` must stay a leaf (HR-MODGRAPH-001) and `@aurora` must
  never import `@app` (HR-PORTS-001).
- The account cache (`jwt-account:<id>`, 5 min) is per-process memory: it cannot be invalidated
  across instances, so it must never carry revocation state.
- `o_auth_access_token` / `o_auth_refresh_token` / `o_auth_credential` / `iam_user` are generated
  from `blueprint/**/*.aurora.yaml`; schema change = YAML → `catalyst generate --force` → `.origin`
  reconciliation → `pnpm db:generate` (catalyst-schema-migrations: the CLI never writes migrations).
- Precedent for atomic single use: `OAuthDrizzleAuthorizationCodeRepository.consumeCode`
  (`UPDATE … WHERE id = $1 AND is_used = false RETURNING id`), a hand-written method on the
  generated repository.
- The published scaffold (`scripts/packager/backend/application.mjs`) excludes `@app`, `@api` and the
  IAM/o-auth bridges, and patches `bridges.module.ts` and `authentication.module.ts`; every new token
  must be handled there too.
- `packages/cli/src/templates/{backend,frontend}/**` is a packager-generated mirror of this code (no
  `.eta` emits auth code): regenerate, no generation-contract change.
- Nothing is in production: no compatibility for `aci` tokens, stateless cookies or dropped columns.

## Goals / Non-Goals

**Goals:**

- Close AC #1..#10 of T-227 with a test that fails without each fix.
- Make the token and cookie formats standard (RFC 7519/9068/8693/6749/6750) while the format is
  being broken anyway.
- Keep every cross-BC edge inside `@bridges` and every framework edge behind an `@aurora` port.

**Non-Goals:**

- `scope` claim / scope enforcement; the BFF camelCase contract and localStorage format (owner,
  2026-10-01).
- Password reset/forgot and `iam/account/update-me` (stubs today; T-230 builds reset — it will call
  the same revocation port).
- Token introspection (RFC 7662) for satellites.
- Distributed rate limiting; the IP throttle stays in-memory.

## Decisions

### D1 — Revocation model A: stateful row per access token, read on every request

The access JWT carries `jti = o_auth_access_token.id`; `LocalProviderAdapter.validate` loads that row
by primary key on every request and rejects when it is missing, revoked, expired, or bound to another
account than `sub`, and rejects an inactive account. No cache for the row; the account cache stays
for account data only (its contents never decide revocation).

Rejected (owner saw them):
- **Model B — account epoch** (`iam_account.token_epoch`, JWT carries the epoch): one read per
  request as well, but revokes all sessions of an account at once — cannot end ONE session (logout
  of one device) without also rotating the epoch for every other device.
- **Model C — denylist of `jti`** (cache or table of revoked ids): the in-process cache cannot be
  shared across instances; a table read costs the same PK lookup as model A while adding a second
  source of truth for state the row already holds.

The guard reaches the row through a new `@aurora` port (HR-PORTS-001), same shape as
`ACCOUNT_LOADER`:

| Piece | Path / name |
| --- | --- |
| Port | `@aurora/modules/authentication/domain/ports/access-token-state-reader.port.ts` — `IAccessTokenStateReader.findById(id): Promise<AccessTokenState \| null>`, `AccessTokenState = { accountId: string \| null; isRevoked: boolean; expiresAt: string \| null }` |
| Token | `access-token-state-reader.token.ts` — `ACCESS_TOKEN_STATE_READER`, re-exported by `domain/ports/index.ts` |
| Adapter | `@bridges/o-auth/access-token/adapters/o-auth-access-token-state-reader.adapter.ts` — `OAuthAccessTokenStateReaderAdapter`, reads `OAuthDrizzleAccessTokenRepository.findById`; adapter-only module → only `adapters/index.ts` (HR-BARRELS-002) |
| Registration | zero-leak: provider + export in `@api/o-auth/o-auth.module.ts` |
| Bridge | `@bridges/providers/access-token-state-reader.bridge.ts` — `{ provide: ACCESS_TOKEN_STATE_READER, useExisting: OAuthAccessTokenStateReaderAdapter }`, provided and exported by `BridgesModule` |
| Scaffold default | `@aurora/modules/authentication/infrastructure/strategies/local-provider/null-access-token-state-reader.adapter.ts` returns `null` (fail closed); bound only by the packager, like `AnonymousAccountLoaderAdapter` |

### D2 — Claim set and headers (RFC 7519 / 9068 / 8693)

Access JWT:

| Claim / header | Before | After |
| --- | --- | --- |
| subject | `aci` | `sub` |
| actor | `act: { aci }` | `act: { sub }` |
| `jti` | — | `o_auth_access_token.id` (generated before signing) |
| `client_id` | — | requesting `OAuthApplication.code` |
| `aud` | — | `= client_id` |
| `iss` | `'Aurora Catalyst'` (signer) vs `'Aurora OAuth'` (hub consumer) | one constant `'Aurora Catalyst'` exported from `@aurora/modules/authentication/domain` |
| `iat`, `exp` | yes | unchanged |
| header `typ` | `JWT` | `at+jwt` |
| header `kid` | — | same value the JWKS handler publishes (sha256(PEM)[0..16]); computed once in a shared function used by signer and JWKS handler |

hub_session JWT:

| Claim / header | Before | After |
| --- | --- | --- |
| `sub` | account id | unchanged |
| `type` (payload) | `'hub_session'` | removed |
| header `typ` | `JWT` | `hub-session+jwt` |
| `jti` | — | `o_auth_session.id` |
| `iss`/`iat`/`exp` | yes | unchanged |

Both tokens share the RS256 key, so the header `typ` is the discriminator: verification of an access
token requires `typ === 'at+jwt'`, of a hub session `typ === 'hub-session+jwt'`. passport-jwt hands
only the payload to `validate`; the adapter reads the header by decoding the raw bearer
(`jsonwebtoken.decode(token, { complete: true })` after passport verified the signature) — one
decode, no second verification.

`client_id`/`aud` source per flow: password, refresh and authorization_code grants use the
Basic-authenticated application code. Impersonation has no client authentication: it inherits the
`aud` of the operator's own bearer token. `LocalProviderAdapter.validate` therefore adds a
per-request (never cached) `audience: string | null` to `AuthenticatedAccount`, applied exactly like
`impersonatedBy` (cache purity, D3 of add-account-impersonation).

`aud` checks: the hub does not check `aud` (every first-party token is accepted by the hub API). A
satellite (`AuroraHubConsumerAdapter`) passes `audience: OAUTH_APPLICATION_CODE` to passport-jwt.
Rejected (owner saw it): **`aud` fixed to the issuer** — every satellite would accept every other
satellite's tokens.

Port signatures change accordingly: `IJwtSigner.signAccess({ sub, jti, clientId, act?: { sub } })`;
`IHubSessionManager.signHubSession(sessionId, accountId)`,
`verifyHubSession(token): { sessionId, accountId } | null`,
`verifyAccessToken(token): { jti, accountId, actorId: string | null } | null`.

### D3 — Refresh token at rest: SHA-256 digest + family

`o_auth_refresh_token.token` is replaced by `token_hash char(64)` (YAML `type: char`, `length: 64`,
`index: unique`) and `family_id uuid` (YAML `type: id`, `index: index`). The digest is
`sha256(value)` lowercase hex. A digest of a 384-bit random value needs no salt or slow hash
(nothing to brute-force) and supports an exact indexed lookup. Not declared `secret`: the digest is
not a credential, so the masked-property exemptions at the refresh and revoke call sites
(`unsafeAllowMaskedPropertyQuery`) disappear and the exemption allowlist in
`scripts/contracts/masked-property-guard.test.ts` shrinks.

`o_auth_access_token.token` is dropped (the value is never looked up; revocation is by `jti`).

### D4 — Atomic rotation and reuse detection

New hand-written methods on the generated repositories, modelled on `consumeCode`:

- `OAuthDrizzleRefreshTokenRepository.revokeIfActive(id): Promise<boolean>` —
  `UPDATE o_auth_refresh_token SET is_revoked = true WHERE id = $1 AND is_revoked = false RETURNING id`.
- `OAuthDrizzleRefreshTokenRepository.revokeFamily(familyId): Promise<string[]>` — revokes every row
  of the family, returns their `access_token_id`s; `OAuthDrizzleAccessTokenRepository.revokeByIds`.

Refresh flow: find by digest → missing/expired → `invalid_grant`; already revoked → `revokeFamily` +
revoke paired access rows → `invalid_grant`; load account → missing/inactive → `invalid_grant`;
`revokeIfActive` → `false` → `invalid_grant` (race loser; no family revocation, it is
indistinguishable from the winner's legitimate client); revoke old access row; sign; insert rows with
the old `familyId`. Password and authorization_code grants start a family with a fresh UUID.
Revoking the family on the race loser was considered and rejected: two tabs of the same browser
refreshing at once would log the user out.

Multi-tab: the reuse branch above DOES revoke the family, so the client must never present a
rotated token. Refresh runs under a Web Lock and re-reads `localStorage` inside it: a stored
refresh token newer than the one in memory means a sibling tab rotated, so it is adopted without a
request. No backend grace window.

### D5 — Account-wide revocation port (IAM → o-auth)

| Piece | Path / name |
| --- | --- |
| Port (consumer territory — IAM's vocabulary: "the account's sessions") | `@bridges/iam/account-session/ports/iam-account-session-revoker.port.ts` — `IIamAccountSessionRevoker.revokeAllForAccounts(accountIds: string[]): Promise<void>` |
| Token | `@bridges/iam/account-session/ports/iam-account-session-revoker.token.ts` — `IAM_ACCOUNT_SESSION_REVOKER`; barrels `ports/index.ts` + module `index.ts` |
| Adapter | `@bridges/o-auth/session/adapters/o-auth-account-session-revoker.adapter.ts` — `OAuthAccountSessionRevokerAdapter`, calls `OAuthRevokeAccountSessionsService` (new, `@app/o-auth/flows/application/revoke-token/services/`) which in one transaction sets `is_revoked = true` on `o_auth_access_token WHERE account_id = ANY($1)`, `o_auth_refresh_token WHERE access_token_id IN (…those)`, `o_auth_session WHERE account_id = ANY($1)` |
| Registration | zero-leak in `o-auth.module.ts`; bridge `@bridges/providers/iam-account-session-revoker.bridge.ts` in `BridgesModule` |

Triggers (IAM handlers inject the port; HR-BRIDGES-002):
- `IamUpdateAccountByIdHandler` — after the write, when `isActive` goes `true → false`, or
  `payload.user.password` is non-empty.
- `IamUpdateAccountsHandler` (bulk) — when the payload sets `isActive: false`, revoke every matched
  id (resolved with the same `where` before the write).
- `IamUpdateUserByIdHandler` / `IamUpdateUsersHandler` — when the payload carries a non-empty
  `password`, revoke the users' `accountId`s.

The revocation runs after the IAM write in the same request, not via `iam.account.updated`: the event
subscriber is fire-and-forget, so a failure would leave tokens alive silently. Not transactional
across BCs (ports are per-call, catalyst-cross-bounded-context-ports): if revocation throws, the
request fails with the password already changed and the caller retries — visible, not silent.

### D6 — Login timing and lockout (IAM)

`IamFindUserByUsernamePasswordService` becomes the single verification point:

```
find user by username (with account)
locked  = user && user.lockedUntil > now
hash    = (user && user.account.isActive && !locked) ? user.password : DUMMY_HASH
ok      = await bcrypt.compare(password, hash)          // always exactly once
if (!user || !user.account.isActive) return null
if (locked) return null                                 // counter untouched
if (!ok)  { recordFailure(user.id); return null }       // atomic increment, lock at N
resetFailures(user.id) if counters non-zero; return user
```

`DUMMY_HASH` is a constant bcrypt hash of a random string, generated once with the same cost as
`PasswordTypeHandler`. `recordFailure` is one statement:
`UPDATE iam_user SET failed_login_attempts = CASE WHEN failed_login_attempts + 1 >= $max THEN 0 ELSE failed_login_attempts + 1 END, locked_until = CASE WHEN failed_login_attempts + 1 >= $max THEN now() + $lock ELSE locked_until END WHERE id = $1` —
a hand-written repository method (no lost update under concurrency). Columns in
`blueprint/iam/user.aurora.yaml`: `failedLoginAttempts` (`int`, `defaultValue: 0`, `nullable: false`,
`readOnly: true`), `lockedUntil` (`dateTime`, `nullable: true`, `readOnly: true`).

Parameters from env (`OAUTH_LOGIN_MAX_ATTEMPTS`=5, `OAUTH_LOGIN_LOCK_SECONDS`=900), read with
`ConfigService`. Rejected (owner saw it): **key-value tool** for these parameters — no requirement to
change them without a deploy; env keeps them next to the other `OAUTH_*` settings.

### D7 — Hub session row (`o-auth/session`, owner consent given)

`blueprint/o-auth/session.aurora.yaml`, aggregate `OAuthSession`: `id` (`id`, PK), `accountId` (`id`,
`index: index`, no relationship — cross-BC), `isRevoked` (`boolean`, default `false`), `expiresAt`
(`dateTime`), `createdAt`, `updatedAt`. No `rowId`, no `deletedAt` (owner decision; `deletedAt` is
legacy). `excludedOperations` lists every operation, so no controller/resolver/handler is emitted;
generated pieces kept: Drizzle schema, repository, field-schema, the create/find services the flow
uses. Back module only (no `catalyst generate front`). `o-auth.seed.ts` permission entries the regen
appends for `session` are reverted (catalyst-cli BC-scope blind spot).

Flow (all intra-BC, `@app/o-auth/flows/application/session/`):
- `POST /o-auth/session` → Origin check (D8) → `verifyAccessToken` (typ, signature, `act` absent) →
  access-row check through the access-token repository (live, same account) → insert
  `o_auth_session` (`expiresAt = now + OAUTH_SESSION_COOKIE_TTL`) → sign cookie with `jti` = row id.
- `GET /o-auth/authorize` cookie read → `verifyHubSession` → load row by PK → live ⇒ authenticated.
- `GET /o-auth/logout` → `verifyHubSession` (ignore failures) → `is_revoked = true` → clear cookie.
- Retention: fourth DELETE in `token-retention.service.ts` by `expires_at`
  (`OAUTH_SESSION_RETENTION_DAYS`, default 7).

### D8 — Login CSRF: Origin allowlist, one mechanism

`OAuthSessionController.establish` compares the `Origin` header with `APP_CORS_ORIGIN` (same
comma-split as `main.ts:95-100`); when the variable is unset, the allowed set is the backend's own
origin (`${req.protocol}://${req.get('host')}`). Absent `Origin` → 403. The parsing is one pure
function `oAuthIsAllowedOrigin(origin, allowlist, ownOrigin)` in `@app/o-auth/shared/` (one module +
controller consumer; grandfathered single-barrel `shared/index.ts`).

Rejected (owner saw it): **content-type restriction** (reject urlencoded) — a second mechanism with
weaker guarantees (a CORS-simple `text/plain` body still crosses origins); one check, at the only
cookie-setting endpoint.

### D9 — Error shapes

- Guard: `UnauthorizedException({ statusCode: 401, error: 'invalid_token', error_description })`
  plus `WWW-Authenticate: Bearer error="invalid_token"` set on the HTTP response (REST). GraphQL
  carries the same object as `originalError`. `apollo.factory.ts:138` matches
  `original.statusCode === 401 && original.error === 'invalid_token'`.
- OAuth flow errors (`@app/o-auth/flows/domain/errors/*`): each gains a fixed `error_description`;
  `invalid_grant` has ONE description for every cause (no enumeration).
- Impersonation REST controller maps the handler's camelCase result to
  `{ access_token, token_type, expires_in }`; the resolver keeps camelCase.

### D10 — Schema changes per table

| Table | Change |
| --- | --- |
| `o_auth_access_token` | drop `token`, `name`, `deleted_at`; keep `row_id` |
| `o_auth_refresh_token` | drop `token`, `deleted_at`; add `token_hash char(64) NOT NULL UNIQUE`, `family_id uuid NOT NULL` + index |
| `o_auth_credential` | drop `deleted_at` |
| `o_auth_session` | new: `id uuid PK`, `account_id uuid NOT NULL` + index, `is_revoked boolean NOT NULL DEFAULT false`, `expires_at timestamptz NOT NULL`, `created_at`, `updated_at` |
| `iam_user` | add `failed_login_attempts integer NOT NULL DEFAULT 0`, `locked_until timestamptz NULL` |

Adding NOT NULL columns to `o_auth_refresh_token` on a populated dev DB: the migration first
`DELETE FROM o_auth_refresh_token` (and their access/credential rows are left to retention) — old
refresh tokens are unusable anyway (no digest). Written as part of the generated migration via
`--custom` follow-up only if `db:generate` cannot express it.

### D11 — Tests and runner

TDD, red → green per defect. Runner: `pnpm --filter aurora-back test <path>` scoped to the file under
test (e.g. `src/@app/o-auth/`, `src/@aurora/modules/authentication/`, `src/@app/iam/user/`);
frontend `npx ng test --include='src/<path>/**/*.spec.ts' --watch=false` from `frontend/` (the
`pnpm --filter … test -- --include` form fails);
e2e `pnpm back:test:e2e` (run by the owner against the shared DB). Each AC gets a unit test that
fails without its fix plus, where it crosses transports, an e2e in `backend/test/acceptance/o-auth/`.
The 13 acceptance specs that mint `signAccess({aci})` without a row migrate to one shared helper that
inserts the `o_auth_access_token` row and signs with the new claim set (D13). Generated files
(`@aurora-catalyst-generated`) and test support (the fixture) are not TDD'd.

### D12 — Satellite revocation bound: cache keyed by `jti` (owner decision)

A satellite (`aurora-hub` mode) cannot read the hub's `o_auth_access_token`, so it cannot run the
D1 row check. It keeps the 5-min account cache but keys it by the token's `jti`
(`buildJwtAccountCacheKey` gains a `jti`-based variant used only by `AuroraHubConsumerAdapter`). On a
cache miss the satellite calls the hub's `iamMeAccount` with the bearer, and the hub's guard runs the
row check, so a revoked hub token stops working on a satellite within 5 minutes. Keying by `jti`
means a revoked token can no longer keep using an entry that another token of the same account
filled.

Rejected: **no cache on satellites** (one hub round trip per satellite request) and **RFC 7662
introspection** (a new hub endpoint) — both cost more than a 5-minute bound inside a 1-hour token
lifetime.

### D13 — Shared e2e access-token fixture (owner consent given)

`backend/test/acceptance/authentication/authentication-access-token.fixture.ts` inserts the
`o_auth_access_token` row (id = `jti`, account, issuing client, `expiresAt`) and signs the token with
the new claim set through the real `JWT_SIGNER`. Every acceptance spec that needs a bearer uses it.
It sits under `test/acceptance/`, which the packager excludes from the scaffold
(`!test/acceptance/**`); a `test/support/` location would ship into the scaffold while importing
`@app/o-auth`. Discoverability: one line in `backend/.claude/skills/catalyst-backend-testing/SKILL.md`
(E2E section) pointing to it, followed by `catalyst-update-skill-registry`. It is test support, not
TDD'd.

## Risks / Trade-offs

- [One PK read per authenticated request] → indexed primary key on a narrow table, same connection
  pool; measured cost accepted by the owner. Retention keeps the table small.
- [Lockout as a DoS: anyone knowing a username can lock it for 15 min] → bounded by the per-IP
  throttle on the token endpoint and by the lock window; same response as a wrong password, so the
  attacker learns nothing.
- [Per-process account cache: an inactive account's cached principal survives up to 5 min] → the row
  check rejects anyway, because deactivation revokes every token row (D5); the cache is never the
  deciding factor.
- [Cross-BC revocation not transactional with the IAM write] → revocation failure surfaces as a
  failed request (D5), never silently.
- [Breaking token format logs everyone out on deploy] → accepted: nothing in production.
- [`typ` read by decoding the raw bearer] → decode happens only after passport verified the
  signature, so the header is authenticated.
- [Satellite revocation lag: a revoked hub token keeps working on a satellite for up to 5 minutes]
  → accepted by the owner (D12). The bound is the cache TTL, and keying by `jti` stops a sibling
  token from extending it. On the hub itself revocation takes effect on the next request (D1).
- [The account-cache invalidator evicts `jwt-account:<accountId>`, which no longer matches a
  satellite's `jti`-keyed entries] → on satellites the entry simply expires within the same 5-minute
  bound; the hub, where IAM writes happen, keeps the account-keyed cache and its invalidator.
- [A refresh retried after a lost response is treated as reuse and revokes the family] → accepted by
  the owner: no grace window. Rare, the logout is visible, no incident behind it; revisit on a real
  incident.
- [Two tabs impersonating at once can restore a stale operator stash] → accepted by the owner: the
  origin slot refuses a second `beginImpersonation`, and a stale stash behind a non-`act` token is
  never revoked nor restored by stop-impersonation.
- [The account-lockout UPDATE adds ~1 ms] → accepted by the owner: only on the path of an existing,
  active user.
- [No index on `o_auth_access_token.account_id` for account-wide revocation] → accepted by the
  owner: the table stays small under retention and the revocation is rare.

## Migration Plan

1. Edit YAMLs (`access-token`, `refresh-token`, `credential`, new `session`, `iam/user`); `pnpm cli:build`;
   `catalyst generate back module --name=<bc>/<module> --force` for each; front regen for
   `o-auth/access-token`, `o-auth/refresh-token`, `iam/user`; reconcile `.origin` file by file;
   revert unrelated BC-scope files (`o-auth.seed.ts`, navigation, icons) unless they belong here.
2. `pnpm db:generate --name harden-o-auth-revocation-and-sessions`; check zero rename hints and index
   names under 63 chars; `pnpm db:check`.
3. Register `OAuthSession` in `aurora-field-schemas.ts` (the generator upserts it; verify count spec).
4. Code changes per tasks; packager patches; mirror regeneration before push.
Rollback: revert the PR and the migration folder before it reaches any shared DB; no data to keep.

