## Context

See `proposal.md` (Why) for the motivation. This section lists only the code facts that shape the approach.

- **The mailbox catalog is the template.** `blueprint/tools/mailbox.aurora.yaml` pairs an `enum` provider with an `encrypted` secret and a `readOnly` status (l.54-111). It excludes the bulk writes (l.131) and adds the test and template APIs as `additionalApis` (l.141-150). Each provider's descriptor sits beside its adapter in `@aurora/modules/mailbox/<provider>/`. The abstract class `MailboxCatalogProviders` (`@aurora/modules/mailbox/mailbox-catalog-providers.ts:13`) looks descriptors up. `@config/mailbox/mailbox-catalog-providers.service.ts:20,26` implements it with two total `Record<Provider, Descriptor>` maps. `toolsMailboxResolveDirections` (`@app/tools/mailbox/shared/functions/tools-mailbox-resolve-directions.function.ts`) does three things on save: it decrypts the secret that `@ApplySchema` encrypted, parses it with the descriptor, and sets `CONFIGURED`. An empty secret on update keeps the stored one.
- **Mailbox status writes stay inside `tools`.** The test handler reads the persisted row through the find service, decrypts it, calls the provider and records `VERIFIED` / `CONNECTION_ERROR` through the update service (`@app/tools/mailbox/application/test-inbound-connection/tools-test-inbound-connection-mailbox.handler.ts:50-106`). The outbound port is fully wrapped: the adapter only delegates to `ToolsMailboxSenderService` and is registered in `ToolsModule` (zero-leak), as `@bridges/tools/mailbox/adapters/tools-mailbox-sender.adapter.ts:5-16` and `@api/tools/tools.module.ts:164-165,184-185` show.
- **A mailbox in use cannot be deleted.** Postgres `23503` becomes a 409 `tools.error.mailboxInUse` (`@app/tools/mailbox/shared/functions/tools-mailbox-errors.function.ts:46-57`).
- **The current ACME SFTP client** (`@app/acme/sftp/infrastructure/acme-sftp.client.ts`) opens one connection per operation:
  - It verifies the host key with `timingSafeEqual` before the password is sent (l.116-123, 141-149).
  - It writes the final path directly with `put` (l.60), so a broken upload can leave a partial file.
  - Its connection test deletes the probe (l.95).
  - Its errors are four kinds: `INVALID_CREDENTIALS`, `HOST_KEY_MISMATCH`, `CONNECTION_FAILED` and `UPLOAD_FAILED`.
- **The ACME settings are custom fields of the legal entity.** `acmeResolveSftpConfig` reads them by key, decrypts the password and checks the fingerprint against `^SHA256:[A-Za-z0-9+/]{43}$` (`@app/acme/sftp/shared/functions/acme-resolve-sftp-config.function.ts:21,35-76`). The adapter turns client errors into business-port codes (`@bridges/acme/purchase-invoice-archiving/adapters/acme-purchase-invoice-archiver.adapter.ts:27-35,104-134`).
- **The business archiver port depends on those codes.** `IBusinessPartnerPortalPurchaseInvoiceArchiver` has `archive(payload)` and `testConnection(legalEntityId)` (`@bridges/business-partner-portal/purchase-invoice-archiving/ports/business-partner-portal-purchase-invoice-archiver.port.ts:17-28`). Its error codes decide retry versus notice (`…/business-partner-portal-purchase-invoice-archive.error.ts:1-49`). The legal-entity screen translates each code (`frontend/.../legal-entity/features/legal-entity-detail.component.ts:76-84`).
- **ACME bindings are registered inside the portal module.** An installation spreads `acmeSftpPurchaseInvoiceArchiverBindings` into `businessPartnerPortalProviderBindings` (`@config/business-partner-portal/business-partner-portal.providers.ts:26-32,37`), and `BusinessPartnerPortalModule` spreads that array (`@api/business-partner-portal/business-partner-portal.module.ts:331`). So the ACME adapter is a provider of `BusinessPartnerPortalModule`.
- **Packaging is manifest-driven now.** `blueprint/packages/tools.yaml` declares the aggregates of `tools` (l.6-17), its bridge providers with their tokens (l.22-40) and its paths (l.41-54). `@aurora/modules/mailbox` and `@config/mailbox` ship in the application scaffold. The packager excludes only `@config/<bc>` folders named after a bounded context (`scripts/packager/backend/application.mjs:47-49`). The scaffold `package.json` already carries `ssh2-sftp-client`. The `wireToolsBackend` / `TOOLS_BRIDGE_FILES` helpers named in the owner decision were removed by commit `20b0217612`, so the manifest replaces them.
- `ssh2-sftp-client@12.1.1` exposes two renames. `rename` is SFTP v3 RENAME. `posixRename` uses the `posix-rename@openssh.com` extension. When the server does not advertise that extension, ssh2 throws "Server does not support this extended request" (`ssh2@1.17.0/lib/protocol/SFTP.js:1314-1320`).

