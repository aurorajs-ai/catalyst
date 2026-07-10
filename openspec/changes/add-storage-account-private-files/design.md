## Context

The `storage-account` BC shipped its private-READ half fully built but never wired to a producer (see `openspec/specs/storage-account-signed-url/spec.md`):

- `StorageAccountGetPrivateFileController` serves `GET /api/storage-account/file-manager/private/*path`, authorized SOLELY by a valid HMAC signature (public route — an `<img src>` cannot carry a bearer token; the signed URL IS the authorization, mirroring Azure SAS).
- `storageAccountSignPrivateUrl` / `storageAccountVerifyPrivateUrlSignature` / `storageAccountCanonicalizePrivatePath` implement local HMAC signing and traversal-safe canonicalization.
- `StorageAccountSharedAccessSignatureService` (local + azure impls) exposes `generateReadSharedAccessSignature(url, expiration)`; `storageAccountApplySharedAccessSignatureFunction` wraps it fail-closed.

But `StorageAccountFileManagerService.uploadFile` only ever writes PUBLIC files, and nothing calls `generateReadSharedAccessSignature`. The result: private read exists, private write does not, and the signing chain is dead code.

Current write path (both providers): `uploadFile(filePayload, { filenameFormat })` → resolves segments → writes → returns a descriptor whose `url` points at the public store. The upload props already thread `call → port (IStorageAccountFileManager) → adapter → service` untouched. The persisted descriptor is a `StorageAccountFileManagerFile` (the jsonb `file` column).

Constraint: core-back `Fs` exposes only `storagePublic*` helpers (base path, absolute path, URL, stream). There is NO private-root helper — the private root is read directly from `process.env.STORAGE_ACCOUNT_PRIVATE_PATH`, and the controller currently inlines a `resolveWithinPrivateRoot` that duplicates the containment logic of `storageAccountResolvePublicPathWithinRoot`.

Pilot: `business-partner-portal/supplier-document` stores one invoice per record in a `file` jsonb column. Its upload handlers are hand-authored (`#region customizations`), pin the path/filename/mimetype server-side, and call the file-manager port. Its find-by-id handlers are `@aurora-catalyst-generated` and return the entity via `@Format`.

## Goals / Non-Goals

**Goals:**

- Add PRIVATE storage as a general, reusable capability of `storage-account`, back-compatible (public stays the default).
- Give the dormant SAS read-signing a producer through a cross-BC READ port any BC can inject.
- Share ONE canonicalization/containment function across write and serve, so a private path can never be signed one way and served another.
- Pilot the capability end-to-end on supplier-document (fixed private), including a minimal frontend consumer.

**Non-Goals:**

- No change to the signing/serving algorithm, the streaming endpoint, or the SAS expiration enum — they already exist and stay as-is.
- No per-file or runtime-configurable visibility policy for supplier-document; the pilot policy is FIXED private.
- No migration of already-stored public supplier-document files to private (there is no production data to migrate; new uploads are private going forward).
- No batching, no new transport, no Multer. Uploads stay on the existing GraphQL `Upload` path.
- No upstream change to core-back `Fs` to add a private helper — the private resolver lives inside the BC (a genuinely shared core helper would be a separate cross-package task).

## Decisions

### D1 — `visibility` is the single seam

Add a const-map union `STORAGE_ACCOUNT_VISIBILITY = { PUBLIC: 'public', PRIVATE: 'private' } as const` (typescript skill: const object first, then extract the type) and:

- `StorageAccountFileManagerUploadProps.visibility?: StorageAccountVisibility` (default `public`).
- `StorageAccountFileManagerFile.visibility?: StorageAccountVisibility` on the persisted descriptor.

The prop already flows `call → port → adapter → service` with zero mapping (the port is a pass-through write port). The ONLY new code is one branch inside each provider's `uploadFile`. **Alternative rejected**: a separate `uploadPrivateFile` method — it would fork the port surface, the adapter, and every caller for a one-field discriminator, and lose the "default public = back-compatible" property.

### D2 — Persist an UNSIGNED canonical reference; sign per-read

A private descriptor's `url` is the canonical unsigned relative reference `/api/storage-account/file-manager/private/<segments>/<filename>` and `visibility='private'`. Signatures are minted PER READ with a short TTL (via `SharedAccessSignatureExpiration`) and NEVER persisted. **Why**: a signed URL carries `exp`+`sig`; stored in the DB it would expire, then every read of an old row would 403. The unsigned reference is stable; signing is a read-time projection. This is an explicit anti-pattern guard, not a preference.

