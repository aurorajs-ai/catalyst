# storage-account-signed-url Specification

## Purpose
TBD - created by archiving change add-storage-account-bc. Update Purpose after archive.
## Requirements
### Requirement: Signed-URL contract and expiration windows

The system SHALL expose an abstract `StorageAccountSharedAccessSignatureService` contract with `generateReadSharedAccessSignature(url, expiration)` returning a signed URL string, and SHALL expose the `STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION` const map with the single value `THIRTY_SECONDS: 30 * 1000` (milliseconds), the default window production code reads. Any other window is passed by the caller as a plain millisecond number.

#### Scenario: Contract signs a URL for reading

- **WHEN** a caller invokes `generateReadSharedAccessSignature(url, expiration)`
- **THEN** the service returns a URL granting time-limited read access

#### Scenario: Expiration windows carry millisecond values

- **WHEN** a caller uses `STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION.THIRTY_SECONDS`
- **THEN** the value is `30 * 1000` milliseconds

### Requirement: Fail-closed signing

The system SHALL propagate any error raised while generating a signed URL and SHALL NEVER degrade to returning an unsigned or raw URL. This replaces the legacy `storageAccountApplySharedAccessSignatureFunction`, which swallowed signing errors and returned the raw URL.

#### Scenario: Signing error propagates

- **WHEN** the signed-URL service cannot produce a signature (for example, the signing secret is missing)
- **THEN** the operation throws
- **AND** no raw or unsigned URL is returned to the caller

### Requirement: Local HMAC signed URLs

The system SHALL, for the local provider, generate a signed URL of the form `GET /api/storage-account/file-manager/private/<relativePath>?exp=<epochSeconds>&sig=<hmac>`, where `sig` is an HMAC-SHA256 over a canonical string binding the canonical relative path and the expiration, computed with a secret read from the `STORAGE_ACCOUNT_SIGNING_SECRET` environment variable. The local signed-url service SHALL NOT be a no-op (the legacy local implementation returned the raw URL unchanged).

#### Scenario: Local signing produces a verifiable signature

- **WHEN** the local provider signs a private file URL with an expiration
- **THEN** the URL carries an `exp` query parameter and a `sig` query parameter
- **AND** `sig` is the HMAC-SHA256 of the canonical path-plus-expiration string under the configured secret

#### Scenario: Missing signing secret fails closed

- **WHEN** the local provider attempts to sign but `STORAGE_ACCOUNT_SIGNING_SECRET` is not configured
- **THEN** signing throws (per fail-closed) and returns no URL

### Requirement: Azure SAS signed URLs

The system SHALL, for the Azure provider, generate a real Blob SAS read URL using `@azure/storage-blob` (`generateBlobSASQueryParameters` with read permission, `startsOn` five minutes before now to absorb clock skew between the signing server and the storage service, and `expiresOn` now-plus-expiration, HTTPS protocol), using the shared-key credential derived from the unified Azure connection string.

#### Scenario: Azure signing returns a SAS URL

- **WHEN** the Azure provider signs a blob URL with an expiration
- **THEN** the returned URL is the blob URL with an appended SAS query string granting time-limited read

### Requirement: Two filesystem roots with a private, non-static root

The system SHALL keep the existing `/public` root served openly by the `server-static` module, and SHALL introduce a new private root at `STORAGE_ACCOUNT_PRIVATE_PATH` that is NOT served statically. Files under the private root SHALL be reachable only through the signature-validating REST GET endpoint. A private-root filesystem helper SHALL live in the storage-account BC rather than modifying `aurora-core-back`.

#### Scenario: Private root is not statically served

- **WHEN** a client requests a private file by its plain static path
- **THEN** the server does not serve it via `server-static`

#### Scenario: Public root remains open

- **WHEN** a client requests a public file
- **THEN** `server-static` serves it as before

### Requirement: Signature-gated private file streaming endpoint

