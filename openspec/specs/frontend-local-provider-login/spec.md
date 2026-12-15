# frontend-local-provider-login Specification

## Purpose
TBD - created by archiving change add-local-provider-graphql-login. Update Purpose after archive.

## Requirements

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

### Requirement: Submit button is disabled and inputs show loading state during the in-flight request

The login form SHALL track an in-flight signal that is set to `true` immediately before invoking the adapter and cleared on completion (success or failure) via `finalize()`. While `true`, the submit button MUST be disabled, the inputs MUST be marked non-editable, and a spinner MUST be visible on the button. Loading clearing MUST NOT depend on `tap`/`next` callbacks because failures bypass them.

#### Scenario: Loading toggles around the request

- **WHEN** the user clicks the Login button on a valid form
- **THEN** the submit button becomes disabled immediately
- **AND** a spinner appears on the button
- **AND** when the adapter completes (success or error), the button is enabled again

#### Scenario: Loading clears when the adapter throws

- **WHEN** the adapter Observable errors before emitting a value
- **THEN** the loading signal becomes `false`
- **AND** the user can submit again

### Requirement: 401 GraphQL responses redirect the user to sign-in

The Apollo client SHALL, on an access-expiry `UNAUTHENTICATED` error, FIRST attempt a transparent token refresh and retry the operation (see capability `frontend-transparent-token-refresh`); it MUST route the user to `/auth/sign-in` through the session recovery coordinator's terminal path ONLY when the refresh is unavailable or fails (no refresh token, or the refresh grant returns `invalid_grant`). Redirect is the fallback, not the default behavior.

#### Scenario: Expired access token is refreshed transparently

- **WHEN** a GraphQL operation returns `UNAUTHENTICATED` because the access token expired and a refresh token is present
- **THEN** the Apollo `ErrorLink` triggers a transparent refresh and retries the operation
- **AND** the user is NOT redirected

#### Scenario: Refresh failure bounces the user to sign-in

- **WHEN** the transparent refresh is unavailable or fails (no refresh token, or `invalid_grant`)
- **THEN** the Apollo `ErrorLink` hands the failure to the session recovery coordinator, whose terminal path clears the credentials and navigates
- **AND** the user is redirected to `/auth/sign-in`

### Requirement: All login UI strings are translatable via Transloco scopes

The sign-in components (`sign-in.component.ts`, `login-form.ts`) SHALL NOT contain hardcoded user-facing strings. All labels, placeholders, helper text, and error messages MUST live in a Transloco scope file (kebab-case scope name, with `keepCasing: true` in the Aurora Transloco config to avoid the kebab→camelCase scope bug).

#### Scenario: All visible strings come from Transloco

- **WHEN** the Transloco scope JSON is missing a key referenced by the template
- **THEN** the template renders the raw key (visible signal of a missing translation)
- **AND** no fallback string is hardcoded in TS or HTML

#### Scenario: i18n scope is loaded and overrides hardcoded strings

- **WHEN** the user navigates to `/auth/sign-in` with `lang=es` (or `en`)
- **THEN** `sign-in.component.ts` and `login-form.ts` render every visible string from the `auth` Transloco scope (`frontend/public/i18n/auth/{en,es}.json`)
- **AND** no hardcoded user-facing strings remain in the TS templates

**NOTE**: rendering backend error messages as localized toasts requires the backend to emit `translation` keys in error payloads. That is a documented follow-up (tasks.md §13.2) and NOT in scope for this change.

### Requirement: Successful login navigates to the resolved landing route; failure stays on `/auth/sign-in`

The component layer (NOT the adapter) SHALL handle navigation after a completed login: once `/auth/callback` has stored the tokens it MUST hand the pending `redirectURL` to the landing resolver, which resolves the landing route — a validated `redirectURL` first, then the first role of the session carrying a validated `defaultRedirection`, then `/` — as specified by the capability `frontend-role-ui-preferences`. A failed sign-in performs no navigation and the form remains visible for retry.

