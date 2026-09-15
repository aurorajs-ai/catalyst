## ADDED Requirements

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
