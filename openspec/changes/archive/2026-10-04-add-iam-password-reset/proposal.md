## Why

A user who forgets the password has no way back in: the `iam/user` module ships two generated
`additionalApis` (`forgot-password`, `reset-password`) whose handlers return `true` and do nothing, and
the sign-in screen's "Forgot password?" link points at the page itself. Recovery today needs an
administrator to set a password by hand.

## What Changes

- **New public REST endpoint `POST iam/user/forgot-password`** (body `{ email }`, no `@Auth`). For an
  active account with that email it stores the SHA-256 hash of a fresh high-entropy token in
  `IamUser.rememberToken`, with an expiry instant, and emails the link
  `OAUTH_SIGN_IN_FRONTEND_URL + /auth/reset-password/<token>`. The answer is identical, and the
  synchronous work equivalent, whether or not the email exists; the email is sent without being
  awaited.
- **New public REST endpoint `POST iam/user/reset-password`** (body `{ token, password }`, no `@Auth`).
  It consumes the token atomically (single use, not expired, not superseded) and, in the same write,
  stores the new password hash, clears the link and unlocks the account; then it revokes every token
  and session of the account. A used, expired, superseded or unknown token is refused with the
  translated error `iam.error.invalidPasswordResetToken`.
- **Both endpoints are rate limited** per client (`THROTTLE_IAM_PASSWORD_RESET_LIMIT` /
  `THROTTLE_IAM_PASSWORD_RESET_TTL_MS`, default 5 per 60 s). Link lifetime is
  `IAM_PASSWORD_RESET_TOKEN_TTL_MINUTES` (default 60).
- **New field `IamUser.rememberTokenExpiresAt`** (`dateTime`, nullable, server-written) in
  `blueprint/iam/user.aurora.yaml`, with its drizzle migration. One live link per user: a new request
  overwrites the previous hash.
- **BREAKING (unused surface)**: the generated GraphQL mutations `iamForgotPasswordUser` and
  `iamResetPasswordUser` are removed, together with their resolvers, and the resolvers are listed in
  `excludedFiles`. The two operations accept dedicated DTOs instead of `IamUpdateUserByIdDto`. Neither
  mutation had a consumer.
- **Frontend**: new screens `/auth/forgot-password` and `/auth/reset-password/:token` beside
  `sign-in`, linked from the login form; `AuthenticationService.forgotPassword` / `resetPassword`
  implemented over REST in the Aurora adapter (the client no longer sends an `origin`).
- **Docs**: the stale `rememberToken` flow in `blueprint/iam/CONTEXT.md` and the field description in
  `blueprint/iam/user.aurora.yaml` are rewritten to the implemented flow; the new environment variables
  are documented in `backend/README.md`.

## Capabilities

### New Capabilities

- `iam-password-reset`: self-service password recovery for a user without a session — link request,
  token storage and lifetime, single-use consumption, non-enumerating response, account unlock and
  session revocation on success, rate limiting, and the two frontend screens.

### Modified Capabilities

None.

## Business rules affected

### Existentes

- mantiene BR-IAM-USER-001 — `rememberToken` stays `type: secret`, masked on every API read; what is
  now persisted in it is the hash of the token, never the token.
- extiende BR-IAM-USER-002 — the reset consumption is the first `iam/user` flow that filters by a
  masked property (`rememberToken`); it does so through a nominated `unsafeAllowMaskedPropertyQuery`
  exemption, which BR-IAM-USER-002 already admits. No existing case changes; the exemption is recorded
  in the new sibling rule on the reset link.
- extiende BR-IAM-USER-003 — a successful password reset becomes a second path, besides a successful
  login, that clears `failedLoginAttempts` and `lockedUntil` (new sibling rule).
- mantiene BR-IAM-USER-004 — the credential verifier is untouched; the equal-time guarantee of the
  link request is a separate new rule.
- mantiene BR-IAM-ACCOUNT-006 — the reset is one more "new password" write and calls
  `IAM_ACCOUNT_SESSION_REVOKER` after the write, in the same request.