The system SHALL serve private files through a hand-written REST GET endpoint that is authorized SOLELY by a valid HMAC signature (public route, no JWT `@Auth`, because an `<img src>` cannot carry a bearer token — the signed URL is the authorization, mirroring the Azure SAS model). The endpoint SHALL recompute the HMAC, compare it in constant time, require `exp` to be in the future, stream the file on success, and respond `403` on an invalid or expired signature. This endpoint is distinct from the `@Auth('storageAccount.fileManager.get')`-protected GraphQL base64 read queries.

#### Scenario: Valid signature streams the file

- **WHEN** a client requests the private GET endpoint with a valid, unexpired signature
- **THEN** the server streams the file bytes with a 200 response

#### Scenario: Tampered signature is rejected

- **WHEN** a client requests the private GET endpoint with a signature that does not match the recomputed HMAC
- **THEN** the server responds 403 and streams nothing

#### Scenario: Expired signature is rejected

- **WHEN** a client requests the private GET endpoint with a signature whose `exp` is in the past
- **THEN** the server responds 403 and streams nothing

### Requirement: Path traversal defense on the streaming endpoint

The system SHALL canonicalize the requested relative path against the private root and reject any request whose resolved absolute path escapes the private root (for example via `..`, embedded absolute paths, or null bytes), responding with an error status and streaming nothing. The SAME canonicalization/containment function SHALL be used when WRITING a private file, when signing, and when serving, so a manipulated path also breaks the signature (defense in depth) and the write-side and serve-side paths can never disagree. This containment function SHALL be a shared helper in `@app/storage-account/shared/functions` (a mirror of `storageAccountResolvePublicPathWithinRoot`), extracted from the previously-inline `StorageAccountGetPrivateFileController.resolveWithinPrivateRoot`.

#### Scenario: Directory traversal attempt is blocked

- **WHEN** a client requests the private GET endpoint with a path containing `..` that resolves outside the private root
- **THEN** the server rejects the request and streams nothing

#### Scenario: Signing, serving, and writing canonicalize identically

- **WHEN** a path is canonicalized for writing, for signing, and later for serving
- **THEN** all three use the same shared containment function, so a tampered path fails signature verification and never escapes the private root

#### Scenario: Streaming controller uses the shared helper

- **WHEN** the private-file streaming controller resolves a requested path
- **THEN** it calls the shared `@app/storage-account/shared/functions` private-path resolver rather than an inline copy of the containment logic

### Requirement: Private reference is persisted unsigned; signing is per-read

The system SHALL persist, for a private file, only the canonical UNSIGNED reference (`/api/storage-account/file-manager/private/<segments>/<filename>`). A signed URL — carrying `exp` and `sig` — SHALL be minted PER READ with a short expiration and SHALL NEVER be written to a persistence store. Storing a signed URL is an anti-pattern because the persisted signature would expire and later reads would be rejected.

#### Scenario: Persisted descriptor holds no signature

- **WHEN** a private file is uploaded and its descriptor persisted
- **THEN** the persisted `url` is the unsigned private reference with no `exp` or `sig` query parameters

#### Scenario: Signing happens at read time

- **WHEN** a consumer reads a private file reference to present it
- **THEN** it produces a freshly signed URL with a short expiration for that read only, and does not persist it

### Requirement: The signed-URL producer exists

The system SHALL provide at least one producer that calls `StorageAccountSharedAccessSignatureService.generateReadSharedAccessSignature` (via `storageAccountApplySharedAccessSignature`) so the signing chain is live rather than dead code. This producer SHALL be reachable by other bounded contexts through the cross-BC signed-url read port (see `storage-account-cross-bc-port`).

#### Scenario: A read-time producer signs a private reference

- **WHEN** a bounded context turns a stored private reference into a presentable URL
- **THEN** the signing service is invoked and a signed, time-limited URL is returned

#### Scenario: Signing remains fail-closed

- **WHEN** the signing service cannot produce a signature (for example the signing secret is missing)
- **THEN** the producer propagates the error and returns no raw or unsigned URL

