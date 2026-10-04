# iam-password-reset Specification

## Purpose

Lets a user who has no session recover a forgotten password through a single-use, short-lived link
sent by email, without revealing which emails belong to an account and without leaving any earlier
session or link alive.

## Requirements

### Requirement: A user without a session can request a password reset link

The system SHALL expose `POST /api/iam/user/forgot-password` with the JSON body `{ email }`, reachable
without any access token. When the email belongs to an active account that has a user profile, the
system SHALL generate a new token with at least 256 bits of entropy from a cryptographically secure
source, store it as described in "Only the hash of one live reset token is stored", and send to that
email a message rendered from the `forgot-password` template in the user's language (the user's
`langId`, else the fallback language). The message SHALL carry the link
`<OAUTH_SIGN_IN_FRONTEND_URL>/auth/reset-password/<token>` and the lifetime in hours
(`validHours`). The link's origin SHALL come only from server configuration, never from the request.
The token SHALL be valid for `IAM_PASSWORD_RESET_TOKEN_TTL_MINUTES` minutes (default `60`) from the
moment of the request.

#### Scenario: An existing active user receives the link

- **GIVEN** an active account with email `ana@example.com` and a user profile
- **WHEN** a client without a session posts `{ "email": "ana@example.com" }` to `/api/iam/user/forgot-password`
- **THEN** one email is sent to `ana@example.com`
- **AND** it contains a link of the form `<OAUTH_SIGN_IN_FRONTEND_URL>/auth/reset-password/<token>`
- **AND** it states a validity of `IAM_PASSWORD_RESET_TOKEN_TTL_MINUTES / 60` hours

#### Scenario: The link host cannot be chosen by the client

- **WHEN** the request carries an `origin`, a `Host` or any extra body key naming another site
- **THEN** the emailed link still starts with the configured `OAUTH_SIGN_IN_FRONTEND_URL`

#### Scenario: Inactive accounts and unknown emails get no email

- **WHEN** the posted email is unknown, or belongs to an inactive account
- **THEN** no email is sent and no user row changes

### Requirement: The link request does not reveal whether the email exists

The response to `POST /api/iam/user/forgot-password` SHALL be identical — HTTP `200`, body `true` —
for an existing active account, an inactive account, an unknown email and a well-formed but
non-matching address. The synchronous work SHALL be the same on every path: one token generated and
hashed, and one database write statement issued whether or not it matches a row. The email SHALL be
sent without the response waiting for it, and a delivery failure SHALL be logged and SHALL NOT change
the response. A body without a non-empty `email` string SHALL be refused with HTTP `400` before any
work.

#### Scenario: Existing and unknown emails answer the same

- **WHEN** the endpoint is called once with an existing active account's email and once with an unknown email
- **THEN** both answers are HTTP `200` with body `true`
- **AND** both paths generate and hash exactly one token and issue exactly one write statement

#### Scenario: The response does not wait for the mail server

- **GIVEN** a mail transport that has not answered yet
- **WHEN** a link is requested for an existing active account
- **THEN** the HTTP response is returned before the send completes

#### Scenario: A delivery failure is not visible to the caller

- **GIVEN** a mail transport that rejects the message
- **WHEN** a link is requested for an existing active account
- **THEN** the response is HTTP `200` with body `true`
- **AND** the failure is logged with the user id and without the token or the link

#### Scenario: A missing email is refused

- **WHEN** the body has no `email`, or an empty one
- **THEN** the response is HTTP `400` and nothing is generated or written

### Requirement: Only the hash of one live reset token is stored

The system SHALL store in `IamUser.rememberToken` only the lowercase hex SHA-256 digest of the token,
never the token itself, and SHALL store the expiry instant in `IamUser.rememberTokenExpiresAt`. Each
request for the same user SHALL overwrite both, so at most one link per user is live and every earlier
link is superseded. `rememberToken` SHALL stay masked on every API read (BR-IAM-USER-001), and
`rememberTokenExpiresAt` SHALL NOT be writable from any client input. Looking a user up by the token
digest SHALL go through a nominated masked-property exemption for `IamUser.rememberToken` only
(BR-IAM-USER-002); no other caller gains the right to filter by that property.

