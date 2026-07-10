# storage-account-provider-selection Specification

## Purpose
TBD - created by archiving change add-storage-account-bc. Update Purpose after archive.
## Requirements
### Requirement: Provider selection is a code-level project decision

The system SHALL select the concrete storage implementation through a code composition point
(`@config/storage-account.providers.ts`), not through an environment variable. The composition point
SHALL bind both the `StorageAccountFileManagerService` token and the `StorageAccountSharedAccessSignatureService`
token to the matching implementation via `useClass`, produced by a hand-written provider-binding
factory that the `StorageAccountModule` consumes rather than computing the binding inside the module
itself; the module SHALL NOT reference any concrete provider class directly. Adopting a different
provider in a given project SHALL be a code change to that composition point (swap the imports and
`useClass` values), never a deployment-time configuration flag. This keeps concrete-provider knowledge
out of the bounded-context core while making the choice explicit and reviewable per project.

#### Scenario: This repo wires the local provider

- **WHEN** the composition point is inspected
- **THEN** both the file-manager and shared-access-signature tokens are bound via `useClass` to their
  Local implementation

#### Scenario: Constructing the bound classes needs no Azure configuration

- **WHEN** the bound Local classes are instantiated
- **THEN** neither construction throws
- **AND** no `AZURE_STORAGE_ACCOUNT_CONNECTION_STRING` or other Azure configuration is required

### Requirement: The Azure implementations remain available, unwired capability

The system SHALL provide two implementations of each contract: `StorageAccountLocalFileManagerService`
and `StorageAccountAzureFileManagerService` for the file manager, and
`StorageAccountLocalSharedAccessSignatureService` and `StorageAccountAzureSharedAccessSignatureService`
for the signed URLs. The Local implementations SHALL remain in the bounded-context core as this
repo's wired default. The Azure implementations SHALL live in an extractable, provider-scoped module
(`@app/storage-account/azure`) that stays compiled and covered by its own tests but is imported by
NOTHING outside those tests today — not the composition point, not the bounded-context core barrels.
This is a DELIBERATE available capability for a future project that chooses Azure, not dead code to be
deleted; adopting it is a one-file edit to the composition point (see the provider-selection
requirement above). The `@azure/storage-blob` dependency SHALL remain declared in the backend
manifest.

#### Scenario: Azure dependency is present

- **WHEN** the backend dependency manifest is inspected
- **THEN** `@azure/storage-blob` is declared as a dependency

#### Scenario: The Azure submodule is reachable but unwired

- **WHEN** the `@app/storage-account/azure` submodule is inspected
- **THEN** both the Azure file-manager and Azure signed-url implementations exist, are compiled, and
  have their own passing tests
- **AND** neither is imported by the composition point, `StorageAccountModule`, or any bounded-context
  core barrel

#### Scenario: The bounded-context core does not import the Azure SDK, including at boot

- **WHEN** the `storage-account` core public barrels (`file-manager`, `shared-access-signature`,
  `shared`) are imported, or the `@config/storage-account.providers` composition point is imported
- **THEN** `@azure/storage-blob` is not pulled into the module graph through them

### Requirement: Unified Azure credential configuration

The system SHALL read Azure credentials from a single coherent configuration set — `AZURE_STORAGE_ACCOUNT_CONNECTION_STRING` and `AZURE_STORAGE_ACCOUNT_CONTAINER_NAME` — for both the Azure file manager and the Azure signed-url service. The Azure signed-url service SHALL derive its shared-key credential from the same connection string rather than reading separate `AZURE_STORAGE_ACCOUNT_NAME` / `AZURE_STORAGE_ACCOUNT_KEY` variables. This resolves the legacy drift where the file manager and the SAS service read two different credential sets that could point at different accounts.

#### Scenario: File manager and SAS use the same account

- **WHEN** the Azure provider is wired
- **THEN** the file manager builds its blob client from `AZURE_STORAGE_ACCOUNT_CONNECTION_STRING`
- **AND** the signed-url service derives its shared-key credential from that same connection string
- **AND** neither service reads `AZURE_STORAGE_ACCOUNT_NAME` nor `AZURE_STORAGE_ACCOUNT_KEY`

#### Scenario: Missing Azure configuration fails fast

- **WHEN** the Azure provider is wired but `AZURE_STORAGE_ACCOUNT_CONNECTION_STRING` is missing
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

