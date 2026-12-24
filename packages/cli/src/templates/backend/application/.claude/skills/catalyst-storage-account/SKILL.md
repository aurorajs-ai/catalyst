---
name: catalyst-storage-account
description: >
  How another bounded context CONSUMES the `storage-account` BC: upload and delete files through
  the `STORAGE_ACCOUNT_FILE_MANAGER` port, turn a private file reference into a short-lived URL
  through the `STORAGE_ACCOUNT_SIGNED_URL` port, choose `visibility` (public vs private), persist the
  returned `StorageAccountFileManagerFile` descriptor in the aggregate's JSON column, and sign its
  `url` at read time. Trigger: whenever a feature UPLOADS, STORES, SERVES or SIGNS a file, an
  attachment or a document, or reads a `file` JSON column — EVEN IF the user does not name the
  `storage-account` BC. Also fires on `STORAGE_ACCOUNT_FILE_MANAGER`, `STORAGE_ACCOUNT_SIGNED_URL`,
  `IStorageAccountFileManager`, `IStorageAccountSignedUrl`, `StorageAccountFileManagerFile`,
  `STORAGE_ACCOUNT_VISIBILITY` and paths under `@bridges/storage-account/`. Does NOT cover which
  provider (Local or Azure) a project wires (`catalyst-provider-composition`), nor the generic
  cross-BC port mechanics (`catalyst-cross-bounded-context-ports`).
license: MIT
metadata:
  author: aurora
  version: '1.0'
  triggers:
    - storage-account
    - StorageAccount
    - STORAGE_ACCOUNT
    - file-manager
    - signed url
    - signed-url
    - URL firmada
    - shared access signature
    - shared-access-signature
    - subir fichero
    - subir archivo
    - upload
---

## When to Use

- An aggregate needs to keep a file (a supplier document, an attachment, an image) → upload through
  the file-manager port and persist the descriptor it returns.
- A stored file must not be reachable by anyone holding its address → upload it `private` and sign
  its `url` on every read.
- You are about to add your own storage code, a signing helper or an XSS filter for uploads → stop:
  storage-account already provides each of them (see "What storage-account already does").

## Critical Patterns

### Two ports, one import path

`storage-account` is a platform capability: it publishes one contract that every consumer shares,
so both ports live in the SUPPLIER's territory and any BC injects them by token, with no new port,
bridge or `bridges.module.ts` edit.

| Token                          | Port interface               | Methods                                                                               |
| ------------------------------ | ---------------------------- | ------------------------------------------------------------------------------------- |
| `STORAGE_ACCOUNT_FILE_MANAGER` | `IStorageAccountFileManager` | `uploadFiles(files, props?) → StorageAccountFileManagerFile[]`, `deleteFile(reference)`, `readFile(reference) → Buffer` |
| `STORAGE_ACCOUNT_SIGNED_URL`   | `IStorageAccountSignedUrl`   | `signReadUrl(url, expirationMs) → string`                                              |

Import every type and value from `@bridges/storage-account/file-manager/index.js` or
`@bridges/storage-account/signed-url/index.js`. The file-manager port re-exports its whole contract:
`STORAGE_ACCOUNT_VISIBILITY`, `STORAGE_ACCOUNT_FILENAME_FORMAT`, `StorageAccountFileManagerFile`,
`StorageAccountFileManagerFileInput`, `StorageAccountFileManagerFileUploadedInput`,
`StorageAccountFileManagerUploadProps`. Never import from `@app/storage-account/...`: that is the
supplier's inside, and HR-BRIDGES-002 routes every cross-BC dependency through `@bridges/`.

`uploadFiles` takes the RESOLVED upload: `file` is already a readable stream. A GraphQL resolver
resolves the `Upload` scalar into that shape in its own `@api` layer before calling the handler
(`business-partner-portal-map-resolver-files-with-stream.function.ts` is the example).
That stream opens the upload on its first read. Never pass `upload.createReadStream()` itself: an
open upload that nobody reads yet has no `error` listener, so a client that disconnects, or a file
over the maximum size, ends the backend process.

