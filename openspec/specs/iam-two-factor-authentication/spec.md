# iam-two-factor-authentication Specification

## Purpose

Gives IAM users a TOTP second factor: how it is switched on for the installation, how a user enrols,
activates and disables it, how codes and recovery codes are verified and protected, how a global policy
can make it mandatory, and how an administrator resets it.

## Requirements

### Requirement: One backend variable switches the whole capability

The capability SHALL be enabled only when the backend environment variable `IAM_TWO_FACTOR_ENABLED` is
`true`; any other value, or its absence, disables it. The backend is the only source of this flag: the
SPA never reads a flag of its own and learns availability from the backend. While the capability is
disabled, a password sign-in SHALL NOT ask for any second factor (even for a user whose 2FA is active),
the forced policy SHALL have no effect, the self-service enrollment, activation, deactivation and
recovery-code operations SHALL be refused with HTTP 400 and `translation: 'iam.error.twoFactorUnavailable'`,
and the status query SHALL report the capability as unavailable. The administrator reset stays
available, so stored state can be cleared whatever the switch says.

#### Scenario: Disabled capability signs a 2FA user in with the password alone

- **GIVEN** `IAM_TWO_FACTOR_ENABLED` is unset and a user whose 2FA is active
- **WHEN** the user signs in with the correct username and password
- **THEN** the response is HTTP 204 with a `hub_session` cookie, exactly as for a user without 2FA

#### Scenario: Disabled capability refuses enrollment

- **GIVEN** `IAM_TWO_FACTOR_ENABLED=false`
- **WHEN** an authenticated user calls the self-service enrollment operation
- **THEN** it is refused with HTTP 400 and `translation: 'iam.error.twoFactorUnavailable'` and nothing is written

#### Scenario: Disabled capability ignores the forced policy

- **GIVEN** `IAM_TWO_FACTOR_ENABLED=false` and the key `iam.twoFactor.required` set to `true`
- **WHEN** a user without 2FA signs in with the correct password
- **THEN** the session is created with no enrollment step

### Requirement: Codes follow RFC 6238 with a 160-bit secret

The system SHALL generate every TOTP secret from 160 bits of cryptographically secure randomness, encoded
in base32 (RFC 4648, no padding, 32 characters), and SHALL compute codes per RFC 6238 with HMAC-SHA1,
6 digits and a 30-second period. A submitted code SHALL be accepted when it equals the code of the
current time step or of one step before or after it (±1 step window), compared in constant time. The
`otpauth://totp/` URI handed to the user SHALL carry the secret, the issuer (`IAM_TWO_FACTOR_ISSUER`,
default `Aurora`), the account username as label, `algorithm=SHA1`, `digits=6` and `period=30`.

#### Scenario: RFC 6238 reference vector

- **GIVEN** the RFC 6238 SHA-1 test secret `12345678901234567890` and time `59` seconds
- **WHEN** the 6-digit code is computed
- **THEN** it is `287082`

#### Scenario: A code from the previous step is accepted

- **WHEN** a user submits the code of the time step immediately before the current one
- **THEN** it is accepted

#### Scenario: A code two steps old is rejected

- **WHEN** a user submits the code of the time step two steps before the current one
- **THEN** it is rejected as an invalid code

### Requirement: The TOTP secret is encrypted at rest and never leaves the API after enrollment

The system SHALL store `twoFactorAuthenticationSecret` only as ciphertext produced with the framework's
RSA key pair, and SHALL decrypt it only server-side at verification time. Every API read SHALL mask it
(implements the successor of BR-IAM-USER-001), and it SHALL NOT be referenceable from `where`, `order` or
`aggregation` in any read that exposes the user, which after the retirement of the `iam/user` API are the
account reads that nest it (successor of BR-IAM-USER-002, to be promoted). The plaintext secret SHALL leave the backend exactly once: in the
response of the enrollment step that generated it, so the user can scan the QR code or type the secret.
The recovery codes and the sign-in challenge SHALL likewise be stored only as SHA-256 digests in masked
columns.

#### Scenario: The stored secret is ciphertext

- **WHEN** a user completes the enrollment step and the `iam_user` row is read directly from the database
- **THEN** `two_factor_authentication_secret` is not the base32 secret returned to the user
- **AND** decrypting it with the framework's private key yields that base32 secret

#### Scenario: No read returns the secret

- **WHEN** an administrator with `iam.account.get` reads an account whose nested user has active 2FA
- **THEN** `twoFactorAuthenticationSecret`, the recovery codes and the challenge digest are absent or null in the response

