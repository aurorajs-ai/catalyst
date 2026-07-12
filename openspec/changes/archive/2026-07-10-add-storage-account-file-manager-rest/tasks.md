> TDD IS ACTIVE (Medium tier). For every implementation task with a [RED]/[GREEN] pair, follow `superpowers:test-driven-development` (red → green → refactor): write the FAILING test first, see it fail, THEN implement. Runner: `pnpm --filter aurora-back test` (scope to the file/dir under test, e.g. `--testPathPattern storage-account-.*file-manager.*controller`). Nothing here is `@aurora-catalyst-generated` — every file is hand-written and fully under TDD.

## 1. Multipart ACL mapper (TDD) — shared upload assembly

- [x] 1.1 [RED] Write `@api/storage-account/file-manager/shared/storage-account-map-multer-file-with-stream.function.spec.ts`: given an `Express.Multer.File` (`{ buffer, originalname, mimetype }`) plus `{ id, relativePathSegments, containerName? }`, it returns the domain `StorageAccountFileManagerFileUploadedInput` with `file.stream` a `Readable` yielding the buffer bytes, `file.filename === originalname`, `file.mimetype` passed through, and `containerName` omitted (not `null`) when absent. See it fail.
- [x] 1.2 [GREEN] Implement `storageAccountMapMulterFileWithStream` (mirror of `storageAccountMapResolverFileWithStream`); wire the `shared/` barrel so both transports and controllers import it via the barrel, not a deep path (HR-BARRELS-001).

## 2. REST upload DTO (payload contract)

- [x] 2.1 Add a REST-only DTO under `@api/storage-account/file-manager/controllers/` (or `shared/` if reused) mirroring `StorageAccountFileManagerFileUploadedInput` MINUS the GraphQL-only `file: Upload` field: `{ id: string; relativePathSegments: string[]; containerName?: string }`. Document that it is the parsed shape of the multipart `payload` text field (single = object, bulk = array). No class-validator decorators required (multipart text is `JSON.parse`d explicitly, not run through `ValidationPipe`) — but keep the type canonical-aligned so it stays a drop-in for the domain input.

## 3. Copy controller (TDD)

- [x] 3.1 [RED] Write `storage-account-copy-file-manager.controller.spec.ts`: calling the controller method with `{ src, dest }` invokes `StorageAccountFileManagerService.copy(src, dest)` (mocked) and returns its result. See it fail.
- [x] 3.2 [GREEN] Implement `storage-account-copy-file-manager.controller.ts`: `@Controller('storage-account/file-manager')`, `@Post('copy')`, `@Auth('storageAccount.fileManager.copy')`, `@Body()` reusing the canonical `StorageAccountFileManagerFileInput` for `src`/`dest`, delegating to `copy`. Mirror the resolver 1:1.

## 4. Get-base64-file controller (TDD)

- [x] 4.1 [RED] Write `storage-account-get-base64-file-file-manager.controller.spec.ts`: the method delegates the `@Body()` `StorageAccountFileManagerFileInput` to `getBase64File` (mocked) and returns the `StorageAccountFileManagerBase64`. See it fail.
- [x] 4.2 [GREEN] Implement `storage-account-get-base64-file-file-manager.controller.ts`: `@Post('base64')`, `@Auth('storageAccount.fileManager.get')`.

## 5. Get-base64-files controller (TDD)

- [x] 5.1 [RED] Write `storage-account-get-base64-files-file-manager.controller.spec.ts`: the method delegates the `@Body()` `StorageAccountFileManagerFileInput[]` to `getBase64Files` (mocked) and returns the array. See it fail.
- [x] 5.2 [GREEN] Implement `storage-account-get-base64-files-file-manager.controller.ts`: `@Post('base64/bulk')`, `@Auth('storageAccount.fileManager.get')`.

## 6. Upload-file controller (TDD, multipart)