The navigation MUST be sequenced behind the settled load of the current account, so the role
preference is read from the session that just signed in. The login form itself performs no landing
resolution: after a successful sign-in it always follows its `continue` URL.

#### Scenario: Successful login without a redirect parameter honors the role preference

- **WHEN** the callback stores the tokens, no `redirectURL` was pending, and the session's first role declares `defaultRedirection: '/dashboard'`
- **THEN** the SPA navigates to `/dashboard`

#### Scenario: Successful login with a safe redirect parameter honors it

- **WHEN** the callback stores the tokens after a bounce that recorded `redirectURL=/iam/accounts`
- **THEN** the SPA navigates to `/iam/accounts`, regardless of any role preference

#### Scenario: Successful login with neither a parameter nor a role preference navigates home

- **WHEN** the callback stores the tokens, no `redirectURL` was pending, and no role carries a redirection
- **THEN** the SPA navigates to `/`

#### Scenario: The OAuth continue branch is unaffected

- **WHEN** the sign-in succeeds
- **THEN** the form navigates to its `continue` URL
- **AND** it performs no landing resolution and no router navigation of its own

#### Scenario: Failed login does NOT navigate

- **WHEN** `signIn()` Observable errors
- **THEN** the component does NOT navigate
- **AND** the form remains visible with the email value preserved

### Requirement: The SPA is a public client and carries no client secret

In the local authentication strategy (`environment.authStrategy = 'local'`) the SPA SHALL act as an OAuth public client identified only by `environment.oAuth.applicationCode` (its `client_id`). No environment file, environment type, request header or request body of the SPA SHALL contain an application secret, and no SPA request SHALL carry an HTTP Basic `Authorization` header. The `'password'` strategy SHALL NOT exist.

#### Scenario: No secret in the environments

- **WHEN** every `frontend/src/environments/*.ts` file and the `Environment` type are inspected
- **THEN** none declares an `applicationSecret` (or any other client secret) field

#### Scenario: No Basic header leaves the SPA

- **WHEN** the SPA signs in, redeems a code, refreshes and signs out
- **THEN** no outgoing request carries an `Authorization: Basic …` header

#### Scenario: Only two strategies exist

- **WHEN** the `AUTH_STRATEGY` constant is inspected
- **THEN** it offers exactly `'local'` and `'authorization-code'`

### Requirement: Protected routes start an authorization request when the session is missing

In the local strategy, the guard wired to the `AUTH_GUARD` token SHALL consult `AuthenticationService.check()` and allow navigation when it resolves `true`. When it resolves `false`, the guard SHALL start an authorization request instead of rendering a login form: it generates a random `state` and a random PKCE `code_verifier` (43–128 characters from the RFC 7636 unreserved set, from a cryptographically secure source), derives `code_challenge = BASE64URL(SHA256(code_verifier))`, stores `{ state, codeVerifier, redirectURL }` in `sessionStorage` (`redirectURL` = the URL the user asked for, except `/sign-out`), and navigates the browser to `{environment.api.rest}/o-auth/authorize` with `response_type=code`, `client_id`, `redirect_uri = {window.location.origin}/auth/callback`, `state`, `code_challenge` and `code_challenge_method=S256`. The backend then either redirects back with a code (live hub session — silent login) or redirects to `/auth/sign-in?continue=<authorize URL>`. Entering `/auth/sign-in` without a safe `continue` SHALL start the same authorization request, so the login form is always reached with a `continue`.

`check()` MUST treat the access token as the only locally-inspectable credential. The refresh token is OPAQUE (RFC 6749 — random bytes, not a JWT), so `check()` MUST NOT run `isTokenExpired()` against it; its validity is discovered only by asking the backend through the session recovery coordinator.

#### Scenario: Unauthenticated navigation starts PKCE

- **WHEN** an unauthenticated user navigates to `/iam/accounts`
- **THEN** `sessionStorage` holds a fresh `state`, a `code_verifier` and `redirectURL=/iam/accounts`
- **AND** the browser navigates to `/api/o-auth/authorize` with `code_challenge_method=S256`, the S256 challenge of that verifier, the same `state` and `redirect_uri` ending in `/auth/callback`

