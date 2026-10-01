## MODIFIED Requirements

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