## Goals / Non-Goals

**Goals:**

- One write-only path from any bounded context to an administrator-configured external archive. The credentials stay inside `tools`.
- Writes are complete-or-absent: a reader of the target folder never sees a partial file at the target name.
- The failure answers the legal-entity screen shows today are kept: `INVALID_CREDENTIALS`, `HOST_KEY_MISMATCH`, `CONNECTION_FAILED`, `UPLOAD_FAILED`, `CONFIGURATION_INCOMPLETE`.

**Non-Goals:**

- Reading, listing, downloading or deleting archived files. That is storage-account's signed URL; an SFTP server cannot give a browser a URL.
- Any provider other than SFTP, and any SFTP credential type other than `PASSWORD`.
- Retrying inside the adapter. The caller's job owns retries; a stream can be read only once.
- Migrating existing ACME rows by code (see D2).

## Decisions

### D1. Credentials are always explicit and live in the file storage's secret

The secret is the only source of credentials. It is a JSON document with a `credential.type` discriminator, stored `encrypted` and decrypted only server-side, right before the provider call. Every entity that references the file storage uses those credentials. Nothing is read from `.env`.

- **Rationale:** each file storage carries its own credentials. Today no module in the repo uses an ambient identity. storage-account's Azure connection string from the environment is one account for the whole server, not one identity per file storage.
- **Rejected: ambient credentials** (IAM role, managed identity, the default credential chain). An administrator could point a file storage at any bucket the server identity reaches, and nobody has decided who may do that.
- **Entry point if needed later:** add `credential.type: AMBIENT` to a provider descriptor's parser. No data migration is needed, because the discriminator already lives in the JSON. The decision about who may use it must come first.

### D2. Manual ACME migration, no migrator code

The code change deletes:

- `AcmeSftpCustomFieldSeeder` and its binding entry (`acme-purchase-invoice-archiver.bindings.ts:20`);
- the SFTP custom-field constants;
- `AcmeSftpClient`, `acmeResolveSftpConfig` and their types.

`@app/acme/sftp/` is deleted. The path rules (`acme-build-archive-remote-path.function.ts`) move to `@app/acme/purchase-invoice/shared/functions/` with the two-barrel layout. They lose their `basePath` input and `acmeNormalizeArchiveBasePath`, because the root now belongs to the file storage (D5).

The operations steps go into the PR description:

1. Create the SFTP file storage in tools.
2. Link it to the legal entity.
3. Delete the custom-field group `acmeSftpArchive`.

- **Rationale:** there is no production data, only one or two development rows.
- **Rejected: a boot-time TypeScript migrator.** It would be one-shot dead code for those rows.
- **Rejected: a SQL migration.** SQL cannot build the secret. The Aurora RSA key is not in Postgres, and the secret is a JSON document, not a bare password.

### D3. Artifact layout (owner consent given)

