# Spec Delta

## ADDED Requirements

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
