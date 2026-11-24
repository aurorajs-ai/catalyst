## Context

See proposal.md (Why) for the motivation. The current state that shapes the approach:

- **Sign-in chain.** The SPA starts PKCE → `GET /api/o-auth/authorize` → 302 to
  `/auth/sign-in?continue=…` → `POST /api/o-auth/sign-in` → `OAuthSignInHandler.main`
  (`backend/src/@app/o-auth/flows/application/sign-in/o-auth-sign-in.handler.ts:30-40`) →
  `CREDENTIAL_VERIFIER.verify` → `OAuthCompleteSignInService.main(accountId)`, the only creator of
  `o_auth_session` rows (BR-OAUTH-HUBSESSION-008) → the controller checks `Origin` first
  (`o-auth-sign-in.controller.ts:40-53`, BR-OAUTH-HUBSESSION-007), throttles (`:8-9,33-34`) and sets the
  cookie (`:66`) → the SPA navigates to `continue` → `/authorize` mints the code.
- **Cross-BC boundary.** The credential verifier port answers only `{ accountId }`
  (`@aurora/modules/authentication/domain/ports/credential-verifier.port.ts`, adapter
  `@bridges/iam/user/adapters/iam-credential-verifier.adapter.ts`). `@app/o-auth` must reach IAM data
  only through a port under `@bridges/` (HR-BRIDGES-002).
- **IamUser today.** `isTwoFactorAuthenticationEnabled` (boolean, default false) and
  `twoFactorAuthenticationSecret` (`secret`, varchar(32), stored verbatim per BR-IAM-USER-001) exist in
  `blueprint/iam/user.aurora.yaml:69-80` but nothing reads them. Both are writable through the generic
  create/update inputs, and three writers set them to `false`/`null`:
  `@api/iam/iam-bootstrap.seeder.ts:252-253`, `@app/iam/account/application/create/iam-create-account.handler.ts:234-235`,
  `@app/business-partner-portal/shared/services/business-partner-portal-iam-provisioning.service.ts:592`.
  The admin account form carries the flag (`account-form.component.ts:80,576`).
- **Reusable patterns already measured in this repo.** Atomic lockout counters
  (`iam-drizzle-user.repository.ts:54-86`, BR-IAM-USER-003); a hashed single-use token on the user row
  (`rememberToken`, BR-IAM-USER-006); the `encrypted` YAML type (RSA-wrapped AES-256-GCM via
  `Crypt.encryptWithAuroraPublicKey`, `text` column, masked on read, used by
  `business-partner-portal/legal-entity.mailboxCredentials`); key-value seeding through
  `TOOLS_KEY_VALUE_SEEDER` (`@api/o-auth/o-auth.seeder.ts`); self-service operations as `additionalApis`
  of `iam/account` (`update-me`, `change-password-me`, `me-avatar`, BR-IAM-ACCOUNT-009).
- **Packaging.** `iam`, `o-auth` and `tools` always ship together (the `identity` meta-package,
  `packages/cli/src/generator/domain/config.ts:462`), so IAM may depend on the `tools` key-value ports
  the way o-auth already does. `frontend/src/app/domains/auth` ships with the application template;
  the profile and the account form ship with the IAM package.
- **No QR encoder exists** in either workspace (measured: no `qr*` package in `frontend/package.json`,
  `backend/package.json` or the pnpm store).

## Goals / Non-Goals

**Goals:**

- One place verifies a second factor (IAM), one place creates sessions (o-auth convergence point), and
  the port between them speaks o-auth's vocabulary.
- Every second-factor write for one user is serialized, so reuse protection, recovery-code consumption,
  challenge consumption and lockout cannot race.
- Users without 2FA, and every user while the capability is off, see byte-identical sign-in behavior.

**Non-Goals:**

- A per-role requirement, session revocation on reset/activation/deactivation, WebAuthn or other
  factors (proposal Non-goals).
- Invalidating a pending challenge when the password changes: the attacker still needs the second
  factor, and a deactivation is already covered by the active-account check at verification.
