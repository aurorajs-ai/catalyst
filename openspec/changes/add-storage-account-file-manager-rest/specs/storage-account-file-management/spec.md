## ADDED Requirements

### Requirement: REST transport parity for file-manager operations

The system SHALL expose the five file-manager operations `copy`, `getBase64File`,
`getBase64Files`, `uploadFile`, and `uploadFiles` over authenticated REST controllers, in addition
to their existing GraphQL resolvers, each controller calling the SAME
`StorageAccountFileManagerService` method as its resolver and guarded by the SAME `@Auth`
permission. The REST controllers SHALL live under `@api/storage-account/file-manager/controllers/`,
be registered through the `StorageAccountFileManagerApiControllers` barrel array, and add no new
permissions (`storageAccount.fileManager.copy`, `.get`, `.upload` are already seeded). The service,
domain types, and providers SHALL NOT be modified.

#### Scenario: Copy a file over REST

- **WHEN** an authenticated caller holding `storageAccount.fileManager.copy` sends `POST /api/storage-account/file-manager/copy` with a JSON body `{ src, dest }` typed as the canonical `StorageAccountFileManagerFileInput`
- **THEN** the controller calls `StorageAccountFileManagerService.copy(src, dest)` and responds with the resulting `StorageAccountFileManagerFile` as JSON

#### Scenario: Get a single base64 file over REST

- **WHEN** an authenticated caller holding `storageAccount.fileManager.get` sends `POST /api/storage-account/file-manager/base64` with a JSON `StorageAccountFileManagerFileInput` body
- **THEN** the controller calls `getBase64File` and responds with the `StorageAccountFileManagerBase64` payload

#### Scenario: Get multiple base64 files over REST

- **WHEN** an authenticated caller holding `storageAccount.fileManager.get` sends `POST /api/storage-account/file-manager/base64/bulk` with a JSON array of `StorageAccountFileManagerFileInput`
- **THEN** the controller calls `getBase64Files` and responds with an array of `StorageAccountFileManagerBase64`

#### Scenario: Upload a single file over multipart REST

- **WHEN** an authenticated caller holding `storageAccount.fileManager.upload` sends `POST /api/storage-account/file-manager/upload` as `multipart/form-data` with one binary part `file` and a text part `payload` = `{ id, relativePathSegments, containerName? }`
- **THEN** the controller reconstructs the domain `StorageAccountFileManagerFileUploadedInput` (streaming the multer buffer via `Readable.from`), calls `uploadFile`, and responds with the created `StorageAccountFileManagerFile`

#### Scenario: Upload multiple files over multipart REST

- **WHEN** an authenticated caller holding `storageAccount.fileManager.upload` sends `POST /api/storage-account/file-manager/upload/bulk` with N binary parts `files` and a text part `payload` = a JSON array of length N, correlated by index
- **THEN** the controller reconstructs N `StorageAccountFileManagerFileUploadedInput`, calls `uploadFiles`, and responds with an array of `StorageAccountFileManagerFile`

#### Scenario: Bulk upload rejects a files/payload length mismatch

- **WHEN** a bulk upload request carries a number of `files` parts that differs from the length of the `payload` array
- **THEN** the controller responds `400 Bad Request` and does not call the service

#### Scenario: Unauthenticated or unauthorized caller is rejected

- **WHEN** a caller without a valid bearer token, or without the operation's required permission, calls any of the five REST endpoints
- **THEN** the `@Auth` guard rejects the request (401/403) before the controller body runs, identically to the GraphQL resolvers

#### Scenario: Multipart upload is bounded by the existing size limits

- **WHEN** an upload exceeds `APP_MAX_FILE_SIZE_UPLOADED` bytes, or a bulk upload exceeds `APP_MAX_FILES_UPLOADED` files
- **THEN** the interceptor rejects the request, reusing the same limits that already bound the GraphQL upload transport