| Piece | Location |
| --- | --- |
| Catalog | `blueprint/tools/file-storage.aurora.yaml`, aggregate `ToolsFileStorage`. Generated into `@app/tools/file-storage/`, `@api/tools/file-storage/` and the admin screen under `tools`. |
| Port + token | `@bridges/tools/file-storage/ports/tools-file-storage-writer.{port,token}.ts`, token `TOOLS_FILE_STORAGE_WRITER`. The module barrel exposes the contracts (HR-BARRELS-002). |
| Adapter | `@bridges/tools/file-storage/adapters/tools-file-storage-writer.adapter.ts`. It is registered in `ToolsModule` (zero-leak, like the mailbox adapters) and only delegates to `@app/tools/file-storage/shared/services/`. |
| Bridge | `@bridges/providers/tools-file-storage-writer.bridge.ts` (`useExisting`), registered in `BridgesModule`. |
| Provider-neutral types, error, registry | `@aurora/modules/file-storage/`: the provider const map, request and result types, `FileStorageError`, and the abstract `FileStorageCatalogProviders`, which is also the DI token. |
| SFTP descriptor + adapter | `@aurora/modules/file-storage/sftp/`, its own sub-barrel exporting only the descriptor. |
| Registry implementation | `@config/file-storage/`, a `Record<FileStorageProvider, FileStorageDescriptor>` that is total over the enum, bound with a fixed `useClass`. |

This complies with:

- **HR-BRIDGES-004:** the cross-BC contract lives in `@bridges/`.
- **HR-PORTS-001:** `@app/tools` injects the abstract registry and imports no adapter and no `@config`.
- **HR-BARRELS-005:** consumers import the module barrel `@bridges/tools/file-storage/index.js` or a public sub-barrel, never a deep path.

The total `Record` makes `tsc` reject a provider added to the enum without its descriptor. This is the dispatcher rule of `catalyst-provider-composition`.

The write port lives in supplier territory and is named after `tools`, because its contract is consumer-agnostic: every call is chosen by `fileStorageId` alone. This is the platform-capability variant `TOOLS_MAILBOX_SENDER` already follows.

### D4. The provider enum holds only `SFTP`

A provider enters the enum in the same change as its adapter. A provider without an adapter would let an administrator create a file storage that never writes, and the failure would appear late, at archive time.

One credential type is implemented per provider when it lands. The secret templates agreed for future providers are recorded here only. They are not code, not enum values and not tasks.

| Provider | Secret | Credential types |
| --- | --- | --- |
| `AZURE_BLOB` | `{ accountName, container, prefix, credential }` | `SHARED_KEY { accountKey }`, `SAS { sasToken }`, `SERVICE_PRINCIPAL { tenantId, clientId, clientSecret }`. No connection string. |
| `AWS_S3` | `{ region, bucket, prefix, credential }` | `ACCESS_KEY { accessKeyId, secretAccessKey }`. Complete-or-absent through a conditional write `If-None-Match: *` (https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html). |
| `GOOGLE_CLOUD_STORAGE` | `{ bucket, prefix, credential }` | `SERVICE_ACCOUNT_KEY` holding the full JSON key. The parser checks `client_email` and `private_key`. |

### D5. SFTP: secret, host key, and a temporary write followed by a rename

**The secret** is `{ host, port, timeoutSeconds, basePath, hostKeyFingerprint, credential: { type: 'PASSWORD', username, password } }`.

- `port` defaults to 22 and must be an integer from 1 to 65535.
- `timeoutSeconds` is optional, defaults to 20 and must be an integer from 1 to 3600 (see the inactivity timeout below).
- `basePath` is normalized by the rules `acmeNormalizeArchiveBasePath` applies today: no `.` or `..` levels, absolute when it starts with `/`, and empty means the user's home folder.
- `hostKeyFingerprint` is mandatory and must match `^SHA256:[A-Za-z0-9+/]{43}$`.
- Any other `credential.type` is rejected by the parser, which names the failing field and never a value.
- The template's placeholders (for example `SHA256:<fingerprint>`) fail `parse`, so an unedited template is never stored.

The descriptor is `{ template, parse(secret), write(secret, request), testConnection(secret) }`. `write` and `testConnection` run `parse` first, so the stored format and the connect-time validator are one function, as with the mailbox outbound descriptor.

**The host key** is checked with the hash-and-`timingSafeEqual` logic of `acme-sftp.client.ts:116-149`, moved as it is. The check runs inside `hostVerifier`, so a mismatch aborts the handshake before the password is sent. The connection settings move too: one connection per operation and the keepalive; the ready timeout is now `timeoutSeconds`.

