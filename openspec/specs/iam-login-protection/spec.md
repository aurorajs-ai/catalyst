# iam-login-protection Specification

## Purpose
Protects username/password verification against user enumeration by timing and against online
password guessing on a single account, without changing the uniform `invalid_grant` answer.

## Requirements

### Requirement: Credential verification runs bcrypt on every path with a non-blocking call

Verification of a username/password pair MUST run exactly one bcrypt comparison on every path — user found and active, user not found, account inactive, account locked — using the asynchronous `bcrypt.compare`, never `bcrypt.compareSync`. When there is no stored hash to compare against (unknown user) or the outcome is already decided (inactive, locked), the comparison SHALL run against a fixed dummy bcrypt hash with the same cost factor as stored hashes, and its result SHALL be ignored. All failure paths return the same `null` to the caller.

#### Scenario: Unknown user takes the bcrypt path

- **WHEN** verification is requested for a username that does not exist
- **THEN** one asynchronous bcrypt comparison runs against the dummy hash
- **AND** the result is `null`

#### Scenario: Unknown user and wrong password are indistinguishable in time

- **WHEN** a verification for an unknown username and one for an existing username with a wrong password are traced
- **THEN** both perform exactly one asynchronous bcrypt comparison against a hash of the same cost factor
- **AND** neither returns before that comparison settles

#### Scenario: Inactive or locked account still runs bcrypt

- **WHEN** verification is requested for an inactive account, or for a locked account with the correct password
- **THEN** one asynchronous bcrypt comparison runs
- **AND** the result is `null`

#### Scenario: The event loop is not blocked

- **WHEN** the verification code is inspected
- **THEN** it calls `bcrypt.compare` and never `bcrypt.compareSync`

### Requirement: An account is locked temporarily after repeated failed logins

The system SHALL keep per user the counters `failedLoginAttempts` (integer, default `0`) and `lockedUntil` (instant, nullable), declared in `blueprint/iam/user.module.yaml`, written only server-side and not writable by any client input. A failed password verification on an unlocked account SHALL increment `failedLoginAttempts` atomically; when it reaches `OAUTH_LOGIN_MAX_ATTEMPTS` (default 5) the system SHALL set `lockedUntil = now + OAUTH_LOGIN_LOCK_SECONDS` (default 900) and reset the counter to `0`. While `lockedUntil` is in the future, verification SHALL fail with the same `invalid_grant` response as a wrong password — even when the password is correct — and SHALL NOT increment the counter. A successful verification on an unlocked account SHALL reset `failedLoginAttempts` to `0` and `lockedUntil` to `null`. Once `lockedUntil` has passed the account is unlocked without any other action. The two parameters are read from the environment only. The verification is reached through the credentials sign-in (`POST /api/o-auth/sign-in`, capability `oauth-hub-session`) and through the current-password check of the self-service password change (`iamChangePasswordMeAccount`, capability `iam-account-self-service`); both entry points share the same counters, so failures in either count toward the same lock, and a lock reached through either refuses both.

#### Scenario: N failures lock the account

- **GIVEN** `OAUTH_LOGIN_MAX_ATTEMPTS=5` and `OAUTH_LOGIN_LOCK_SECONDS=900`
- **WHEN** five sign-ins for the same user fail with a wrong password
- **THEN** the user's `lockedUntil` is about 900 s in the future and `failedLoginAttempts` is `0`

#### Scenario: Locked account answers like a wrong password

- **GIVEN** a locked user
- **WHEN** a sign-in presents the correct password
- **THEN** the response is HTTP 400 with the same `error` and `error_description` as a wrong password
- **AND** no hub session cookie is set and no `o_auth_session` row is written

#### Scenario: Lock expires on its own

- **GIVEN** a user whose `lockedUntil` is in the past
- **WHEN** a sign-in presents the correct password
- **THEN** the hub session is created and the counters are reset

#### Scenario: Success resets the counter

- **GIVEN** a user with `failedLoginAttempts = 3`
- **WHEN** a sign-in succeeds
- **THEN** `failedLoginAttempts` is `0`

#### Scenario: Clients cannot write the lockout fields

- **WHEN** a client sends `failedLoginAttempts` or `lockedUntil` in a create or update of a user
- **THEN** the persisted values are not taken from the client payload

#### Scenario: Concurrent failures are all counted

- **WHEN** several failed verifications for the same user run concurrently
- **THEN** each one increments the counter exactly once (no lost update)

#### Scenario: Self-service password failures count toward the lock

- **GIVEN** `OAUTH_LOGIN_MAX_ATTEMPTS=5` and an authenticated user with `failedLoginAttempts = 4`
- **WHEN** the user calls `iamChangePasswordMeAccount` with a wrong current password
- **THEN** the user's `lockedUntil` is about `OAUTH_LOGIN_LOCK_SECONDS` in the future
- **AND** a following sign-in with the correct password is refused like a wrong password

#### Scenario: A locked account cannot change its password from the profile

- **GIVEN** an authenticated user whose `lockedUntil` is in the future
- **WHEN** the user calls `iamChangePasswordMeAccount` with the correct current password
- **THEN** the request fails exactly like a wrong current password and the counter is unchanged
