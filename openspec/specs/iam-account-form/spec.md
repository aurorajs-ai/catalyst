# iam-account-form Specification

## Purpose

Defines the administration form that creates and edits an IAM account (`USER` or `SERVICE`): which
fields it shows for each account type, how it validates them (required fields, password rules,
asynchronous email and username uniqueness), how it handles tenant, role, client and language
selection, and how it assembles the submitted payload.

## Requirements

### Requirement: Account type selection and edit-mode lock

The form SHALL require an account `type` of either `USER` or `SERVICE`, and SHALL lock the `type` control in edit mode while still submitting its value.

#### Scenario: Type is required

- **WHEN** the form is submitted with no `type` selected
- **THEN** submission is blocked and a required-validation error is shown on the `type` field

#### Scenario: Type is locked but preserved in edit mode

- **WHEN** the form is opened in `edit` mode with an existing account
- **THEN** the `type` control is non-editable (read-only) for the user
- **AND** the submitted payload still carries the original `type` value

### Requirement: Conditional client selector

The form SHALL show the `clientId` selector only in `new` mode when more than one client matches the selected `type`, and SHALL require it while shown.

#### Scenario: Client selector hidden in edit mode

- **WHEN** the form is opened in `edit` mode
- **THEN** the `clientId` selector is not rendered

#### Scenario: Single matching client auto-selected in new mode

- **WHEN** the form is in `new` mode and exactly one client matches the selected `type`
- **THEN** that client is auto-selected and the selector is not shown

### Requirement: Asynchronous email and username uniqueness

The form SHALL validate `email` and `username` for server-side uniqueness asynchronously, excluding the account's own current value when in `edit` mode.

#### Scenario: Duplicate email rejected

- **WHEN** the user enters an email already used by another account
- **THEN** a uniqueness error is shown on the `email` field and submission is blocked

#### Scenario: Own email accepted in edit mode

- **WHEN** the account is edited and the `email` keeps its original value
- **THEN** no uniqueness error is raised for that value

### Requirement: Username rendering per account type

The form SHALL render the `username` field bound to a single control regardless of whether the visible block is the `SERVICE` block or the `USER` block.

#### Scenario: Service account shows username

- **WHEN** the selected `type` is `SERVICE`
- **THEN** the `username` field is shown and required

#### Scenario: User account shows username

- **WHEN** the selected `type` is `USER`
- **THEN** the `username` field is shown and required

### Requirement: Tenant assignment

The form SHALL show the `tenantIds` multi-select and require at least one tenant when more than one tenant option exists, and SHALL auto-select the only tenant in `new` mode when a single option exists.

#### Scenario: Tenant required when multiple options

- **WHEN** more than one tenant option is available and none is selected
- **THEN** submission is blocked with a required-validation error on `tenantIds`

#### Scenario: Single tenant auto-selected

- **WHEN** the form is in `new` mode and exactly one tenant option exists
- **THEN** that tenant is pre-selected

### Requirement: Password requirement scoped to user accounts

The form SHALL require `password` and `repeatPassword` only when `type` is `USER` and `mode` is `new`, and SHALL clear those validators for `SERVICE` accounts.

#### Scenario: Password required for new user account

- **WHEN** `type` is `USER`, `mode` is `new`, and `password` is empty
- **THEN** submission is blocked with a required-validation error on `password`

#### Scenario: Password not required for service account

- **WHEN** `type` is `SERVICE`
- **THEN** `password` and `repeatPassword` carry no validation errors when empty

### Requirement: Password strength rules

The `password` field SHALL satisfy the strength rules — minimum length 8, at least one digit, one special character, one lowercase and one uppercase letter — when validated for a `USER` account.

#### Scenario: Weak password rejected

- **WHEN** a `USER` account password fails any strength rule
- **THEN** a password-rule error is shown and submission is blocked

### Requirement: Password confirmation match

The `repeatPassword` field SHALL equal the `password` field value.

#### Scenario: Mismatched confirmation rejected

- **WHEN** `repeatPassword` differs from `password`
- **THEN** a match error is shown on `repeatPassword` and submission is blocked

### Requirement: User identity fields for user accounts

The form SHALL require `name` and `surname` when `type` is `USER`.

#### Scenario: Missing name rejected for user account

- **WHEN** `type` is `USER` and `name` or `surname` is empty
- **THEN** submission is blocked with a required-validation error on the empty field

### Requirement: Submit payload assembly and sanitization

On submit, the form SHALL lowercase `email` and `username`, strip `repeatPassword`, null the `user` object for `SERVICE` accounts, and generate client-side UUIDs for new account and user records. The emitted `user` object SHALL NOT carry `isTwoFactorAuthenticationEnabled` nor any other two-factor field: the form never writes two-factor state.

