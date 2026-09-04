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

When no IAM bounded context is installed (clean scaffold / none-mode), the shell SHALL resolve `CurrentAccountService` from a framework-default anonymous adapter in `@aurora` rather than from the IAM-coupled adapter. The default adapter SHALL expose the same port contract — `displayName`, `email`, `permissions` signals, a `permissionsLoaded` signal, a `defaultRedirection` signal, a `hasHiddenVerticalNavigation` signal, a `loaded` signal, a `hasPermission(permission)` helper, and a `load()` method — return an anonymous/blank identity with an empty permission set and no role preferences, resolve `permissionsLoaded` and `loaded` immediately (no query to await), and perform no `iamMeAccount` query. This keeps the dependency injection resolvable, the displayed identity non-fabricated, permission-gated navigation correctly empty, and the landing resolution correctly falling back to the application root when the IAM-backed adapter is absent.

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

#### Scenario: Anonymous adapter exposes neutral, resolved role preferences

- **WHEN** the anonymous adapter backs `CurrentAccountService`
- **THEN** `defaultRedirection` is null and `hasHiddenVerticalNavigation` is false
- **AND** `loaded` is true so the landing resolution does not wait on a query that will never run
- **AND** a materialized session lands on the application root with the sidebar state untouched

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

### Requirement: The session surface exposes the account's role UI preferences

The `CurrentAccountService` port SHALL expose the role-provided UI preferences of the session as two derived signals: `defaultRedirection`, holding the `defaultRedirection` of the FIRST role that carries a non-empty value in the order the server delivers the roles (`null` when no role carries one), and `hasHiddenVerticalNavigation`, holding the logical OR of the roles' flags with a null flag treated as `false`. The IAM-coupled adapter MUST populate them from the `iamMeAccount` result, and the `iamMeAccount` query selection MUST request `roles { id defaultRedirection hasHiddenVerticalNavigation }`. The `@aurora` framework stays IAM-free per HR-PORTS-001: only the abstraction lives there, the IAM population lives in the app-side adapter.

`defaultRedirection` is exposed RAW — the port performs no validation of the value beyond treating
`null` and an empty string identically (both mean "this role carries no redirection"; an empty
string is not a path). Deciding whether a non-empty stored value may be navigated to belongs to the
landing resolution (capability `frontend-role-ui-preferences`), so the port never silently swallows
a misconfigured value.

#### Scenario: The first role carrying a redirection wins

- **WHEN** `load()` resolves an account whose roles are `[{ defaultRedirection: null }, { defaultRedirection: '/production' }]`
- **THEN** `defaultRedirection()` is `/production`

#### Scenario: No role redirection yields null

- **WHEN** `load()` resolves an account whose roles carry no `defaultRedirection`
- **THEN** `defaultRedirection()` is null

#### Scenario: An external value is exposed unchanged

- **WHEN** `load()` resolves an account whose first role declares `defaultRedirection: 'https://external-app.example/portal'`
- **THEN** `defaultRedirection()` is that exact string, unvalidated

#### Scenario: Any role hiding the navigation raises the flag

- **WHEN** `load()` resolves an account whose roles are `[{ hasHiddenVerticalNavigation: false }, { hasHiddenVerticalNavigation: true }]`
- **THEN** `hasHiddenVerticalNavigation()` is true

#### Scenario: Null flags are treated as false

- **WHEN** `load()` resolves an account whose roles declare `hasHiddenVerticalNavigation` as null
- **THEN** `hasHiddenVerticalNavigation()` is false

#### Scenario: A failed load exposes neutral preferences

- **WHEN** the `iamMeAccount` query fails
- **THEN** `defaultRedirection()` is null
- **AND** `hasHiddenVerticalNavigation()` is false

### Requirement: The session surface signals when the current load has settled

The `CurrentAccountService` port SHALL expose a `loaded` signal that reports whether the CURRENT load has settled: it MUST start `false`, MUST return to `false` when `load()` is invoked again, and MUST become `true` when that invocation settles — on success AND on failure, so a failing query never blocks a consumer forever. Consumers that must act on the account of the session that just became active MUST be able to distinguish "not loaded yet" from "loaded for a previous session"; a latch that never returns to `false` cannot express that distinction and is therefore not sufficient.

This signal is distinct from `permissionsLoaded`, whose one-way semantics stay exactly as they are, so
the sidebar and the permission guard keep their current behavior across a session swap.

#### Scenario: Readiness starts false

- **WHEN** the adapter is constructed and `load()` has not been called
- **THEN** `loaded()` is false

#### Scenario: Readiness resolves on success

- **WHEN** `load()` resolves the account
- **THEN** `loaded()` is true

#### Scenario: Readiness resolves on failure

- **WHEN** `load()` fails
- **THEN** `loaded()` is true
- **AND** the account-derived signals are blank

#### Scenario: A new load re-arms the readiness gate

- **WHEN** `load()` is invoked again for a new session while a previous load had settled
- **THEN** `loaded()` is false until the new invocation settles
- **AND** it becomes true again once it does

#### Scenario: Permission readiness is unchanged

- **WHEN** `load()` is invoked again for a new session
- **THEN** `permissionsLoaded()` keeps its existing behavior and is not reset by this signal's semantics