### What `uploadFiles` returns

`StorageAccountFileManagerFile`, one per uploaded file:

| Field                                  | Meaning                                                                         |
| -------------------------------------- | ------------------------------------------------------------------------------- |
| `id`                                   | The upload id (also the stored file name with the default `uuid` format)        |
| `originFilename`                       | The file name the client sent                                                   |
| `filename`                             | The stored file name (`<id><extension>`, or the client name with `filename`)    |
| `mimetype`, `extension`                | The declared type and the extension derived from `originFilename`               |
| `relativePathSegments`, `containerName?` | Where it is stored                                                            |
| `size?`, `width?`, `height?`           | Filled when the provider measures them (Local fills `size`; Azure does not)     |
| `url?`                                 | Public: the final URL. Private: the UNSIGNED canonical reference                |
| `isUploaded`                           | `true` once stored                                                              |
| `visibility?`                          | `private` only for a private upload; absent means public                        |
| `meta?`                                | Free JSON                                                                       |

### `visibility`: public vs private

| `visibility`         | Where it lands                                                                   | What `url` is                                                                     | How a reader gets it                                       |
| -------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `PUBLIC` (default)   | Public storage root (Local, served by `ServerStaticModule`) or default container | The final address, anyone who has it can read it                                  | Use `url` as is                                            |
| `PRIVATE`            | `STORAGE_ACCOUNT_PRIVATE_PATH` (Local) or the private container (Azure)          | An unsigned reference that the server refuses without a valid signature           | Sign it on every read with `STORAGE_ACCOUNT_SIGNED_URL`    |

Write it as `{ visibility: STORAGE_ACCOUNT_VISIBILITY.PRIVATE }`, never as the literal `'private'`:
the const map is the contract the port publishes, and a literal hides the dependency on it. A
private upload with no private root or container configured fails; it never falls back to public
storage.

### What to persist, and when to sign

Persist the descriptor `uploadFiles` returned, as is, in the aggregate's JSON column (for example
`supplier-document.file`). Never persist a signed URL: it expires (10 minutes in the worked example
below), so every later read of a stored signature would be refused.

Sign at read time, in the read handler, right before the response leaves the server, with a short
expiration. A signing failure propagates: the caller never receives the record with an unsigned
private reference.

**Which column shape.** Declare the column `type: jsonb` in the `*.module.yaml`. The shape follows
one question — does each file have a life of its own?

| Case | Shape | Example |
| --- | --- | --- |
| One file per record | `jsonb` holding one descriptor | `supplier-document.file` |
| Several files, no life of their own: created, read and deleted with the parent, never queried on their own | `jsonb` holding an array of descriptors (`StorageAccountFileManagerFile[]`) | photos of a product, attachments of a note |
| Several files, each with its own state, author, permissions or queries ("every pending PDF") | A child aggregate with its own YAML and one `file: jsonb` per row | `supplier-document` (status, hash, link to the invoice) |

With an array, the read handler signs every element, and an update that drops an element from the
array deletes that file through `deleteFile` (with its stored `visibility`); otherwise the file stays
orphaned in storage.

To delete a stored file, pass the stored descriptor's `filename`, `relativePathSegments`,
`containerName` AND `visibility` to `deleteFile`. Without `visibility: PRIVATE` the delete targets
public storage and a private file stays orphaned. `deleteFile` and `readFile` are the only operations that honour
`visibility: PRIVATE`; every other read and copy rejects it with `BadRequestException`. `readFile` is the
server-side read: it returns the bytes to the calling process (the OCR job reads a supplier document
with it). It has no generic HTTP route; a BC that must hand a private file to an authenticated
client wraps it in its own `@Auth` endpoint, as `business-partner-portal/purchase-invoice-header`
does with `GET .../download-supplier-document/:id`, which reads the file at request time and
returns it. Any other client reaches private bytes only through a signed URL.

**Worked example — `business-partner-portal/supplier-document`:**

