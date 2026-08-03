# storage-account-cross-bc-port Specification

## Purpose
TBD - created by archiving change add-storage-account-bc. Update Purpose after archive.
## Requirements
### Requirement: Cross-BC file-manager port

The system SHALL expose the file manager to other bounded contexts through a hexagonal port `IStorageAccountFileManager` and DI token `STORAGE_ACCOUNT_FILE_MANAGER` under `@bridges/storage-account/file-manager/`, per HR-BRIDGES-001. No `@app/<other-bc>` code SHALL import `@app/storage-account` directly; consumers inject the token. The interface and token names SHALL match those `add-bpp-supplier-document-flow` already anticipated, so its trim is a drop-in.

#### Scenario: Consumer injects the port, not the service

- **WHEN** a consumer BC needs storage
- **THEN** it injects `STORAGE_ACCOUNT_FILE_MANAGER` typed as `IStorageAccountFileManager`
- **AND** it never imports the concrete `StorageAccountFileManagerService` from `@app/storage-account`

#### Scenario: Port surface covers consumer needs

- **WHEN** the port interface is inspected
- **THEN** it declares at least the operations the first consumer uses (upload and delete), and may expose the read operations as consumers require

### Requirement: Zero-leak adapter registration

The system SHALL follow the zero-leak cross-BC variant: the adapter lives at `@bridges/storage-account/file-manager/adapters/`, is registered as a provider inside `StorageAccountModule`, and `StorageAccountModule` exports ONLY the adapter (the internal `StorageAccountFileManagerService` is never exported). The bridge entry maps the token to the adapter with `useExisting` and is registered in `BridgesModule`, whose `exports` publishes the token. The adapter SHALL use canonical `@api/graphql` types with no `as unknown as` double cast, per HR-ACL-001.

#### Scenario: Internal service is not exported

- **WHEN** `StorageAccountModule` exports are inspected
- **THEN** only the port adapter is exported and the internal file-manager service is not

#### Scenario: Bridge maps token to adapter via useExisting

- **WHEN** `BridgesModule` is inspected
- **THEN** the `STORAGE_ACCOUNT_FILE_MANAGER` token is provided with `useExisting` pointing at the adapter, and the token is listed in `exports`

### Requirement: Cross-BC signed-url read port

The system SHALL expose the read-time signing capability to other bounded contexts through a hexagonal READ port `IStorageAccountSignedUrl` and DI token `STORAGE_ACCOUNT_SIGNED_URL` under `@bridges/storage-account/signed-url/`, per HR-BRIDGES-001. The port SHALL turn an unsigned private reference into a signed, time-limited URL string (`signReadUrl(url, expiration)`), returning ONLY the projected signed string — never the supplier's `StorageAccountSharedAccessSignatureService` nor the millisecond expiration enum internals. No `@app/<other-bc>` code SHALL import `@app/storage-account` directly; consumers inject the token. The port is anchored in supplier territory because it is a general capability owned by `storage-account` and consumed by many BCs, mirroring the existing file-manager bridge.

#### Scenario: Consumer injects the signed-url port, not the SAS service

- **WHEN** a consumer BC needs a signed URL for a private file
- **THEN** it injects `STORAGE_ACCOUNT_SIGNED_URL` typed as `IStorageAccountSignedUrl`
- **AND** it never imports the concrete `StorageAccountSharedAccessSignatureService` from `@app/storage-account`

#### Scenario: Port returns a signed string projection

- **WHEN** a consumer calls `signReadUrl(unsignedPrivateUrl, expiration)`
- **THEN** it receives a signed, time-limited URL string and no supplier-internal type

### Requirement: Zero-leak signed-url adapter registration

The system SHALL follow the zero-leak cross-BC variant for the signed-url port: the adapter `StorageAccountSignedUrlAdapter` lives at `@bridges/storage-account/signed-url/adapters/`, is registered as a provider inside `StorageAccountModule`, and `StorageAccountModule` exports ONLY the adapter (the internal `StorageAccountSharedAccessSignatureService` is never exported). The bridge entry SHALL map the `STORAGE_ACCOUNT_SIGNED_URL` token to the adapter with `useExisting` and be registered in `BridgesModule`, whose `exports` publishes the token. The adapter SHALL use canonical types with no `as unknown as` double cast, per HR-ACL-001, and the module barrel SHALL expose the port + token while the adapter lives in its `adapters/` sub-barrel, per HR-BARRELS-002.

#### Scenario: Internal SAS service is not exported

- **WHEN** `StorageAccountModule` exports are inspected
- **THEN** only the signed-url adapter is exported and the internal shared-access-signature service is not

#### Scenario: Bridge maps token to adapter via useExisting

- **WHEN** `BridgesModule` is inspected
- **THEN** the `STORAGE_ACCOUNT_SIGNED_URL` token is provided with `useExisting` pointing at the adapter, and the token is listed in `exports`