### D3 — Provider private-write branches

- **Local** (`StorageAccountLocalFileManagerService.uploadFile`): `private` → resolve+contain under `STORAGE_ACCOUNT_PRIVATE_PATH` via the shared private-path resolver (D5), write there, set `url` to the unsigned reference (D2); `public` → current `Fs.storagePublic*` behavior unchanged.
- **Azure** (`StorageAccountAzureFileManagerService.uploadFile`): `private` → upload to the container named by the new env `AZURE_STORAGE_ACCOUNT_PRIVATE_CONTAINER_NAME`; `public` → current default container unchanged. The Azure private descriptor still records `visibility='private'` so the read port knows to sign (the Azure SAS impl signs the blob URL).

**Alternative rejected**: a single private container/root shared with public and access controlled by ACLs — this is exactly what the private-root split (already specced) exists to avoid; a not-statically-served root is the containment boundary.

### D4 — New cross-BC READ port `IStorageAccountSignedUrl` (turns dead code live)

A read/projection port + token under `@bridges/storage-account/signed-url/`:

```ts
// port
export interface IStorageAccountSignedUrl {
  signReadUrl(url: string, expiration: number): string; // expiration in ms (SharedAccessSignatureExpiration)
}
// token
export const STORAGE_ACCOUNT_SIGNED_URL = Symbol('STORAGE_ACCOUNT_SIGNED_URL');
```

The adapter (`StorageAccountSignedUrlAdapter`, supplier-side, `@bridges/storage-account/signed-url/adapters/`) injects `StorageAccountSharedAccessSignatureService` and delegates to `storageAccountApplySharedAccessSignatureFunction` — this is the producer that makes `generateReadSharedAccessSignature` live.

**Port-variant nuance (cross-BC ports skill).** The existing file-manager port is a WRITE port whose DTOs are the supplier's descriptors reused verbatim, so it lives in supplier territory. This signed-url port is a READ/projection port: it returns a plain signed-URL string, not any supplier model — the consumer never touches `StorageAccountSharedAccessSignatureService` nor the millisecond expiration enum internals (consumer-shaped ACL: minimal projected output). It is physically anchored in supplier territory (`@bridges/storage-account/…`, per the closed decision and mirroring `storageAccountFileManagerBridge`) because it is a GENERAL capability owned by storage-account and consumed by many BCs, not a single-consumer read. Registration is **zero-leak** (`HR-BRIDGES-001`): adapter registered inside `StorageAccountModule`, module exports only the adapter, `BridgesModule` maps `STORAGE_ACCOUNT_SIGNED_URL` via `useExisting` and re-exports the token. No `as unknown as` (`HR-ACL-001`) — the port speaks strings and canonical types. Barrel exposes port + token; adapter in its `adapters/` sub-barrel (`HR-BARRELS-002`).

### D5 — Extract the private-root containment into a shared function

Move the controller's inline `resolveWithinPrivateRoot` (per-segment validation + `resolve()` + `startsWith(base + sep)` containment against `STORAGE_ACCOUNT_PRIVATE_PATH`, fail-closed when unset) into `@app/storage-account/shared/functions/storage-account-resolve-private-path-within-root.function.ts` — a mirror of `storageAccountResolvePublicPathWithinRoot`, following the two-barrel rule (`shared/functions/index.ts` + `shared/index.ts`). Both the streaming controller (SERVE) and the local provider private branch (WRITE) call it, so the write-side and serve-side canonicalization can never disagree — the same defense-in-depth the signed-url spec already requires between sign and serve, now extended to write. It lives in the BC's `@app/.../shared/functions` (several modules of the same BC), NOT in `@aurora` — so `HR-PORTS-001` does not apply and no `@aurora → @app` inversion is created.

### D6 — Pilot: supplier-document FIXED private

- Both upload handlers (admin + tenant, hand-authored) call `uploadFiles([...], { visibility: 'private' })`.
- Find-by-id + tenant variant (`@aurora-catalyst-generated`) inject `STORAGE_ACCOUNT_SIGNED_URL` and sign `file.url` before returning, wrapped in `#region customizations`. Editing the generated file directly is correct per `HR-CODEGEN-001` (no shadow module; `.origin` reconciles). This new invariant is the declared new BR `BR-BPP-SUPPLIER-DOCUMENT` (files always private, read via short-TTL signed URL).
- Frontend: the supplier-document DETAIL renders a download link from the signed `file.url` (today the list column just stringifies the jsonb — no real consumer exists). Wire via the data-layer skill; no new fetcher needed (the signed URL arrives inside the already-fetched detail item).

