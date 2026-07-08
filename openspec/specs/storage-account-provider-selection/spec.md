# storage-account-provider-selection Specification

## Purpose
TBD - created by archiving change add-storage-account-bc. Update Purpose after archive.
## Requirements
### Requirement: Provider selection by environment variable

The system SHALL choose the concrete storage implementation at boot time from the `STORAGE_ACCOUNT_PROVIDER` environment variable, accepting `local` or `azure` and defaulting to `local` when unset. The selection SHALL bind both the `StorageAccountFileManagerService` token and the `StorageAccountSharedAccessSignatureService` token to the matching implementation via the module's provider factory. This closes the legacy gap where the Local implementation was hardcoded in `SharedModule` and the Azure code was never registered anywhere.

#### Scenario: Default selects the local provider

- **WHEN** the application boots with `STORAGE_ACCOUNT_PROVIDER` unset
- **THEN** both the file-manager and shared-access-signature tokens resolve to the local implementation

#### Scenario: Azure selected explicitly

- **WHEN** the application boots with `STORAGE_ACCOUNT_PROVIDER=azure`
- **THEN** both the file-manager and shared-access-signature tokens resolve to the Azure implementation

#### Scenario: File-manager and SAS share the same provider

- **WHEN** a provider is selected
- **THEN** the file-manager and the shared-access-signature service both use that same provider, never a mixed pair

### Requirement: Both implementations exist for each contract

The system SHALL provide two implementations of each contract: `StorageAccountLocalFileManagerService` and `StorageAccountAzureFileManagerService` for the file manager, and `StorageAccountLocalSharedAccessSignatureService` and `StorageAccountAzureSharedAccessSignatureService` for the signed URLs. The Azure implementation SHALL be migrated operative (not dormant): the `@azure/storage-blob` dependency is added and the Azure services are wired into the selector.

#### Scenario: Azure dependency is present

- **WHEN** the backend dependency manifest is inspected
- **THEN** `@azure/storage-blob` is declared as a dependency

#### Scenario: All four implementations are registered

- **WHEN** the `StorageAccountModule` is inspected
- **THEN** both file-manager implementations and both signed-url implementations are registered and eligible for selection

### Requirement: Unified Azure credential configuration

The system SHALL read Azure credentials from a single coherent configuration set — `AZURE_STORAGE_ACCOUNT_CONNECTION_STRING` and `AZURE_STORAGE_ACCOUNT_CONTAINER_NAME` — for both the Azure file manager and the Azure signed-url service. The Azure signed-url service SHALL derive its shared-key credential from the same connection string rather than reading separate `AZURE_STORAGE_ACCOUNT_NAME` / `AZURE_STORAGE_ACCOUNT_KEY` variables. This resolves the legacy drift where the file manager and the SAS service read two different credential sets that could point at different accounts.

#### Scenario: File manager and SAS use the same account

- **WHEN** the Azure provider is active
- **THEN** the file manager builds its blob client from `AZURE_STORAGE_ACCOUNT_CONNECTION_STRING`
- **AND** the signed-url service derives its shared-key credential from that same connection string
- **AND** neither service reads `AZURE_STORAGE_ACCOUNT_NAME` nor `AZURE_STORAGE_ACCOUNT_KEY`

#### Scenario: Missing Azure configuration fails fast

- **WHEN** the Azure provider is active but `AZURE_STORAGE_ACCOUNT_CONNECTION_STRING` is missing
- **THEN** the Azure service raises an error rather than operating with an undefined client

