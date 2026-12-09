## Why

The SPA signs in with the PASSWORD grant and ships `oAuth.applicationSecret` in its bundle
(`frontend/src/environments/*.ts`, sent as an HTTP Basic header by
`aurora-graphql-auth.handler.ts`), so anyone can read the "secret". OAuth 2.1 removes the PASSWORD
grant, and every future login factor (2FA, magic link, SSO) would otherwise become one more branch of
the token endpoint repeated across REST, GraphQL and `POST /o-auth/session`.

## What Changes

- **New** `OAuthApplication.tokenEndpointAuthMethod` (`NONE` | `CLIENT_SECRET_BASIC`, RFC 7591
  vocabulary, default `CLIENT_SECRET_BASIC`) declared in `blueprint/o-auth/application.aurora.yaml`;
  `OAuthApplication.secret` becomes nullable. Client authentication at `/o-auth/token` and
  `/o-auth/revoke` follows the declared method: a `NONE` application identifies itself with
  `client_id` in the form body and presents no secret; a `CLIENT_SECRET_BASIC` application keeps
  requiring HTTP Basic with a bcrypt-verified secret.
- **New** `POST /o-auth/sign-in` (REST, JSON `{ username, password }`): checks the request `Origin`,
  verifies the credentials through the existing `CREDENTIAL_VERIFIER` port and creates the
  `hub_session` cookie through ONE convergence point (`OAuthCompleteSignInService`) — the only caller
  of `OAuthHubSessionService.createSession`. It issues no tokens.
- **New** loopback redirect rule: `/o-auth/authorize` and `/o-auth/logout` ignore ONLY the port when
  the registered redirect is an `http` loopback URI (RFC 8252 §7.3), so worktrees on `4200+N` share
  one registration.
- **New** SPA login: the SPA is a public client that uses authorization code + PKCE S256. An
  unauthenticated navigation starts `GET /api/o-auth/authorize`; the backend answers with a silent
  code or with the sign-in page (`?continue=`); the login form posts to `/o-auth/sign-in` and always
  follows `continue`; the new route `/auth/callback` validates `state` and redeems the code at
  `POST /o-auth/token`. Refresh and revocation move to the REST endpoints (form-urlencoded,
  `client_id` in the body). The satellite route `/callback` is unchanged.
- **BREAKING** The PASSWORD grant is removed: `PASSWORD` leaves `OAuthClient.grantType`,
  `OAuthCreateTokenPasswordService` and its specs are deleted, `grant_type=password` becomes
  `unsupported_grant_type`.
- **BREAKING** The GraphQL mutations `oAuthCreateToken` and `oAuthRevokeToken`, their resolvers and
  GraphQL types are removed (their only consumer was the SPA); `POST /o-auth/session` and the
  access-token-based session establishment are removed; the frontend Basic handler
  (`aurora-graphql-auth.handler.ts`) and its `GRAPHQL_AUTH_HANDLER` port are removed.
- **BREAKING** `environment.oAuth.applicationSecret` and the `'password'` `authStrategy` disappear
  from the SPA; the local mode becomes `AUTH_STRATEGY.LOCAL` (`'local'`).
- A data migration converts existing databases: every application becomes `CLIENT_SECRET_BASIC`
  except `aurora`, which becomes `NONE` with a null secret; every `PASSWORD` client and its pivots
  are deleted; `aurora` gains an `AUTHORIZATION_CODE` client redirecting to
  `http://localhost:4200/auth/callback`; accounts that pointed at a deleted client are re-pointed to
  it. The bootstrap seeder seeds the same shape on an empty table and no longer carries a secret.
- The CLI template mirror (`packages/cli/src/templates/**`) is regenerated with the packager.
- Refresh-token rotation with family revocation (OAuth 2.1 requirement for public clients) already
  exists and is unchanged.

## Capabilities

### New Capabilities

None. Every behavior lands in an existing capability (see design, "Where the new behavior lives").

### Modified Capabilities

- `oauth-token-issuance`: the token endpoint drops `password`, authenticates the client by the
  application's declared method (public clients without secret), and the grant-related requirements
  stop naming the password grant.
- `oauth-authorization-code`: `/authorize` accepts the loopback-port rule; the code exchange
  authenticates a public client without a secret; the session-establishment wording points to the
  sign-in endpoint.
- `oauth-hub-session`: sessions are created by `POST /o-auth/sign-in` through a single convergence
  point; the access-token-based establishment is removed.
- `oauth-graphql-login`: every requirement is removed (the GraphQL login and refresh mutation no
  longer exists).
- `oauth-token-revocation`: revocation is REST-only and authenticates the client by its declared
  method.
