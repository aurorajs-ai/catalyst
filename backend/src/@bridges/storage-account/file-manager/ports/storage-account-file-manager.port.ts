/**
 * Cross-BC port for the `storage-account` file manager (D9, zero-leak variant).
 *
 * Write-style port: consumers (e.g. `business-partner-portal/supplier-document`)
 * have no domain vocabulary of their own for a stored file — they relay data that
 * semantically belongs to `storage-account`. The DTOs are therefore the
 * supplier's own domain descriptors, reused verbatim (no local `Raw*` duplicate,
 * per HR-ACL-001): `@app/storage-account/file-manager` is the canonical shape,
 * identical to what the internal `StorageAccountFileManagerService` accepts and
 * returns. The `@api/graphql` generated counterpart of the upload input models
 * the UNRESOLVED `Upload` scalar (pre-stream-resolution) and is therefore the
 * wrong shape for this boundary — a consumer's own resolver resolves the Upload
 * promise into a stream (mirroring `storageAccountMapResolverFilesWithStream`)
 * BEFORE calling this port.
 *
 * Kept lean on purpose: only the operations consumers need (upload, delete and
 * the server-side `readFile`). Extend later if a consumer needs base64/stream/copy reads.
 *
 * See `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`.
 */
import type {
  StorageAccountFileManagerFile,
  StorageAccountFileManagerFileInput,
  StorageAccountFileManagerFileUploadedInput,
  StorageAccountFileManagerUploadProps,
} from '@app/storage-account/file-manager/index.js';

// Supplier-side re-export of the WHOLE contract this port's signature uses
// (@bridges/storage-account → @app/storage-account is intra-BC, so HR-BRIDGES-002,
// which governs cross-BC imports, does not apply to it). Cross-BC consumers
// (e.g. business-partner-portal/supplier-document) import every type and value
// they need from this bridge, never from @app/storage-account directly.
// NOTE: this is deliberately the domain shape (`file` already resolved to a
// stream), NOT the `@api/graphql` counterpart, whose `file: Upload` scalar is
// unresolved and the wrong shape for this boundary (see the header comment).
export {
  STORAGE_ACCOUNT_FILENAME_FORMAT,
  STORAGE_ACCOUNT_VISIBILITY,
} from '@app/storage-account/file-manager/domain/index.js';
export type {
  StorageAccountFileManagerFile,
  StorageAccountFileManagerFileInput,
  StorageAccountFileManagerFileUploadedInput,
  StorageAccountFileManagerUploadedFile,
  StorageAccountFileManagerUploadProps,
  StorageAccountFilenameFormat,
  StorageAccountVisibility,
} from '@app/storage-account/file-manager/domain/index.js';

export interface IStorageAccountFileManager {
  uploadFiles(
    filePayloads: StorageAccountFileManagerFileUploadedInput[],
    props?: StorageAccountFileManagerUploadProps,
  ): Promise<StorageAccountFileManagerFile[]>;

  deleteFile(filePayload: StorageAccountFileManagerFileInput): Promise<void>;

  /**
   * Reads a stored file into memory, for server-side processing (e.g. OCR) or for a BC
   * endpoint that streams it to an authenticated client. Pass back the stored descriptor's
   * `filename`, `relativePathSegments`, `containerName` and `visibility`: like
   * `deleteFile`, it honours `PRIVATE`. The port has no HTTP route of its own; the caller
   * decides whether the bytes leave the process.
   */
  readFile(filePayload: StorageAccountFileManagerFileInput): Promise<Buffer>;
}
