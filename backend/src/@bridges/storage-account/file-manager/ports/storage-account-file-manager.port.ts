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
} from '@app/storage-account/file-manager';

export interface IStorageAccountFileManager {
  uploadFiles(
    filePayloads: StorageAccountFileManagerFileUploadedInput[],
    props?: StorageAccountFileManagerUploadProps,
  ): Promise<StorageAccountFileManagerFile[]>;

  deleteFile(filePayload: StorageAccountFileManagerFileInput): Promise<void>;
}