**The inactivity timeout.** `timeoutSeconds` means seconds WITHOUT a server response, not total duration. One value governs the handshake (`readyTimeout = timeoutSeconds * 1000`) and every SFTP request after it (`mkdir`, `put`, `rename`, `posixRename`, `exists`, `delete`). The window of a `put` restarts on real downstream progress: the content is re-emitted in pieces of at most 254 KiB (the ssh2 maximum WRITE payload against OpenSSH, so slicing adds no round trip; the owner accepted that the server must take one piece per window, about 13 KB/s with the default 20 s) and each time the SFTP write stream pulls the next piece (it does so only after the server acked the previous packet) the window restarts. A large upload the server keeps accepting never expires, even when the caller hands over the whole file as one buffer, while a stall of `timeoutSeconds` fails it. After authentication ssh2 stops its `readyTimeout` and the library asks for the SFTP subsystem with no timer, so the same window starts at the `ready` event and, if the connection has not settled when it expires, the client is closed and the call fails as `CONNECTION_FAILED`. The default 20 is FileZilla's default inactivity timeout and the previous fixed handshake value. Without it, a server that answers keepalives but never answers an SFTP request would hold the archive worker (concurrency 1) forever and block the whole queue; the connection-test request would hang too. On expiry the adapter ends the SSH client and fails with the existing `WRITE_FAILED` (kind `TRANSPORT`), so the worker retries; during the handshake the existing `CONNECTION_FAILED` stays. No new error code, so the ACME mapping is untouched. After an expiry the cleanup (own temporary file, lost-race check) is skipped because the client is gone, and closing the connection is itself bounded by the window.

**The write** joins `basePath` and the relative path, creates the missing folders under the base (a recursive `mkdir`, as today), and uploads the stream to a temporary name in the target folder: `.<filename>.<random>.aurora-tmp`. The temporary file is in the same folder, so the rename stays on one filesystem. Only a complete file is renamed to the target name.

**The rename depends on `onConflict`:**

- **`fail`:** check that the target does not exist (a cheap early `CONFLICT`), upload, then plain SFTP `rename`. SFTP v3 RENAME fails when the target exists, which OpenSSH enforces with `link`+`unlink`. So a concurrent writer that wins the race makes the rename fail. The adapter then checks the target again: if it exists, the answer is `CONFLICT`; otherwise it is `TRANSPORT`.
- **`overwrite`:** upload, then `posixRename`, an atomic replace through `posix-rename@openssh.com` (OpenSSH 4.8+). The previous file stays complete until the new one replaces it. There is no moment with a partial file or no file, and nothing is deleted. This matters because BR-BPP-PURCHASE-INVOICE-HEADER-058 says an archive attempt never deletes anything.

When a write fails, the adapter deletes only its own temporary file, best effort. That file never held a document at its target name.

**Rejected alternatives for `overwrite`:**

- **Delete the target, then plain rename.** It works on every server, but a rename that fails after the delete leaves the previously archived invoice gone. That breaks BR-058 on a retry.
- **Probe the extension list first.** ssh2-sftp-client exposes the list only through a private field.
- **Fall back to delete+rename when the extension is missing.** Nobody has met such a server, so a second path is not built (YAGNI).

A server without the extension fails `posixRename` as `TRANSPORT`/`WRITE_FAILED`. `testConnection` writes its probe through the same `overwrite` path, so that server fails the connection test at configuration time, not at archive time.

**Library:** `ssh2-sftp-client`, already a dependency. No new dependency.

### D6. Port contract: write-only

```ts
interface IToolsFileStorageWriter {
  write(fileStorageId: string, request: ToolsFileStorageWriteRequest): Promise<ToolsFileStorageWriteResult>;
  testConnection(fileStorageId: string): Promise<ToolsFileStorageConnectionTestResult>;
}
// request: { path: string; content: Readable; onConflict: 'fail' | 'overwrite' }
// result:  { path: string; providerRef?: string }
// test:    { success: boolean; errorCode?: FileStorageErrorCode }
```

