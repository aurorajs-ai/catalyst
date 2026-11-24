## Why

The `o-auth` BC lets a principal stay inside the system after losing the right to: access JWTs are
never checked against their row, the hub session is a stateless 8 h JWT, refresh rotation is not
atomic, and neither deactivation nor a password change revokes anything (measured 2026-10-01, T-227).
Profile, password reset, magic link and 2FA (milestone m-25) all build on revocation, so it must be
correct first. Nothing is in production: schema and claim changes need no compatibility path.

Measured defects:

- **D1** — inactive account keeps getting tokens: the refresh grant
  (`o-auth-create-token-refresh.service.ts:89-93`) and the authorization_code grant
  (`o-auth-create-token-authorization-code.service.ts:109-113`) never check `isActive`; only the
  password path does (`iam-find-user-by-username-password.service.ts:32`). The guard
  (`local-provider.adapter.ts:61-108`) never checks it either.
- **D2** — refresh rotation is find → check `isRevoked` → `updateById` (`:59-99`), no transaction,
  no conditional update: two concurrent requests both mint a pair. No reuse detection.
- **D3** — revocation writes `is_revoked` (`o-auth-revoke-token.service.ts:59-69`) but the guard never
  reads the row: a logged-out access token stays valid up to 1 h. `GET /o-auth/logout` only clears
  the cookie.
- **D4** — password writes (`iam-update-account-by-id.handler.ts:297-313`, `IamUpdateUserById*`) revoke
  nothing; zero revoke calls in `@app/iam`/`@api/iam`.
- **D5** — `iam-find-user-by-username-password.service.ts:29-33` returns before bcrypt for an
  unknown/inactive user (timing oracle) and uses blocking `bcrypt.compareSync`.
- **D6** — `o_auth_access_token.token` and `o_auth_refresh_token.token` hold the raw value
  (`type: secret` is masked, not hashed).
- **D7** — `POST /o-auth/session` (`o-auth-session.controller.ts:34-60`) turns an impersonation token
  into a normal 8 h hub_session (`verifyAccessToken` ignores `act`).
- **Lockout** — only per-IP in-memory throttling; no per-account lock.
- **Login CSRF** — `POST /api/o-auth/session` is public, accepts urlencoded bodies (`main.ts:42-47`)
  and checks no `Origin`; it is the only cookie-setting endpoint.
- **Stateless hub session** — `hub_session` cannot be revoked server-side.
- **Key drift** — access JWT carries non-standard `aci`, no `jti`/`aud`/`client_id`, `typ: JWT`, no
  `kid`; the hub consumer expects `issuer: 'Aurora OAuth'` while the signer emits `'Aurora Catalyst'`.

## What Changes

- **BREAKING** Access JWT re-keyed to RFC 9068/7519/8693: `sub` (was `aci`), `act.sub` (was
  `act.aci`), `jti` = `o_auth_access_token.id`, `client_id` and `aud` = requesting
  `OAuthApplication.code`, `iat`/`exp`/`iss`; header `typ: at+jwt` + `kid` matching JWKS. One shared
  `iss` for signer, local provider and hub consumer. Old tokens stop validating.
- Guard (local provider) loads `o_auth_access_token` by primary key (`jti`) on every request and
  rejects a missing, revoked or expired row, or an inactive account. No cache for revocation state.
