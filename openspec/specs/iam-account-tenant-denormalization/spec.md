# iam-account-tenant-denormalization Specification

## Purpose

Defines the denormalized `dTenants` cache on `IamAccount`: how it is derived from the account's tenant associations and the persisted `hasAddChildTenants` flag, and why every write point that produces it must share one derivation.

## Requirements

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

### Requirement: `dAncestorTenants` holds every ancestor of the account's direct tenants

`IamAccount` SHALL carry a persisted, client-read-only `dAncestorTenants`: the ancestors (parent,
grandparent, up to the root) of each of the account's DIRECT tenants, deduplicated, excluding the
direct tenants themselves. It SHALL NOT depend on `hasAddChildTenants`.

#### Scenario: A chain of ancestors is collected up to the root

- **GIVEN** tenants R ← P ← C (C's parent is P, P's parent is R) and an account whose direct tenant is C
- **WHEN** `dAncestorTenants` is derived
- **THEN** the result is exactly `{P, R}`

#### Scenario: Ancestors shared by several direct tenants appear once

- **GIVEN** tenants C1 and C2 both children of P, and an account whose direct tenants are C1 and C2
- **WHEN** `dAncestorTenants` is derived
- **THEN** the result is exactly `{P}`

#### Scenario: A direct tenant that is an ancestor of another direct tenant is excluded

- **GIVEN** tenant C child of P, and an account whose direct tenants are P and C
- **WHEN** `dAncestorTenants` is derived
- **THEN** the result does not contain P

#### Scenario: hasAddChildTenants does not change the ancestors

- **GIVEN** two accounts with the same direct tenants, one with `hasAddChildTenants` true and one with it false
- **WHEN** `dAncestorTenants` is derived for both
- **THEN** both results are equal

#### Scenario: An account without direct tenants has no ancestors

- **WHEN** `dAncestorTenants` is derived for an account with no direct tenants
- **THEN** the result is the empty set

### Requirement: The ancestor walk terminates on a cycle in the tenant hierarchy

The ancestor walk SHALL run in memory over the tenant rows with a set of visited tenants, so that a
self-parented tenant or a `parentId` cycle ends the walk instead of looping. A `parentId` that names
no existing tenant SHALL end that branch of the walk.

#### Scenario: A two-tenant cycle terminates

- **GIVEN** tenant A whose parent is B and tenant B whose parent is A, and an account whose direct tenant is A
- **WHEN** `dAncestorTenants` is derived
- **THEN** the derivation returns `{B}`

#### Scenario: A self-parented tenant terminates

- **GIVEN** tenant A whose parent is A, and an account whose direct tenant is A
- **WHEN** `dAncestorTenants` is derived
- **THEN** the derivation returns the empty set

#### Scenario: A dangling parent ends the branch

- **GIVEN** tenant C whose `parentId` names no existing tenant, and an account whose direct tenant is C
- **WHEN** `dAncestorTenants` is derived
- **THEN** the derivation returns the empty set

### Requirement: `dAncestorTenants` is recalculated with `dTenants` by one shared derivation

Account create, account update (when it touches the tenant scope) and the token-issuance tenant
refresh SHALL compute `dAncestorTenants` through one shared derivation, from the same direct
tenants and the same tenant rows they use for `dTenants`. No call site SHALL reimplement it.

#### Scenario: Create persists the ancestors of the direct tenants

- **GIVEN** tenant C child of P
- **WHEN** an account is created with direct tenant C
- **THEN** the stored account carries `dAncestorTenants` `{P}`

#### Scenario: Update recomputes the ancestors when the direct tenants change

- **GIVEN** an account whose direct tenant is C, child of P, and a tenant D child of Q
- **WHEN** the account is updated to direct tenant D
- **THEN** the stored account carries `dAncestorTenants` `{Q}`

#### Scenario: An update that does not touch the tenant scope leaves the ancestors alone

- **WHEN** an account is updated without `tenantIds` and without `hasAddChildTenants`
- **THEN** its stored `dAncestorTenants` is unchanged

### Requirement: `dAncestorTenants` is not an authorization boundary

`dAncestorTenants` SHALL only decide which shared table views an account sees. It SHALL NOT widen
any tenant-scoped read or write, and no data scope SHALL read it.

#### Scenario: Ancestors do not widen tenant-scoped data access

- **GIVEN** an account whose direct tenant is C, child of P, and a tenant-scoped record of P
- **WHEN** the account reads that tenant-scoped aggregate
- **THEN** the record of P is not returned, because tenant scoping reads `dTenants` only