- **`path`** is relative to the file storage's root. It uses POSIX separators, has non-empty segments, contains no `.`, `..`, leading `/`, `\` or control characters, and creates no folder of its own. These rules keep every write inside the file storage's root (for SFTP, `basePath`): no path can climb out through `..`. A path that breaks them is a caller bug. `ToolsFileStorageWriterService` throws a plain `Error` before any server is contacted, not one of the expected failure codes.
- **The result:** `path` echoes the normalized relative path. `providerRef` is the provider's own reference; for SFTP it is the absolute remote path.
- **Failures** are one class, `FileStorageError`, declared in `@aurora/modules/file-storage/` and re-exported by the port barrel. That mirrors how `MailboxReaderError` surfaces through the mailbox sender. Its `kind` is one of the three agreed categories. A closed `code` refines each kind, because the legal-entity screen and the BR-058 trace distinguish these causes today:

| kind | code | Raised when |
| --- | --- | --- |
| `CONFIGURATION` | `INVALID_SECRET` | the stored secret no longer passes the descriptor's `parse` |
| `CONFIGURATION` | `INVALID_CREDENTIALS` | the server refuses the login, or this server cannot decrypt the secret |
| `CONFIGURATION` | `HOST_KEY_MISMATCH` | the presented key does not match the fingerprint |
| `TRANSPORT` | `CONNECTION_FAILED` | the server cannot be reached or the handshake times out |
| `TRANSPORT` | `WRITE_FAILED` | the server was reached but the file was not stored |
| `CONFLICT` | `TARGET_EXISTS` | `onConflict: 'fail'` and the target exists |

- **An unknown `fileStorageId`** throws `tools.error.fileStorageNotFound` (404), as `TOOLS_MAILBOX_SENDER` does. The real FK of D8 makes it unreachable from the legal entity.
- **`testConnection`** writes a probe `.aurora-file-storage-probe-<timestamp>-<random>` at the root, through the `overwrite` path. It **never deletes** the probe; this changes `acme-sftp.client.ts:95`. An expected failure is the answer (`success: false`) and is never thrown.
- **Credentials never cross the port.** The secret is decrypted inside `ToolsFileStorageWriterService` and handed straight to the descriptor.
- **The business port** `IBusinessPartnerPortalPurchaseInvoiceArchiver` is unchanged. The ACME path rules stay in ACME.

### D7. Status: written only inside `tools`, by the one connection-test service

- `toolsFileStorageResolveSecret` sets `CONFIGURED` on any new, valid secret. It is the single-direction twin of `toolsMailboxResolveDirections`. An update that omits the secret keeps the stored one. Unlike mailbox (whose secrets are nullable because each direction is optional), the secret is `nullable: false`: every storage has one, so the YAML declares it mandatory and `''` is rejected by `@ApplySchema`; the admin form omits an empty secret rather than the schema being loosened. Changing the provider requires a new secret in the same request.
- `ToolsFileStorageConnectionTestService` (`@app/tools/file-storage/shared/services/`) does the work of every connection test:
  1. Reads the persisted row through the find service.
  2. Decrypts the secret. A secret this server cannot decrypt is recorded as `CONNECTION_ERROR` with `INVALID_CREDENTIALS`, and the provider is never called (as in the mailbox handler, l.58-74).
  3. Runs the descriptor's `testConnection`.
  4. Records `VERIFIED` or `CONNECTION_ERROR` through the update service, computing the delta with `Obj.diffAtomic` (HR-PERSISTENCE-001).
- Two callers share that service:
  - the generated `test-connection` handler, from the tools screen;
  - the adapter's `testConnection`, which the ACME adapter calls from the legal entity's `test-archive-connection`.
- **How the legal-entity test updates the status:** through the port, as a side effect of the port's own `testConnection`. The port gets no separate status-write operation, and ACME never writes a status.
  - **Rationale:** both paths run the same code, so they cannot diverge. The decrypted secret and the status write stay inside `tools`. The status column stays `readOnly` to every client, as the mailbox gotcha "tests write VERIFIED / CONNECTION_ERROR through the update service" already establishes.
  - **Rejected: a `reportStatus` port method called by ACME.** It would split one fact (the test result) across two calls. It would also let a consumer write a status it did not measure.
- `write` never touches the status. Decision 7 excludes it: a failed write is the archive job's problem (BR-058), and a transient transport error must not flip a verified file storage.
- The hand-written flows follow barrel-and-spread with a single composite handler per operation (HR-FLOWS-001).

### D8. Legal entity: a real FK, nullable, `onDelete: restrict`, no unique index