#### Scenario: Filtering by the secret is forbidden

- **WHEN** a client queries accounts with a `where` on `user.twoFactorAuthenticationSecret`
- **THEN** the request is refused with a 403 forbidden error before reading any row

### Requirement: A code is accepted at most once

The system SHALL persist, per user, the last time step whose TOTP code it accepted, and SHALL reject any
code whose matching time step is equal to or earlier than that stored step, even when the code is
otherwise valid. Accepting a code SHALL store its step in the same database transaction that grants the
outcome, so two concurrent submissions of the same code cannot both succeed.

#### Scenario: Replaying an accepted code fails

- **GIVEN** a user whose code `123456` was just accepted at sign-in
- **WHEN** the same code is submitted again within its validity window
- **THEN** it is rejected as an invalid code and no session is created

#### Scenario: Concurrent submissions of one code

- **WHEN** two requests submit the same valid code for the same user at the same time
- **THEN** exactly one of them succeeds

### Requirement: Repeated wrong codes lock the second-factor step temporarily

The system SHALL keep per user a second-factor failure counter and a second-factor lock instant, separate
from the password counters of BR-IAM-USER-003, written only server-side. Every rejected TOTP or recovery
code on an unlocked step SHALL increment the counter; when it reaches `IAM_TWO_FACTOR_MAX_ATTEMPTS`
(default 5) the lock instant SHALL be set to now plus `IAM_TWO_FACTOR_LOCK_SECONDS` (default 900) and the
counter reset to 0. While the lock instant is in the future every code SHALL be refused with the
"locked" outcome, even a correct one, without incrementing the counter. An accepted code SHALL reset the
counter and the lock. The counter is shared by every place that checks a code: the sign-in step, the
forced enrollment, the profile activation, deactivation and recovery-code regeneration. The password
counters SHALL NOT change because of a second-factor failure.

#### Scenario: Five wrong codes lock the step

- **GIVEN** the default limits
- **WHEN** five wrong codes are submitted for the same user
- **THEN** the fifth answer is the locked outcome and a sixth submission with the correct code is also refused as locked

#### Scenario: The lock expires on its own

- **GIVEN** a user whose second-factor lock instant is in the past
- **WHEN** a correct code is submitted
- **THEN** it is accepted and the counter is reset

#### Scenario: Password lockout is unaffected

- **WHEN** a user's second-factor step becomes locked
- **THEN** `failedLoginAttempts` and `lockedUntil` keep their previous values

### Requirement: Recovery codes are one-shot and stored hashed

On activation the system SHALL generate ten recovery codes, each with 80 bits of cryptographically secure
randomness rendered as 16 base32 characters in four groups (`XXXX-XXXX-XXXX-XXXX`), return them in clear
exactly once, and store only their SHA-256 digests. A recovery code SHALL be accepted wherever a TOTP code
is accepted, after normalizing case, spaces and dashes; an accepted recovery code SHALL be removed in the
same transaction, so it never works twice. The owner SHALL be able to regenerate the set by presenting a
valid TOTP code (a recovery code is not accepted for this), which replaces every previous code and returns
the new ones once.

#### Scenario: Activation returns ten codes once

- **WHEN** a user activates 2FA
- **THEN** the response carries ten distinct recovery codes
- **AND** no later read of the user returns them

#### Scenario: A recovery code works once

- **GIVEN** a user with 2FA active and an unused recovery code
- **WHEN** the code is used at sign-in and then used again in a second sign-in
- **THEN** the first sign-in succeeds and the second is rejected as an invalid code

#### Scenario: Regeneration invalidates the previous set

- **WHEN** the owner regenerates the recovery codes with a valid TOTP code
- **THEN** ten new codes are returned and every previous code is rejected afterwards

#### Scenario: Regeneration refuses a recovery code

- **WHEN** the owner tries to regenerate the set presenting a recovery code instead of a TOTP code
- **THEN** it is refused as an invalid code and the stored set is unchanged

### Requirement: The owner enrols and activates 2FA from the profile

The system SHALL expose self-service operations, over GraphQL and REST, that act only on the account of
the presented access token, ignore any identifier in the payload and require no permission (extends
BR-IAM-ACCOUNT-009): an enrollment operation that generates and stores a new pending secret (encrypted,
2FA still inactive) and returns its `otpauth://` URI and base32 secret, and an activation operation that
takes a code, verifies it against the pending secret under the second-factor lockout, and on success
marks 2FA active and returns the recovery codes. Enrollment SHALL be refused with HTTP 409 and
`translation: 'iam.error.twoFactorAlreadyEnabled'` when 2FA is already active; activation without a
pending secret SHALL be refused with HTTP 400 `iam.error.twoFactorNotEnrolled`; a wrong code SHALL be
refused with HTTP 400 `iam.error.invalidTwoFactorCode` and a locked step with HTTP 400
`iam.error.twoFactorLocked`. A new enrollment SHALL replace any previous pending secret. Neither operation
revokes any token or session. A SERVICE account has no user and SHALL be refused with HTTP 400.

