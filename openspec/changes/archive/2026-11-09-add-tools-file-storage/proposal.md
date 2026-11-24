## Why

The external archive of purchase invoices reads its SFTP configuration from a custom-field group on each legal entity (ACME only). A custom field cannot reference another entity, the same server credentials are repeated for every legal entity that shares it, and the current client writes the remote file directly (`acme-sftp.client.ts:60`), so a broken upload can leave a partial file. `tools` already solves the same shape for e-mail (`tools/mailbox`: provider + encrypted JSON secret + descriptor); archiving needs the equivalent catalog for write-only file storages.

## What Changes

- New `tools` catalog `ToolsFileStorage` (`blueprint/tools/file-storage.aurora.yaml`), mirroring `tools/mailbox`: a provider enum holding only `SFTP` (each future provider enters the enum in the same change as its adapter), an encrypted JSON secret validated by the provider descriptor's parser and never returned by any read, a server-maintained status (`CONFIGURED`, `CONNECTION_ERROR`, `VERIFIED`), and `additionalApis` to test the connection and to serve the provider's secret template. Generated admin screen under `tools`.
- Credentials are always explicit, stored in the file storage's secret; no ambient credentials (IAM role, managed identity, environment) and nothing read from `.env`.
- Status transitions: saving a new secret sets `CONFIGURED`; a connection test sets `VERIFIED` or `CONNECTION_ERROR`, whether run from the tools screen or through the legal entity's archive connection test; a failed write does not change the status.
- New technical write port `TOOLS_FILE_STORAGE_WRITER` in `@bridges/tools/file-storage/`, write-only: `write` and `testConnection`. Relative path (the file storage holds the root), no folder operations, complete-or-absent writes, explicit `onConflict: 'fail' | 'overwrite'`, content as a stream, result `{ path, providerRef? }`, errors `CONFIGURATION | TRANSPORT | CONFLICT`; `testConnection` writes a probe and never deletes it; credentials never cross the port.
- SFTP provider descriptor and adapter: secret with `host`, `port` (default 22), `basePath`, mandatory `hostKeyFingerprint` (`SHA256:<base64>`) and `credential` of `type: PASSWORD` (`username`, `password`) — the only credential type implemented. Writes go to a temporary name and are renamed on completion.
- A file storage referenced by another bounded context cannot be deleted.
- `BusinessPartnerPortalLegalEntity` gains `archiveFileStorageId`: real FK to the file storage, nullable, `onDelete: restrict`, no unique index (one file storage may serve several legal entities). NULL means the legal entity does not archive: the ACME adapter fails as configuration incomplete, keeping today's `ARCHIVE_FAILED` + `INCOMPLETE_LEGAL_ENTITY_CONFIGURATION` behaviour.
- The ACME archiver adapter reads the linked file storage and writes through the port; ACME path rules (`acme-build-archive-remote-path.function.ts`) stay in ACME. The business port `IBusinessPartnerPortalPurchaseInvoiceArchiver` does not change.
- **BREAKING** (ACME installation only): `AcmeSftpCustomFieldSeeder`, the SFTP custom-field constants and the ACME SFTP client are removed. Migration is manual, with no migrator code (no production data to keep): an administrator creates the SFTP file storage in the tools screen, links it to the legal entity, and deletes the custom-field group `acmeSftpArchive`. These steps go into the PR description.

## Capabilities

### New Capabilities

- `tools-file-storage-catalog`: catalog of write-only file storages in `tools` — provider, encrypted secret validated by the descriptor, server-maintained status, secret template, connection test, the technical write port contract, the SFTP adapter, and deletion protection while referenced.
- `business-partner-portal-purchase-invoice-archiving`: a legal entity references the file storage it archives to (`archiveFileStorageId`), ACME archives through that file storage without SFTP custom fields, and the legal entity's archive connection test delegates to the file storage's test.

### Modified Capabilities

None. The archive failure requirement of `business-partner-portal-purchase-invoice-sending` keeps its behaviour, including a NULL file storage failing as a configuration error.

## Processes affected

None.
- `tools`: creating a file storage happens on one screen (`tools.file-storage`); a single-screen task belongs to the manual, not the process catalog.
- `business-partner-portal`: `business-partner-portal.set-up-legal-entity` still crosses only the legal-entity screen; the tools screen of another bounded context is never a step.
- `acme`: no `processes.yaml` and no navigation screens.

## Business rules affected

