## Context

`storage-account/file-manager` has two transports today: GraphQL resolvers (five ops) and one
hand-written REST controller (`StorageAccountGetPrivateFileController`, the signature-gated private
GET). The five business ops — `copy`, `getBase64File`, `getBase64Files`, `uploadFile`,
`uploadFiles` — are GraphQL-only. Each resolver is a thin transport: it parses input, optionally
maps it to a domain type, and calls one `StorageAccountFileManagerService` method under an
`@Auth('storageAccount.fileManager.<verb>')` guard. The service, its domain types, and the two
provider implementations (local + Azure) are transport-agnostic and already complete.

The one non-trivial piece is upload. GraphQL receives the file through the `graphql-upload` `Upload`
scalar and a mapper (`storageAccountMapResolverFileWithStream`) converts it into the domain
`StorageAccountFileManagerFileUploadedInput` (`{ id, file: { stream, filename, mimetype },
relativePathSegments, containerName }`). REST has no equivalent scalar; it needs a multipart body
and a multer→domain mapper. Confirmed by exploration: there is **no existing multipart REST
controller anywhere in the backend**, so this change introduces that pattern for the first time.

## Goals / Non-Goals

**Goals:**
- Full REST transport parity for the five ops, mirroring the resolvers 1:1 (same service call, same
  `@Auth` permission), so a REST-only consumer can use the file manager.
- Reuse canonical `@api/graphql` types on the JSON ops (no parallel ACL shapes).
- A clean, reusable multer→domain ACL mapper analogous to the GraphQL one, so upload logic is not
  duplicated inline in controllers.
- Zero change to the service/domain/provider layer, and zero change to `storage-account.module.ts`.

**Non-Goals:**
- No new permissions, no new env vars, no new provider behavior.
- No frontend consumer — the frontend stays on GraphQL. This is module completeness, not a migration.
- Not exposing `deleteFile` / `getStreamFile` (out of the requested five; the private-file GET
  already covers streamed reads).
- No composite/dispatch handler — each op is a distinct 1:1 transport pairing; HR-FLOWS-001 is
  satisfied by barrel-and-spread, not a second dispatch layer.

## Decisions

**D1 — Controllers are thin transports calling the shared service directly (no handler layer).**
The resolvers already call `StorageAccountFileManagerService` directly with no application handler
in between; the REST controllers mirror that exactly. Rationale: introducing a handler/dispatch
layer would be over-engineering for a 1:1 transport with no variant logic, and would diverge from
the resolver shape. Alternative considered (a shared composite handler both transports call) —
rejected: there is no dispatch/variant decision to centralize; the "logic" is a single service call.

**D2 — JSON ops reuse the canonical `StorageAccountFileManagerFileInput` from `@api/graphql`.**
`copy`, `base64`, `base64/bulk` take the same input the resolvers take, as `@Body()`. Rationale:
HR-ACL-001 — reuse the canonical type, no fake ACL via a duplicated local interface. The return
types (`StorageAccountFileManagerFile`, `StorageAccountFileManagerBase64`) are plain interfaces that
serialize to JSON unchanged.

**D3 — Multipart contract: binary part(s) + a `payload` JSON text field.** Single upload:
`file` binary + `payload` = `{ id, relativePathSegments, containerName? }`. Bulk: `files` binary
parts + `payload` = a JSON array correlated by index. Rationale: `relativePathSegments` is an array
and the metadata is nested; discrete form fields make arrays and the bulk correlation ambiguous and
fragile, whereas a single JSON field mirrors the GraphQL per-file bundle 1:1 and gives one parse +
validation point. Alternative (discrete form-data fields) — rejected for the array/bulk ambiguity.

**D4 — memory storage + a `storageAccountMapMulterFileWithStream` ACL mapper in `shared/`.**
`FileInterceptor`/`FilesInterceptor` with multer memory storage yields `buffer`; the mapper wraps it
as `Readable.from(buffer)` and assembles the domain `StorageAccountFileManagerFileUploadedInput`,
the multer-sourced twin of `storageAccountMapResolverFileWithStream`. Rationale: the service
immediately streams to the provider (stateless, no temp files needed); memory storage is the
simplest correct choice at this scale (≤50 MB × ≤10). The mapper lives in
`@api/storage-account/file-manager/shared/` next to its GraphQL sibling so both transports share the
ACL boundary and the upload-assembly logic is tested once, not inlined per controller.

**D5 — Interceptor limits reuse `APP_MAX_FILE_SIZE_UPLOADED` / `APP_MAX_FILES_UPLOADED`.** These
env vars already bound the GraphQL upload transport (`graphqlUploadExpress` in `main.ts`). Rationale:
one source of truth for upload limits across transports; no new config. The interceptor reads them
into its `limits: { fileSize, files }` options.

**D6 — Payload parsing/validation lives in a small REST DTO + explicit guard, not class-validator
magic.** The `payload` arrives as a string (multipart text part); the controller `JSON.parse`s it
into a REST-only DTO that mirrors `StorageAccountFileManagerFileUploadedInput` minus the GraphQL
`file: Upload` field. Bulk validates `files.length === payload.length` and throws `BadRequestException`
on mismatch, before any service call. Rationale: multipart text fields are not auto-deserialized by
Nest's `ValidationPipe`; explicit parse keeps the failure mode obvious and fail-closed.

**D7 — Registration by barrel-and-spread; `storage-account.module.ts` untouched.** Each controller
is `export *`-ed from `controllers/index.ts` and pushed into `StorageAccountFileManagerApiControllers`;
the module already spreads that array (HR-BARRELS-001/002, HR-FLOWS-001). Rationale: mirrors exactly
how `StorageAccountGetPrivateFileController` is wired today — no module edit, no risk of a barrel
cycle.

## Risks / Trade-offs

- **First multipart surface → no pattern to copy.** → Mitigation: the mapper mirrors the proven
  GraphQL `storageAccountMapResolverFileWithStream`; the interceptor reuses the same limits already
  in production for GraphQL uploads; e2e tests exercise real multipart via supertest `.attach()`.
- **`@Auth`-decorated controllers are hard to unit-test in ts-jest (ESM in the auth chain).** →
  Mitigation (known project constraint): unit-test the controller by invoking its method directly
  with a mocked service (the guard is a decorator, not invoked in a direct method call); cover the
  guard/route wiring in the e2e acceptance test with a seeded authenticated account. This mirrors how
  the existing resolvers/handlers are tested.
- **`payload` JSON parse is a client-error surface.** → Mitigation: malformed JSON or a
  length mismatch is a deterministic `400`, never a `500`; the DTO shape is validated before the
  service is touched.
- **Memory storage holds the whole file in RAM.** → Accepted at this scale (bounded by the existing
  50 MB / 10-file limits, same ceiling the GraphQL transport already imposes). Disk/streaming
  storage would add temp-file lifecycle for no benefit here.

## Migration Plan

Purely additive; no migration, no rollback data concerns. Deploy the new controllers; existing
GraphQL and the private-file GET are untouched. Rollback = remove the five controllers from the
barrel array (the service is unchanged either way). No DB, no schema, no seed changes.

## Open Questions

None — the transport shape, auth, placement, multipart contract, and limits are all decided.
