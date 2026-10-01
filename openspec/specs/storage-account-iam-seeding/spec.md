# storage-account-iam-seeding Specification

## Purpose
TBD - created by archiving change add-storage-account-bc. Update Purpose after archive.
## Requirements
### Requirement: IAM bounded-context and permission seeding

The system SHALL declare, in `storage-account.module.ts`, a `BoundedContextDeclaration` built from
`@app/storage-account/storage-account.seed.ts`. The declaration holds an IAM bounded context rooted at
`storage-account` and the permissions `storageAccount.fileManager.upload`,
`storageAccount.fileManager.get` and `storageAccount.fileManager.copy`. When IAM is installed, the IAM
collector registers them at application bootstrap (see the `bounded-context-declaration` capability).
The bounded context SHALL NOT inject `@bridges/iam` ports to register itself, and SHALL NOT keep a
`storage-account.seeder.ts`.

#### Scenario: Bootstrap seeds the bounded context and permissions

- **WHEN** the application boots with IAM installed
- **THEN** the IAM collector upserts the `storage-account` bounded context from the `storage-account` declaration
- **AND** the three `storageAccount.fileManager.*` permissions are upserted after it

#### Scenario: Re-boot is idempotent

- **WHEN** the application boots a second time
- **THEN** the collector upserts without duplicating the bounded context or permissions

#### Scenario: No IAM import remains in the bounded context

- **WHEN** `backend/src/@api/storage-account/` is inspected
- **THEN** `storage-account.seeder.ts` does not exist
- **AND** no file imports `IAM_BOUNDED_CONTEXT_SEEDER` or `IAM_PERMISSION_SEEDER`

### Requirement: Permissions align with the guarded endpoints

The system SHALL align each seeded permission with the `@Auth` decorators on the guarded operations: `storageAccount.fileManager.upload` guards the upload mutations, `storageAccount.fileManager.get` guards the base64 read queries, and `storageAccount.fileManager.copy` guards the copy mutation. The signature-gated private file streaming GET endpoint is deliberately NOT `@Auth`-protected (it is authorized by the HMAC signature), so it consumes none of these permissions. Role assignment for these permissions is manual via the IAM panel (seeds use `roleIds: []` on purpose).

#### Scenario: Guarded GraphQL operations require their permission

- **WHEN** the upload, base64-get, or copy GraphQL operation is invoked
- **THEN** the corresponding `storageAccount.fileManager.{upload,get,copy}` permission is enforced by `@Auth`

#### Scenario: Private streaming endpoint requires no permission

- **WHEN** the signature-gated private GET endpoint is invoked
- **THEN** no `storageAccount.fileManager.*` permission is checked (only the HMAC signature is validated)

