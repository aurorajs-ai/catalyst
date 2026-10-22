## ADDED Requirements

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