- Satellite consumer checks `typ`, the shared `iss`, and `aud === OAUTH_APPLICATION_CODE`; its
  5-min account cache is keyed by `jti`, so a revoked hub token stops working on a satellite within
  5 minutes (owner-accepted bound; the satellite cannot read the hub's rows).
- Guard rejection follows RFC 6750: `error: invalid_token` + `WWW-Authenticate: Bearer
  error="invalid_token"`. OAuth error bodies gain `error_description` (RFC 6749 §5.2).
- **BREAKING (schema)** Drop `o_auth_access_token.token` and `.name`; drop `deleted_at` from
  `o_auth_access_token`, `o_auth_refresh_token`, `o_auth_credential`. Refresh token stored only as
  SHA-256 hex in `token_hash char(64)` (unique), looked up by hash; new `family_id uuid`.
- Atomic refresh rotation via conditional update (`WHERE id = $1 AND is_revoked = false`); the race
  loser gets `invalid_grant`; presenting an already-revoked refresh token revokes its whole family.
- Refresh and authorization_code grants reject inactive accounts.
- Deactivating an account or changing a password revokes all its access/refresh tokens and hub
  sessions, through a new IAM→o-auth cross-BC port.
- Login runs async `bcrypt.compare` against a fixed dummy hash when the user is unknown, inactive or
  locked.
- Per-account lockout: new `iam_user.failed_login_attempts` / `locked_until`; N failures lock for a
  configured window (`OAUTH_LOGIN_MAX_ATTEMPTS`=5, `OAUTH_LOGIN_LOCK_SECONDS`=900); a locked login
  answers the same `invalid_grant`.
- New module `o-auth/session` (table `o_auth_session`, generated, no CRUD API). `hub_session` JWT
  carries `jti` = session id and its discriminator moves to the header `typ`; `/authorize` loads the
  row on every read; logout revokes the row and clears the cookie; retention purges the table.
- `POST /api/o-auth/session` requires an allowed `Origin` and rejects a token carrying `act`, or a
  revoked/missing access-token row.
- **BREAKING** Impersonation REST response → `access_token`, `token_type`, `expires_in` (GraphQL
  camelCase fields unchanged).
- Frontend decoders read `sub`/`act.sub`; the Apollo 401 classifier matches `invalid_token`.
- Out of scope (owner, 2026-10-01): the `scope` claim and scope enforcement; the BFF's own camelCase
  `{accessToken, refreshToken}` contract and the localStorage format; password reset/forgot (T-230;
  `IamResetPasswordUserHandler`/`IamForgotPasswordUserHandler`/`IamUpdateMeAccountHandler` are stubs);
  transition code for pre-change tokens and cookies.

## Capabilities

### New Capabilities

- `oauth-hub-session`: server-side hub session state (`o_auth_session`), its JWT contract, Origin
  check on session establishment, refusal of impersonation tokens, revocation on logout.
- `iam-login-protection`: constant-time credential verification with async bcrypt and per-account
  temporary lockout.

### Modified Capabilities

- `oauth-token-issuance`: claim set and header; refresh stored as hash with family; atomic rotation
  and reuse detection; inactive-account rejection in refresh grant; `error_description`; retention
  covers `o_auth_session`.
- `oauth-token-revocation`: revocation becomes effective on the next request; account-wide
  revocation on deactivation and password change; lookup by hash.
- `oauth-token-confidentiality`: access token value not persisted; refresh token persisted only as
  hash; obsolete masking/length requirements removed.
- `oauth-token-retention`: purge includes `o_auth_session`.
- `oauth-rp-initiated-logout`: logout revokes the server-side session row.
- `oauth-account-impersonation`: actor claim renamed `act.sub`; REST response keys follow RFC 6749.
- `oauth-authorization-code`: hub session cookie validated against its row; inactive account rejected
  at code exchange.
- `backend-authentication`: per-request row check, RFC 6750 rejection, shared issuer, typ/aud checks,
  new `@aurora` port for access-token state.
- `authentication`: frontend reads standard claims and the `invalid_token` error.

## Business rules affected

- BR-OAUTH-ACCESSTOKEN-002 — deroga (its subject, the `token` column of both aggregates, disappears:
  the access value is not persisted and the refresh value becomes `tokenHash`).
- BR-OAUTH-HUBSESSION-001 — deroga (logout also revokes the `o_auth_session` row; `/authorize` treats a
  revoked or missing row as unauthenticated).
- BR-OAUTH-HUBSESSION-002 — mantiene.
- BR-OAUTH-CREDENTIAL-002 — deroga (case 7: impersonation REST response becomes
  `{ access_token, token_type, expires_in }`; the rest of the rule carries over unchanged).
- BR-OAUTH-CREDENTIAL-001, BR-OAUTH-CREDENTIAL-003 — mantiene.
- BR-OAUTH-AUTHCODE-001 … 005 — mantiene (the inactive-account check runs after them).
- BR-OAUTH-APPLICATION-001 — mantiene.
- BR-IAM-ACCOUNT-001, BR-IAM-ACCOUNT-005 — mantiene (deactivation of a managed account still goes
  through its owner; revocation follows the write).
- BR-IAM-USER-001, BR-IAM-USER-002 — mantiene (new lockout columns are not masked fields).

### Nuevas

- en `o-auth/access-token` — El access token se valida contra su fila (`jti`) en cada petición: fila ausente, revocada o caducada, o cuenta inactiva, se rechaza
- en `o-auth/access-token` — El valor del access token no se persiste y el refresh token se persiste solo como hash SHA-256 (sucesora de BR-OAUTH-ACCESSTOKEN-002)
- en `o-auth/access-token` — Ningún grant (password, refresh_token, authorization_code) emite tokens para una cuenta inactiva
- en `o-auth/refresh-token` — Rotación atómica del refresh token; la reutilización de un refresh token revocado revoca toda su familia
- en `o-auth/hub-session` — El logout revoca la fila de sesión y borra la cookie; `/authorize` exige fila viva (sucesora de BR-OAUTH-HUBSESSION-001)
- en `o-auth/hub-session` — `POST /o-auth/session` exige un `Origin` permitido (anti login CSRF)
- en `o-auth/hub-session` — Un token con `act` no puede crear una hub_session
- en `o-auth/credential` — El token de impersonación es solo access token, de TTL corto y no renovable, con respuesta REST RFC 6749 (sucesora de BR-OAUTH-CREDENTIAL-002)
- en `iam/account` — Desactivar una cuenta o cambiar su contraseña revoca todos sus tokens y sesiones
- en `iam/user` — Bloqueo temporal de la cuenta tras N intentos de login fallidos, con la misma respuesta que una contraseña errónea
- en `iam/user` — La verificación de credenciales tarda lo mismo con usuario inexistente, inactivo o bloqueado (bcrypt asíncrono contra hash ficticio)

## Harness rules applicable

- HR-BRIDGES-002 — COMPLY: the IAM→o-auth revocation port lives in `@bridges/iam/…/ports/`, its
  adapter in `@bridges/o-auth/…/adapters/`; `@app/iam` never imports `@app/o-auth`.
- HR-PORTS-001 — COMPLY: the guard in `@aurora/modules/authentication` reads access-token state through
  a new `@aurora` port with an adapter in `@bridges/o-auth`; no `@aurora → @app` import.
- HR-MODGRAPH-001 — COMPLY: `authentication.module.ts` stays a leaf; the new token is mapped in the
  `@Global()` `BridgesModule`.
- HR-BARRELS-002 — COMPLY: adapter-only bridge modules carry only an `adapters/index.ts`; ports are
  exported from the consumer's `ports/` barrel.
- HR-BARRELS-004 — COMPLY: cross-module imports go through barrels / the `domain/ports` sub-barrel.
- HR-CODEGEN-001 — COMPLY: generated files (schemas, field-schemas, DTOs, `o-auth.module.ts`) are
  edited in place and reconciled via `.origin`.
- HR-MODULES-001 — COMPLY: the new `session` module is generated into `OAuthModule`; no parallel module.
- HR-FLOWS-001 — COMPLY: session/logout/token logic stays in the existing `flows` composite handlers.
- HR-PERSISTENCE-001 — COMPLY: the IAM update handlers keep `Obj.diffAtomic`; no new delta writer.
- HR-ACL-001 — COMPLY: adapters type against `@api/graphql` aggregates, no `as unknown as`.
- HR-ARTIFACTS-001 — COMPLY: the CLI template mirror is regenerated by the packager and its drift gate
  (`cli-template-drift-check.yml`) stays green.

## Impact

- **Backend `@aurora/modules/authentication`**: `jwt-signer.adapter.ts`, `jwt-signer.port.ts`,
  `hub-session-manager.port.ts`, `local-provider.adapter.ts`, `aurora-hub-consumer.adapter.ts`,
  `authentication-jwt.guard.ts`, new port `access-token-state-reader`.
- **Backend `@app/o-auth`**: create-token (password, refresh, authorization_code), revoke-token,
  impersonate-token, session, authorize/logout/session controllers, domain errors,
  `token-retention.service.ts`, new `session` module, new account-revocation service.
- **Backend `@app/iam`**: `iam-find-user-by-username-password.service.ts`, account/user update
  handlers (by id and bulk).
- **Backend `@bridges`**: new port + two adapters + two bridge providers; `bridges.module.ts`.
- **Schema**: `blueprint/o-auth/{access-token,refresh-token,credential}.aurora.yaml`, new
  `blueprint/o-auth/session.aurora.yaml`, `blueprint/iam/user.aurora.yaml`; regen with `catalyst generate`;
  Drizzle migrations; `aurora-field-schemas.ts` registry; masked-property exemption allowlist.
- **Config**: new `OAUTH_LOGIN_MAX_ATTEMPTS`, `OAUTH_LOGIN_LOCK_SECONDS`,
  `OAUTH_SESSION_RETENTION_DAYS`; existing `OAUTH_APPLICATION_CODE` (already read by the satellite
  BFF) now also drives the satellite `aud` check; `.env` examples.
- **Frontend**: `authentication.ts`, `token-store.service.ts`, `apollo.factory.ts`; regenerated
  `o-auth/access-token`, `o-auth/refresh-token`, `iam/user` admin modules.
- **Tests**: 13 acceptance specs that mint tokens with `signAccess({aci})` and no row migrate to a
  new shared fixture `backend/test/acceptance/authentication/authentication-access-token.fixture.ts`
  (owner consent), referenced by one line in `catalyst-backend-testing` SKILL.md (+ registry
  regeneration); unit specs asserting claims.
- **CLI mirror**: `packages/cli/src/templates/{backend,frontend}/**` regenerated with the packager (no
  generation-contract change).
- **Docs**: `backend/README.md`, `blueprint/o-auth/CONTEXT.md`, `blueprint/hub/CONTEXT.md`.
