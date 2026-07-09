# supplier-document-private-files Specification

## Purpose
TBD - created by archiving change add-storage-account-private-files. Update Purpose after archive.
## Requirements
### Requirement: Supplier-document uploads are always private

The system SHALL store every `business-partner-portal/supplier-document` file as private, on both the admin and tenant upload paths, by calling the file-manager port with `{ visibility: 'private' }`. This is a FIXED policy — there is no per-file or runtime toggle. This codifies the new business rule that supplier-document files are always private (BR-BPP-SUPPLIER-DOCUMENT, declared in this change's proposal).

#### Scenario: Admin upload stores private

- **WHEN** an admin uploads a supplier-document file
- **THEN** the upload handler calls `uploadFiles([...], { visibility: 'private' })`
- **AND** the persisted `file` descriptor carries `visibility: 'private'` with an unsigned private reference

#### Scenario: Tenant upload stores private

- **WHEN** a tenant (supplier) uploads a supplier-document file
- **THEN** the tenant upload handler calls `uploadFiles([...], { visibility: 'private' })` with the same fixed policy

### Requirement: Read-by-id returns a signed, expiring URL

The system SHALL, on both the admin and tenant find-by-id paths, sign the persisted private `file.url` via the cross-BC signed-url read port (`STORAGE_ACCOUNT_SIGNED_URL`) with a short expiration before returning the supplier-document, so the returned URL grants time-limited read access and is never the raw unsigned reference. The signing customization SHALL live in a `#region customizations` block inside the `@aurora-catalyst-generated` find-by-id handlers (edited directly per HR-CODEGEN-001, no shadow module).

#### Scenario: Admin find-by-id returns a signed url

- **WHEN** an admin fetches a supplier-document by id
- **THEN** the returned `file.url` is a freshly signed, time-limited URL
- **AND** it is not the persisted unsigned reference

#### Scenario: Tenant find-by-id returns a signed url

- **WHEN** a tenant fetches its own supplier-document by id
- **THEN** the returned `file.url` is a freshly signed, time-limited URL

#### Scenario: Signing failure does not leak an unsigned url

- **WHEN** signing fails while reading a supplier-document
- **THEN** the error propagates and no raw or unsigned private URL is returned

### Requirement: Detail screen renders a signed download link

The system SHALL render, on the supplier-document DETAIL screen, a download link built from the signed `file.url` returned by the read path, replacing today's behavior where the file column merely stringifies the jsonb and no real consumer exists.

#### Scenario: Detail shows a working download link

- **WHEN** a user opens a supplier-document detail whose `file.url` is a signed private URL
- **THEN** the screen renders a download link pointing at that signed URL