- `oauth-application-secret-hashing`: the secret is nullable for public applications, bcrypt runs
  only for `CLIENT_SECRET_BASIC`, and the bootstrap seeder no longer seeds or reconciles a secret.
- `oauth-rp-initiated-logout`: the post-logout origin check applies the loopback-port rule.
- `oauth-account-impersonation`: the token endpoint grant set no longer contains `password`.
- `iam-login-protection`: lockout scenarios are exercised through the sign-in endpoint.
- `frontend-local-provider-login`: the SPA logs in with authorization code + PKCE and redeems the
  code at `/auth/callback`.
- `frontend-local-provider-logout`: revocation goes to the REST endpoint without a secret and logout
  ends the hub session.
- `frontend-transparent-token-refresh`: the refresh grant runs over REST; the Basic-operation
  exclusion disappears with the Basic operations.
- `authentication`: `signIn` creates the hub session instead of storing tokens; the Apollo factory
  no longer carries a Basic-credentials handler.

## Business rules affected

- BR-OAUTH-APPLICATION-001 — deroga (the secret becomes nullable for a `NONE` application, bcrypt
  runs only for `CLIENT_SECRET_BASIC`, and the bootstrap seeder no longer reconciles a secret).
- BR-OAUTH-ACCESSTOKEN-005 — deroga (the `password` row of its case table disappears with the grant;
  the inactive-account invariant carries over to the remaining grants and to session creation).
- BR-OAUTH-AUTHCODE-005 — deroga (exact `redirect_uri` match gains the loopback-port exception).
- BR-OAUTH-HUBSESSION-002 — deroga (the post-logout same-origin check gains the loopback-port
  exception).
- BR-OAUTH-HUBSESSION-004 — deroga (its subject, `POST /o-auth/session`, is removed; the Origin check
  moves to `POST /o-auth/sign-in`).
