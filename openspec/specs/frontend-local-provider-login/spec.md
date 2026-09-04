# frontend-local-provider-login Specification

## Purpose
TBD - created by archiving change add-local-provider-graphql-login. Update Purpose after archive.
## Requirements
### Requirement: Login form submits credentials via existing GraphQL adapter

The Aurora frontend SHALL submit username/password credentials by invoking `AuthenticationAuroraAdapterService.signIn({ email, password })`, which in turn MUST call the Apollo mutation `oAuthCreateToken` with `grantType: PASSWORD`. No new HTTP path is introduced from the frontend. On success the returned `accessToken` and `refreshToken` MUST be persisted via `TokenStore.setCredentials()` (the method name was kept; only the `Credentials` TYPE was renamed to `OAuthTokens`).

#### Scenario: Valid credentials sign the user in and redirect home

- **WHEN** the user submits the login form with a valid username and password
- **THEN** the adapter invokes the GraphQL mutation
- **AND** `TokenStore.accessToken()` and `TokenStore.refreshToken()` become non-empty
- **AND** the router navigates to the landing route resolved for the new session (see capability `frontend-role-ui-preferences`), which is `/` when neither an explicit redirection nor a role redirection applies

#### Scenario: Invalid credentials surface in the existing Apollo error pipeline

- **WHEN** the user submits the form with an incorrect password
- **THEN** the backend returns `errors[0].extensions.code = "invalid_grant"`
- **AND** the `GRAPHQL_ERROR_HANDLER` path consumes the error
- **AND** the form remains on screen (no navigation)
- **AND** `TokenStore` is unchanged
- **NOTE**: localized toast rendering requires backend errors to carry `translation` keys; that is a documented follow-up (tasks.md §13.2) and NOT in scope for this change.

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

### Requirement: Protected routes are gated by `authenticationPasswordGuard`

The application route configuration SHALL gate every protected route with `authenticationPasswordGuard` (the local-provider variant from `frontend/src/@aurora/modules/authentication/guards/adapters/authentication-password.guard.ts`, wired as the default for the `AUTH_GUARD` injection token). On entry, the guard MUST consult `AuthenticationService.check()` and either allow navigation or redirect to `/auth/sign-in` (a frontend route — NOT the REST `…/auth/login` endpoint, which belongs to the Authorization Code flow).

`check()` MUST treat the access token as the only locally-inspectable credential. The refresh token is OPAQUE (RFC 6749 — random bytes, not a JWT), so `check()` MUST NOT run `isTokenExpired()` against it. The refresh token's validity is the backend's authority (stored in DB); the client discovers an expired/revoked refresh only by attempting `signInUsingRefreshToken()` and receiving `invalid_grant`.

#### Scenario: Unauthenticated user is redirected to sign-in

- **WHEN** an unauthenticated user navigates to a protected route (e.g., `/admin/...` or `/dashboard`)
- **THEN** `authenticationPasswordGuard` consults `check()`
- **AND** redirects to the frontend route `/auth/sign-in?redirectURL=<original>`

#### Scenario: Authenticated user with a valid access token proceeds

- **WHEN** a user with a non-expired access JWT and a stored opaque refresh token navigates to a protected route
- **THEN** `check()` returns `true` WITHOUT inspecting the refresh token's contents
- **AND** the route activates (no bounce back to sign-in)

#### Scenario: Expired access token triggers a backend refresh, not a local refresh-expiry check

- **WHEN** `check()` finds the access JWT expired and a stored opaque refresh token present
- **THEN** it calls `signInUsingRefreshToken()` (which asks the backend to validate the refresh)
- **AND** on backend `invalid_grant` it clears the store and resolves `false` (bounce to sign-in)
- **AND** it NEVER decodes the opaque refresh token as a JWT to decide expiry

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

The component layer (NOT the adapter) SHALL handle navigation: on a successful `signIn(...)` emission it MUST navigate to the landing route resolved for the new session — a validated `?redirectURL=` first, then the first role of the session carrying a validated `defaultRedirection`, then `/` — as specified by the capability `frontend-role-ui-preferences`; on failure, no navigation occurs and the form remains visible for retry.

The navigation MUST be sequenced behind the settled load of the current account, so the role
preference is read from the session that just signed in. The `?continue=` OAuth branch is NOT
affected by this requirement: when the sign-in carries a valid `continue` URL, the component
establishes the hub session and hands off to the backend authorize endpoint by full-page navigation,
with no landing resolution involved.

#### Scenario: Successful login without a redirect parameter honors the role preference

- **WHEN** `signIn()` emits `true` and the session's first role declares `defaultRedirection: '/dashboard'`
- **THEN** the component navigates to `/dashboard`

#### Scenario: Successful login with a safe redirect parameter honors it

- **WHEN** `signIn()` emits `true` after a bounce that carried `?redirectURL=/iam/accounts`
- **THEN** the component navigates to `/iam/accounts`, regardless of any role preference

#### Scenario: Successful login with neither a parameter nor a role preference navigates home

- **WHEN** `signIn()` emits `true`, no `redirectURL` was requested, and no role carries a redirection
- **THEN** the component navigates to `/`

#### Scenario: The OAuth continue branch is unaffected

- **WHEN** the sign-in carries a valid `?continue=` URL
- **THEN** the component establishes the hub session and performs the full-page handoff as before
- **AND** no landing resolution and no router navigation are performed

#### Scenario: Failed login does NOT navigate

- **WHEN** `signIn()` Observable errors
- **THEN** the component does NOT navigate
- **AND** the form remains visible with the email value preserved