`archiveFileStorageId` is declared in `blueprint/business-partner-portal/legal-entity.aurora.yaml` as `many-to-one` to `ToolsFileStorage`, with `avoidConstraint: false` and `onDelete: restrict`, the same way `mailboxId` is declared (l.248-260). Unlike `mailboxId`, it has **no** unique index: one file storage may serve several legal entities.

- The generated Drizzle schema imports `toolsFileStorageTable` under HR-BRIDGES-004 E4. `tools` is a core BC, always installed with the portal.
- Deleting a file storage in use raises `23503`. A `toolsFileStorageTranslateDeleteError` (a twin of `tools-mailbox-errors.function.ts:46-57`) turns it into 409 `tools.error.fileStorageInUse`. `tools` never names its consumers.

**NULL** means the legal entity does not archive. The ACME adapter fails it as `CONFIGURATION_INCOMPLETE` with no tools call. The portal keeps `ARCHIVE_FAILED` plus the `INCOMPLETE_LEGAL_ENTITY_CONFIGURATION` notice (BR-BPP-PURCHASE-INVOICE-HEADER-058 case 5).

- **Rejected: the portal skips archiving on NULL.** The business port is swappable per installation, so the portal must not assume every archiver uses file storages. A silent skip would also be an invisible failure.

### D9. The ACME adapter reads the legal entity and writes through the port

The business port hands the adapter only `legalEntityId` (payload and `testConnection`). It must stay unchanged (D6), so the adapter has to read `archiveFileStorageId` itself.

**Decision:** `AcmePurchaseInvoiceArchiverAdapter` injects the portal's `BusinessPartnerPortalFindLegalEntityByIdService` directly, plus `TOOLS_FILE_STORAGE_WRITER`. No new port is created.

- **HR-BRIDGES-004 E3** (`blueprint/harness-rules/bridges.md`): the adapter lives in `@bridges/acme/purchase-invoice-archiving/adapters/`, on the installation-only side, and injects the base portal's internal service. The dependency points from the optional side (`acme`, which the product never ships) to the base portal, never the reverse. There is no `@app` → `@app` import.
- **DI:** the ACME bindings are providers of `BusinessPartnerPortalModule` (Context), so DI resolves the find service with no new export.

**A NULL `archiveFileStorageId`** makes both operations answer `CONFIGURATION_INCOMPLETE` without calling the tools port. `archive` throws it as a port error. `testConnection` returns `{ success: false, errorCode: 'CONFIGURATION_INCOMPLETE' }`, so no server is contacted and no file storage status changes.

**Error mapping, kept in ACME:**

| Tools code | Business code |
| --- | --- |
| NULL file storage | `CONFIGURATION_INCOMPLETE` |
| `INVALID_SECRET` | `CONFIGURATION_INCOMPLETE` |
| `INVALID_CREDENTIALS` | `INVALID_CREDENTIALS` |
| `HOST_KEY_MISMATCH` | `HOST_KEY_MISMATCH` |
| `CONNECTION_FAILED` | `CONNECTION_FAILED` |
| `WRITE_FAILED` | `UPLOAD_FAILED` |
| `TARGET_EXISTS` | none; it is a bug and is rethrown, because ACME writes with `onConflict: 'overwrite'` |

**Writing an invoice:**

- **`onConflict: 'overwrite'`** keeps today's "a retry after a confirmed upload is harmless" (`acme-sftp.client.ts:46-48`). The acknowledgement's `remotePath` is `providerRef ?? path`.
- **The content** is `Readable.from(payload.file.content)`.

**Rejected: a consumer-territory read port** `@bridges/acme/legal-entity/ports/…` with its E3 adapter beside it. It would be a new port for one field read by one adapter, and E3 already covers the direct injection.

**Rejected: carry the file storage id in the business payload and `testConnection`.** It breaks D6 and goes against D8's rationale.

### D10. Packaging and docs

**Packaging.** The owner's intent is that the port ships with the `tools` package and the mirror is regenerated before push. The mechanism is the manifest, because the helpers named in the decision no longer exist (Context):

