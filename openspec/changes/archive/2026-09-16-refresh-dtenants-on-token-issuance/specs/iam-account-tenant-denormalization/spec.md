# iam-account-tenant-denormalization Specification

## Purpose

Defines the denormalized `dTenants` cache on `IamAccount`: how it is derived from the account's tenant associations and the persisted `hasAddChildTenants` flag, and why every write point that produces it must share one derivation.

## ADDED Requirements

### Requirement: `hasAddChildTenants` is a persisted property of the account

`hasAddChildTenants` SHALL be a persisted boolean property of `IamAccount`, not a transient input read once and discarded. Both the account create operation and the account update operation SHALL store the value they receive onto the account row. When a create payload omits `hasAddChildTenants`, the persisted value SHALL default to `false`.

#### Scenario: Creating an account with hasAddChildTenants persists it

- **WHEN** an account is created with `hasAddChildTenants: true`
- **THEN** the account row SHALL persist `hasAddChildTenants` as `true`
- **AND** a later read of the account SHALL return that same value

#### Scenario: Creating an account through the API always supplies hasAddChildTenants explicitly

- **GIVEN** the generated GraphQL create input declares `hasAddChildTenants` as a non-null field
- **WHEN** an account is created through the API
- **THEN** the request SHALL carry an explicit `hasAddChildTenants` value — GraphQL validation rejects an omitted value before it ever reaches the backend

#### Scenario: The column default applies only to a row created outside the API

- **WHEN** an account row is created outside the API, such as by a seed or a migration, without setting `hasAddChildTenants`
- **THEN** the persisted value SHALL be `false`, via the column's default

#### Scenario: Updating hasAddChildTenants changes the persisted value

- **WHEN** an existing account is updated with a `hasAddChildTenants` value different from the one stored
- **THEN** the account row SHALL persist the new value
- **AND** every later derivation of `dTenants` for that account SHALL use the updated value

### Requirement: `dTenants` is derived from the account's direct tenants, extended with current descendants when enabled

`dTenants` SHALL be derived as the account's direct tenant associations when `hasAddChildTenants` is `false`. When `hasAddChildTenants` is `true`, `dTenants` SHALL be derived as the account's direct tenant associations UNIONED with the CURRENT descendants of each direct tenant in the tenant tree, read at derivation time rather than cached from a prior computation.

#### Scenario: hasAddChildTenants false derives direct tenants only

- **GIVEN** an account whose `hasAddChildTenants` is `false` and whose direct tenant associations are `{T1, T2}`
- **WHEN** `dTenants` is derived
- **THEN** the result SHALL be exactly `{T1, T2}`, with no descendant tenant included

#### Scenario: hasAddChildTenants true derives direct tenants plus their current descendants

- **GIVEN** an account whose `hasAddChildTenants` is `true`, whose direct tenant associations are `{T1}`, and whose tenant `T1` currently has descendants `{T1a, T1b}`
- **WHEN** `dTenants` is derived
- **THEN** the result SHALL be `{T1, T1a, T1b}`

#### Scenario: A descendant created after a prior derivation is included in the next derivation

- **GIVEN** an account whose `hasAddChildTenants` is `true` and whose direct tenant `T1` gains a new child tenant `T1c` after the account's `dTenants` was last computed
- **WHEN** `dTenants` is derived again
- **THEN** the result SHALL include `T1c`

### Requirement: The derivation is one shared contract used by every write point that produces `dTenants`

The `dTenants` derivation SHALL be implemented as a single function shared by every operation that produces it: the account create operation, the account update operation, and the token-issuance tenant refresh (capability `account-loader-permission-refresh`). No call site SHALL reimplement the derivation independently.

#### Scenario: Create and update compute dTenants via the same derivation

- **WHEN** an account is created and, separately, an existing account is updated, both with the same direct tenants and `hasAddChildTenants` value
- **THEN** both operations SHALL produce the same `dTenants` result, because both invoke the same shared derivation

#### Scenario: The token-issuance refresh reuses the same derivation

- **WHEN** the account loader recomputes `dTenants` during a token-issuance refresh for an account with a given set of direct tenants and `hasAddChildTenants` value
- **THEN** the recomputed result SHALL be identical to what the create or update operation would derive for that same account state, because all three invoke the same shared function

### Requirement: An empty derivation denies access rather than widening it

When an account has no direct tenant associations, the derived `dTenants` SHALL be an empty set. An empty `dTenants` SHALL deny every tenant-scoped read and write for that account — it SHALL NOT be interpreted as "no restriction" or "all tenants".

#### Scenario: An account with no direct tenants derives an empty dTenants

- **GIVEN** an account with no direct tenant associations
- **WHEN** `dTenants` is derived
- **THEN** the result SHALL be an empty set

#### Scenario: An empty dTenants denies rather than widens access

- **GIVEN** an account whose derived `dTenants` is empty
- **WHEN** that account attempts a read or a write on a tenant-scoped aggregate (capability `tenant-scope-decorators`)
- **THEN** the read SHALL return no rows and the write SHALL be rejected, consistent with tenant scoping's fail-closed contract
