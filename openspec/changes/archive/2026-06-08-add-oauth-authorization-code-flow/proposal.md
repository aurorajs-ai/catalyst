## Why

The hub (`aurora-catalyst`) currently issues tokens only via the RFC 6749 §4.3
Password grant and §6 Refresh Token grant at `POST /api/o-auth/token`. It exposes
**no** `GET /api/o-auth/authorize` endpoint and rejects `grant_type=authorization_code`
with `unsupported_grant_type`. Satellite consumers, however, are built for the
Authorization Code flow (they redirect the browser to `/api/o-auth/authorize` and
then exchange a `code`), which produces a live `404 Cannot GET /api/o-auth/authorize`.

This change brings the **Authorization Code flow (RFC 6749 §4.1) with PKCE
(OAuth 2.1 / RFC 7636)** to the hub. A reference implementation exists in the
legacy hub (`/Users/carlos/Projects/aurora/aurora`, read-only); we port its
**logic** onto the current `flows/` + composite-handler + ports architecture and
improve it (true single-use, real PKCE, RFC-compliant token response).

This is **Change 1 of 2**. Scope is the hub side only, inside the `aurora-catalyst`
testbench (backend + frontend). Extraction to `aurora-catalyst-cli` and satellite
realignment are **Change 2** (out of scope here — see Impact).

## What Changes

- **NEW** `GET /api/o-auth/authorize` (hub authorization endpoint): validates
  `response_type=code`, resolves the client (`OAuthApplication.code` →
  `OAuthClient` with `grantType=AUTHORIZATION_CODE`), validates `redirect_uri`
  against the registered client (exact match), requires a non-empty `state`, and
  accepts PKCE parameters (`code_challenge`, `code_challenge_method`). If the user
  has no hub session it redirects to the hub frontend `/sign-in?continue=<authorize-url>`;
  if authenticated it mints a single-use authorization `code`, persists it
  (`OAuthAuthorizationCode`, short TTL ~60s, with PKCE + binding metadata), and
  302-redirects to `redirect_uri?code=&state=`.
- **NEW** hub session establishment: a `hub_session` cookie (RS256 JWT, ~8h,
  `httpOnly`) set after the user authenticates via the frontend, plus the endpoint
  that establishes it (a modernized version of the legacy `/session/redirect`).
- **MODIFIED** `POST /api/o-auth/token`: add `authorization_code` as a third
  supported `grant_type`. `normalizeGrantType` (REST controller + GraphQL resolver)
  maps `authorization_code → AUTHORIZATION_CODE`; the `OAuthCreateTokenHandler`
  composite gains an `AUTHORIZATION_CODE` case dispatching to a new
  `OAuthCreateTokenAuthorizationCodeService`. The new service validates the code
  (unused, unexpired, `clientId` + `redirect_uri` match), verifies **PKCE S256**
  (`sha256(code_verifier) == code_challenge`), marks the code used **atomically**
  (`UPDATE ... WHERE is_used = false`, asserting affected rows = 1), loads the
  account via `ACCOUNT_LOADER`, and issues access + refresh tokens via `JWT_SIGNER`.
  The token response includes `access_token`, `token_type`, `expires_in`, and
  `refresh_token` (RFC 6749 §5.1).
- **NEW** PKCE validation logic. The `codeChallenge` / `codeChallengeMethod` fields
  already exist on the `authorization-code` aggregate (YAML + model); only the
  validation logic is missing.
- **MODIFIED** hub frontend `domains/auth/sign-in`: participates in the
  `?continue=` round-trip and triggers session establishment after a successful
  Password-grant login.
- Deliberately **NOT** carried over from legacy: open CORS (`enableCors()` with no
  options), the 5-minute JWT-validation cache revocation lag, and the
  scope-disconnected token. Authorization gating remains `dPermissions`-based (via
  `iamMeAccount`); OAuth `scope` stays a cosmetic passthrough for first-party
  clients (it does NOT gate).

## Capabilities

### New Capabilities
- `oauth-authorization-code`: the `GET /api/o-auth/authorize` endpoint, the hub
  session (`hub_session` cookie) and its establishment, the `authorization_code`
  grant exchange (PKCE S256, atomic single-use, code↔client↔redirect_uri binding),
  and the hub frontend `sign-in` participation in the continue-flow.

### Modified Capabilities
- `oauth-token-issuance`: `POST /api/o-auth/token` adds `authorization_code` as a
  supported `grant_type`. The existing "Unknown grant_type rejected" scenario
  changes — `authorization_code` is now accepted and dispatched instead of
  returning `unsupported_grant_type`. Password and Refresh Token behavior is
  unchanged.