#### Scenario: Enrollment returns a QR-ready URI and keeps 2FA inactive

- **WHEN** an authenticated user without 2FA calls the enrollment operation
- **THEN** the response carries an `otpauth://totp/` URI and the base32 secret it contains
- **AND** the user's `isTwoFactorAuthenticationEnabled` is still `false`

#### Scenario: Activation with a valid first code

- **GIVEN** a user with a pending secret
- **WHEN** the user calls the activation operation with the current code of that secret
- **THEN** `isTwoFactorAuthenticationEnabled` becomes `true` and ten recovery codes are returned

#### Scenario: Activation with a wrong code

- **WHEN** the user calls the activation operation with a wrong code
- **THEN** it is refused with `iam.error.invalidTwoFactorCode`, 2FA stays inactive and the failure counts toward the lock

#### Scenario: An identifier in the payload is ignored

- **GIVEN** account A is authenticated and account B exists
- **WHEN** A posts to the REST enrollment endpoint a body carrying B's id
- **THEN** the pending secret is written for A's user and B's user is unchanged

### Requirement: The owner disables 2FA only with a code and only when it is optional

The system SHALL expose a self-service deactivation operation that takes either a TOTP code or a recovery
code, verifies it under the second-factor lockout and, on success, clears the flag, the secret, the
recovery codes, the last accepted step and the challenge. It SHALL be refused with HTTP 409 and
`translation: 'iam.error.twoFactorRequired'` while the forced policy is on, and with HTTP 400
`iam.error.twoFactorNotEnabled` when 2FA is not active. It revokes no token or session.

#### Scenario: Disabling with a valid code

- **GIVEN** the forced policy is off and a user with 2FA active
- **WHEN** the user calls the deactivation operation with a valid TOTP code
- **THEN** 2FA becomes inactive and the next sign-in asks for no code

#### Scenario: Disabling is refused under the forced policy

- **GIVEN** `iam.twoFactor.required` is `true`
- **WHEN** a user with 2FA active calls the deactivation operation with a valid code
- **THEN** it is refused with `iam.error.twoFactorRequired` and 2FA stays active

#### Scenario: Disabling with a recovery code consumes it

- **WHEN** the user disables 2FA presenting a recovery code
- **THEN** 2FA becomes inactive and no recovery code remains stored

### Requirement: The owner reads the 2FA status of their own account

The system SHALL expose a self-service status query, over GraphQL and REST, requiring a valid access token
and no permission, that returns for the token's account: whether the capability is available, whether
the forced policy is on, whether 2FA is active, and how many unused recovery codes remain. It SHALL NOT
return the secret, the codes or any digest.

#### Scenario: Status of a user without 2FA

- **GIVEN** the capability is enabled, the policy is off and a user without 2FA
- **WHEN** the user calls the status query
- **THEN** it answers available `true`, required `false`, enabled `false` and zero remaining codes

#### Scenario: Status after using a recovery code

- **GIVEN** a user who activated 2FA and used one recovery code
- **WHEN** the user calls the status query
- **THEN** it reports nine remaining codes

### Requirement: A global policy can require 2FA at sign-in

The system SHALL seed at boot a `tools` key-value entry `iam.twoFactor.required` of type BOOLEAN with value
`false`, without overwriting a value an operator has set, and SHALL read it at every password sign-in.
When the capability is enabled and the value is `true`, a USER account that signs in with the correct
password and has no active 2FA SHALL get the enrollment step instead of a session, and SHALL obtain a
session only after confirming a first code inside the sign-in. A missing, inactive or `null` entry SHALL
count as `false`. Changing the value SHALL NOT revoke any existing session: it applies from the next sign-in.

#### Scenario: Forced policy sends a user to enrollment

- **GIVEN** the capability is enabled, `iam.twoFactor.required` is `true` and a user without 2FA
- **WHEN** the user signs in with the correct password
- **THEN** the sign-in answers the enrollment step and no hub session exists yet

#### Scenario: Live sessions survive the policy change

- **GIVEN** a user without 2FA holding a live hub session
- **WHEN** an operator sets `iam.twoFactor.required` to `true`
- **THEN** that session keeps working until it ends

