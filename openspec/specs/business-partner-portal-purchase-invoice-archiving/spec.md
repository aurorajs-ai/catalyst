# business-partner-portal-purchase-invoice-archiving Specification

## Purpose

Defines how a legal entity of the business partner portal chooses the file storage its purchase invoices are
archived to, and how the ACME archiver writes through that file storage instead of reading SFTP settings from custom
fields.

## Requirements

### Requirement: A legal entity references the file storage it archives to

A legal entity SHALL carry an optional `archiveFileStorageId` that references a file storage of the `tools`
catalog with a real foreign key that restricts deletion. A value that is not an existing file storage SHALL be rejected.
There SHALL be no uniqueness: one file storage MAY serve several legal entities. A null value SHALL mean the legal entity
has no archive file storage configured. The legal entity create and update inputs and its reads SHALL expose the field.

#### Scenario: Linking a file storage

- **WHEN** a legal entity is updated with the id of an existing file storage
- **THEN** the legal entity reads back that `archiveFileStorageId`

#### Scenario: A file storage shared by two legal entities

- **WHEN** two legal entities are saved with the same `archiveFileStorageId`
- **THEN** both are accepted

#### Scenario: An unknown file storage

- **WHEN** a legal entity is saved with an `archiveFileStorageId` that is not in the catalog
- **THEN** the save is rejected and the legal entity is unchanged

#### Scenario: A linked file storage cannot be removed

- **WHEN** an administrator deletes a file storage referenced by a legal entity
- **THEN** the deletion is rejected as in use and the link is unchanged

### Requirement: ACME archives a purchase invoice through the linked file storage

The ACME implementation of the purchase invoice archiver SHALL write the invoice document to the file storage linked to
the invoice's legal entity, through the tools write port, and SHALL keep deciding the relative path with its own
path rules. The archiver contract used by the business partner portal SHALL NOT change. The archiver SHALL NOT read SFTP
settings from custom fields, and the custom-field group `acmeSftpArchive` SHALL NOT be seeded any more. The write SHALL
pass `onConflict` explicitly, never relying on a default.

#### Scenario: A successful archive

- **WHEN** a `SENT` invoice is archived and its legal entity links a file storage that accepts the write
- **THEN** the document is written under the file storage root at the path the ACME rules produce, and the archive outcome is reported as it was before this change

#### Scenario: No SFTP custom fields are read

- **WHEN** the archiver runs for a legal entity that has no `acmeSftpArchive` custom-field values but links a valid file storage
- **THEN** the archive succeeds

#### Scenario: The custom-field group is not seeded

- **WHEN** the application boots on a fresh database
- **THEN** no `acmeSftpArchive` custom-field group exists

### Requirement: A legal entity without a file storage fails as incomplete configuration

When the legal entity of an invoice has no `archiveFileStorageId`, the archiver SHALL fail as an incomplete
configuration without writing anything. The invoice SHALL stay in `SENT` with `ARCHIVE_FAILED` and the
`INCOMPLETE_LEGAL_ENTITY_CONFIGURATION` notice, the behaviour already fixed by BR-BPP-PURCHASE-INVOICE-HEADER-058
(case 5), which this change does not respecify. A failure of the write itself SHALL be reported as an archive failure
under the same rule, with its writer-port code translated to the archive error code the portal already uses:
`INVALID_SECRET` → `CONFIGURATION_INCOMPLETE`, `INVALID_CREDENTIALS` → `INVALID_CREDENTIALS`, `HOST_KEY_MISMATCH` →
`HOST_KEY_MISMATCH`, `CONNECTION_FAILED` → `CONNECTION_FAILED`, `WRITE_FAILED` → `UPLOAD_FAILED`. The archiver SHALL
write with `onConflict: 'overwrite'`, so a retry after a confirmed write replaces the same file; `TARGET_EXISTS` SHALL
never be expected and SHALL surface as an error, not as an archive failure.

#### Scenario: NULL file storage

- **WHEN** a `SENT` invoice is archived and its legal entity has a null `archiveFileStorageId`
- **THEN** nothing is written, and the invoice stays `SENT` with `ARCHIVE_FAILED` and the `INCOMPLETE_LEGAL_ENTITY_CONFIGURATION` notice

#### Scenario: Transport failure

- **WHEN** the write rejects with `TRANSPORT` / `WRITE_FAILED` and no attempt is left
- **THEN** the invoice stays `SENT` with `ARCHIVE_FAILED`, the archive error code is `UPLOAD_FAILED` and the file storage status is unchanged

### Requirement: The legal entity archive connection test delegates to the file storage test

The existing archive connection test of a legal entity SHALL test the file storage linked to that legal entity through
the tools write port, and the outcome SHALL be recorded in that file storage's status. A failed test SHALL answer with
the archive error code translated from the writer-port code, as for an archive write. A legal entity without a linked
file storage SHALL answer as a failed test with `CONFIGURATION_INCOMPLETE`, without calling the tools port, contacting any
server or changing any file storage status. A successful test SHALL
re-enqueue the legal entity's `SENT` invoices for archiving, as BR-BPP-PURCHASE-INVOICE-HEADER-058 (case 8) already
defines.

#### Scenario: A passing test

- **WHEN** the archive connection test runs for a legal entity whose file storage accepts the probe
- **THEN** the file storage status becomes `VERIFIED` and the legal entity's `SENT` invoices with `ARCHIVE_FAILED` are re-enqueued

#### Scenario: A failing test

- **WHEN** the archive connection test runs and the file storage fails
- **THEN** the file storage status becomes `CONNECTION_ERROR`, the response carries the translated archive error code (for example `HOST_KEY_MISMATCH`) without any secret value, and no invoice is re-enqueued

#### Scenario: No file storage to test

- **WHEN** the archive connection test runs for a legal entity with a null `archiveFileStorageId`
- **THEN** the response reports failure with `CONFIGURATION_INCOMPLETE`, nothing is contacted and no file storage status changes