- `BR-BPP-PURCHASE-INVOICE-HEADER-058` — mantiene: archiving through the linked file storage keeps every case; a NULL file storage is case 5 (configuration failure → `ARCHIVE_FAILED` in `SENT` with the notice), and a successful legal-entity connection test still re-enqueues the `SENT` invoices (case 8).

### Nuevas

- BR-TOOLS-FILE-STORAGE en `tools/file-storage` — El secreto de un almacenamiento de ficheros se valida con el parser del adaptador de su proveedor, se guarda cifrado y ninguna lectura lo devuelve
- BR-TOOLS-FILE-STORAGE en `tools/file-storage` — El estado del almacenamiento de ficheros lo mantiene el servidor: un secreto nuevo lo deja en CONFIGURED y una prueba de conexión en VERIFIED o CONNECTION_ERROR; una escritura fallida no lo cambia
- BR-TOOLS-FILE-STORAGE en `tools/file-storage` — Un almacenamiento de ficheros que otro contexto referencia no se puede borrar

## Harness rules applicable

- `HR-BRIDGES-004` COMPLY — the write port, its adapter and bridge live under `@bridges/tools/file-storage/` and `@bridges/providers/`; the legal entity's generated Drizzle schema imports the file storage table only for the YAML-declared real FK (exception E4, `tools` is a core BC).
- `HR-PORTS-001` COMPLY — provider descriptors and the SFTP adapter in `@aurora/modules/file-storage/` depend on the abstract registry `FileStorageCatalogProviders`, implemented in `@config/file-storage/`, as for mailbox.
- `HR-ACL-001` COMPLY — adapters import canonical types from their source; no `as unknown as` double cast.
- `HR-BARRELS-002` COMPLY — the `@bridges/tools/file-storage` module barrel exposes contracts; adapters go in their `adapters/` sub-barrel.
- `HR-BARRELS-005` COMPLY — imports go through the module or public sub-barrel, not deep paths.
- `HR-CODEGEN-001` COMPLY — generated files (catalog module, legal-entity changes) are edited directly and regeneration is reconciled via `.origin`.
- `HR-FLOWS-001` COMPLY — hand-written flows (test connection, secret template) follow barrel-and-spread with a single composite handler, as in mailbox.
- `HR-PERSISTENCE-001` COMPLY — the status and secret updates compute their persistence delta with `Obj.diffAtomic`.
- `HR-ARTIFACTS-001` COMPLY — the packager mirror stays a tracked artifact with its drift gate and is regenerated after adding the port.

## Impact

- **YAML / codegen:** new `blueprint/tools/file-storage.aurora.yaml`; `blueprint/business-partner-portal/legal-entity.aurora.yaml` gains `archiveFileStorageId`; generated backend `backend/src/@app/tools/file-storage/` and frontend `frontend/src/app/domains/admin/apps/tools/file-storage/`; legal-entity backend and frontend regenerated (file storage selector); Drizzle migrations for the new table and the FK column.
- **Backend:** port + token + adapter in `backend/src/@bridges/tools/file-storage/`, bridge `backend/src/@bridges/providers/tools-file-storage-writer.bridge.ts`; descriptors and SFTP adapter in `backend/src/@aurora/modules/file-storage/sftp/`; registry in `backend/src/@config/file-storage/`; ACME archiver adapter in `backend/src/@bridges/acme/purchase-invoice-archiving/adapters/` rewired; `AcmeSftpCustomFieldSeeder`, SFTP custom-field constants and `backend/src/@app/acme/sftp/` client removed.
- **APIs:** new GraphQL/REST CRUD for `ToolsFileStorage` plus test-connection and get-secret-template; legal-entity input/output gains `archiveFileStorageId`. No change to the business archiver port.
- **Dependencies:** none new (`ssh2-sftp-client` is already in `backend/package.json`).
- **Packaging:** the new tools port added to `scripts/packager/backend/tools.mjs` and to `wireToolsBackend` / `TOOLS_BRIDGE_FILES` in `packages/cli/src/generator/packages/package-helpers.ts`; packager mirror regenerated.
- **Docs:** a row in the "Platform tools" table of root `CLAUDE.md`; a `file-storage` section in `backend/.claude/skills/catalyst-tools/SKILL.md` (belongs: external write-only archive; does not belong: reading or showing files, which is storage-account's signed URL), fixing its E4 citation from the derogated HR-BRIDGES-003 to HR-BRIDGES-004; skill registry regenerated.
- **Operations (ACME):** manual migration steps in the PR description (create file storage, link legal entity, delete `acmeSftpArchive` group).
