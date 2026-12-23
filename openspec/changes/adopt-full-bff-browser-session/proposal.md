# Proposal

Backlog task: T-524.

## Why

Penetration test finding F-002 (2026-12-18, medium, CVSS 4.2) reports the access and refresh tokens in
`localStorage` (`token-store.service.ts:84` and `:145`): any script injected in the page can copy both
and use the session from another machine. RFC 10017 (OAuth 2.0 for Browser-Based Applications) strongly
recommends the Backend For Frontend (BFF) pattern for business applications, so the tokens leave the
browser altogether instead of moving to another browser storage.

## What Changes

- **BREAKING** The browser holds one opaque `HttpOnly` session cookie and no token. The backend of each
  application keeps the tokens encrypted in a new table and renews them. The same code serves
  `OAUTH_STRATEGY=local-provider` and `OAUTH_STRATEGY=aurora-hub`.
- **New** module `blueprint/o-auth/browser-session.module.yaml` (aggregate `OAuthBrowserSession`, table
  and migration, no CRUD API).
- **New** port in `@aurora/modules/authentication` that resolves the session cookie to an access token,
  with its adapter in `@bridges/o-auth`. A request with an `Authorization` header never uses the cookie,
  so the mobile application, MCP and integrations keep working with Bearer.
- **New** CSRF defence: a cookie-authenticated request needs the custom header `X-Aurora-Session` and an
  allowed `Origin`. The header carries the identity key of the session, so a request written under one
  identity never runs under another.
- **New** absolute session maximum of 12 hours, configurable per project with
  `OAUTH_BROWSER_SESSION_TTL_SECONDS`. The lifetimes of the access token, the refresh token and
  `hub_session` do not change.
- **New** endpoints `GET /auth/session`, `POST /auth/impersonation` and `DELETE /auth/impersonation`.
  `POST /auth/token` and `POST /auth/logout` no longer receive or return tokens. **BREAKING**
  `POST /auth/refresh` is removed.
- **BREAKING** The application `aurora` becomes a confidential client: `OAUTH_APPLICATION_SECRET` is
  required in local mode too. A project with the mobile application registers a separate public
  application, `aurora-mobile`.
- **BREAKING** The package `authorization-code` is retired and its code moves into `o-auth`. The guards of
  `@Auth` exist only when `identity` is installed, so every application with a login already has `o-auth`.
  The `/auth/*` routes keep their paths.
- The impersonation is started, kept and ended by the backend. The GraphQL mutation
  `oAuthCreateImpersonateToken` refuses cookie-authenticated requests, because its response is a token.
- The voice socket authenticates with the session cookie and checks the `Origin` of the handshake.
- The token endpoint gives confidential clients their own request budget, because one satellite backend
  now renews the sessions of all its users from one IP address.
- Every user signs in again once after the upgrade. The frontend deletes the credentials that earlier
  versions left in `localStorage`.

Out of scope: finding F-001 (Content Security Policy and response headers), an idle timeout, and
back-channel logout from the hub to its satellites.

## Capabilities

### New Capabilities

- `oauth-browser-session`: the server-side session of a browser application — cookie, token custody,
  renewal, CSRF defence, lifetime, termination and impersonation.

### Modified Capabilities

- `authentication`: the frontend holds session state, not tokens.
- `backend-authentication`: the access token of a request comes from the header or from the session cookie.
- `frontend-account-impersonation`: the backend keeps both identities; the browser stacks nothing.
- `frontend-local-provider-login`: the callback opens a session through the BFF in every mode.
- `frontend-local-provider-logout`: sign-out goes through the BFF in every mode.
- `frontend-transparent-token-refresh`: the client neither refreshes nor retries.
- `oauth-account-impersonation`: the mutation refuses the session cookie; the backend revokes on end.
- `oauth-application-secret-hashing`: `aurora` is seeded as a confidential client.
- `oauth-rp-initiated-logout`: the sign-out navigation is preceded by the end of the browser session.
- `oauth-satellite-bff`: the exchange opens a session, is bound to the browser and serves both modes.
- `oauth-token-confidentiality`: encrypted custody by the BFF is the one exception.
- `oauth-token-issuance`: a separate request budget for confidential clients.
- `oauth-token-retention`: expired browser sessions are purged.
- `oauth-token-revocation`: account-wide revocation includes browser sessions.
- `tools-assistant-voice`: the voice socket accepts the session cookie.
- `bc-package-manifest` and `package-installer-cli`: the package `authorization-code` is retired.
- `frontend-role-ui-preferences`: an identity change that the client follows also applies the preferences.

## Processes affected

None

## Business rules affected