- BR-OAUTH-HUBSESSION-005 — deroga (no endpoint creates a session from an access token any more;
  creating a session requires the account's own credentials, which an impersonation never holds).
- BR-IAM-ACCOUNT-001 — deroga (its enunciado lists the `password` grant among the issuances that
  recompute `dPermissions`; the invariant carries over to the two remaining grants).
- BR-OAUTH-AUTHCODE-001, BR-OAUTH-AUTHCODE-002, BR-OAUTH-AUTHCODE-003, BR-OAUTH-AUTHCODE-004 —
  mantiene (a public client exchanges its code under the same single-use, expiry, binding and PKCE
  rules).
- BR-OAUTH-REFRESHTOKEN-001 — mantiene (rotation and family revocation are what make a public
  client's refresh token safe).
- BR-OAUTH-HUBSESSION-003 — mantiene (logout still revokes the row; the SPA now uses it too).
- BR-OAUTH-CREDENTIAL-001, BR-OAUTH-CREDENTIAL-003, BR-OAUTH-CREDENTIAL-004 — mantiene (the
  `OAuthCredential` audit log keeps its `PASSWORD` enum value for historical rows).
- BR-OAUTH-ACCESSTOKEN-003, BR-OAUTH-ACCESSTOKEN-004 — mantiene.
- BR-IAM-USER-003, BR-IAM-USER-004 — mantiene (the sign-in endpoint reuses the same verifier).
- BR-IAM-ROLE-001 — mantiene (the callback applies the same landing precedence).
- BR-IAM-ACCOUNT-006 — mantiene.

### Nuevas

- en `o-auth/application` — El método de autenticación declarado en `OAuthApplication.tokenEndpointAuthMethod` decide si el token endpoint y la revocación exigen secreto: `NONE` se identifica solo con `client_id`; `CLIENT_SECRET_BASIC` exige HTTP Basic con secreto bcrypt
- en `o-auth/application` — El secret de OAuthApplication, cuando existe, se persiste bcrypt-hasheado, se enmascara en lectura y solo se compara; una aplicación `NONE` no tiene secret (sucesora de BR-OAUTH-APPLICATION-001)
- en `o-auth/access-token` — Ningún grant (refresh_token, authorization_code) emite tokens para una cuenta inactiva (sucesora de BR-OAUTH-ACCESSTOKEN-005)
- en `o-auth/authorization-code` — `/authorize`: validación de petición y redirect_uri sin open-redirect, con coincidencia exacta salvo el puerto en redirects loopback `http` (sucesora de BR-OAUTH-AUTHCODE-005)
- en `o-auth/hub-session` — Validación same-origin de `post_logout_redirect_uri`, ignorando solo el puerto en redirects loopback `http` (sucesora de BR-OAUTH-HUBSESSION-002)
- en `o-auth/hub-session` — `POST /o-auth/sign-in` exige un `Origin` permitido (anti login CSRF) (sucesora de BR-OAUTH-HUBSESSION-004)
- en `o-auth/hub-session` — Toda hub_session nace en un único punto de convergencia tras verificar un factor de login, sin emitir tokens
- en `iam/account` — `dPermissions` se recalcula en cada emisión de token (authorization_code, refresh_token) (sucesora de BR-IAM-ACCOUNT-001)

## Harness rules applicable

- HR-FLOWS-001 — COMPLY: the sign-in endpoint is a controller in `@api/o-auth/flows/controllers/`
  with its handler and convergence service under `@app/o-auth/flows/application/sign-in/`, spread
  through the existing flow barrels; the token dispatch stays in the single composite
  `OAuthCreateTokenHandler`; no `<flow>.module.ts`.
- HR-MODULES-001 — COMPLY: the new field and the regenerated application module live in the
  generated `OAuthModule`; no parallel module.
- HR-CODEGEN-001 — COMPLY: generated files (application schema, field schema, DTOs, GraphQL types,
  admin forms) are regenerated from the YAML and reconciled via `.origin`.
- HR-BRIDGES-002 — COMPLY: the sign-in reuses the existing `CREDENTIAL_VERIFIER` port and its
  `@bridges/iam/user` adapter; `@app/o-auth` never imports `@app/iam`.
- HR-PORTS-001 — COMPLY: the frontend PKCE and token-endpoint code stays in
  `@aurora/modules/authentication`, which already reads `environment`; `@app` keeps the routes and
  the login form. The `GRAPHQL_AUTH_HANDLER` port is removed together with its only adapter.
- HR-MODGRAPH-001 — COMPLY: `authentication.module.ts` stays a leaf; nothing new is imported into it.
- HR-BARRELS-002 — COMPLY: no new bridge module; the existing adapter sub-barrel is untouched.
- HR-BARRELS-004 — COMPLY: new cross-module imports go through module barrels or the
  `domain/ports` sub-barrel already used by the o-auth flows.
- HR-PERSISTENCE-001 — COMPLY: no new delta writer; the generated update handlers keep
  `Obj.diffAtomic`.
- HR-ACL-001 — COMPLY: the authentication method is read from the canonical `OAuthApplication`
  type of `@api/graphql`, with no `as unknown as`.

## Impact

- **YAML / generated code:** `blueprint/o-auth/application.aurora.yaml` (new field, nullable secret),
  `blueprint/o-auth/client.aurora.yaml` (`PASSWORD` removed),
  `blueprint/o-auth/authorization-code.aurora.yaml` (stale PKCE descriptions); regenerated back and
  front `o-auth/application` and `o-auth/client` modules, `backend/src/@api/graphql.ts`,
  `frontend/src/app/aurora.types.ts`.
- **Migrations:** one drizzle migration for the column changes and one `--custom` data migration
  under `backend/src/database/migrations/drizzle/`.
- **Backend:** `@app/o-auth/flows` (token handler, client authentication, revocation, sign-in,
  authorize), `@app/o-auth/shared` (client authentication, loopback match), `@api/o-auth/flows`
  (sign-in controller added; session controller and the two token/revoke resolvers removed;
  `flows.graphql`), `@api/o-auth/o-auth-bootstrap.seeder.ts`, `@api/iam/iam-bootstrap.seeder.ts`
  (client id), `backend/README.md`.
- **Frontend:** `@aurora/modules/authentication` (PKCE, callback, refresh and revoke over REST,
  `signIn`, guards), `@aurora/modules/graphql` (Basic handler and port removed),
  `app/domains/auth` (login form, `/auth/callback`, sign-out), `app/aurora.provider.ts`,
  `app/app.routes.ts`, every `environments/*.ts`, `public/i18n/o-auth/*.json`,
  `app/domains/admin/apps/iam/account/features/account-form.component.ts` (user accounts select
  `AUTHORIZATION_CODE` clients).
- **Tests:** unit specs of every touched file; e2e `backend/test/acceptance/o-auth/*` and
  `business-partner-portal-iam-provisioning.e2e-spec.ts` move off the PASSWORD grant.
- **CLI:** `packages/cli/src/templates/**` regenerated by `node scripts/packager/publish.mjs`
  (soft path, PR marked for human review).
- **Docs:** `blueprint/o-auth/CONTEXT.md`; worked examples in
  `backend/.claude/skills/catalyst-handler-composer/SKILL.md` and
  `backend/.claude/skills/catalyst-project-structure/SKILL.md`.
- **Satellites:** unaffected — they are confidential clients (`CLIENT_SECRET_BASIC` by default) on
  `/callback` through their BFF.
