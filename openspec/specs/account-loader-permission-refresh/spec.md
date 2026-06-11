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
