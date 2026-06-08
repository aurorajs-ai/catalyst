## Why

The hub (`add-oauth-authorization-code-flow`, APPROVED) now enforces the RFC 6749 §4.1
+ RFC 7636 Authorization Code contract: `GET /api/o-auth/authorize` **requires** PKCE
(`code_challenge` + `code_challenge_method=S256`) and resolves `client_id` as the
`OAuthApplication.code`; the exchange is `POST /api/o-auth/token`
(`application/x-www-form-urlencoded` + HTTP Basic, `grant_type=authorization_code`,
`code_verifier`).

The satellite's BFF (`@api/authorization-code/auth.controller.ts`) is still the **legacy**
client: it redirects to `/authorize` **without PKCE** and with `client_id` = the
`OAuthClient` UUID (`OAUTH_APPLICATION_CODE`), and exchanges at `POST /api/o-auth/credentials`
(JSON, `grantType=AUTHORIZATION_CODE`). Against the new hub this fails immediately with
`{"statusCode":400,"error":"invalid_request"}` (missing PKCE) — confirmed in the live smoke.

This change realigns the satellite BFF to the hub's RFC contract so the Authorization Code
flow works end-to-end. It is **Change 2 of 2** (the deferred satellite-realignment follow-up).

## What Changes

- **MODIFIED** `login` (the `/authorize` redirect): generate a PKCE `code_verifier`
  (URL-safe random) and `code_challenge = BASE64URL(SHA256(verifier))`; add
  `code_challenge` + `code_challenge_method=S256` to the authorize URL; send `client_id`
  = the **application code** (`aurora`), not the `OAuthClient` UUID.
- **NEW** server-side `code_verifier` correlation: the BFF stores the verifier in a
  short-TTL cache **keyed by `state`** (the value already round-trips through the flow);
  the verifier **never reaches the browser**. **BREAKING** vs the legacy contract on the
  wire (PKCE params + `/token` instead of `/credentials`).
- **MODIFIED** `exchangeToken`: from `POST {hub}/api/o-auth/credentials` (JSON) to
  `POST {hub}/api/o-auth/token` (`application/x-www-form-urlencoded`) with
  `grant_type=authorization_code`, `code`, `redirect_uri`, `code_verifier`, and HTTP Basic
  client auth (`<application code>:<secret>`); look up the verifier by `state`.
- **MODIFIED** `refreshToken`: from `/credentials` JSON to `/token` form-urlencoded
  `grant_type=refresh_token` + Basic.
- **PROPAGATION** (cross-repo): implement in the testbench source
  (`aurora-catalyst/backend/src/@api/authorization-code/`), run
  `scripts/packager/backend/authorization-code.mjs` to push to the CLI template, and patch
  the live `aurora-app1` directly (scaffold packages have no `.origin` merge).
- Secret hygiene: the client secret stays **backend-only** (the BFF). Verify the satellite
  frontend `environment.ts` does not rely on `oAuth.applicationSecret` in auth-code mode.
- The satellite frontend's local login (`/auth/sign-in`, `/sign-up`) cleanup is tracked as
  an explicit follow-up slice — NOT required for the flow to work (see Impact).

## Capabilities

### New Capabilities
- `oauth-satellite-bff`: the satellite backend-for-frontend that drives the Authorization
  Code flow against the hub — `/auth/login` (PKCE-bearing authorize redirect), verifier
  correlation by `state`, `/auth/token` (RFC `/token` exchange), `/auth/refresh`. Covers
  the wire contract the BFF must speak to the hub.

### Modified Capabilities
- None. The hub-side capabilities (`oauth-token-issuance`, `oauth-authorization-code`) are
  unchanged; this change only realigns the **consumer** to them.

## Business rules affected

None. The satellite BFF is a transport/consumer concern (no domain invariant of an
aggregate). The authorization-code invariants live on the hub side
(`add-oauth-authorization-code-flow`).

## Harness rules applicable

- **HR-FLOWS-001** — COMPLY: the BFF is the established hand-written controller under
  `@api/authorization-code/`; we edit it in place, no duplicated dispatch.
- **HR-BARRELS-001** — COMPLY: imports/exports stay barrel-based; no deep-path imports.
- **HR-CODEGEN-001** — COMPLY: the BFF is hand-written **scaffold** (no
  `@aurora-catalyst-generated` header); the durable change goes in the testbench source and
  propagates via the `authorization-code.mjs` packager — not via codegen. No `.origin`
  reconciliation applies; live instances are patched / re-installed with `--force`.
- **HR-ACL-001** — COMPLY: no `as unknown as` double cast.
- **HR-MODES-001** — COMPLY: Framework-mode work (source + CLI template), conscious.

## Impact

- **Testbench source (propagates)**: `aurora-catalyst/backend/src/@api/authorization-code/`
  — `controllers/auth.controller.ts` (PKCE, client_id, RFC exchange), plus a small
  verifier-store service/helper; possibly `authorization-code.module.ts` if a provider is
  added (cache/store).
- **CLI**: `scripts/packager/backend/authorization-code.mjs` run → updates
  `aurora-catalyst-cli/templates/backend/packages/authorization-code/`. The installer
  (`installers/authorization-code.ts`) may need an env note (`OAUTH_APPLICATION_CODE` becomes the
  application code).
- **Live instance**: `aurora-app1` BFF patched directly; env reviewed
  (`OAUTH_APPLICATION_CODE=aurora`, `OAUTH_APPLICATION_SECRET`, `OAUTH_HUB_SERVER_URL`).
- **Config/contract**: the satellite↔hub wire contract changes (PKCE + `/token`); the
  browser-facing `/auth/*` BFF surface is unchanged for the frontend (still `/auth/login`,
  `/auth/token`, `/callback` round-trip).
- **Out of scope (explicit follow-up)**: removing the satellite frontend's local login UI
  (`/auth/sign-in`, `/sign-up`) + a guard-launcher that bounces to the hub. Not needed for
  the Authorization Code round-trip to function.
