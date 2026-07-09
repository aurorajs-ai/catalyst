## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Private reference is persisted unsigned; signing is per-read

The system SHALL persist, for a private file, only the canonical UNSIGNED reference (`/api/storage-account/file-manager/private/<segments>/<filename>`). A signed URL — carrying `exp` and `sig` — SHALL be minted PER READ with a short expiration and SHALL NEVER be written to a persistence store. Storing a signed URL is an anti-pattern because the persisted signature would expire and later reads would be rejected.

#### Scenario: Persisted descriptor holds no signature

- **WHEN** a private file is uploaded and its descriptor persisted
- **THEN** the persisted `url` is the unsigned private reference with no `exp` or `sig` query parameters

#### Scenario: Signing happens at read time

- **WHEN** a consumer reads a private file reference to present it
- **THEN** it produces a freshly signed URL with a short expiration for that read only, and does not persist it

### Requirement: The signed-URL producer exists

The system SHALL provide at least one producer that calls `StorageAccountSharedAccessSignatureService.generateReadSharedAccessSignature` (via `storageAccountApplySharedAccessSignatureFunction`) so the signing chain is live rather than dead code. This producer SHALL be reachable by other bounded contexts through the cross-BC signed-url read port (see `storage-account-cross-bc-port`).

#### Scenario: A read-time producer signs a private reference

- **WHEN** a bounded context turns a stored private reference into a presentable URL
- **THEN** the signing service is invoked and a signed, time-limited URL is returned

#### Scenario: Signing remains fail-closed

- **WHEN** the signing service cannot produce a signature (for example the signing secret is missing)
- **THEN** the producer propagates the error and returns no raw or unsigned URL
</content>