- A new table or module for 2FA state (would be an architectural artifact; the user row holds it).

## Decisions

### D1 — TOTP engine: a pure IAM function on `node:crypto`

A pure function module `@app/iam/shared/functions/iam-totp.function.ts` (precedent:
`iam-hash-password-reset-token.function.ts`) implements base32 encode/decode (RFC 4648, no padding),
secret generation (`randomBytes(20)`), HOTP/TOTP (RFC 4226/6238: HMAC-SHA1, dynamic truncation,
6 digits, 30 s), `matchStep(secret, code, nowSeconds)` returning the matching step within ±1 or `null`
(constant-time compare per candidate), and the `otpauth://` URI builder. Reference design:
`MfaService` of `@nestjs/authentication`.

- *Alternative — add `@nestjs/authentication`*: rejected (closed with the human): v0.0.1, does not
  export its otp util nor `SecretCipher`.
- *Alternative — `otplib`/`speakeasy`*: rejected; ~80 lines of well-specified crypto with RFC test
  vectors do not justify a supply-chain dependency on the authentication path.

### D2 — Secret at rest: YAML type `encrypted` + `readOnly`, encrypted explicitly by the 2FA writer

`twoFactorAuthenticationSecret` changes from `secret` (varchar 32) to `encrypted` (always a `text`
column; `maxLength: 32` still bounds the plaintext) and gains `readOnly: true`. The type gives masking on
every read, the masked-property query guard (BR-IAM-USER-002) and the column shape declaratively.
Because `readOnly` makes the field-schema pipeline reject the key (400), the dedicated 2FA writer
cannot rely on `@Sanitize` to encrypt; it calls `Crypt.encryptWithAuroraPublicKey` itself and writes the
ciphertext through a hand-written repository method, and verification calls
`Crypt.decryptWithAuroraPrivateKey` on the raw row (the documented server-side recovery path of the
`encrypted` type). This derogates BR-IAM-USER-001 (verbatim storage) — a semantic change, so a successor
rule is declared instead of editing it in place.

- *Alternative — keep `secret` and encrypt by hand*: rejected; the schema would lie about what the
  column holds and the column would stay too short for the ciphertext.

### D3 — IamUser columns (all `readOnly`, written only by the 2FA operations)

| Property | Type | Purpose |
| --- | --- | --- |
| `isTwoFactorAuthenticationEnabled` | boolean (existing) + `readOnly` | 2FA active |
| `twoFactorAuthenticationSecret` | `encrypted` (was `secret`) | pending or active secret |
| `twoFactorAuthenticationLastUsedStep` | bigint, nullable | last accepted TOTP step (reuse protection) |
| `twoFactorAuthenticationFailedAttempts` | int, default 0 | second-factor failure counter |
| `twoFactorAuthenticationLockedUntil` | dateTime, nullable | second-factor lock instant |
| `twoFactorAuthenticationRecoveryCodes` | `secret`, maxLength 1022, nullable | JSON array of SHA-256 hex digests |
| `twoFactorAuthenticationChallengeHash` | `secret`, maxLength 64, nullable | SHA-256 of the live sign-in challenge verifier |
| `twoFactorAuthenticationChallengeExpiresAt` | dateTime, nullable | challenge expiry (database clock) |

`readOnly` removes every one of them from the generic create/update inputs and DTOs (decision 4 closed
with the human), which is the declarative way to make the dedicated operations the only writers. The
three current writers stop sending the flag and the secret (the column defaults already give
`false`/`null`).

