# Spec Delta

## ADDED Requirements

### Requirement: The SPA is not an OAuth client

The SPA SHALL send no request to the token endpoint or to the revocation endpoint and SHALL hold no client secret, PKCE verifier or token, in the `'local'` and `'authorization-code'` strategies. Its backend SHALL be the OAuth client in both. The `'password'` strategy SHALL NOT exist.

#### Scenario: No secret in the environments

- **WHEN** every `frontend/src/environments/*.ts` file and the `Environment` type are inspected
- **THEN** none declares a client secret field

#### Scenario: No token request leaves the SPA

- **WHEN** the user signs in, works past the expiry of the access token and signs out
- **THEN** no request of the SPA reaches `/api/o-auth/token` or `/api/o-auth/revoke`

## MODIFIED Requirements

### Requirement: Login form submits credentials via existing GraphQL adapter

The Aurora frontend SHALL submit username/password credentials by invoking `AuthenticationService.signIn({ email, password })`, which MUST POST them as JSON to `{environment.api.rest}/o-auth/sign-in` with credentials (cookies) enabled, so the browser stores the `hub_session` cookie, and MUST resolve the sign-in outcome: either "session established" (HTTP 204) or "second factor required" carrying the step (`totp` or `enroll`) and the opaque challenge (HTTP 200). `signIn` MUST NOT receive, store or clear any token, and the challenge MUST live only in the login form's memory (never in storage, the URL or a cookie). When the session is established the login form SHALL navigate the browser (full-page navigation) to its validated `continue` URL — the `/authorize` request that brought the user to the form — for every client, the SPA itself and satellites alike; the authorization endpoint then issues the code that the client redeems at its own callback. When a second factor is required the form SHALL show the matching step instead of navigating. The form SHALL NOT keep a separate post-login branch for the SPA, and SHALL NOT shortcut an already-authenticated user past the form (the backend's silent `/authorize` covers that case).

#### Scenario: Valid credentials sign the user in and redirect home

- **WHEN** the user submits the form shown at `/auth/sign-in?continue=<authorize URL>` with a valid username and password of a user without 2FA
- **THEN** `POST /api/o-auth/sign-in` is sent with the credentials and cookies enabled and answers 204
- **AND** the browser navigates to the `continue` URL
- **AND** the session state is unchanged by the sign-in itself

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

### Requirement: 401 GraphQL responses redirect the user to sign-in

The backend renews the access token, so a 401 `invalid_token` response means that the session ended. The client SHALL then clear the session state, inform the user once and navigate to the start of the sign-in, keeping the current URL as the return route. It SHALL NOT attempt a refresh.

#### Scenario: Expired access token is refreshed transparently

- **WHEN** the access token of a live session expires and the user sends a GraphQL operation
- **THEN** the operation succeeds and the user is NOT redirected

#### Scenario: Refresh failure bounces the user to sign-in

- **WHEN** a GraphQL operation answers 401 because the session ended
- **THEN** the session state is cleared, one notice is shown and the user is redirected to the sign-in

### Requirement: Successful login navigates to the resolved landing route; failure stays on `/auth/sign-in`

The component layer (NOT the adapter) SHALL handle navigation after a completed login: once the callback has opened the session it MUST hand the pending `redirectURL` to the landing resolver, which resolves the landing route — a validated `redirectURL` first, then the first role of the session carrying a validated `defaultRedirection`, then `/` — as specified by the capability `frontend-role-ui-preferences`. A failed sign-in performs no navigation and the form remains visible for retry.

The navigation MUST be sequenced behind the settled load of the current account, so the role
preference is read from the session that just signed in. The login form itself performs no landing
resolution: after a successful sign-in it always follows its `continue` URL.

#### Scenario: Successful login without a redirect parameter honors the role preference

- **WHEN** the callback opens the session, no `redirectURL` was pending, and the session's first role declares `defaultRedirection: '/dashboard'`
- **THEN** the SPA navigates to `/dashboard`

#### Scenario: Successful login with a safe redirect parameter honors it

- **WHEN** the callback opens the session after a bounce that recorded `redirectURL=/iam/accounts`
- **THEN** the SPA navigates to `/iam/accounts`, regardless of any role preference

