## ADDED Requirements

### Requirement: Sidebar loads the authenticated user

The admin layout SHALL load the current authenticated user via the `iamMeAccount` query and feed it to the sidebar user component, instead of using hardcoded values.

#### Scenario: Current user is fetched for an authenticated session
- **WHEN** the admin layout renders for an authenticated session
- **THEN** it issues the `iamMeAccount` query and supplies the result to the sidebar user component

### Requirement: Sidebar displays the real name and email

The sidebar user component SHALL display the authenticated user's real name and email, and the hardcoded user MUST be removed from the navigation data.

#### Scenario: Real identity is shown
- **WHEN** `iamMeAccount` resolves with the user's `user.name` and account `email`
- **THEN** the sidebar shows that name and email (not the previous hardcoded "Carlos" / "carlos@aurora.dev")

#### Scenario: Navigation data no longer hardcodes the user
- **WHEN** the navigation data is built
- **THEN** it does not provide a hardcoded name or email for the current user

### Requirement: Graceful state before the user loads

The sidebar SHALL render a non-misleading state until the current user resolves, and MUST NOT show stale or fabricated identity values.

#### Scenario: Pending load
- **WHEN** the `iamMeAccount` query has not yet resolved
- **THEN** the sidebar shows a neutral placeholder (e.g., blank/skeleton) rather than hardcoded identity values