#### Scenario: Service submit nulls the user object

- **WHEN** a valid `SERVICE` account is submitted
- **THEN** the emitted payload has `user` set to `null`

#### Scenario: New user submit carries generated ids and sanitized values

- **WHEN** a valid new `USER` account is submitted
- **THEN** the emitted payload has a generated account `id`, a generated `user.id` whose `accountId` matches the account `id`, lowercased `email`/`username`, and no `repeatPassword`

#### Scenario: The payload carries no two-factor field

- **WHEN** a valid `USER` account is submitted, new or edited
- **THEN** the emitted `user` object has no `isTwoFactorAuthenticationEnabled` key

### Requirement: Per-field validation feedback

The form SHALL surface validation errors per field through the Signal Forms error model so each invalid control displays its own messages.

#### Scenario: Field error displayed

- **WHEN** a control becomes invalid and is touched
- **THEN** that control's field shows its validation message(s)

### Requirement: Language preference options restricted to panel languages

El selector de idioma del usuario (`user.langId`) SHALL ofrecer únicamente los idiomas del computed `panel` de `LangService` (`environment.lang.langs` resuelto contra el catálogo por `iso6392`, sin gate de `isActive`), porque la preferencia de panel de un usuario solo puede ser un idioma que el panel realmente sirve. El valor persistido sigue siendo el `id` (UUID) del idioma en el catálogo.

#### Scenario: Opciones del selector limitadas al panel

- **WHEN** el catálogo contiene `es`, `en` y `fr`, y `environment.lang.langs = ['es', 'en']`
- **THEN** el selector de idioma del formulario de Account ofrece solo `es` y `en`, con nombre y bandera del catálogo

#### Scenario: La preferencia persiste el UUID del catálogo

- **WHEN** el usuario selecciona un idioma y guarda el formulario
- **THEN** el payload lleva en `user.langId` el `id` (UUID) de ese idioma tal como lo sirve `coreGetLangs`

### Requirement: An administrator resets two-factor authentication from the account

In edit mode for a `USER` account, the form SHALL show the user's two-factor state (active or inactive)
and a "Reset 2FA" action, rendered only when the session holds the permission `iam.account.resetTwoFactor`
and enabled only when 2FA is active. The action SHALL open a confirmation dialog explaining that the user
will have to enrol again and that live sessions are kept; confirming SHALL call the dedicated reset
operation with the account id and, on success, show a translated confirmation and refresh the shown
state. Cancelling SHALL send nothing. A server error SHALL show its translated message.

#### Scenario: Reset after confirmation

- **GIVEN** an administrator holding `iam.account.resetTwoFactor` edits a USER account whose 2FA is active
- **WHEN** the administrator selects "Reset 2FA" and confirms the dialog
- **THEN** the reset operation is called with the account id and the form shows 2FA as inactive

#### Scenario: Cancelling sends nothing

- **WHEN** the administrator selects "Reset 2FA" and cancels the dialog
- **THEN** no request is sent

#### Scenario: The action is hidden without the permission

- **GIVEN** an administrator without `iam.account.resetTwoFactor`
- **WHEN** the administrator edits a USER account with 2FA active
- **THEN** no "Reset 2FA" action is rendered

### Requirement: Edit mode shows and keeps every direct tenant and role of the account

In `edit` mode the account form SHALL pass the account's own relation objects (`tenants`, `roles`)
to the `tenantIds` and `roleIds` multi-selects as their already-selected labels. The selector
SHALL therefore show every direct tenant and role of the account, even when the option catalog
loaded for the form does not contain them, for example when there are more tenants than the
resolver's option limit. Adding or removing one tenant or role SHALL keep every other direct
tenant or role in the submitted `tenantIds` / `roleIds`. This requirement applies to the edit
form only. It changes neither how the options are loaded nor the backend tenant and role rules
(`BR-IAM-ACCOUNT-015`, `BR-IAM-ACCOUNT-017`).

#### Scenario: All direct tenants are shown when the options are truncated

- **WHEN** the form opens in `edit` mode for an account with 17 direct tenants and `tenantOptions` contains only 1 of them
- **THEN** the `tenantIds` selector shows the 17 tenant names
- **AND** the `tenantIds` value has the 17 ids

#### Scenario: Adding a tenant keeps the ones outside the options

- **WHEN** in that form the user adds one tenant from the options and submits
- **THEN** the submitted `tenantIds` contains the 17 original ids plus the added one

#### Scenario: Roles behave the same

- **WHEN** the form opens in `edit` mode for an account whose roles are not all in `roleOptions`
- **THEN** the `roleIds` selector shows every role name of the account