### Nuevas

- en `iam/user` — Un único enlace de restablecimiento vivo por usuario: solo se guarda el hash SHA-256 del token, caduca y se consume una sola vez de forma atómica
- en `iam/user` — La solicitud de restablecimiento no revela si el email existe: misma respuesta y mismo trabajo síncrono, y el correo sale sin esperarlo
- en `iam/user` — Un restablecimiento correcto desbloquea la cuenta en la misma escritura que la contraseña y revoca todos sus tokens y sesiones

## Harness rules applicable

- HR-CODEGEN-001 — COMPLY: generated files (`iam-user.graphql`, the two handlers and controllers, the
  module barrels, the frontend `user.graphql.ts`) are edited in place; regenerations are reconciled
  through `.origin` per hunk, and the resolvers are dropped through `excludedFiles`, not by deleting
  them behind the generator's back.
- HR-BARRELS-002 — COMPLY: no `@bridges` barrel changes; the reset handler imports only the
  `IAM_ACCOUNT_SESSION_REVOKER` port token from `@bridges/iam/account-session/index.js`, never an
  adapter.
- HR-BARRELS-004 — COMPLY: new DTOs, handlers and the hash function are exported through their module
  barrels and imported by barrel, not by deep path into another module.
- HR-FLOWS-001 — COMPLY: no hand-written protocol flow is created; both operations stay the
  aggregate's declared `additionalApis` under `@api/iam/user/` and `@app/iam/user/`.
- HR-PERSISTENCE-001 — COMPLY: the two new writes set explicit columns in conditional statements; no
  handler computes a delta, so no `Obj.diff` is involved.
- HR-ACL-001 — COMPLY: no `as unknown as` cast; payloads are plain DTO/interface types and rows come
  from the repository's own `returning` shape.
- HR-BRIDGES-002 — COMPLY: the only cross-BC behaviour (session revocation) goes through the existing
  `IAM_ACCOUNT_SESSION_REVOKER` port; the token hash function is iam-local and does not import
  `o-auth`'s `oAuthHashRefreshToken`. The regenerated `iam-user.field-schema.ts` keeps its E1 shape.
- HR-PORTS-001 — COMPLY: frontend consumers keep injecting the `AuthenticationService` port; the two
  REST calls live in the existing `AuthenticationAuroraAdapterService` as plain HTTP with no import of
  the app's `iam/user` data-access module.

## Impact

- **Backend** — `blueprint/iam/user.aurora.yaml`; regenerated `iam/user` module (field schema, drizzle
  schema, DTOs, payload types, GraphQL SDL); new migration under
  `backend/src/database/migrations/drizzle/`; `iam-drizzle-user.repository.ts` (two hand-maintained
  methods); the two handlers, two controllers and two new DTOs; `@app/iam/shared/functions/` (token
  hash); `backend/src/i18n/{en,es}/iam.json`; `backend/src/@api/graphql.ts` (regenerated types).
- **Tooling contracts** — `scripts/contracts/masked-property-guard.test.ts` (reviewed exemption
  allowlist) and `scripts/contracts/iam-self-service-i18n.test.ts` (new `iam.error.*` key).
- **Frontend** — `frontend/src/app/domains/auth/` (routes, two screens, login link);
  `frontend/src/@aurora/modules/authentication/` (port signature, adapter, disabled adapter, stale
  note); `frontend/public/i18n/{auth,iam}/{en,es}.json`; regenerated `frontend/src/app/aurora.types.ts`
  and the `iam/user` `user.graphql.ts` documents.
- **Configuration** — new env vars `IAM_PASSWORD_RESET_TOKEN_TTL_MINUTES`,
  `THROTTLE_IAM_PASSWORD_RESET_LIMIT`, `THROTTLE_IAM_PASSWORD_RESET_TTL_MS`; reuses
  `OAUTH_SIGN_IN_FRONTEND_URL`. Requires the mailer (`MAILER_ENABLED=true`), which every boot already
  needs.
- **Docs** — `blueprint/iam/CONTEXT.md`, `backend/README.md`.