### D7 — Test strategy and runner

Runner: `pnpm --filter aurora-back test` (backend, jest), scoped to the file/dir under test; frontend consumer verified via `pnpm --filter aurora-front build` + the review gate. TDD is ACTIVE (Complex tier), red→green→refactor per `superpowers:test-driven-development`, for every non-trivial HAND-WRITTEN unit:

- the private-path resolver (`storageAccountResolvePrivatePathWithinRoot`) — traversal/containment/fail-closed cases;
- the local and Azure private write branches — private routes to the private store, public unchanged, descriptor carries `visibility='private'` + unsigned url;
- the `StorageAccountSignedUrlAdapter` — delegates to the SAS service, fail-closed propagation;
- the descriptor/prop `visibility` propagation through the port pass-through;
- the supplier-document upload handlers (hand-authored, `#region customizations`) — assert `{ visibility: 'private' }` reaches the port;
- the supplier-document find-by-id read-signing (`#region customizations`) — assert `file.url` is signed before return.

**Excluded from TDD**: the `@aurora-catalyst-generated` scaffold portions that this change does not add logic to. The find-by-id handlers ARE tested for the signing customization only (the `#region` we add), not the generated read plumbing. Gotcha (backend-testing skill): `@Format` fires inside `TestingModule`, so the read-handler test asserts on the signed `file.url` AFTER format, and provides the read port as a mock `{ signReadUrl: jest.fn() }`.

## Risks / Trade-offs

- **[The generated find-by-id handlers are regenerated by the CLI]** → the signing lives in a `#region customizations` block; `.origin` three-way merge reconciles on the next `catalyst generate` (`HR-CODEGEN-001`). If a conflict surfaces it is a `.origin` review, not a silent loss.
- **[Signing on every read adds a per-row cost]** → local HMAC and Azure SAS are cheap, synchronous, in-process operations; no network round-trip for local, and the pilot signs one file per detail read. Acceptable.
- **[Missing `STORAGE_ACCOUNT_SIGNING_SECRET` / `STORAGE_ACCOUNT_PRIVATE_PATH` in an env]** → both the write resolver and the signer are fail-closed (throw, never fall back to an unsigned/public path). A misconfigured env fails loudly at write or read time, never leaks a private file.
- **[Azure private container does not exist]** → the write throws (fail-fast, mirroring the unified-credential fail-fast); documented as an ops prerequisite alongside the new env.
- **[A consumer forgets to sign a private descriptor]** → it would hand out the unsigned reference, which the streaming endpoint rejects with 403 (no valid `sig`). Fail-closed by construction: an unsigned private URL simply does not resolve.
- **[Security surface touched]** → file uploads, a new access path, HMAC signing, and a new env/secret. Mitigated by a dedicated `/security-review` task in fresh context BEFORE the final `judgment-day` gate (see tasks.md).

## Migration Plan

1. Land the seam (types), the shared private-path resolver, and the provider branches (behind the default-public flag — inert until a caller passes `private`).
2. Land the cross-BC read port + zero-leak wiring.
3. Switch supplier-document uploads to `private` and add read-signing + the frontend link.
4. Ops: provision the Azure private container and set `AZURE_STORAGE_ACCOUNT_PRIVATE_CONTAINER_NAME` before enabling the Azure provider in any env that stores supplier documents. Local envs only need `STORAGE_ACCOUNT_PRIVATE_PATH` (already specced) + `STORAGE_ACCOUNT_SIGNING_SECRET`.

**Rollback**: revert the supplier-document caller to omit `visibility` (or set `public`) — the descriptor default and every other consumer are unaffected because `public` is the default. The general capability can stay in place, dormant, exactly as the read side has been.

## Open Questions

- None blocking. Expiration TTL for supplier-document reads uses an existing `SharedAccessSignatureExpiration` value (a short one, e.g. `THIRTY_SECONDS`/`TEN_MINUTES`); the exact value is a mechanical apply-time choice, not an architectural decision.
</content>
