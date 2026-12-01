# account-loader-permission-refresh Specification

## Purpose

Describes the opt-in `dPermissions` recompute behaviour of the cross-BC `IAccountLoader` port — when and how the denormalized permission snapshot is refreshed from the account's current roles → permissions during a load, the write-only-if-changed rule, and the fail-soft (availability-over-freshness) contract.

## Requirements

### Requirement: Account loader recomputes `dPermissions` from current roles when refresh is requested

The cross-BC account loader (`IAccountLoader`, defined in `@aurora/modules/authentication/domain/ports`, implemented by `IamAccountLoaderAdapter` in IAM's bridge slice per HR-BRIDGES-001 / HR-PORTS-001) SHALL accept an optional `refreshPermissions` flag on its `loadById` operation. When `refreshPermissions` is `true`, the loader MUST load the account's roles together with each role's permissions, recompute the denormalized permission snapshot via the existing `iamCreatePermissionsFromRoles(roles)` function, and return the account carrying the recomputed `dPermissions`. When the flag is absent or `false`, the loader MUST behave exactly as before: it MUST NOT eager-load role permissions and MUST NOT recompute, returning the stored snapshot. The recompute logic MUST remain inside IAM's slice; the consuming bounded context (o-auth) MUST pass the flag through the port and MUST NOT import IAM internals (HR-BRIDGES-001).

#### Scenario: Refresh requested and roles changed produces a fresh snapshot

- **WHEN** `loadById(accountId, { refreshPermissions: true })` is called and the account's roles → permissions no longer match the stored `dPermissions`
- **THEN** the loader eager-loads roles with their permissions, recomputes the snapshot via `iamCreatePermissionsFromRoles`
- **AND** the returned `AuthenticatedAccount.dPermissions` reflects the recomputed value

#### Scenario: Refresh not requested leaves behavior unchanged

- **WHEN** `loadById(accountId)` is called with no options (or `refreshPermissions: false`)
- **THEN** the loader does NOT eager-load role permissions and does NOT recompute
- **AND** the returned `AuthenticatedAccount.dPermissions` is the stored snapshot exactly as today

### Requirement: Recomputed snapshot is persisted only when it changed

When a refresh recompute produces a snapshot that differs from the stored `dPermissions`, the loader SHALL persist the new snapshot to the account row (via `IamUpdateAccountByIdService`). When the recomputed snapshot is structurally equal to the stored one, the loader MUST NOT issue a database write. Token issuance is frequent; a no-op `UPDATE` per login or refresh is forbidden.

#### Scenario: Unchanged snapshot performs no write

- **WHEN** a refresh recompute yields a snapshot equal to the account's stored `dPermissions`
- **THEN** no `UPDATE` is issued against the account row
- **AND** the returned account carries the (unchanged) snapshot

#### Scenario: Changed snapshot is persisted exactly once

- **WHEN** a refresh recompute yields a snapshot different from the stored one
- **THEN** the account row is updated with the new `dPermissions` exactly once
- **AND** subsequent loads return the persisted snapshot

### Requirement: Recompute is fail-soft — availability over freshness

The permission refresh is a best-effort denormalization-maintenance step and MUST NOT cause `loadById` to fail. If any step of the refresh (loading roles-with-permissions, recomputing, or persisting) throws, the loader SHALL log the failure and return the account with its STORED `dPermissions`. A failure of the refresh MUST NOT propagate to the caller and MUST NOT prevent the account from being returned. (The account-not-found case is unaffected: a genuinely missing account still resolves to `null` as today, independent of the refresh path.)

#### Scenario: Refresh failure falls back to the stored snapshot

- **WHEN** `loadById(accountId, { refreshPermissions: true })` is called and the recompute or its persistence throws
- **THEN** the error is logged and not rethrown
- **AND** the loader returns the account carrying its stored `dPermissions`

#### Scenario: Missing account still resolves to null

- **WHEN** `loadById` is called for an account that does not exist, regardless of the `refreshPermissions` flag
- **THEN** the loader returns `null` (no refresh is attempted on a non-existent account)

### Requirement: Account loader accepts an optional refreshTenants flag with the same three-value shape as refreshPermissions

`IAccountLoader.loadById` SHALL accept an optional `refreshTenants` flag with the same three-value shape as `refreshPermissions`: `true`, `'strict'`, or absent. When `refreshTenants` is absent, the loader SHALL behave exactly as it does today with respect to `dTenants`: no recompute, the stored `dTenants` snapshot is returned, and no additional query is issued for this purpose.

#### Scenario: Absent refreshTenants preserves today's behavior exactly

- **WHEN** `loadById(accountId)` is called with no `refreshTenants` option
- **THEN** the loader SHALL NOT recompute `dTenants`
- **AND** the returned account SHALL carry the stored `dTenants` snapshot
- **AND** no extra query SHALL be issued to compute a tenant derivation

#### Scenario: refreshTenants true triggers a recompute

- **WHEN** `loadById(accountId, { refreshTenants: true })` is called
- **THEN** the loader SHALL recompute `dTenants` using the shared derivation of capability `iam-account-tenant-denormalization`

### Requirement: Recomputed dTenants uses the shared denormalization derivation

When `refreshTenants` is requested, the loader SHALL recompute `dTenants` by invoking the shared derivation defined by capability `iam-account-tenant-denormalization` — the account's current direct tenants, extended with their current descendants when `hasAddChildTenants` is `true`. The returned authenticated account SHALL carry the recomputed value.

#### Scenario: The refreshed account carries the recomputed dTenants

- **WHEN** `loadById(accountId, { refreshTenants: true })` is called and the account's direct tenants or their descendants have changed since `dTenants` was last stored
- **THEN** the loader SHALL recompute via the shared derivation
- **AND** the returned `AuthenticatedAccount.dTenants` SHALL reflect the recomputed value

### Requirement: Recomputed dTenants is persisted only when it changed

When a `dTenants` recompute produces a result that differs from the stored snapshot, the loader SHALL persist the new value to the account row. When the recomputed result is structurally equal to the stored one, the loader MUST NOT issue a database write. Token issuance is frequent; a no-op `UPDATE` per login or refresh is forbidden — the same requirement this capability already states for `dPermissions`.

#### Scenario: Unchanged dTenants performs no write

- **WHEN** a `dTenants` recompute yields a result equal to the account's stored `dTenants`
- **THEN** no `UPDATE` is issued against the account row
- **AND** the returned account carries the unchanged snapshot

#### Scenario: Changed dTenants is persisted exactly once

- **WHEN** a `dTenants` recompute yields a result different from the stored one
- **THEN** the account row is updated with the new `dTenants` exactly once

### Requirement: The tenant refresh is fail-soft by default and fail-closed under strict, independently of the permission refresh

The `dTenants` refresh SHALL follow the same escalation contract as the `dPermissions` refresh: when `refreshTenants` is `true`, a failure in any step of the refresh (recomputing or persisting) SHALL be logged and MUST NOT cause `loadById` to fail — the loader SHALL return the account with its STORED `dTenants`. When `refreshTenants` is `'strict'`, a failure SHALL be rethrown rather than serve a possibly-stale tenant scope. The `dTenants` refresh and the `dPermissions` refresh are independent: a failure in one SHALL NOT suppress or alter the outcome of the other.

#### Scenario: A tenant refresh failure falls back to the stored snapshot under the default mode

- **WHEN** `loadById(accountId, { refreshTenants: true })` is called and the recompute or its persistence throws
- **THEN** the error is logged and not rethrown
- **AND** the loader returns the account carrying its stored `dTenants`

#### Scenario: A tenant refresh failure under strict mode is rethrown

- **WHEN** `loadById(accountId, { refreshTenants: 'strict' })` is called and the recompute or its persistence throws
- **THEN** the loader SHALL rethrow the failure rather than return a possibly-stale `dTenants`

#### Scenario: A permission refresh failure does not suppress a tenant refresh, and vice versa

- **WHEN** `loadById(accountId, { refreshPermissions: true, refreshTenants: true })` is called and the permission refresh fails while the tenant refresh succeeds
- **THEN** the returned account carries the stored `dPermissions` (the permission refresh fell back) AND the recomputed `dTenants` (the tenant refresh succeeded)

### Requirement: The tenant refresh stays inside IAM's bridge slice and is reached through the port

The `dTenants` recompute logic SHALL remain inside IAM's bridge slice (`IamAccountLoaderAdapter`), the same boundary the `dPermissions` recompute already honours. The consuming bounded context (o-auth) SHALL pass the `refreshTenants` flag through the `IAccountLoader` port and SHALL NOT import IAM internals, per HR-BRIDGES-001 and HR-PORTS-001.

#### Scenario: The consuming bounded context only sees the port

- **WHEN** o-auth requests a tenant refresh during token issuance
- **THEN** it SHALL do so by passing `refreshTenants` through `IAccountLoader.loadById`
- **AND** it SHALL NOT import any module under IAM's application or bridge internals to perform the recompute itself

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
