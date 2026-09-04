## MODIFIED Requirements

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

## ADDED Requirements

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

## REMOVED Requirements

### Requirement: Successful login navigates to `/`; failure stays on `/auth/sign-in`

**Reason**: The requirement was already stale before this change — the component honors a validated
`?redirectURL=` and has done so since the sign-in bounce was introduced — and this change adds a
second precedence step (the session's role `defaultRedirection`). A requirement whose name fixes the
landing route to `/` cannot describe either behavior, so it is replaced by
"Successful login navigates to the resolved landing route; failure stays on `/auth/sign-in`" above.

**Migration**: None for consumers — no public API changes. Anything asserting a literal
`router.navigate(['/'])` after sign-in must instead assert the resolved landing route: `/` remains
the outcome only when no explicit redirection and no role redirection apply.
