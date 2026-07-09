## Why

The `storage-account/file-manager` exposes seven service operations, but only five of them —
`copy`, `getBase64File`, `getBase64Files`, `uploadFile`, `uploadFiles`— are reachable **only over
GraphQL** (via resolvers in `@api/storage-account/file-manager/resolvers/`). There is no REST
transport for them, so any REST-only consumer (a server-to-server integration, a curl-based ops
task, a non-Apollo client) cannot use the file manager at all. This is a transport-parity gap in a
reusable platform capability. Framework mode: closing it is deliberate module completeness, not
speculative generality — the REST surface mirrors the GraphQL one 1:1, calling the same service.

## What Changes

- Add five hand-written REST controllers under `@api/storage-account/file-manager/controllers/`,
  one per operation, each a thin transport that parses HTTP input and calls the SAME
  `StorageAccountFileManagerService` method the matching resolver already calls. Same `@Auth`
  permission strings, already seeded — no new permissions.
  - `POST storage-account/file-manager/copy` → `@Auth('storageAccount.fileManager.copy')`, JSON body `{ src, dest }` reusing the canonical `StorageAccountFileManagerFileInput` from `@api/graphql`.
  - `POST storage-account/file-manager/base64` → `@Auth('storageAccount.fileManager.get')`, JSON body `StorageAccountFileManagerFileInput`.
  - `POST storage-account/file-manager/base64/bulk` → `@Auth('storageAccount.fileManager.get')`, JSON body `StorageAccountFileManagerFileInput[]`.
  - `POST storage-account/file-manager/upload` → `@Auth('storageAccount.fileManager.upload')`, **multipart**.
  - `POST storage-account/file-manager/upload/bulk` → `@Auth('storageAccount.fileManager.upload')`, **multipart**.
- Introduce the **first multipart REST surface** in the backend (today the only file-upload
  transport is GraphQL's `graphql-upload`, mounted solely on `/graphql`). Uploads use
  `FileInterceptor`/`FilesInterceptor` (`@nestjs/platform-express`, memory storage), bounded by the
  existing env limits `APP_MAX_FILE_SIZE_UPLOADED` (50 MB) and `APP_MAX_FILES_UPLOADED` (10).
- Multipart request contract: binary part(s) `file`/`files` + a text field `payload` carrying JSON.
  Single: `payload` is `{ id, relativePathSegments, containerName? }`. Bulk: `payload` is an array
  correlated by index with `files[]`; `files.length !== payload.length` is a `400 BadRequest`.
- Add a REST ACL mapper (`storageAccountMapMulterFileWithStream`) under
  `@api/storage-account/file-manager/shared/`, the multer-sourced analog of the existing GraphQL
  `storageAccountMapResolverFileWithStream`: it turns an `Express.Multer.File` (buffer) into the
  domain `StorageAccountFileManagerFileUploadedInput` (`{ id, file: { stream: Readable.from(buffer),
  filename, mimetype }, relativePathSegments, containerName }`) the service already consumes.
- Register the new controllers in the `StorageAccountFileManagerApiControllers` barrel array
  (`controllers/index.ts`); `storage-account.module.ts` is **untouched** — it already spreads that
  array (the private-file GET controller lives there already).

No breaking changes: this is purely additive. Existing GraphQL resolvers and the private-file GET
controller are unchanged; no service, domain, or provider code is modified.

## Capabilities

### New Capabilities
<!-- None. This change adds a transport to an existing capability, not a new behavior. -->

### Modified Capabilities
- `storage-account-file-management`: adds a REST transport-parity requirement — the five ops
  `copy`, `getBase64File`, `getBase64Files`, `uploadFile`, `uploadFiles` SHALL also be reachable
  over authenticated REST controllers with the same permissions as their GraphQL resolvers,
  including a multipart contract for the two uploads. The service contract itself is unchanged.

## Impact

- **Backend `@api/storage-account/file-manager`**: five new `*.controller.ts` + co-located
  `.spec.ts` in `controllers/`; a new `shared/storage-account-map-multer-file-with-stream.function.ts`
  (+ spec); one REST upload DTO mirroring `StorageAccountFileManagerFileUploadedInput` minus the
  GraphQL-only `file: Upload` field; `controllers/index.ts` barrel updated to export and spread the
  five controllers.
- **Backend `@app/storage-account`**: none — the service, domain types, and providers are reused
  as-is.
- **Config/secrets**: none new — the interceptor reuses `APP_MAX_FILE_SIZE_UPLOADED` and
  `APP_MAX_FILES_UPLOADED`, already present.
- **Tests**: unit `.spec.ts` per controller (co-located) + REST e2e in
  `backend/test/acceptance/storage-account/` (multipart via supertest `.attach()` + `.field()`),
  mirroring the existing `storage-account-file-manager-graphql.e2e-spec.ts` module-minimal +
  real-`AuthenticationModule` pattern.
- **Consumers**: none today — the frontend uses GraphQL. This is framework-mode module completeness;
  the REST surface stands ready for future REST-only consumers.
