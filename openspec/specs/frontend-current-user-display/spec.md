# frontend-current-user-display Specification

## Purpose
TBD - created by archiving change add-iam-me-account. Update Purpose after archive.
## Requirements
### Requirement: Current user is loaded when authentication is established

The app SHALL load the current authenticated user via the `iamMeAccount` query once authentication is established — on a successful sign-in AND when a valid session already exists on app load (direct navigation / refresh to an authenticated URL) — and supply it to the sidebar user component, instead of using hardcoded values.

#### Scenario: Current user is fetched when the session is established
- **WHEN** authentication is established (sign-in, or a valid session is present on app load)
- **THEN** the `iamMeAccount` query is issued and its result is supplied to the sidebar user component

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

### Requirement: Current account degrades to a framework default without IAM

When no IAM bounded context is installed (clean scaffold / none-mode), the shell SHALL resolve
`CurrentAccountService` from a framework-default anonymous adapter in `@aurora` rather than from the
IAM-coupled adapter. The default adapter SHALL expose the same port contract (`displayName`, `email`
signals and a `load()` method), return an anonymous/blank identity, and perform no `iamMeAccount` query.
This keeps the dependency injection resolvable and the displayed identity non-fabricated when the
IAM-backed adapter is absent.

#### Scenario: No-IAM scaffold resolves the anonymous adapter
- **WHEN** the scaffold has no IAM bounded context and `CurrentAccountService` is injected
- **THEN** the framework-default anonymous adapter is provided
- **AND** `load()` issues no `iamMeAccount` query

#### Scenario: Sidebar shows a neutral anonymous identity without IAM
- **WHEN** the anonymous adapter backs `CurrentAccountService`
- **THEN** the sidebar renders blank/anonymous `displayName` and `email` rather than a fabricated user