- Upload: `business-partner-portal-upload-files-supplier-document.handler.ts` pins the path
  server-side, validates the mimetype, uploads with `STORAGE_ACCOUNT_VISIBILITY.PRIVATE` and stores
  the descriptor in `file`. If persisting fails after the upload, it deletes the blob with the
  descriptor's `visibility`, so the private file is not orphaned.
- Read: `business-partner-portal-find-supplier-document-by-id.handler.ts` (and its tenant variant)
  call `businessPartnerPortalSignSupplierDocumentFileUrl`
  (`@app/business-partner-portal/supplier-document/shared/functions/`), which signs `file.url` only
  when `file.visibility` is `PRIVATE`, with `SUPPLIER_DOCUMENT_SIGNED_URL_EXPIRATION_MS`.

### What storage-account already does — do not re-implement it

- **Active content cannot run in the backend origin.** The files the backend serves itself (Local
  provider: the public static root and the signed private route) carry
  `Content-Security-Policy: script-src 'none'` and `X-Content-Type-Options: nosniff`, so an uploaded
  `.svg` or `.html` with script does not run there. With the Azure provider the files are served by
  the storage account endpoint, another origin, with the uploaded content type and no backend CSP:
  script there never runs in the backend origin either.
- **Paths are contained.** Both providers reject any path segment or file name that is empty, `.`,
  `..` or carries a separator (`storageAccountAssertSafePathSegment`), so nothing escapes the
  storage root or the container; Azure also rejects a public operation (read, copy, delete,
  public upload) that names the private container.
- **Signing is fail-closed** on both providers (HMAC on Local, Blob SAS on Azure).

### What stays the consumer's job

- **Which files the business accepts.** A mimetype allowlist is a business rule of the consumer, not
  a security patch: supplier documents accept only PDF and common raster images, and pin the stored
  extension to the validated mimetype. Declare yours the same way, in your own handler.
- **Never trusting client paths.** Set `id`, `relativePathSegments` and `containerName` server-side,
  partitioned by the owner (tenant, business partner), before calling the port.

## Code Examples

```typescript
import {
  IStorageAccountFileManager,
  STORAGE_ACCOUNT_FILE_MANAGER,
  STORAGE_ACCOUNT_VISIBILITY,
  StorageAccountFileManagerFileUploadedInput,
} from '@bridges/storage-account/file-manager/index.js';

constructor(
  @Inject(STORAGE_ACCOUNT_FILE_MANAGER)
  private readonly fileManager: IStorageAccountFileManager,
) {}

const [storedFile] = await this.fileManager.uploadFiles([pinnedFile], {
  visibility: STORAGE_ACCOUNT_VISIBILITY.PRIVATE,
});
// persist `storedFile` as is in the aggregate's JSON column
```

```typescript
import {
  STORAGE_ACCOUNT_VISIBILITY,
  StorageAccountFileManagerFile,
} from '@bridges/storage-account/file-manager/index.js';
import {
  IStorageAccountSignedUrl,
  STORAGE_ACCOUNT_SIGNED_URL,
} from '@bridges/storage-account/signed-url/index.js';

const file = record.file as StorageAccountFileManagerFile | null | undefined;
if (file?.visibility === STORAGE_ACCOUNT_VISIBILITY.PRIVATE && file.url) {
  return { ...record, file: { ...file, url: this.signedUrl.signReadUrl(file.url, TEN_MINUTES_MS) } };
}
return record;
```

## Commands

```bash
# Tests of the BC and of its reference consumer
pnpm --filter aurora-back test src/@app/storage-account/ src/@bridges/storage-account/ src/@api/storage-account/ src/@app/business-partner-portal/supplier-document/
```

## Resources

- **Ports**: `backend/src/@bridges/storage-account/file-manager/ports/`,
  `backend/src/@bridges/storage-account/signed-url/ports/`.
- **Provider wiring (Local vs Azure)**: `backend/.claude/skills/catalyst-provider-composition/SKILL.md`.
- **Cross-BC mechanics**: `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`
  (section "Platform-capability read port").
- **Specs**: `openspec/specs/storage-account-file-management/`, `openspec/specs/storage-account-signed-url/`,
  `openspec/specs/storage-account-cross-bc-port/`.