#### Scenario: Every request gets its own verifier and state

- **WHEN** two authorization requests are started
- **THEN** their `state` values differ and their `code_verifier` values differ

#### Scenario: Authenticated user with a valid access token proceeds

- **WHEN** a user with a non-expired access JWT and a stored opaque refresh token navigates to a protected route
- **THEN** `check()` returns `true` WITHOUT inspecting the refresh token's contents
- **AND** the route activates

#### Scenario: Sign-in page without continue starts the authorization request

- **WHEN** the user opens `/auth/sign-in` with no `continue` parameter (or an unsafe one)
- **THEN** the authorization request is started exactly as from the guard
- **AND** the login form is not shown until the backend redirects back with a `continue`

### Requirement: The SPA redeems the authorization code at `/auth/callback`

The SPA SHALL expose the route `/auth/callback`, reachable without authentication and distinct from the satellite route `/callback` (which keeps redeeming through the BFF). On entry it SHALL read `code` and `state` from the query string and the pending request from `sessionStorage`. When the stored request is absent or its `state` differs from the received one, it SHALL discard the pending request, perform no token request and navigate to `/callback-error`. Otherwise it SHALL POST `application/x-www-form-urlencoded` to `{environment.api.rest}/o-auth/token` with `grant_type=authorization_code`, `code`, `redirect_uri` (the exact value it sent to `/authorize`), `code_verifier` and `client_id`, without any `Authorization` header; on success it SHALL store the returned pair in `TokenStore`, delete the pending request, and hand the stored `redirectURL` to the landing resolver (precedence of BR-IAM-ROLE-001). Any failure of the exchange SHALL delete the pending request and navigate to `/callback-error`; it SHALL NOT restart the authorization request automatically.

#### Scenario: Successful redemption lands on the requested route

- **GIVEN** a pending request `{ state: "s1", codeVerifier: "v1", redirectURL: "/iam/accounts" }`
- **WHEN** the browser arrives at `/auth/callback?code=c1&state=s1`
- **THEN** one form-urlencoded POST reaches `/api/o-auth/token` with `grant_type=authorization_code`, `code=c1`, `code_verifier=v1`, `client_id` and the same `redirect_uri`
- **AND** `TokenStore` holds the returned access and refresh tokens
- **AND** the landing resolver receives `/iam/accounts` and the pending request is gone

#### Scenario: State mismatch is refused without a token request

- **WHEN** the browser arrives at `/auth/callback?code=c1&state=forged` while the pending `state` is `s1` (or no request is pending)
- **THEN** no request reaches the token endpoint
- **AND** the user lands on `/callback-error`

#### Scenario: Failed exchange does not loop

- **WHEN** the token endpoint answers with an error
- **THEN** the user lands on `/callback-error`
- **AND** no new authorization request is started automatically

#### Scenario: Satellite callback is unchanged

- **WHEN** a satellite (`authStrategy = 'authorization-code'`) receives `/callback?code&state`
- **THEN** it still redeems through its BFF `POST /auth/token`, as before this change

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

### Requirement: The sign-in form names the host requesting a CIMD authorization

When the safe `continue` URL is an authorize request whose `client_id` is an `https` URL, the sign-in form
SHALL show a translated notice naming that URL's host (for example "Access requested by claude.ai"). The host
SHALL be read from the `client_id` only; no name from the client's metadata document SHALL be shown. For any
other `continue`, no notice SHALL be shown.

#### Scenario: CIMD authorization
- **WHEN** the sign-in page opens with a safe `continue` whose `client_id` is `https://claude.ai/<path>`
- **THEN** the form shows the translated notice with the host `claude.ai`

#### Scenario: SPA authorization
- **WHEN** the sign-in page opens with a safe `continue` whose `client_id` is `aurora`
- **THEN** no host notice is shown

#### Scenario: Notice text is translated
- **WHEN** the panel language is Spanish
- **THEN** the notice comes from the `auth` translation scope, with the host interpolated, and no hardcoded string
