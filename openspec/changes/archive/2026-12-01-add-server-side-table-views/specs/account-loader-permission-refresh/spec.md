# Spec Delta

## ADDED Requirements

### Requirement: The tenant refresh also recomputes `dAncestorTenants`

When `refreshTenants` is requested, the loader SHALL recompute `dAncestorTenants` with the shared
derivation of capability `iam-account-tenant-denormalization`, in the same refresh as `dTenants`,
and the returned account SHALL carry the recomputed value. Without `refreshTenants` the loader SHALL
return the stored `dAncestorTenants` and issue no query for it (BR-IAM-ACCOUNT-007: the per-request
path never recalculates).

#### Scenario: A refreshed account carries the current ancestors

- **GIVEN** an account whose direct tenant C was moved under a new parent Q after its `dAncestorTenants` was stored
- **WHEN** `loadById(accountId, { refreshTenants: true })` is called
- **THEN** the returned `AuthenticatedAccount.dAncestorTenants` contains Q

#### Scenario: The ancestors are refreshed even when the account cannot widen to descendants

- **GIVEN** an account with a direct tenant and `hasAddChildTenants` false
- **WHEN** `loadById(accountId, { refreshTenants: true })` is called
- **THEN** the tenant rows are read and `dAncestorTenants` is recomputed

#### Scenario: A request-time load does not recompute

- **WHEN** `loadById(accountId)` is called with no `refreshTenants`
- **THEN** the returned account carries the stored `dAncestorTenants` and no tenant query is issued

### Requirement: Recomputed `dAncestorTenants` is persisted only when it changed

The loader SHALL write `dAncestorTenants` only when the recomputed set differs from the stored one,
comparing both as sets, and SHALL write `dTenants` and `dAncestorTenants` in one update when both
changed. A refresh whose results equal the stored values SHALL issue no write.

#### Scenario: Unchanged ancestors perform no write

- **WHEN** the recomputed `dAncestorTenants` holds the same ids as the stored one, in any order, and `dTenants` is unchanged
- **THEN** no `UPDATE` is issued against the account row

#### Scenario: Changed ancestors are persisted once

- **WHEN** only the recomputed `dAncestorTenants` differs from the stored one
- **THEN** the account row is updated once with the new `dAncestorTenants` and the cached principal is evicted

### Requirement: An ancestor refresh failure follows the tenant refresh failure contract

A failure while recomputing or persisting `dAncestorTenants` SHALL follow the tenant refresh
contract: logged and answered with the stored `dTenants` and `dAncestorTenants` when `refreshTenants`
is `true`, rethrown under `'strict'`, and never suppressing the permission refresh.

#### Scenario: A failure falls back to both stored values

- **WHEN** `loadById(accountId, { refreshTenants: true })` is called and the tenant read throws
- **THEN** the error is logged, not rethrown, and the returned account carries the stored `dTenants` and `dAncestorTenants`

#### Scenario: A failure under strict is rethrown

- **WHEN** `loadById(accountId, { refreshTenants: 'strict' })` is called and the tenant read throws
- **THEN** the loader rethrows the failure
