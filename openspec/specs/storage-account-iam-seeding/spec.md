# storage-account-iam-seeding Specification

## Purpose
TBD - created by archiving change add-storage-account-bc. Update Purpose after archive.
## Requirements
### Requirement: IAM bounded-context and permission seeding

The system SHALL seed, at application bootstrap, an IAM bounded context rooted at `storage-account` and the permissions `storageAccount.fileManager.upload`, `storageAccount.fileManager.get`, and `storageAccount.fileManager.copy`, using the `@bridges/iam` write ports `IAM_BOUNDED_CONTEXT_SEEDER` and `IAM_PERMISSION_SEEDER`. The seeder SHALL mirror the shape of `business-partner-portal.seeder.ts` (idempotent upsert via `seedAll`) but SHALL NOT carry the `@aurora-catalyst-generated` header, since the BC is hand-written. Catalyst has no command bus, so seeding goes through the bridge ports.

#### Scenario: Bootstrap seeds the bounded context and permissions

- **WHEN** the application boots
- **THEN** the `storage-account` bounded context is upserted via `IAM_BOUNDED_CONTEXT_SEEDER`
- **AND** the three `storageAccount.fileManager.*` permissions are upserted via `IAM_PERMISSION_SEEDER`

#### Scenario: Re-boot is idempotent

- **WHEN** the application boots a second time
- **THEN** the seeder upserts without duplicating the bounded context or permissions

### Requirement: Permissions align with the guarded endpoints

The system SHALL align each seeded permission with the `@Auth` decorators on the guarded operations: `storageAccount.fileManager.upload` guards the upload mutations, `storageAccount.fileManager.get` guards the base64 read queries, and `storageAccount.fileManager.copy` guards the copy mutation. The signature-gated private file streaming GET endpoint is deliberately NOT `@Auth`-protected (it is authorized by the HMAC signature), so it consumes none of these permissions. Role assignment for these permissions is manual via the IAM panel (seeds use `roleIds: []` on purpose).

#### Scenario: Guarded GraphQL operations require their permission

- **WHEN** the upload, base64-get, or copy GraphQL operation is invoked
- **THEN** the corresponding `storageAccount.fileManager.{upload,get,copy}` permission is enforced by `@Auth`

#### Scenario: Private streaming endpoint requires no permission

- **WHEN** the signature-gated private GET endpoint is invoked
- **THEN** no `storageAccount.fileManager.*` permission is checked (only the HMAC signature is validated)

