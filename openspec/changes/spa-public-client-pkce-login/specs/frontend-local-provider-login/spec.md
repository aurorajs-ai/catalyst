## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Login form submits credentials via existing GraphQL adapter

The Aurora frontend SHALL submit username/password credentials by invoking `AuthenticationService.signIn({ email, password })`, which MUST POST them as JSON to `{environment.api.rest}/o-auth/sign-in` with credentials (cookies) enabled, so the browser stores the `hub_session` cookie. `signIn` MUST NOT receive, store or clear any token. On success the login form SHALL navigate the browser (full-page navigation) to its validated `continue` URL — the `/authorize` request that brought the user to the form — for every client, the SPA itself and satellites alike; the authorization endpoint then issues the code that the client redeems at its own callback. The form SHALL NOT keep a separate post-login branch for the SPA, and SHALL NOT shortcut an already-authenticated user past the form (the backend's silent `/authorize` covers that case).

#### Scenario: Valid credentials sign the user in and redirect home

- **WHEN** the user submits the form shown at `/auth/sign-in?continue=<authorize URL>` with a valid username and password
- **THEN** `POST /api/o-auth/sign-in` is sent with the credentials and cookies enabled and answers 204
- **AND** the browser navigates to the `continue` URL
- **AND** `TokenStore` is unchanged by the sign-in itself

#### Scenario: Invalid credentials surface in the existing Apollo error pipeline

- **WHEN** the user submits the form with an incorrect password
- **THEN** the backend answers HTTP 400 with `error: "invalid_grant"`
- **AND** the form shows the inline `auth.signIn.errors.InvalidCredentials` message and does not navigate
- **AND** no global error toast is shown for that error

#### Scenario: Unsafe continue is never followed

- **WHEN** the form is shown with a `continue` that is not a `/api/o-auth/authorize` URL on the configured API origin
- **THEN** a successful sign-in does not navigate to it and the authorization request is started instead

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

## REMOVED Requirements

### Requirement: Protected routes are gated by `authenticationPasswordGuard`

**Reason**: The password guard redirected to a login form that issued tokens by the PASSWORD grant.
In the local strategy an unauthenticated navigation now starts an authorization code + PKCE request
instead.

**Migration**: Replaced by "Protected routes start an authorization request when the session is
missing"; `authenticationPasswordGuard` is replaced by the local-strategy guard wired to
`AUTH_GUARD`, and the `'password'` strategy becomes `'local'`.