- *Recovery codes as `jsonb` (the orchestrator's default)*: rejected. No masked JSON type exists
  (`MASKED_PROPERTY_TYPES` = `secret`, `password`, `encrypted`), so a `jsonb` column would return the
  digests on every admin read and in every generated fragment. A `secret` column holding the JSON text
  is masked, unreferenceable from the query DSL, and — because writes are serialized by D5 — loses
  nothing from not having atomic `jsonb` operators.
- *A new `iam_user_recovery_code` table*: rejected; a new module is an architectural artifact.

### D4 — The sign-in challenge: a split token stored hashed on the user row

The challenge is `<userId>.<verifier>`, where `verifier` is 32 random bytes in base64url. Only
`SHA-256(verifier)` is stored (`twoFactorAuthenticationChallengeHash`) with an expiry of now + 10 minutes
(a constant: the forced enrollment needs time to install an authenticator app). Verification loads the
user by the id part (no predicate on a masked column, so no new named exemption in
`scripts/contracts/masked-property-guard.test.ts`) and compares the digest with `timingSafeEqual` inside
the D5 transaction. One live challenge per user (a new password sign-in overwrites it, like
`rememberToken`); consumed on success, kept on a wrong code (retries bounded by the lockout); refused
when the account is no longer active. It is never a session: nothing but the three second-factor
endpoints accepts it.

- *Signed JWT (`JWT_SIGNER`, `typ: two-factor-challenge+jwt`)*: rejected. Stateless means replayable
  within its TTL; making it single-use needs a stored `jti`, i.e. the same column plus a signature.
- *Opaque token looked up by its hash (the `rememberToken` shape)*: rejected; it needs a predicate on a
  masked column and therefore a new reviewed exemption — more surface for no gain once the id travels
  inside the token. The id is not secret: the client already proved the password.
- *A row in `o_auth_session` with a pending flag*: rejected; a pending proof is not a session, and
  `oauth-hub-session` fixes that table's columns and writers.

### D5 — Every second-factor verification is one transaction with a row lock

A hand-written method on `IamDrizzleUserRepository` runs `db.transaction`, reads the user row
`SELECT … FOR UPDATE` by id (Drizzle `1.0.0-rc.4` exposes `.for('update')`, measured in
`pg-core/query-builders/select.d.ts:609`), hands the raw state to a pure decision function
(`@app/iam/shared/functions/iam-two-factor-decision.function.ts`) and writes the resulting column patch
before commit. The decision function owns, in order: challenge check (when one is presented) → lock
check (locked → `locked`, nothing counted) → code match (TOTP step > last used step, or recovery digest
present) → on failure count the attempt and lock at `IAM_TWO_FACTOR_MAX_ATTEMPTS` → on success reset the
counters, store the step / remove the recovery digest / clear the challenge, plus the operation's own
patch (activate, disable, regenerate, enable after enrollment). Pure decision + thin transaction keeps the
rules unit-testable without a database.

- *Conditional `UPDATE … WHERE` per concern (the `reserveLoginAttempt` shape)*: rejected for this case:
  removing one recovery digest atomically would need a compare-and-swap predicate on a masked column,
  and the challenge, step and counter would need several statements that can interleave.
- This is the first `FOR UPDATE` in the backend; the e2e suite proves it under concurrency (D13).

### D6 — Cross-BC port `OAUTH_SECOND_FACTOR`, implemented by IAM (HR-BRIDGES-002, HR-BARRELS-002)

The consumer (o-auth) declares the port in `@bridges/o-auth/second-factor/ports/`
(`o-auth-second-factor.port.ts` + `.token.ts`, barrel exporting only contracts); IAM implements it in
`@bridges/iam/user/adapters/iam-second-factor.adapter.ts` (exported from that adapters barrel);
`@bridges/providers/o-auth-second-factor.bridge.ts` binds it with `useExisting`, and `BridgesModule`
registers and exports the token. Surface, in o-auth's vocabulary:

```ts
begin(accountId): Promise<{ step: 'none' } | { step: 'totp' | 'enroll'; challenge: string }>;
verify(challenge, proof: { code: string } | { recoveryCode: string }): Promise<OAuthSecondFactorOutcome>;
startEnrollment(challenge): Promise<{ status: 'started'; otpauthUri: string; secret: string } | { status: 'invalid-challenge' }>;
confirmEnrollment(challenge, code): Promise<OAuthSecondFactorOutcome & { recoveryCodes?: string[] }>;
// OAuthSecondFactorOutcome = { status: 'accepted'; accountId } | { status: 'invalid-code' | 'locked' | 'invalid-challenge' }
```

`begin` owns the whole "does this sign-in need a second factor?" decision (capability switch, user flag,
forced policy, account type), so o-auth holds no 2FA policy.

- *Extend `ICredentialVerifier` in `@aurora` with a step*: rejected; it would push a BC concern into
  the framework port (HR-PORTS-001) and still need a second port for verification.

### D7 — Sign-in contract and the three new endpoints (HR-FLOWS-001)

`OAuthSignInHandler` calls `begin(accountId)` after the credential verifier: `none` → convergence point
→ 204 + cookie (unchanged); otherwise it returns `{ step, challenge }` and the controller answers 200
JSON with `Cache-Control: no-store` and no cookie. Three controllers join the existing flows barrel,
each calling one handler under `@app/o-auth/flows/application/sign-in/`:

| Endpoint | Handler | Success |
| --- | --- | --- |
| `POST /api/o-auth/sign-in/two-factor` | `OAuthSignInTwoFactorHandler` | `verify` → convergence → 204 + cookie |
| `POST /api/o-auth/sign-in/two-factor/enrollment` | `OAuthStartTwoFactorEnrollmentHandler` | 200 `{ otpauthUri, secret }` |
| `POST /api/o-auth/sign-in/two-factor/enrollment/confirmation` | `OAuthConfirmTwoFactorEnrollmentHandler` | `confirmEnrollment` → convergence → 200 `{ recoveryCodes }` + cookie |

Outcomes map to OAuth-style bodies `{ error, error_description }`: `invalid_challenge`, `invalid_code`,
`two_factor_locked` (HTTP 400), `invalid_request` for a malformed body. The SPA maps `error` to its own
`auth.signIn.errors.*` keys, the same way it maps `invalid_grant` today, so no backend `translation` key
is involved on this path. The Origin check is lifted from the sign-in controller into one helper
(`oAuthAssertAllowedOrigin`, beside `oAuthIsAllowedOrigin` in `@app/o-auth/shared/functions`) that all
four controllers call first; each controller carries the same `@Throttle` budget
(`THROTTLE_OAUTH_SIGN_IN_*`). `OAuthCompleteSignInService` stays the only caller of `createSession`.

### D8 — Capability switch, forced policy and lockout configuration

- `IAM_TWO_FACTOR_ENABLED`: read through `ConfigService`; only the string `true` enables. One function
  (`iamIsTwoFactorAvailable`) is the single reader, used by `begin`, the self-service handlers and the
  status query.
- `iam.twoFactor.required`: `tools` key-value, type BOOLEAN, seeded `false` with a fixed UUID through
  `TOOLS_KEY_VALUE_SEEDER` from a new `@api/iam/iam.seeder.ts` (shape of `@api/o-auth/o-auth.seeder.ts`;
  `keyValues` exported from `@app/iam/iam.seed.ts`; `conflictUpdateFields` never includes `value`).
  Read at `begin` and by the deactivation/status handlers via `TOOLS_KEY_VALUE_CONFIG`; `null` → false.
- `IAM_TWO_FACTOR_MAX_ATTEMPTS` (5) and `IAM_TWO_FACTOR_LOCK_SECONDS` (900): own counters, same semantics
  as BR-IAM-USER-003 but separate columns, so a second-factor failure never touches the password lock.
- `IAM_TWO_FACTOR_ISSUER` (default `Aurora`): the `otpauth://` issuer label shown by authenticator apps.

### D9 — Recovery codes

Ten codes of 16 base32 characters (80 bits each), displayed as `XXXX-XXXX-XXXX-XXXX`. 80 bits make
unsalted SHA-256 safe against offline guessing and keep verification to one hash comparison per stored
digest (bcrypt over ten digests per attempt would cost ~10 × 100 ms). Input is normalized (upper-case,
spaces and dashes stripped) before hashing. Regeneration requires a TOTP code — not a recovery code —
because it replaces the very set a stolen recovery code would belong to.

### D10 — Self-service and administrator operations (HR-MODULES-001)

`additionalApis` on `blueprint/iam/account.aurora.yaml`, generated then refined (catalyst-handler-composer):

| Path | Kind | Auth |
| --- | --- | --- |
| `iam/account/me-two-factor` | query → `{ isAvailable, isRequired, isEnabled, remainingRecoveryCodes }` | `@Auth()` |
| `iam/account/enroll-two-factor-me` | mutation → `{ otpauthUri, secret }` | `@Auth()` |
| `iam/account/activate-two-factor-me` | mutation `(code)` → `{ recoveryCodes }` | `@Auth()` |
| `iam/account/disable-two-factor-me` | mutation `(code \| recoveryCode)` → Boolean | `@Auth()` |
| `iam/account/regenerate-two-factor-recovery-codes-me` | mutation `(code)` → `{ recoveryCodes }` | `@Auth()` |
| `iam/account/reset-two-factor` | mutation `(id)` → Boolean | `@Auth('iam.account.resetTwoFactor')` |

Self-service handlers take the target from `@CurrentAccount()` only (BR-IAM-ACCOUNT-009) and reuse the
D5 repository method. The reset does not call the `managedBy` guard (it is not an account update,
BR-IAM-ACCOUNT-008) and revokes nothing (BR-IAM-ACCOUNT-006 untouched). The permission
`iam.account.resetTwoFactor` is added to `iam.seed.ts` with `roleIds: []` (assignment stays manual).
Errors carry `translation: 'iam.error.<name>'` in both backend locales
(`twoFactorUnavailable`, `twoFactorAlreadyEnabled`, `twoFactorNotEnrolled`, `twoFactorNotEnabled`,
`twoFactorRequired`, `invalidTwoFactorCode`, `twoFactorLocked`) and are added to the frontend `iam`
catalog and to `SELF_SERVICE_ERROR_KEYS` in `scripts/contracts/iam-self-service-i18n.test.ts`.

- *Extend `iamMeAccount` with the status (the orchestrator's default)*: rejected after measuring.
  `iamMeAccount` returns the cached principal as an `IamAccount` with no database read
  (`iam-me-account.handler.ts`); availability and policy are not account columns, so they would need
  non-column fields on the shared `IamAccount` output type (visible in every account read) or a principal
  that goes stale when the operator flips the policy. A dedicated status query reads the live values and
  leaves `iam-me-account` untouched.

### D11 — Frontend

- **Port (HR-PORTS-001).** `AuthenticationService.signIn` resolves
  `SignInOutcome = { status: 'signed-in' } | { status: 'second-factor'; step: 'totp' | 'enroll'; challenge }`;
  new methods `verifySecondFactor`, `startTwoFactorEnrollment`, `confirmTwoFactorEnrollment`
  (REST, `withCredentials`). Implemented in `authentication-aurora-adapter.service.ts` and stubbed in
  `authentication-disabled.service.ts`. Types live in `authentication.types.ts`, free of IAM.
- **Login form** (`app/domains/auth/sign-in/login-form.ts`): a step signal
  `credentials | code | enroll | recovery-codes`; the challenge lives only in a component signal;
  loading via `finalize` (existing rule); inline errors `auth.signIn.errors.InvalidCode`,
  `TwoFactorLocked`, `ChallengeExpired`.
- **Shared enrollment component**: presentational, in
  `@aurora/modules/authentication/components/two-factor-enrollment/` (precedent:
  `@aurora/modules/dashboard/components/`), exported from the module barrel; inputs `otpauthUri`,
  `secret`, `recoveryCodes`, `error`, `loading`; outputs `codeSubmitted`, `done`; own `auth` scope keys
  `auth.twoFactor.*`. Both the login (application template) and the profile (IAM package) can import it
  because `@aurora` ships with the application.
- **QR rendering**: one frontend dependency, `qrcode`, used as `toDataURL(otpauthUri)` into an `<img>`
  (Angular's URL sanitizer allows `data:image/png`); the secret is also shown as text for manual entry
  and as the image's accessible alternative. The backend stays dependency-free.
- **Profile** (`account-profile-security.component.ts` + dialog): a two-factor block fed by the status
  query; GraphQL documents in the IAM account data-access.
- **Account form**: drops `isTwoFactorAuthenticationEnabled` from the user form model and payload; adds
  the permission-gated "Reset 2FA" action with a confirmation dialog.

### D12 — Migration

1. YAML edits → `catalyst generate back module --name=iam/user --force` and `iam/account`, then the
   front modules → `.origin` reconciliation one file at a time (catalyst-cli).
2. `pnpm db:generate --name iam-user-two-factor-totp`: column type change to `text` and the new columns.
3. `pnpm db:generate --name reset-iam-user-two-factor-state --custom`: sets
   `is_two_factor_authentication_enabled = false` and `two_factor_authentication_secret = NULL` on every
   row. No flow ever wrote a usable secret, any existing value is unencrypted (would not decrypt), and a
   flag set from the admin form without a secret would lock its user out.

### D13 — Test strategy (TDD, test-first per task group)

- Backend unit (Vitest, scoped `npx vitest run <path>` from `backend/`, the task's declared command
  being `pnpm --filter aurora-back test src/@app/o-auth/`): RFC 6238/4226 vectors and base32 round
  trips for `iam-totp.function`; the decision function's full case table (lock, count, reuse, recovery
  consumption, challenge expiry/mismatch/inactive); the adapter's `begin` matrix (switch × flag × policy);
  o-auth handlers (convergence called once, never on failure); controllers (Origin first, 204 vs 200,
  no cookie on failure); self-service handlers (target from the token, error translations).
- Backend e2e (`backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts`,
  `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts`, run by the main session with
  `--maxWorkers=4`): encryption at rest, masking, the full two-step sign-in, forced enrollment, reuse,
  lockout, recovery code one-shot, concurrent submissions (D5), admin reset permission.
- Frontend (`npx ng test --include='<glob>/*.spec.ts' --watch=false` from `frontend/`): login step
  machine, enrollment component, profile block, account form payload and reset action.
- Contracts: `pnpm test:contracts` with the new `iam.error.*` keys.

## Risks / Trade-offs

- [Turning `IAM_TWO_FACTOR_ENABLED` off drops the second factor for users who had it] → Closed decision;
  documented in the env reference and in the successor rule; turning it back on restores it.
- [Rotating the OAuth RSA key pair makes every stored secret undecryptable] → Inherent to `encrypted`;
  the admin reset is the recovery path; document it next to the key-rotation note.
- [The SPA holds the challenge in memory; a reload loses it] → The user signs in again; a new challenge
  replaces the old one.
- [Clock skew beyond ±30 s rejects valid codes] → ±1 step window; server time is NTP-synced in hosting.
- [An abandoned enrollment leaves an encrypted pending secret] → Harmless (2FA inactive); the next
  enrollment overwrites it; the reset clears it.
- [A user who loses the device and every recovery code is locked out] → Administrator reset.
- [First `FOR UPDATE` in the codebase] → Covered by a concurrency e2e; the lock is held for one
  decryption and one HMAC.
- [`/security-review` scope] → Sign-in, crypto, new public endpoints: the security gate runs before the
  judges.

## Migration Plan

Deploy order: migrations (D12) run on boot with the release; `IAM_TWO_FACTOR_ENABLED` defaults to off,
so the release changes nothing visible until an operator sets it. Rollback: unset the variable (sign-in
returns to password-only immediately); the schema change is backward compatible with the previous code
except the widened column, which the previous code can still read.

## Open Questions

None that change the specs or the task breakdown. The choice of `qrcode` versus a zero-dependency
encoder can be revisited at install time if `pnpm`'s `minimumReleaseAge` or the audit refuses it; the
component contract does not change.
