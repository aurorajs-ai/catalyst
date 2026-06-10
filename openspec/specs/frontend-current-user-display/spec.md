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
IAM-coupled adapter. The default adapter SHALL expose the same port contract — `displayName`, `email`,
`permissions` signals, a `permissionsLoaded` signal, a `hasPermission(permission)` helper, and a
`load()` method — return an anonymous/blank identity with an empty permission set, resolve
`permissionsLoaded` immediately (no query to await), and perform no `iamMeAccount` query. This keeps the
dependency injection resolvable, the displayed identity non-fabricated, and permission-gated navigation
correctly empty when the IAM-backed adapter is absent.

#### Scenario: No-IAM scaffold resolves the anonymous adapter

- **WHEN** the scaffold has no IAM bounded context and `CurrentAccountService` is injected
- **THEN** the framework-default anonymous adapter is provided
- **AND** `load()` issues no `iamMeAccount` query

#### Scenario: Sidebar shows a neutral anonymous identity without IAM

- **WHEN** the anonymous adapter backs `CurrentAccountService`
- **THEN** the sidebar renders blank/anonymous `displayName` and `email` rather than a fabricated user

#### Scenario: Anonymous adapter exposes an empty, resolved permission set

- **WHEN** the anonymous adapter backs `CurrentAccountService`
- **THEN** `permissions` is empty
- **AND** `permissionsLoaded` is true so permission-gated consumers do not wait on a query that will never run
- **AND** every `hasPermission(...)` check returns false

### Requirement: The session surface exposes the account's permissions

The `CurrentAccountService` port SHALL expose the session's permissions as a `permissions` signal of
permission strings, a `permissionsLoaded` readiness signal, and a `hasPermission(permission)` helper;
the IAM-coupled adapter MUST populate `permissions` from `iamMeAccount.dPermissions.all` (the same
denormalized convention the backend authorization guard reads) and the `iamMeAccount` query selection
MUST request `dPermissions`. The `@aurora` framework stays IAM-free: only the abstraction lives there,
the IAM population lives in the app-side adapter.

#### Scenario: Permissions are populated from the me-query

- **WHEN** the IAM adapter's `load()` resolves `iamMeAccount` with `dPermissions.all = ['hub.access', 'hub.dashboard.access']`
- **THEN** the port's `permissions` signal contains exactly those strings
- **AND** `permissionsLoaded` becomes true

#### Scenario: hasPermission reflects the loaded set

- **WHEN** the session's `permissions` contains `'hub.dashboard.access'`
- **THEN** `hasPermission('hub.dashboard.access')` returns true
- **AND** `hasPermission('hub.app.get')` returns false

#### Scenario: hasPermission is false until permissions resolve

- **WHEN** the session's permissions have not yet resolved (`permissionsLoaded` is false)
- **THEN** `hasPermission(anything)` returns false

#### Scenario: A failed load settles readiness with an empty set

- **WHEN** the `iamMeAccount` query fails
- **THEN** `permissions` stays empty
- **AND** `permissionsLoaded` becomes true (settled, best-effort) so consumers are not blocked forever