- add `file-storage` to `backend.aggregates.tools`, a `tools-file-storage-writer` entry with its token under `backend.bridges.providers`, and `src/@bridges/providers/tools-file-storage-writer.bridge.ts` under `backend.paths`, all in `blueprint/packages/tools.yaml`;
- regenerate the mirror with `node scripts/packager/publish.mjs`. HR-ARTIFACTS-001: the mirror is a tracked artifact and `cli-template-drift-check.yml` fails on drift.

`@aurora/modules/file-storage` and `@config/file-storage` ship in the application scaffold, like their mailbox twins. The ACME changes never reach the mirror (`scripts/packager/acme-exclusion.test.mjs`).

**Docs:**

- a `file-storage` row in the "Platform tools" table of the root `CLAUDE.md`;
- a section in `backend/.claude/skills/catalyst-tools/SKILL.md`. What belongs there: an external, write-only archive. What does not: reading or showing files, which is storage-account. The same edit fixes the E4 citations at l.628 and l.657 from HR-BRIDGES-003 to HR-BRIDGES-004;
- `REGISTRY.md` regenerated with `catalyst-update-skill-registry`.

### D11. Test strategy (TDD; runner `pnpm --filter aurora-back test`)

Each piece below gets a failing spec first, co-located with its file:

- **SFTP descriptor `parse`:** every field rule, a template that does not parse, and an unknown `credential.type`.
- **SFTP adapter**, mocking `ssh2-sftp-client`, moving the host-key and error-classification cases from `acme-sftp.client.spec.ts`:
  - upload to the temporary name, then rename;
  - `rename` for `fail` and `posixRename` for `overwrite`;
  - `CONFLICT` both early and after a lost race;
  - temporary file removed on failure, probe never deleted;
  - host key rejected before authentication.
- **`toolsFileStorageResolveSecret`.**
- **The connection-test service:** each status transition, the undecryptable path, and that `write` never writes a status.
- **The writer service:** path validation, and the secret never appears in an error.
- **The delete translation.**
- **The ACME adapter:** the mapping table and the NULL file storage.
- **An `@config/file-storage` spec:** one binding, one descriptor per provider.

**Acceptance:** `backend/test/acceptance/tools/file-storage-catalog.e2e-spec.ts`, on the model of `mailbox-catalog.e2e-spec.ts`. It covers a masked secret, the `readOnly` status, `CONFIGURED` on save, and the 409 while a file storage is referenced. Generated files are not TDD'd.

**Packaging:** `pnpm test:packager` covers the manifest and mirror changes.

## Risks / Trade-offs

- **[A server without `posix-rename@openssh.com` cannot overwrite]** → The connection test fails on it (D5), so it surfaces at configuration time. Entry point if an incident appears: a fallback for that server, built then.
- **[Probe files accumulate, one per connection test]** → Accepted by the owner. The probe has a fixed, recognizable prefix that an administrator can clean up.
- **[A failed temporary-file cleanup leaves `.…aurora-tmp` residue]** → It is never at a target name, and the dot prefix hides it from most listings.
- **[A role that edits legal entities lacks `tools.fileStorage.get`, so the generated file storage selector cannot load]** → Permissions are assigned to roles by hand. Name the permission in the PR description beside the manual migration steps.
- **[Rotating the Aurora RSA pair makes stored secrets undecryptable]** → It shows as `INVALID_CREDENTIALS` in the test and the archive, as with mailbox. Saving a new secret fixes it.
- **[D9 reads the portal without a port]** → This is allowed by HR-BRIDGES-004 E3, because the direction is optional-to-base. If the portal renames or reshapes its find service, only the ACME adapter breaks.

## Migration Plan

1. Deploy the change. Generate the schema migrations with `pnpm db:generate`: the `tools_file_storage` table and the nullable FK column. Migrate on boot.
2. On the ACME installation, an administrator:
   1. creates the SFTP file storage in tools;
   2. runs its connection test;
   3. links the file storage to each legal entity;
   4. runs the legal entity's archive connection test, which also re-enqueues the `SENT` invoices (BR-058 case 8);
   5. deletes the custom-field group `acmeSftpArchive`.
3. **Rollback:** redeploy the previous version. Its `AcmeSftpCustomFieldSeeder` recreates the `acmeSftpArchive` group at boot when the whole group is missing (`acme-sftp-custom-field.seeder.ts:11-16`), so the old adapter works again once the settings are retyped. The new table and column stay unused.
