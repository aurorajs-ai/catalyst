## MODIFIED Requirements

### Requirement: File descriptor shape

The system SHALL model an uploaded file with a `StorageAccountFileManagerFile` descriptor carrying `id`, `originFilename`, `filename`, `mimetype`, `extension`, `relativePathSegments`, `containerName`, `width`, `height`, `size`, `url`, `isUploaded`, `visibility`, and `meta` (JSON). The `visibility` field SHALL be an optional `'public' | 'private'` discriminator whose absence is treated as `public`, so the read side can decide whether a stored file must be signed. The legacy `isCropable`, `libraryId`, `libraryFilename`, and `library` fields (and the `StorageAccountFileManagerLibraryFile` type, plus the `hasCreateLibrary` upload input field) SHALL NOT be present.

#### Scenario: Descriptor omits the removed library/crop fields

- **WHEN** the GraphQL type `StorageAccountFileManagerFile` is generated
- **THEN** it contains the migrated fields listed above
- **AND** it contains no `isCropable`, `libraryId`, `libraryFilename`, or `library` field
- **AND** the schema declares no `StorageAccountFileManagerLibraryFile` type and no `hasCreateLibrary` upload input field

#### Scenario: Descriptor records visibility

- **WHEN** a file is uploaded with `visibility: 'private'`
- **THEN** the returned descriptor carries `visibility: 'private'`

#### Scenario: Absent visibility means public

- **WHEN** a descriptor is produced without an explicit `visibility`
- **THEN** consumers treat it as a public file and do not sign its URL

## ADDED Requirements

### Requirement: Upload visibility discriminator

The system SHALL accept a `visibility?: 'public' | 'private'` property on `StorageAccountFileManagerUploadProps`, defaulting to `public` when unset so every existing caller is unchanged. The discriminator SHALL propagate from the caller through the cross-BC file-manager port and adapter to the provider service without any per-hop mapping; the only visibility-dependent branch SHALL live inside each provider's `uploadFile`.

#### Scenario: Default visibility is public and back-compatible

- **WHEN** a caller invokes `uploadFiles(files)` with no `visibility` in the props
- **THEN** the files are stored as public exactly as before this change

#### Scenario: Private visibility reaches the provider unchanged

- **WHEN** a caller invokes `uploadFiles(files, { visibility: 'private' })`
- **THEN** the `visibility` value is passed through the port and adapter untouched and reaches the provider's `uploadFile`

### Requirement: Provider private-write routing

The system SHALL route a private upload to a store that is NOT publicly served, per provider, while leaving public uploads unchanged. The local provider SHALL, on `visibility: 'private'`, resolve and contain the target path under `STORAGE_ACCOUNT_PRIVATE_PATH` via the shared private-path resolver and write there; the Azure provider SHALL, on `visibility: 'private'`, upload to the container named by the `AZURE_STORAGE_ACCOUNT_PRIVATE_CONTAINER_NAME` environment variable. A private descriptor's `url` SHALL be the canonical UNSIGNED private reference `/api/storage-account/file-manager/private/<segments>/<filename>` (signing is per-read, never at write time — see `storage-account-signed-url`). The shared private-path resolver reused here lives in `@app/storage-account/shared/functions` (not `@aurora`).

#### Scenario: Local private upload writes under the private root

- **WHEN** the local provider uploads a file with `visibility: 'private'`
- **THEN** the file is written under `STORAGE_ACCOUNT_PRIVATE_PATH`, not the public root
- **AND** the descriptor carries `visibility: 'private'` and an unsigned `/api/storage-account/file-manager/private/...` url

#### Scenario: Azure private upload targets the private container

- **WHEN** the Azure provider uploads a file with `visibility: 'private'`
- **THEN** the blob is written to the container named by `AZURE_STORAGE_ACCOUNT_PRIVATE_CONTAINER_NAME`, not the default container
- **AND** the descriptor carries `visibility: 'private'`

#### Scenario: Public upload behavior is unchanged

- **WHEN** a file is uploaded with `visibility: 'public'` or with no visibility
- **THEN** the provider writes it to the current public store with the current public url, exactly as before
</content>