- BR-OAUTH-APPLICATION-003 — deroga (its last sentence states that the seeder seeds `aurora` as a public client with no secret; the successor keeps hashing, masking and comparison, and seeds `aurora` as a confidential client on an empty table; the seeder still reconciles nothing)
- BR-OAUTH-ACCESSTOKEN-004 — extiende (exception chosen by the owner: the BFF stores the tokens of its own sessions encrypted; the rule stays for the token issuer)
- BR-OAUTH-CREDENTIAL-005 — extiende (exception chosen by the owner: the mutation stays the only transport that returns the token, and refuses a cookie-authenticated request; the BFF starts the impersonation without returning one)
- BR-IAM-ACCOUNT-016 — extiende (the account-wide revocation includes the browser sessions and the impersonation tokens that the account obtained as operator)
- BR-OAUTH-APPLICATION-002 — mantiene
- BR-OAUTH-ACCESSTOKEN-003 — mantiene
- BR-OAUTH-ACCESSTOKEN-008 — mantiene
- BR-OAUTH-REFRESHTOKEN-002 — mantiene
- BR-OAUTH-CREDENTIAL-001 — mantiene
- BR-OAUTH-CREDENTIAL-006 — mantiene
- BR-OAUTH-AUTHCODE-001 — mantiene
- BR-OAUTH-AUTHCODE-003 — mantiene
- BR-OAUTH-AUTHCODE-008 — mantiene
- BR-OAUTH-HUBSESSION-003 — mantiene
- BR-OAUTH-HUBSESSION-006 — mantiene
- BR-OAUTH-HUBSESSION-007 — mantiene
- BR-IAM-ACCOUNT-007 — mantiene
- BR-HUB-APP-018 — mantiene
- BR-TOOLS-ASSISTANT-USAGE-010 — mantiene
- BR-TOOLS-ASSISTANT-USAGE-012 — extiende (the account of a turn is that of the credential of the handshake: a token or the session cookie)

### Nuevas

- en `o-auth/application` — El secret de OAuthApplication se persiste con hash bcrypt, se enmascara y solo se compara; el seeder crea `aurora` como cliente confidencial con el secreto del entorno
- en `o-auth/browser-session` — Ningún token llega al navegador: la cookie lleva un identificador opaco, el servidor guarda solo su hash y cifra los tokens
- en `o-auth/browser-session` — La sesión del navegador dura como máximo 12 horas desde el inicio de sesión (configurable) y ninguna renovación la alarga
- en `o-auth/browser-session` — Una petición autenticada con la cookie exige la cabecera propia y un `Origin` permitido
- en `o-auth/browser-session` — Una petición escrita bajo una identidad nunca se ejecuta bajo otra: la clave de identidad debe coincidir
- en `o-auth/browser-session` — Una sesión se renueva una sola vez a la vez, y un `invalid_grant` la termina
- en `iam/account` — Desactivar una cuenta, cambiar su contraseña o borrar su usuario termina también sus sesiones de navegador

## Harness rules applicable

- HR-ACL-001 — COMPLY: the BFF returns its own response types and adds no cast over generated types.
- HR-BARRELS-002 — COMPLY: the new files are exported through the barrels of `o-auth` with no cycle.
- HR-BARRELS-005 — COMPLY: informational; imports follow the existing barrels.
- HR-BRIDGES-004 — COMPLY: the adapter of the new port lives in `@bridges/o-auth` and is bound in `@bridges/providers`.
- HR-CODEGEN-001 — COMPLY: the module is generated from its YAML and custom code stays in the custom files.
- HR-FLOWS-001 — COMPLY: the BFF flow uses one composite handler and thin controllers.
- HR-MODGRAPH-001 — COMPLY: `AuthenticationModule` stays a leaf; it declares the port and imports no module.
- HR-MODULES-001 — COMPLY: the providers are registered in the existing `OAuthModule`.
- HR-PERSISTENCE-001 — COMPLY: the table is reached through its generated repository and its extension.
- HR-PORTS-001 — COMPLY: `@aurora` reaches the session store only through the port.

## Impact

- **Backend**: `@api/o-auth`, `@app/o-auth`, `@bridges/o-auth`, `@aurora/modules/authentication`, the voice
  gateway, the MCP controller, one migration. `@api/authorization-code` disappears.
- **Frontend**: `@aurora/modules/authentication`, the Apollo factory, the `auth` pages, the impersonation
  controls, the voice client.
- **Mobile**: the application code of the template. **CLI**: the package catalog, the authentication
  composition, the template mirror, the README. **Docs**: `blueprint/o-auth/CONTEXT.md` and
  `blueprint/hub/CONTEXT.md`.
- **Deployment**: the frontend and its own backend must be same-site. The hub may be on any site.
  `APP_CORS_ORIGIN` and `OAUTH_APPLICATION_SECRET` become mandatory.
