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

The sidebar user component SHALL display the authenticated user's real name and email, and the hardcoded user MUST be removed from the navigation data. It SHALL also display the user's avatar: the stored photo (read with `iamMeAvatarAccount` together with `iamMeAccount`) when the user has one, and otherwise the user's initials (first letter of the name and first letter of the surname, or the first letter of the display name when there is no surname) on a background colour derived deterministically from the account id, so the same account always gets the same colour across sessions and devices. The initials and their background SHALL meet WCAG AA contrast. The hardcoded avatar image MUST be removed. The "Account" item of the user menu SHALL open the profile (capability `frontend-account-profile`) through the session surface, and the visible labels of the items this change touches ("Account", "Log out") SHALL be translated.

#### Scenario: Real identity is shown
- **WHEN** `iamMeAccount` resolves with the user's `user.name` and account `email`
- **THEN** the sidebar shows that name and email (not the previous hardcoded "Carlos" / "carlos@aurora.dev")

#### Scenario: Navigation data no longer hardcodes the user
- **WHEN** the navigation data is built
- **THEN** it does not provide a hardcoded name or email for the current user

#### Scenario: The stored photo is shown
- **WHEN** `iamMeAvatarAccount` resolves with the user's photo data URI
- **THEN** the sidebar avatar shows that image

#### Scenario: Initials are shown without a photo
- **GIVEN** a user named "Ana" with surname "López" and no photo
- **WHEN** the sidebar renders the avatar
- **THEN** it shows "AL" on a background colour computed from the account id
- **AND** rendering the same account again, in another session, yields the same colour

#### Scenario: Initials return when the photo is removed
- **GIVEN** the sidebar shows the user's photo
- **WHEN** the session reports no photo any more
- **THEN** the avatar image is removed and the initials are shown

#### Scenario: The Account item opens the profile
- **WHEN** the user selects "Account" in the user menu
- **THEN** the session surface's open-profile action is invoked

#### Scenario: The user menu offers only Account and Log out
- **WHEN** the user opens the user menu
- **THEN** its only items are "Account" and "Log out"

### Requirement: Graceful state before the user loads

The sidebar SHALL render a non-misleading state until the current user resolves, and MUST NOT show stale or fabricated identity values.

#### Scenario: Pending load
- **WHEN** the `iamMeAccount` query has not yet resolved
- **THEN** the sidebar shows a neutral placeholder (e.g., blank/skeleton) rather than hardcoded identity values

### Requirement: Current account degrades to a framework default without IAM

When no IAM bounded context is installed (clean scaffold / none-mode), the shell SHALL resolve `CurrentAccountService` from a framework-default anonymous adapter in `@aurora` rather than from the IAM-coupled adapter. The default adapter SHALL expose the same port contract — `displayName`, `email`, `permissions` signals, a `permissionsLoaded` signal, a `defaultRedirection` signal, a `hasHiddenVerticalNavigation` signal, a `loaded` signal, an `accountId` signal, an `avatarSrc` signal, an `initials` signal, a `hasPermission(permission)` helper, an `openProfile()` action, and a `load()` method — return an anonymous/blank identity with an empty permission set, no role preferences, no account id, no avatar and blank initials, resolve `permissionsLoaded` and `loaded` immediately (no query to await), perform no `iamMeAccount` or `iamMeAvatarAccount` query, and make `openProfile()` a no-op. This keeps the dependency injection resolvable, the displayed identity non-fabricated, permission-gated navigation correctly empty, and the landing resolution correctly falling back to the application root when the IAM-backed adapter is absent.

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

#### Scenario: Anonymous adapter exposes no avatar and a no-op profile action

- **WHEN** the anonymous adapter backs `CurrentAccountService`
- **THEN** `accountId` and `avatarSrc` are null and `initials` is blank
- **AND** calling `openProfile()` opens nothing and raises no error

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

### Requirement: The profile language is applied as the active panel language when it changes

`CurrentAccountIamAdapter` SHALL set the user's profile language (`IamUser.langId`, resolved against `LangService.panel` to the panel language `iso6392`) as the active Transloco language on the first successful session load and on any later load whose `langId` differs from the one applied before. It MUST NOT re-apply it on other reloads, so a temporary switch from the header selector survives them. The header selector SHALL remain session-only and never write to the profile.

#### Scenario: First session load applies the profile language

- **WHEN** the session loads for the first time and the user's `langId` maps to a panel language
- **THEN** that language becomes the active Transloco language

#### Scenario: A reload with the same langId keeps a temporary header switch

- **GIVEN** the profile language was applied and the user then picked another language in the header selector
- **WHEN** the session reloads (for example after changing the photo, or after saving a profile whose `langId` did not change)
- **THEN** the active language is not touched

#### Scenario: Saving a different langId applies it

- **WHEN** the profile is saved with a `langId` different from the one applied before
- **THEN** the new language becomes the active Transloco language

#### Scenario: No usable langId changes nothing

- **WHEN** the user has no `langId`, or it does not map to a language in `LangService.panel`
- **THEN** the active language is kept

#### Scenario: Panel languages arriving after the account

- **WHEN** the account loads before the panel languages are available
- **THEN** the profile language is applied once, as soon as the panel languages arrive

### Requirement: The session surface exposes the account's direct tenants

The `CurrentAccountService` port SHALL expose the session account's DIRECT tenants (id and name) as a `tenants` signal, never the descendants that `dTenants` may add. The IAM-coupled adapter MUST populate it from `iamMeAccount`, whose selection MUST request `tenants { id name }`. The anonymous adapter SHALL expose an empty list. The `@aurora` framework keeps only the abstraction (HR-PORTS-001).

#### Scenario: Account with two direct tenants

- **GIVEN** an account assigned to tenants `T1` and `T2`, with `hasAddChildTenants` true and a child tenant `C` of `T1`
- **WHEN** the session loads
- **THEN** `tenants` holds `T1` and `T2` with their names, and not `C`

#### Scenario: Before the load resolves

- **WHEN** the session has not loaded yet
- **THEN** `tenants` is empty

#### Scenario: Without IAM

- **WHEN** the anonymous adapter backs `CurrentAccountService`
- **THEN** `tenants` is empty and no query is issued
