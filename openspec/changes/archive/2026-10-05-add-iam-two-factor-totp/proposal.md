## Why

`IamUser` already declares `isTwoFactorAuthenticationEnabled` and `twoFactorAuthenticationSecret`, but no
flow reads them: a user with the flag set still signs in with the password alone (measured 2026-09-29,
task T-220). Milestone m-25 hardens IAM access, and the single sign-in convergence point delivered by
T-228 (`OAuthCompleteSignInService`) is the place a second factor was designed to plug into.

## What Changes

- **TOTP second factor (RFC 6238)** computed with `node:crypto`, no new backend dependency: 160-bit
  random secret, base32, HMAC-SHA1, 6 digits, 30 s period, ±1 step window.
- **Capability switch**: one backend environment variable enables the whole capability; it is the only
  source of the flag. Disabled, sign-in behaves exactly as today, the SPA offers no activation and the
  forced policy has no effect.
- **Per-user opt-in from the profile**: an authenticated user generates a secret, sees it as a QR code
  (`otpauth://` URI), activates 2FA after validating a first code, receives ten one-shot recovery codes,
  can regenerate them, and can disable 2FA with a valid code while the forced policy is off.
- **Two-step sign-in**: `POST /api/o-auth/sign-in` keeps answering 204 with the `hub_session` cookie for
  a user without 2FA. For a user with 2FA it answers the next step plus a short-lived, single-use
  challenge and sets no cookie; new endpoints verify the TOTP or recovery code and only then create the
  hub session through the existing convergence point.
- **Forced policy**: a `tools` key-value BOOLEAN key (seeded `false` at boot) makes every USER account
  without 2FA enrol inside the sign-in, before any hub session. It applies from the next sign-in; live
  sessions are not revoked.
- **Hardening**: the secret is encrypted at rest; a code is never accepted twice; repeated wrong codes
  lock the second-factor step temporarily, with counters separate from the password lockout; recovery
  codes and the sign-in challenge are stored only as hashes.
- **Administrator reset**: a "Reset 2FA" action on the account form, confirmed in a dialog, calls a
  dedicated command guarded by its own permission; it clears the flag, the secret, the recovery codes
  and the 2FA counters, and revokes no session.
- **BREAKING (API)**: `isTwoFactorAuthenticationEnabled` and `twoFactorAuthenticationSecret` leave the
  generic user create/update inputs and DTOs (REST and GraphQL); the dedicated 2FA operations become
  their only write paths. Existing rows are normalized to "2FA off" by the migration.
- **BREAKING (frontend port)**: `AuthenticationService.signIn` resolves the sign-in outcome (session
  established, or the second-factor step to show) instead of a bare boolean.

## Capabilities

### New Capabilities

- `iam-two-factor-authentication`: TOTP algorithm, secret storage, code reuse protection, second-factor
  lockout, recovery codes, the sign-in challenge, the capability switch, the forced policy, the
  self-service enrollment/activation/deactivation/status operations and the administrator reset.

### Modified Capabilities

- `oauth-hub-session`: the credentials sign-in no longer always creates the session; a 2FA user gets a
  second step, the new second-factor endpoints share the Origin check and the throttling, and the second
  factor converges on the same session-creation point.
- `frontend-local-provider-login`: the login form resolves the sign-in outcome and gains the code step
  and the forced-enrollment step.
- `frontend-account-profile`: a dedicated "2FA" section of the profile dialog holds the two-factor management (activation with QR,
  recovery codes, regeneration, deactivation).
- `iam-account-form`: the form never writes the 2FA fields and offers the administrator reset action.

## Business rules affected

### Existentes

- BR-IAM-USER-001 — deroga (the TOTP secret stops being stored verbatim: it becomes an `encrypted` field, still masked on every read; replaced by a successor rule declared below).
- BR-IAM-USER-002 — mantiene (the new masked columns are covered by the same query guard; no new named exemption is needed because the challenge is located by user id).
- BR-IAM-USER-003 — mantiene (the password lockout and its counters are untouched; the second factor keeps its own counters).
- BR-IAM-USER-004 — mantiene (the password verification keeps one asynchronous bcrypt comparison on every path).
- BR-OAUTH-HUBSESSION-008 — deroga (a correct password no longer always yields a session: a 2FA user gets a challenge first; replaced by a successor rule declared below).
- BR-OAUTH-HUBSESSION-007 — extiende (the same Origin allowlist check guards the second-factor endpoints, which also set the cookie).
- BR-IAM-ACCOUNT-009 — extiende (the self-service 2FA operations act only on the token account and need no permission, like the three listed operations).
- BR-IAM-ACCOUNT-008 — mantiene (the reservation covers update and delete; the administrator 2FA reset is a separate operation with its own permission and also applies to accounts with `managedBy`).
- BR-IAM-ACCOUNT-006 — mantiene (activating, disabling or resetting 2FA revokes no token or session).

### Nuevas

