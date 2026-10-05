## MODIFIED Requirements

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

## ADDED Requirements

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
