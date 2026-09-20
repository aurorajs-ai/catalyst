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
 * Kept lean on purpose: only the operations the first consumer needs
 * (upload + delete). Extend later if a consumer needs base64/stream/copy reads.
 *
 * See `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`.
 */
import type {
  StorageAccountFileManagerFile,
  StorageAccountFileManagerFileInput,
  StorageAccountFileManagerFileUploadedInput,
  StorageAccountFileManagerUploadProps,
} from '@app/storage-account/file-manager/index.js';

// Supplier-side type re-export (@bridges → @app, same side of the boundary, so
// NOT governed by HR-BRIDGES-001). Cross-BC consumers relaying storage data
// (e.g. business-partner-portal/supplier-document) import these RESOLVED domain
// DTOs from the bridge instead of reaching into @app/storage-account directly.
// NOTE: this is deliberately the domain shape (`file` already resolved to a
// stream), NOT the `@api/graphql` counterpart, whose `file: Upload` scalar is
// unresolved and the wrong shape for this boundary (see the header comment).
export type {
  StorageAccountFileManagerFile,
  StorageAccountFileManagerFileUploadedInput,
} from '@app/storage-account/file-manager/index.js';

export interface IStorageAccountFileManager {
  uploadFiles(
    filePayloads: StorageAccountFileManagerFileUploadedInput[],
    props?: StorageAccountFileManagerUploadProps,
  ): Promise<StorageAccountFileManagerFile[]>;

  deleteFile(filePayload: StorageAccountFileManagerFileInput): Promise<void>;
}