- en `iam/user` — Los campos sensibles del usuario se enmascaran en toda lectura; el secreto TOTP se guarda cifrado y los códigos de recuperación y el reto de inicio de sesión solo como hash (sucesora de BR-IAM-USER-001)
- en `iam/user` — Un código TOTP se acepta una sola vez: se rechaza todo paso de tiempo igual o anterior al último aceptado
- en `iam/user` — Tras N códigos de segundo factor fallidos el paso se bloquea temporalmente, con contadores propios separados del bloqueo de contraseña
- en `iam/user` — Diez códigos de recuperación de un solo uso, mostrados una única vez y guardados como hash; usar uno lo elimina
- en `iam/user` — El titular activa el 2FA solo tras validar un primer código y lo desactiva solo con la política obligatoria apagada y un código válido
- en `iam/user` — Con la política obligatoria activa, un usuario sin 2FA que inicia sesión con contraseña se da de alta dentro del login antes de tener sesión
- en `iam/user` — Con la variable de capacidad desactivada el login no pide código, el perfil no ofrece el 2FA y la política obligatoria no tiene efecto
- en `iam/account` — El restablecimiento del 2FA por un administrador exige su propio permiso, borra secreto, códigos y contadores, y no revoca sesiones
- en `o-auth/hub-session` — La sesión de un usuario con 2FA nace en el punto de convergencia solo tras verificar su código con un reto de un solo uso y vida corta (sucesora de BR-OAUTH-HUBSESSION-008)

## Harness rules applicable

- HR-BRIDGES-002 — COMPLY: o-auth reaches the IAM 2FA state only through a new consumer port in
  `@bridges/o-auth/second-factor/ports/`, implemented by an adapter in `@bridges/iam/user/adapters/`
  and wired in `@bridges/providers/` + `BridgesModule`; `@app/o-auth` never imports `@app/iam`.
- HR-BARRELS-002 — COMPLY: the new `@bridges/o-auth/second-factor` barrel exports only the port and
  token; the adapter is exported only from `@bridges/iam/user/adapters/index.ts`.
- HR-BARRELS-004 — COMPLY: cross-module imports go through module barrels or public sub-barrels.
- HR-PORTS-001 — COMPLY: the frontend `AuthenticationService` port in `@aurora` grows IAM-free methods
  and types; the shared enrollment component in `@aurora/modules/authentication` is presentational and
  holds no IAM query.
- HR-CODEGEN-001 — COMPLY: `blueprint/iam/user.aurora.yaml` and `blueprint/iam/account.aurora.yaml` are
  edited first, `catalyst generate --force` regenerates them, and generated files are edited in place
  and reconciled through `.origin`.
- HR-MODULES-001 — COMPLY: the self-service and reset operations are `additionalApis` of the existing
  `iam/account` module; no parallel module.
- HR-FLOWS-001 — COMPLY: the second-factor endpoints are controllers of the existing o-auth `flows`
  barrel, each calling one handler under `@app/o-auth/flows/application/sign-in/`; no dedicated module.
- HR-MODGRAPH-001 — COMPLY: `authentication.module.ts` is not touched.
- HR-PERSISTENCE-001 — COMPLY: no update-by-id delta is computed by these operations; the 2FA writes
  are explicit column patches inside one repository transaction.
- HR-ACL-001 — COMPLY: handlers and adapters type against `@api/graphql`, never `as unknown as`.
- HR-ARTIFACTS-001 — COMPLY: the CLI template mirror is regenerated by the packager after the rules are
  promoted, and its drift gate stays green.

## Impact

- **Schema**: `blueprint/iam/user.aurora.yaml` (secret → `encrypted` + `readOnly`, flag → `readOnly`, new
  columns for the last accepted step, the 2FA counters, the recovery codes and the sign-in challenge);
  `blueprint/iam/account.aurora.yaml` (new `additionalApis`); one Drizzle migration that also resets every
  existing row to "2FA off".
- **Backend IAM**: TOTP function, repository transaction, self-service and reset handlers, new
  permission `iam.account.resetTwoFactor`, a new `@api/iam/iam.seeder.ts` seeding the policy key, i18n
  errors in `backend/src/i18n/{en,es}/iam.json`; the three writers that set the 2FA fields today
  (`iam-bootstrap.seeder.ts`, `iam-create-account.handler.ts`,
  `business-partner-portal-iam-provisioning.service.ts`) stop sending them.
- **Backend o-auth**: sign-in handler/controller contract, three new endpoints, the second-factor port.
- **Frontend**: `AuthenticationService` port and adapters, login form, a shared enrollment component,
  profile "2FA" section, account form reset action, `auth` and `iam` i18n catalogs, one QR-encoding
  dependency.
- **Configuration**: `IAM_TWO_FACTOR_ENABLED`, `IAM_TWO_FACTOR_MAX_ATTEMPTS`,
  `IAM_TWO_FACTOR_LOCK_SECONDS`, `IAM_TWO_FACTOR_ISSUER`; key-value `iam.twoFactor.required`.
- **Security gate**: the diff touches authentication (sign-in, guards, crypto, new public endpoints),
  so `/security-review` runs before the verification gate.
- **Non-goals**: a per-role 2FA requirement; revoking sessions on reset, activation or deactivation;
  WebAuthn or any factor other than TOTP and recovery codes.
