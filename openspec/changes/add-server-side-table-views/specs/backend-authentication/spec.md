# Spec Delta

## ADDED Requirements

### Requirement: Every authenticated principal carries `dAncestorTenants`

The authenticated principal SHALL carry `dAncestorTenants` (the ancestors of the account's direct
tenants, capability `iam-account-tenant-denormalization`) on every principal-building path: the IAM
account loader, the framework-default loader of a clean scaffold and the anonymous principal of
`none` mode (both an empty list).

#### Scenario: The local-provider principal carries the stored ancestors

- **GIVEN** the local-provider strategy and an account whose stored `dAncestorTenants` is `{P}`
- **WHEN** a request authenticates with that account's token
- **THEN** the principal's `dAncestorTenants` is `{P}`

#### Scenario: A principal without IAM carries no ancestors

- **WHEN** a request is served in `none` mode, or by the framework-default loader of a clean scaffold
- **THEN** the principal's `dAncestorTenants` is the empty list

### Requirement: The Aurora Hub consumer requests `dAncestorTenants` from the hub

In `aurora-hub` mode the satellite SHALL request `dAncestorTenants` in its `iamMeAccount` query and
SHALL put it on the principal, so a satellite resolves tenant ancestors without any local tenant
row.

#### Scenario: A satellite principal carries the hub's ancestors

- **GIVEN** a hub whose `iamMeAccount` returns `dAncestorTenants` `{P, R}` for an account
- **WHEN** a satellite in `aurora-hub` mode validates that account's token
- **THEN** the principal's `dAncestorTenants` is `{P, R}`
