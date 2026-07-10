# storage-account-provider-selection Specification

## Purpose
TBD - created by archiving change add-storage-account-bc. Update Purpose after archive.
## Requirements
### Requirement: Provider selection by environment variable

The system SHALL choose the concrete storage implementation at boot time from the
`STORAGE_ACCOUNT_PROVIDER` environment variable, accepting `local` or `azure` and defaulting to
`local` when unset. The selection SHALL bind both the `StorageAccountFileManagerService` token and
the `StorageAccountSharedAccessSignatureService` token to the matching implementation. The binding
SHALL be produced by a code composition point (a hand-written provider-binding factory) that the
`StorageAccountModule` consumes, rather than computed inside the module itself; the module SHALL NOT
reference any concrete provider class directly. This keeps concrete-provider knowledge out of the
bounded-context core while preserving the same selection semantics.

#### Scenario: Default selects the local provider

- **WHEN** the application boots with `STORAGE_ACCOUNT_PROVIDER` unset
- **THEN** both the file-manager and shared-access-signature tokens resolve to the local implementation

#### Scenario: Azure selected explicitly

- **WHEN** the application boots with `STORAGE_ACCOUNT_PROVIDER=azure`
- **THEN** both the file-manager and shared-access-signature tokens resolve to the Azure implementation

#### Scenario: File-manager and SAS share the same provider

- **WHEN** a provider is selected
- **THEN** the file-manager and the shared-access-signature service both use that same provider, never a mixed pair

#### Scenario: Local boot never constructs the Azure services

- **WHEN** the application boots with `STORAGE_ACCOUNT_PROVIDER` unset or `local`
- **THEN** neither Azure service is instantiated
- **AND** a missing `AZURE_STORAGE_ACCOUNT_CONNECTION_STRING` does not break boot

### Requirement: Both implementations exist for each contract

The system SHALL provide two implementations of each contract: `StorageAccountLocalFileManagerService`
and `StorageAccountAzureFileManagerService` for the file manager, and
`StorageAccountLocalSharedAccessSignatureService` and `StorageAccountAzureSharedAccessSignatureService`
for the signed URLs. The Local implementations SHALL remain in the bounded-context core as the
zero-dependency default. The Azure implementations SHALL live in an extractable, provider-scoped
module that is imported ONLY by the composition point and is never re-exported by the bounded-context
core barrels. The `@azure/storage-blob` dependency SHALL remain declared in the backend manifest.

#### Scenario: Azure dependency is present

- **WHEN** the backend dependency manifest is inspected
- **THEN** `@azure/storage-blob` is declared as a dependency

#### Scenario: Both providers are eligible for selection via the composition point

- **WHEN** the composition point is inspected
- **THEN** both file-manager implementations and both signed-url implementations are reachable and eligible for selection
- **AND** the Azure implementations are NOT registered directly inside `StorageAccountModule`

#### Scenario: The bounded-context core does not import the Azure SDK

- **WHEN** the `storage-account` core public barrels (`file-manager`, `shared-access-signature`, `shared`) are imported
- **THEN** `@azure/storage-blob` is not pulled into the module graph through them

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

### Requirement: Provider extensibility through a single composition seam

The system SHALL isolate all concrete-provider knowledge to the composition point plus each provider
module, so that adding or swapping a storage provider MUST require changes only to the composition
point and the new provider module, never to the bounded-context core (its ports, barrels, or the
`StorageAccountModule` provider list beyond consuming the binding factory). Cross-BC wiring stays in
`@bridges/` per HR-BRIDGES-001, and the Azure provider module stays intra-BC because it implements
the `storage-account` ports.

#### Scenario: Adding a provider does not touch the BC core

- **WHEN** a new storage provider is introduced
- **THEN** only the composition point and the new provider module are modified
- **AND** the abstract ports, the core barrels, and the cross-BC adapters remain unchanged

#### Scenario: The BC module owns no concrete-provider knowledge

- **WHEN** `StorageAccountModule` is inspected
- **THEN** it consumes the binding factory from the composition point
- **AND** it contains no `useClass` reference to any concrete Local or Azure provider class