- [x] 6.1 [RED] Write `storage-account-upload-file-file-manager.controller.spec.ts`: given a mocked multer file + a `payload` STRING, the method `JSON.parse`s the payload, maps via `storageAccountMapMulterFileWithStream`, calls `uploadFile` (mocked) with the assembled domain input, and returns the `StorageAccountFileManagerFile`. Assert a malformed `payload` string throws `BadRequestException` and the service is NOT called. See it fail.
- [x] 6.2 [GREEN] Implement `storage-account-upload-file-file-manager.controller.ts`: `@Post('upload')`, `@Auth('storageAccount.fileManager.upload')`, `@UseInterceptors(FileInterceptor('file', { limits }))` with `limits` from `APP_MAX_FILE_SIZE_UPLOADED`; `@UploadedFile()` + `@Body('payload')` string; parse → map → `uploadFile`. Fail-closed on parse error.

## 7. Upload-files controller (TDD, multipart bulk)

- [x] 7.1 [RED] Write `storage-account-upload-files-file-manager.controller.spec.ts`: given N mocked multer files + a `payload` STRING (JSON array length N), the method parses, validates `files.length === payload.length`, maps each via `storageAccountMapMulterFileWithStream` (index-correlated), calls `uploadFiles` (mocked) and returns the array. Assert a length MISMATCH throws `BadRequestException` and the service is NOT called; assert malformed `payload` also 400s. See it fail.
- [x] 7.2 [GREEN] Implement `storage-account-upload-files-file-manager.controller.ts`: `@Post('upload/bulk')`, `@Auth('storageAccount.fileManager.upload')`, `@UseInterceptors(FilesInterceptor('files', maxCount, { limits }))` with `maxCount`/`limits` from `APP_MAX_FILES_UPLOADED` + `APP_MAX_FILE_SIZE_UPLOADED`; `@UploadedFiles()` + `@Body('payload')` string; parse → validate length → map each → `uploadFiles`.

## 8. Barrel registration

- [x] 8.1 In `@api/storage-account/file-manager/controllers/index.ts`, `export *` all five new controllers and push them into the `StorageAccountFileManagerApiControllers` array (alongside `StorageAccountGetPrivateFileController`). Confirm `storage-account.module.ts` needs NO edit (it already spreads the array).
- [x] 8.2 Verify the app boots and the routes are registered: `pnpm --filter aurora-back build` (nest build clean); no barrel cycle (deep import to the leaf mapper from `shared/`, per the barrel-cycle gotcha).

## 9. E2E acceptance (REST + multipart)

- [x] 9.1 Add `backend/test/acceptance/storage-account/storage-account-file-manager-rest.e2e-spec.ts`, mirroring the existing `storage-account-file-manager-graphql.e2e-spec.ts` module-minimal + real-`AuthenticationModule` + seeded-permission pattern. Cover: copy (JSON), base64 (JSON), base64/bulk (JSON), upload (multipart `.attach('file', buffer, name).field('payload', json)`), upload/bulk (multipart, index-correlated), the 400 on files/payload length mismatch, and a 401/403 when the seeded account lacks the permission. Reuse `storage-account.seed.ts` permissions (do not hardcode).

## 10. Quality gates (fresh context — NOT the implementer)

- [x] 10.1 Run `/security-review` over the change diff in FRESH context — new authenticated public endpoints + the first multipart/file-upload REST surface (interceptor limits, payload parsing, path segments reaching the filesystem via the provider). Fix confirmed findings before the next gate. RESULT: no newly-introduced vulnerabilities (path traversal contained at shared service boundary; auth parity with resolvers; JSON.parse fail-closed). One non-security robustness note (missing multipart part → 500) deferred to code-review.
- [x] 10.2 Run `/code-review` (Medium tier, one pass) in FRESH context. It MUST judge TEST QUALITY (would each new test fail if its logic broke? any tautological/mock-asserting tests?), not just presence. Fix confirmed findings. RESULT: clean; tests confirmed non-tautological (mapper reads stream bytes back, upload specs assert service NOT called on fail-closed paths, e2e exercises real multipart + 400/401/403). One minor finding fixed via TDD: missing `file` multipart part now → 400 (was 500), guard added to the single-upload controller.

## 11. Verify + close

- [x] 11.1 Full backend test + build green (114 unit + 17 e2e passing, `pnpm --filter aurora-back build` clean). `/opsx:archive` done: delta synced into `openspec/specs/storage-account-file-management/spec.md` (MODIFIED the GraphQL-upload requirement to drop the old no-REST prohibition + ADDED the REST transport-parity requirement), change moved to `archive/2026-07-10-...`. PR to `main` opened as the closing step.