#### Scenario: Reboot keeps the operator's value

- **GIVEN** an operator set `iam.twoFactor.required` to `true`
- **WHEN** the backend restarts
- **THEN** the value is still `true`

### Requirement: The sign-in challenge is short-lived, single-use and bound to one user

When a password sign-in needs a second factor, the system SHALL issue a challenge: an opaque token bound
to that user, valid for 10 minutes, whose digest is stored on the user row and whose clear value is
returned only to the client that presented the password. Only one challenge per user SHALL be live; a new
password sign-in replaces the previous one. A challenge SHALL be consumed by the first successful
verification or enrollment confirmation, SHALL survive a wrong code (retries are bounded by the
second-factor lockout), and SHALL be refused as invalid when unknown, expired, already consumed, replaced,
or when the account is no longer active at verification time. A challenge is not a session: it SHALL NOT
authenticate any API call or authorize request.

#### Scenario: An expired challenge is refused

- **GIVEN** a challenge issued 11 minutes ago
- **WHEN** it is presented with a valid code
- **THEN** the outcome is "invalid challenge" and no session is created

#### Scenario: A consumed challenge cannot be reused

- **WHEN** a challenge that already produced a session is presented again with the next valid code
- **THEN** the outcome is "invalid challenge"

#### Scenario: A deactivated account cannot finish the sign-in

- **GIVEN** a challenge issued for an account that an administrator then deactivates
- **WHEN** the challenge is presented with a valid code
- **THEN** the outcome is "invalid challenge" and no session is created

### Requirement: An administrator resets a user's 2FA through a dedicated command

The system SHALL expose a reset operation over GraphQL and REST, protected by the permission
`iam.account.resetTwoFactor` (seeded with no role), that takes an account id and, for its user, sets
`isTwoFactorAuthenticationEnabled` to `false` and clears the secret, the recovery codes, the last accepted
step, the second-factor counter and lock, and the challenge. The reset SHALL apply to accounts with
`managedBy` as well (it is not an account update, BR-IAM-ACCOUNT-008), SHALL NOT revoke any token or
session, and SHALL be refused with HTTP 400 for a SERVICE account. The generic permission
`iam.account.update` SHALL NOT grant it.

#### Scenario: Reset clears every 2FA field

- **GIVEN** a user with 2FA active, two used recovery codes and a locked second-factor step
- **WHEN** an administrator holding `iam.account.resetTwoFactor` resets the account's 2FA
- **THEN** the user's 2FA is inactive, the secret and codes are cleared and the counter and lock are reset
- **AND** the user's live hub session keeps working

#### Scenario: The update permission is not enough

- **WHEN** a caller holding `iam.account.update` but not `iam.account.resetTwoFactor` calls the reset
- **THEN** it is refused with HTTP 403 and nothing changes

### Requirement: The generic user write paths cannot write the 2FA fields

The generic write inputs SHALL NOT declare, in the account create/update inputs and the user input nested in
them over GraphQL, `isTwoFactorAuthenticationEnabled`, `twoFactorAuthenticationSecret` nor any of the new 2FA columns, and
no write over the transports that remain (`iamCreateAccount`, `iamUpdateAccountById`) SHALL change a stored 2FA value. The `iam/user`
generic write operations over GraphQL and REST are retired, so no direct user write contract exists. The flag SHALL remain readable. The only writers of these fields are the operations of this
capability and the sign-in second factor. Successor of BR-IAM-USER-009 (to be promoted).

#### Scenario: GraphQL input rejects the flag

- **WHEN** a client sends `isTwoFactorAuthenticationEnabled` inside the `user` of `iamUpdateAccountById`
- **THEN** the request fails document validation and nothing is written

#### Scenario: GraphQL input rejects the secret

- **WHEN** a client sends `twoFactorAuthenticationSecret` inside the `user` of `iamUpdateAccountById`
- **THEN** the request fails document validation and the stored secret is unchanged

#### Scenario: REST body with the secret is refused

- **WHEN** a client posts to the former REST user update-by-id endpoint a body carrying `twoFactorAuthenticationSecret`
- **THEN** the route does not exist, the request is refused and the stored secret is unchanged

#### Scenario: No generic user write mutation exists

- **WHEN** a client calls the `iamUpdateUserById` mutation
- **THEN** it does not exist, so no request through it can change a stored 2FA value

#### Scenario: The flag stays readable

- **WHEN** an administrator reads an account with its user
- **THEN** `user.isTwoFactorAuthenticationEnabled` is present with its stored value