#### Scenario: Successful login with neither a parameter nor a role preference navigates home

- **WHEN** the callback opens the session, no `redirectURL` was pending, and no role carries a redirection
- **THEN** the SPA navigates to `/`

#### Scenario: The OAuth continue branch is unaffected

- **WHEN** the sign-in succeeds
- **THEN** the form navigates to its `continue` URL
- **AND** it performs no landing resolution and no router navigation of its own

#### Scenario: Failed login does NOT navigate

- **WHEN** `signIn()` Observable errors
- **THEN** the component does NOT navigate
- **AND** the form remains visible with the email value preserved

### Requirement: Protected routes start an authorization request when the session is missing

In both strategies, the guard wired to the `AUTH_GUARD` token SHALL consult `AuthenticationService.check()` and allow navigation when it resolves `true`. When it resolves `false`, the guard SHALL store the requested URL (except `/sign-out`) in `sessionStorage` as `redirectURL` and navigate the browser to `{environment.api.rest}/auth/login`. The backend generates the `state` and the PKCE values and redirects to the authorization endpoint, which then either redirects back with a code (live hub session — silent login) or redirects to the sign-in page. Entering `/auth/sign-in` without a safe `continue` SHALL start the same navigation, so the login form is always reached with a `continue`.

#### Scenario: Unauthenticated navigation starts PKCE

- **WHEN** an unauthenticated user navigates to `/iam/accounts`
- **THEN** `sessionStorage` holds `redirectURL=/iam/accounts` and no `state` and no `code_verifier`
- **AND** the browser navigates to `/api/auth/login`

#### Scenario: Every request gets its own verifier and state

- **WHEN** two authorization requests are started
- **THEN** the backend generates different `state` and `code_challenge` values for each one

#### Scenario: Authenticated user with a valid access token proceeds

- **WHEN** a user with a live session navigates to a protected route
- **THEN** `check()` returns `true` and the route activates

#### Scenario: Sign-in page without continue starts the authorization request

- **WHEN** the user opens `/auth/sign-in` with no `continue` parameter (or an unsafe one)
- **THEN** the browser navigates to `/api/auth/login` exactly as from the guard
- **AND** the login form is not shown until the backend redirects back with a `continue`

### Requirement: The SPA redeems the authorization code at `/auth/callback`

The SPA SHALL expose the route `/auth/callback` for the local strategy and `/callback` for satellites, both reachable without authentication and both with the same behavior. On entry it SHALL read `code` and `state` from the query string and send them once to `POST {environment.api.rest}/auth/token`. On success it SHALL store the returned session state, delete the pending `redirectURL` and hand it to the landing resolver (precedence of BR-IAM-ROLE-001). If `code` or `state` is missing, or the call fails, it SHALL delete the pending `redirectURL` and navigate to `/callback-error`; it SHALL NOT restart the authorization request automatically. The code and the state SHALL NOT stay in the browser history.

#### Scenario: Successful redemption lands on the requested route

- **GIVEN** a pending `redirectURL` of `/iam/accounts`
- **WHEN** the browser arrives at `/auth/callback?code=c1&state=s1`
- **THEN** one POST reaches `/api/auth/token` with `code=c1` and `state=s1`
- **AND** the landing resolver receives `/iam/accounts` and the pending value is gone

#### Scenario: State mismatch is refused without a token request

- **WHEN** the browser arrives at `/auth/callback?code=c1&state=forged`
- **THEN** the backend refuses the call without a token exchange
- **AND** the user lands on `/callback-error`

#### Scenario: Failed exchange does not loop

- **WHEN** `POST /auth/token` answers with an error
- **THEN** the user lands on `/callback-error`
- **AND** no new authorization request is started automatically

#### Scenario: Satellite callback is unchanged

- **WHEN** a satellite (`authStrategy = 'authorization-code'`) receives `/callback?code&state`
- **THEN** it redeems through its BFF `POST /auth/token`, as `/auth/callback` does

## REMOVED Requirements

### Requirement: The SPA is a public client and carries no client secret

**Reason**: The backend of the SPA is now the OAuth client, and it is confidential (RFC 10017 §6.1.3.1).

**Migration**: "The SPA is not an OAuth client" replaces it. `environment.authStrategy` keeps its two values.
