# Spec Delta

## MODIFIED Requirements

### Requirement: Role preferences are applied once per session materialization

The client SHALL apply the role UI preferences exactly once for each session materialization, and the materialization points are exactly four: a successful sign-in, the start of an impersonation, the end of an impersonation, and an identity change that the client did not start and follows (`frontend-account-impersonation`). Re-opening the application with an existing valid session (cold boot or page reload), a transparent token refresh, and any guard-driven session recovery MUST NOT trigger a landing navigation, so the user is never pulled away from the route they requested.

The guard-driven recovery path in particular MUST keep its existing contract of never navigating: it
resolves the navigation the guard is already handling.

#### Scenario: Cold boot does not redirect

- **WHEN** the user reloads the browser on `/iam/accounts` with a valid existing session
- **THEN** the account is loaded as before
- **AND** the user stays on `/iam/accounts`

#### Scenario: A transparent refresh does not redirect

- **WHEN** an expired access token is renewed transparently while the user works on a route
- **THEN** no landing navigation occurs

#### Scenario: A guard-driven recovery does not redirect

- **WHEN** a route guard recovers the session during a navigation
- **THEN** no landing navigation is issued and the navigation the guard is resolving proceeds

#### Scenario: Each materialization applies the preferences again

- **WHEN** a user signs in, starts an impersonation, and ends it
- **THEN** the preferences are resolved and applied once for each of the three transitions, against the account of the session that just became active

#### Scenario: A followed identity change applies the preferences

- **WHEN** a request of a tab is refused because the identity of the session changed in another tab
- **THEN** the tab loads the new account and its preferences are resolved and applied once
