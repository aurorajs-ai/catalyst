# storage-account-file-management Specification

## Purpose
TBD - created by archiving change add-storage-account-bc. Update Purpose after archive.
## Requirements
### Requirement: File manager service contract

The system SHALL expose an abstract `StorageAccountFileManagerService` contract, injectable by DI token, with the operations `copy`, `deleteFile`, `getBase64File`, `getBase64Files`, `getStreamFile`, `uploadFile`, and `uploadFiles`. The dead-code operations `getNextAvailableFilename` and `getNextAvailableFoldername` from the legacy service SHALL NOT be migrated. Cross-BC consumers reach this contract only through the `@bridges/storage-account/file-manager` port per HR-BRIDGES-001.

#### Scenario: Contract exposes exactly the migrated operations

- **WHEN** a consumer inspects the `StorageAccountFileManagerService` abstract class
- **THEN** it declares `copy`, `deleteFile`, `getBase64File`, `getBase64Files`, `getStreamFile`, `uploadFile`, `uploadFiles`
- **AND** it does NOT declare `getNextAvailableFilename` nor `getNextAvailableFoldername`

#### Scenario: Contract is resolved by DI token, not by concrete class

- **WHEN** a provider injects the file manager
- **THEN** it injects the abstract `StorageAccountFileManagerService` token
- **AND** the concrete implementation is chosen by the provider selector (see `storage-account-provider-selection`)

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

### Requirement: Upload operations over GraphQL Upload scalar

The system SHALL expose upload of a single file and of multiple files through GraphQL mutations that accept the `Upload` scalar, resolving the upload promise to a readable stream before persisting. No Multer middleware and no REST POST upload endpoint SHALL be added.

#### Scenario: Single-file upload persists and returns a descriptor

- **WHEN** a client calls the upload-file mutation with a GraphQL `Upload`
- **THEN** the server awaits the upload promise, obtains its `createReadStream`, persists the file via the selected provider
- **AND** returns a populated `StorageAccountFileManagerFile` with `isUploaded` true

#### Scenario: Multi-file upload persists every file

- **WHEN** a client calls the upload-files mutation with several `Upload` values
- **THEN** the server persists each file and returns one descriptor per input file

#### Scenario: No REST multipart transport exists

- **WHEN** the storage-account BC is inspected for HTTP routes
- **THEN** there is no Multer-based POST upload endpoint

### Requirement: Read operations return base64 and streams

The system SHALL expose reading a stored file as base64 (single and multiple) and as a readable stream, over GraphQL queries for the base64 variants.

#### Scenario: Base64 read returns the file contents encoded

- **WHEN** a client queries get-base64-file for a stored file reference
- **THEN** the server returns the file contents base64-encoded

#### Scenario: Stream read yields a readable stream of the file

- **WHEN** a consumer calls `getStreamFile` for a stored file reference
- **THEN** the server returns a readable stream of the file bytes

### Requirement: Copy returns the destination descriptor

The system SHALL implement `copy` so that it returns the `StorageAccountFileManagerFile` descriptor of the destination file. The legacy incoherence — the `storageAccountCopyFileManager` mutation declared returning `File` while the underlying chain returned `void`, and the Azure implementation assigned `library.url` from a `void`-returning `copy()` — SHALL be corrected so the contract, resolver, and GraphQL type all agree on returning the destination descriptor.

#### Scenario: Copy returns a usable destination descriptor

- **WHEN** a client calls the copy mutation with a source and a destination
- **THEN** the server copies the file and returns the destination `StorageAccountFileManagerFile`
- **AND** the returned descriptor is not void/null

### Requirement: Local mutating operations use asynchronous filesystem

The system SHALL implement the local provider's `deleteFile` and `copy` with asynchronous filesystem APIs (`fs/promises`), not the synchronous filesystem calls used by the legacy implementation.

#### Scenario: Local delete does not block the event loop synchronously

- **WHEN** the local provider deletes a file
- **THEN** it uses an asynchronous filesystem call and awaits its completion

#### Scenario: Local copy does not block the event loop synchronously

- **WHEN** the local provider copies a file
- **THEN** it uses an asynchronous filesystem call and awaits its completion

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

