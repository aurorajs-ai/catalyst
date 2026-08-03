## Why

The `storage-account` BC can only produce PUBLIC files: every `uploadFile` writes to the openly-served public root (local) or the default container (Azure). The private-read side already exists in full — a signature-gated streaming endpoint (`GET /api/storage-account/file-manager/private/*path`), the HMAC sign/verify functions, and the Azure/local `StorageAccountSharedAccessSignatureService` — but it has **zero producers**: nothing ever writes a private file, and nothing ever mints a signed URL for a stored one. As a result `StorageAccountSharedAccessSignatureService.generateReadSharedAccessSignature` and `storageAccountApplySharedAccessSignatureFunction` are dead code.

Sensitive documents need this. `business-partner-portal/supplier-document` stores supplier invoices in a `file` jsonb column whose `url` today points at the public root; anyone with the URL can read them, and the detail screen has no real consumer (the list column just stringifies the jsonb). This change turns the dormant private capability on as a **general, reusable** feature and pilots it on supplier-document.

## What Changes

- Add a `visibility?: 'public' | 'private'` discriminator (default `public`, back-compatible) to `StorageAccountFileManagerUploadProps`. It propagates call → port → adapter → service unchanged; the only new logic is one branch inside each provider's `uploadFile`.
- Local provider: on `private`, write under `STORAGE_ACCOUNT_PRIVATE_PATH` (not the public root) through a shared private-path resolver.
- Azure provider: on `private`, write to a dedicated container from a **new** env `AZURE_STORAGE_ACCOUNT_PRIVATE_CONTAINER_NAME` (not the default container).
- Persist `visibility` on the `StorageAccountFileManagerFile` descriptor so the read side knows whether to sign.
- Persist, for a private file, a canonical **UNSIGNED** reference (`/api/storage-account/file-manager/private/<segments>/<filename>`). Signatures are minted **per-read** with a short TTL and NEVER stored (storing a signed URL is an explicit anti-pattern — it would expire in the DB).
- Give the SAS read-signing a producer: a **new cross-BC READ port** `IStorageAccountSignedUrl` + `STORAGE_ACCOUNT_SIGNED_URL` token under `@bridges/storage-account/signed-url/`, so any BC can turn a private descriptor into a signed, expiring URL at read time. Wired zero-leak (adapter registered in `StorageAccountModule`, token re-exported by `BridgesModule`), mirroring the existing `storageAccountFileManagerBridge`. This turns `generateReadSharedAccessSignature` from dead code into live code.
- Extract the private-root containment currently INLINE in the streaming controller (`StorageAccountGetPrivateFileController.resolveWithinPrivateRoot`) into a shared `@app/storage-account/shared/functions` helper (mirror of `storageAccountResolvePublicPathWithinRoot`), so the WRITE side and the SERVE side share one canonicalization/containment (core-back `Fs` exposes only `storagePublic*` — there is no private helper).
- Pilot consumer `business-partner-portal/supplier-document`, policy = FIXED private:
  - Both upload handlers call `uploadFiles([...], { visibility: 'private' })`.
  - The find-by-id handler and its tenant variant sign `file.url` via the new read port before returning.
  - Frontend: the supplier-document DETAIL renders a download link from the signed URL.

No breaking changes: `visibility` defaults to `public`, so every existing caller keeps its current behavior.

## Capabilities

### New Capabilities
- `supplier-document-private-files`: the pilot consumer behavior — supplier-document uploads are always private, reads return a short-TTL signed URL, and the detail screen renders a signed download link.

### Modified Capabilities
- `storage-account-file-management`: the `visibility` discriminator on the upload props and the descriptor, and the provider private-write routing (local private root, Azure private container).
- `storage-account-signed-url`: the shared containment function now spans write + sign + serve; per-read short-TTL signing over an unsigned persisted reference; the signing producer now exists.
- `storage-account-cross-bc-port`: the new `IStorageAccountSignedUrl` read/projection port and its zero-leak registration, alongside the existing file-manager write port.

## Business rules affected

- `BR-BPP-SUPPLIER-DOCUMENT-001` — `mantiene`. Governs the validate transition guard; this change touches upload and read-by-id, not the validate/recover state machine.
- `BR-BPP-SUPPLIER-DOCUMENT-002` — `mantiene`. Governs the recover transition guard; untouched for the same reason.

### Nuevas
- BR-BPP-SUPPLIER-DOCUMENT en `business-partner-portal/supplier-document` — Los archivos de supplier-document se almacenan siempre como privados y se leen mediante una URL firmada de expiración corta acuñada por lectura (nunca persistida).

## Harness rules applicable

- `HR-BRIDGES-001` (blocking) — COMPLY. The new signed-url read port + adapter live under `@bridges/storage-account/signed-url/`; no `@app/<other-bc>` imports `@app/storage-account` directly.
- `HR-BARRELS-002` (blocking) — COMPLY. The `@bridges/storage-account/signed-url` module barrel exposes the port + token; the adapter lives in its `adapters/` sub-barrel.
- `HR-BARRELS-001` (informational) — COMPLY. Consumers import the port/token and the shared function via barrels, not deep paths.
- `HR-ACL-001` (blocking, content-blocked) — COMPLY. The read port returns a signed-URL string and reuses canonical `@app/storage-account` / `@api/graphql` types; no `as unknown as` double cast.
- `HR-CODEGEN-001` (blocking) — COMPLY. The `@aurora-catalyst-generated` find-by-id handlers are edited directly (wrapped in `#region customizations`); no shadow module — `.origin` reconciles on regen.
- `HR-FLOWS-001` (blocking) — COMPLY. The hand-written private-file streaming flow keeps its barrel-and-spread shape; extracting the inline resolver adds no second dispatch.
- `HR-MODES-001` (informational) — COMPLY. Framework mode: the general private capability is the deliberate deliverable, not speculative generality; the pilot is the concrete consumer.
- `HR-PORTS-001` — does NOT govern: no `@aurora/**` path is touched. The shared private-path helper lives in `@app/storage-account/shared/functions` (several modules of the same BC), never in `@aurora`.

No `blocking`-severity rule is VIOLATED — no halt.

## Impact

- **Backend `@app/storage-account`**: `file-manager.types.ts` (visibility on props + descriptor); local + azure `*-file-manager.service.ts` (one private write branch each); new `shared/functions/storage-account-resolve-private-path-within-root.function.ts`.
- **Backend `@api/storage-account`**: `StorageAccountGetPrivateFileController` swaps its inline `resolveWithinPrivateRoot` for the shared helper.
- **Backend `@bridges/storage-account`**: new `signed-url/` port + token + adapter + bridge; registration in `StorageAccountModule` and `BridgesModule`.
- **Backend `@app/business-partner-portal/supplier-document`**: two upload handlers pass `{ visibility: 'private' }`; find-by-id + tenant variant inject the read port and sign `file.url`.
- **Frontend `business-partner-portal/supplier-document`**: detail component renders a signed download link.
- **Config/secrets**: new env `AZURE_STORAGE_ACCOUNT_PRIVATE_CONTAINER_NAME` (Azure only). Existing `STORAGE_ACCOUNT_PRIVATE_PATH` and `STORAGE_ACCOUNT_SIGNING_SECRET` are reused.
- **Dead code activated**: `StorageAccountSharedAccessSignatureService.generateReadSharedAccessSignature` and `storageAccountApplySharedAccessSignatureFunction` gain their first producer.
</content>
</invoke>