#### Scenario: The stored value is the digest

- **WHEN** a link is issued with token `T`
- **THEN** the user's stored `rememberToken` equals `sha256_hex(T)` and differs from `T`

#### Scenario: A second request supersedes the first link

- **GIVEN** a user who requested a link with token `T1`
- **WHEN** the user requests another link and receives token `T2`
- **THEN** a reset with `T1` is refused like an unknown token
- **AND** a reset with `T2` succeeds

#### Scenario: Clients cannot set the expiry

- **WHEN** a client sends `rememberTokenExpiresAt` in a user create or update
- **THEN** the stored expiry is not taken from the client payload

#### Scenario: Filtering by the token from the query DSL stays forbidden

- **WHEN** an API caller filters users by `rememberToken` in `where`, `order` or `aggregation`
- **THEN** the request is refused with HTTP `403` as before

### Requirement: A reset token is consumed once and refused when used, expired or superseded

The system SHALL expose `POST /api/iam/user/reset-password` with the JSON body `{ token, password }`,
reachable without any access token. It SHALL accept the request only when the digest of `token`
matches a user's stored `rememberToken` and `rememberTokenExpiresAt` is in the future, and SHALL
consume the token in the same atomic statement that checks it, so two concurrent requests with the
same token cannot both succeed. Otherwise — token unknown, already used, expired or superseded — the
request SHALL fail with HTTP `400` and the body
`{ statusCode: 400, message, translation: 'iam.error.invalidPasswordResetToken' }`, identical for the
four cases, and nothing SHALL change. The key SHALL exist in the backend and frontend `iam` catalogs
in every supported language. A body without non-empty `token` and `password` strings SHALL be refused
with HTTP `400`.

#### Scenario: A valid token is accepted once

- **GIVEN** a live link with token `T`
- **WHEN** the client posts `{ token: T, password: <valid> }`
- **THEN** the response is HTTP `200` with body `true`
- **AND** posting the same `T` again fails with `translation: 'iam.error.invalidPasswordResetToken'`

#### Scenario: An expired token is refused

- **GIVEN** a user whose `rememberTokenExpiresAt` is in the past
- **WHEN** the client posts that token with a valid password
- **THEN** the response is HTTP `400` with `translation: 'iam.error.invalidPasswordResetToken'`
- **AND** the stored password is unchanged

#### Scenario: Concurrent use of one token succeeds at most once

- **WHEN** two requests with the same live token run concurrently
- **THEN** exactly one of them succeeds and the other is refused with the same error

#### Scenario: The error is translated on both sides

- **WHEN** the key `iam.error.invalidPasswordResetToken` is looked up in the backend and frontend `iam` catalogs for `en` and `es`
- **THEN** it resolves in all four

### Requirement: The new password follows the self-service password rules

The new password SHALL be validated with the same rules the self-service password change applies
(capability `iam-account-self-service`): a non-empty string of at least 8 characters.
It SHALL be stored only as a bcrypt hash and never returned (BR-IAM-USER-001). A password that fails
validation SHALL be refused with HTTP `400` before the token is consumed, so the link stays usable.

#### Scenario: A short password does not burn the link

- **GIVEN** a live link with token `T`
- **WHEN** the client posts `{ token: T, password: "short" }`
- **THEN** the response is HTTP `400`
- **AND** a following post with `T` and a valid password succeeds

#### Scenario: The password is stored hashed

- **WHEN** a reset succeeds with password `P`
- **THEN** the stored password is a bcrypt hash that matches `P`

### Requirement: A successful reset unlocks the account and ends every session

