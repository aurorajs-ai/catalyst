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