## Business rules affected

The Business Rules catalog is currently empty (`blueprint/business-rules-index.json`:
0 rules), so there is nothing to `mantiene`/`deroga`/`extiende`. This change
introduces domain invariants for the authorization code that should be crystallized
post-archive via `/business-rules:promote`.

### Nuevas
- `BR-OAUTH-AUTHCODE` en `o-auth/authorization-code` — El código de autorización es de un solo uso; el canje lo invalida de forma atómica (no reutilizable).
- en `o-auth/authorization-code` — El código de autorización expira en una ventana corta (TTL ~60s); un código expirado no puede canjearse.
- en `o-auth/authorization-code` — El canje exige coincidencia exacta de `clientId` y `redirect_uri` con los valores ligados al código en su emisión.
- en `o-auth/authorization-code` — Verificación PKCE S256 obligatoria en el canje: `sha256(code_verifier)` debe igualar el `code_challenge` almacenado.
- en `o-auth/authorization-code` — En `/authorize`, el `redirect_uri` presentado debe coincidir exactamente con el registrado en el `OAuthClient`; `state` no vacío es obligatorio.

## Harness rules applicable

- **HR-FLOWS-001** — COMPLY: the authorize flow follows the hand-written protocol-flow shape (`flows/controllers/` + `flows/application/<op>/`, composite dispatch in the handler, never duplicated across transports).
- **HR-MODULES-001** — COMPLY: the new flow pieces register into the generated `o-auth.module.ts` via barrel-and-spread (`OAuthFlowsApiControllers` / `OAuthFlowsHandlers` / `OAuthFlowsServices`); no shadow module is created.
- **HR-BARRELS-001** — COMPLY: new pieces are exported from their module barrels and consumed by barrel import; no deep-path imports.
- **HR-CODEGEN-001** — COMPLY: `flows/` is hand-written scaffold (no generated header); if PKCE requires an aggregate field change it goes through the YAML → `catalyst generate` → `.origin` reconciliation path rather than editing generated output blindly.
- **HR-MODES-001** — COMPLY: this is consciously Framework-mode work (a reference implementation destined for CLI extraction in Change 2).
- **HR-ACL-001** — COMPLY: cross-BC access uses the existing ports (`ACCOUNT_LOADER`, `JWT_SIGNER`, client resolution) and canonical `@api/graphql` types; no `as unknown as` double cast.

## Impact

- **Backend (hub)**: `backend/src/@api/o-auth/flows/` (new `o-auth-authorize.controller.ts`,
  session endpoint; `normalizeGrantType` edits in `o-auth-create-token.controller.ts`
  and the GraphQL resolver), `backend/src/@app/o-auth/flows/` (new
  `application/authorize/` handler, new `create-token/services/o-auth-create-token-authorization-code.service.ts`,
  `domain/flows.types.ts` grant union, new domain errors, flow barrels).
- **Backend (aggregate)**: `backend/src/@app/o-auth/authorization-code/` +
  `blueprint/o-auth/authorization-code.aurora.yaml` only if a field change is required
  for PKCE/single-use (fields already present; likely no schema change).
- **Frontend (hub)**: `frontend/src/app/domains/auth/sign-in/` (continue-flow
  participation), session/token wiring in the auth domain.
- **APIs**: new `GET /api/o-auth/authorize`; `POST /api/o-auth/token` accepts a new
  grant; new session-establishment endpoint. JWKS/token signing unchanged.
- **Config**: session cookie settings (TTL, `sameSite`, `httpOnly`, domain),
  authorization-code TTL. No new hard dependencies expected (reuses `@nestjs/jwt`,
  existing RSA keys, `crypto`).
- **Out of scope (Change 2, `aurora-catalyst-cli`)**: bootstrap seeder creating an
  `OAuthApplication`/`OAuthClient` with `grantType=AUTHORIZATION_CODE`; updating the
  satellite BFF package (`templates/backend/packages/authorization-code/auth.controller.ts`,
  today `/credentials` JSON) and its installer to the RFC `/token` contract; removing
  the satellite frontend's local login (`/auth/sign-in`, `/sign-up`) and adding a
  guard-launcher that bounces to the hub. The hub `flows/` code auto-publishes via
  `scripts/packager/backend/o-auth.mjs`; scaffold files have no `.origin` merge, so
  updating an already-distributed `create-token` handler will require
  `catalyst add --force` + manual diff.