When a reset succeeds, the same write that stores the new password hash SHALL also clear
`rememberToken` and `rememberTokenExpiresAt` and set `failedLoginAttempts = 0` and
`lockedUntil = null` (extends BR-IAM-USER-003 with a second unlock path). After that write, in the same
request, the system SHALL revoke every access token, refresh token and hub session of the account
(BR-IAM-ACCOUNT-006); if the revocation fails the request SHALL fail, with the new password already
stored.

#### Scenario: A locked account is unlocked by the reset

- **GIVEN** a user with `lockedUntil` in the future and a live link
- **WHEN** the reset succeeds
- **THEN** `failedLoginAttempts` is `0` and `lockedUntil` is `null`
- **AND** a sign-in with the new password succeeds immediately

#### Scenario: Earlier sessions stop working

- **GIVEN** an account holding an access token, a refresh token and a hub session
- **WHEN** a reset for its user succeeds
- **THEN** the access token is rejected with HTTP `401` `invalid_token`
- **AND** the refresh token fails the refresh grant
- **AND** the hub session no longer authenticates `/authorize`

#### Scenario: No link stays alive after a reset

- **WHEN** a reset succeeds
- **THEN** the user's `rememberToken` and `rememberTokenExpiresAt` are `null`

### Requirement: The reset endpoints are public, REST only and rate limited

Both endpoints SHALL require no access token and SHALL be exposed only over REST: no GraphQL
operation for requesting or performing a password reset SHALL exist. Each endpoint SHALL accept only
its declared body keys and ignore any other. Each endpoint SHALL be rate limited per client to
`THROTTLE_IAM_PASSWORD_RESET_LIMIT` requests (default `5`) per `THROTTLE_IAM_PASSWORD_RESET_TTL_MS`
milliseconds (default `60000`); the next request inside the window SHALL be refused with HTTP `429`.
Neither the token nor the password SHALL be handed to the auditing pipeline or written to any log.

#### Scenario: No GraphQL mutation remains

- **WHEN** the GraphQL schema is introspected
- **THEN** it has no `iamForgotPasswordUser` and no `iamResetPasswordUser` field

#### Scenario: The sixth request in a minute is refused

- **GIVEN** the default limits
- **WHEN** one client sends six link requests within 60 seconds
- **THEN** the sixth answer is HTTP `429`

#### Scenario: Extra keys cannot select the target

- **WHEN** a reset body carries an extra `id` or `accountId`
- **THEN** the key is ignored and the target is chosen by the token alone

### Requirement: The frontend offers the request and new-password screens from the login

The SPA SHALL route `/auth/forgot-password` and `/auth/reset-password/:token` inside the `auth` route
group, beside `sign-in`. The login form's "Forgot password?" link SHALL open `/auth/forgot-password`.
The request screen SHALL take an email, call the request endpoint, and then show the same
confirmation whatever the outcome of the lookup. The new-password screen SHALL take the token from the
route, ask for the password twice, require at least 8 characters and equal values before submitting,
send `{ token, password }` to the reset endpoint, and on success navigate to `/auth/sign-in`. A refused
token SHALL be shown inline from the `translation` key of the error body. All texts SHALL come from
the `auth` and `iam` translation catalogs.

#### Scenario: The login links to the request screen

- **WHEN** the user follows "Forgot password?" on the login form
- **THEN** the SPA shows `/auth/forgot-password`

#### Scenario: The request screen never reveals the lookup

- **WHEN** the user submits any well-formed email
- **THEN** the screen shows the same confirmation message

#### Scenario: A successful reset returns to the sign-in

- **GIVEN** the user opened `/auth/reset-password/<token>` from the email
- **WHEN** the user submits a valid password twice and the reset succeeds
- **THEN** the SPA navigates to `/auth/sign-in`

#### Scenario: A refused link is explained

- **WHEN** the reset endpoint answers `translation: 'iam.error.invalidPasswordResetToken'`
- **THEN** the screen shows that key's translation and stays on the page

#### Scenario: Mismatched passwords are not sent

- **WHEN** the two password fields differ
- **THEN** the submit button is disabled and no request is sent
