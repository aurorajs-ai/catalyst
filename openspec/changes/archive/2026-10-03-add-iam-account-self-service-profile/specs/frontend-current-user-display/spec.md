## MODIFIED Requirements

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

## ADDED Requirements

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

