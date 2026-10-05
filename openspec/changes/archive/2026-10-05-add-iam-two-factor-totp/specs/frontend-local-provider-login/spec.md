## MODIFIED Requirements

### Requirement: Login form submits credentials via existing GraphQL adapter

The Aurora frontend SHALL submit username/password credentials by invoking `AuthenticationService.signIn({ email, password })`, which MUST POST them as JSON to `{environment.api.rest}/o-auth/sign-in` with credentials (cookies) enabled, so the browser stores the `hub_session` cookie, and MUST resolve the sign-in outcome: either "session established" (HTTP 204) or "second factor required" carrying the step (`totp` or `enroll`) and the opaque challenge (HTTP 200). `signIn` MUST NOT receive, store or clear any token, and the challenge MUST live only in the login form's memory (never in storage, the URL or a cookie). When the session is established the login form SHALL navigate the browser (full-page navigation) to its validated `continue` URL — the `/authorize` request that brought the user to the form — for every client, the SPA itself and satellites alike; the authorization endpoint then issues the code that the client redeems at its own callback. When a second factor is required the form SHALL show the matching step instead of navigating. The form SHALL NOT keep a separate post-login branch for the SPA, and SHALL NOT shortcut an already-authenticated user past the form (the backend's silent `/authorize` covers that case).

#### Scenario: Valid credentials sign the user in and redirect home

- **WHEN** the user submits the form shown at `/auth/sign-in?continue=<authorize URL>` with a valid username and password of a user without 2FA
- **THEN** `POST /api/o-auth/sign-in` is sent with the credentials and cookies enabled and answers 204
- **AND** the browser navigates to the `continue` URL
- **AND** `TokenStore` is unchanged by the sign-in itself

#### Scenario: A 2FA user is asked for the code

- **WHEN** the sign-in answers HTTP 200 with `step: "totp"` and a challenge
- **THEN** the form does not navigate and shows the code step

#### Scenario: Invalid credentials surface in the existing Apollo error pipeline

- **WHEN** the user submits the form with an incorrect password
- **THEN** the backend answers HTTP 400 with `error: "invalid_grant"`
- **AND** the form shows the inline `auth.signIn.errors.InvalidCredentials` message and does not navigate
- **AND** no global error toast is shown for that error

#### Scenario: Unsafe continue is never followed

- **WHEN** the form is shown with a `continue` that is not a `/api/o-auth/authorize` URL on the configured API origin
- **THEN** a successful sign-in does not navigate to it and the authorization request is started instead

## ADDED Requirements

### Requirement: The login asks for the second factor

After a sign-in that answers `step: "totp"`, the login form SHALL show a code step with a 6-digit numeric input and an option to switch to a recovery code, and SHALL submit the code (or recovery code) with the challenge through `AuthenticationService` to `POST {environment.api.rest}/o-auth/sign-in/two-factor` with cookies enabled. On HTTP 204 it SHALL navigate to its validated `continue` URL exactly like a password-only sign-in. On `invalid_code` it SHALL stay on the code step, clear the input and show `auth.signIn.errors.InvalidCode`; on `two_factor_locked` it SHALL show `auth.signIn.errors.TwoFactorLocked`; on `invalid_challenge` it SHALL return to the credentials step, clear the password and show `auth.signIn.errors.ChallengeExpired`. Every error is rendered inline, never as a global toast, and the submit control follows the same in-flight loading rule as the credentials step. Every visible text SHALL come from the `auth` Transloco scope in English and Spanish.

#### Scenario: Correct code completes the sign-in

- **GIVEN** the form shows the code step
- **WHEN** the user types the current code and submits
- **THEN** `POST /api/o-auth/sign-in/two-factor` is sent with the challenge and the code, answers 204, and the browser navigates to the `continue` URL

#### Scenario: Wrong code shows a translated error

- **WHEN** the code step submission answers HTTP 400 `invalid_code`
- **THEN** the form stays on the code step and shows `auth.signIn.errors.InvalidCode` inline

#### Scenario: Expired challenge returns to the password

- **WHEN** the code step submission answers HTTP 400 `invalid_challenge`
- **THEN** the form shows the credentials step with the username kept, the password cleared and `auth.signIn.errors.ChallengeExpired` shown

#### Scenario: Recovery code instead of a TOTP code

- **WHEN** the user switches to the recovery-code input and submits a recovery code
- **THEN** the request carries `recoveryCode` and no `code`

### Requirement: The login enrols a user when the policy requires it

After a sign-in that answers `step: "enroll"`, the login form SHALL request the enrollment (`POST {environment.api.rest}/o-auth/sign-in/two-factor/enrollment`), show the shared enrollment component with the QR code of the returned `otpauth://` URI and the secret as text, and submit the first code to the confirmation endpoint. On success it SHALL show the ten recovery codes with a way to copy them, and SHALL navigate to the validated `continue` URL only when the user confirms having saved them. Errors follow the same mapping and inline rendering as the code step. The enrollment component SHALL be the same component the profile uses.

#### Scenario: Forced enrollment shows the QR and then the recovery codes

- **GIVEN** the sign-in answered `step: "enroll"`
- **WHEN** the form loads the enrollment, the user scans the QR and submits the first code
- **THEN** the form shows ten recovery codes and does not navigate yet
- **AND** after the user confirms they saved them, the browser navigates to the `continue` URL

#### Scenario: Enrollment confirmation with a wrong code

- **WHEN** the confirmation answers HTTP 400 `invalid_code`
- **THEN** the QR stays visible and `auth.signIn.errors.InvalidCode` is shown inline
