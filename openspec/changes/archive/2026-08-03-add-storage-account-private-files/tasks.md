> TDD IS ACTIVE (Complex tier). For every implementation task below, follow `superpowers:test-driven-development` (red → green → refactor): write the FAILING test first, see it fail, THEN implement. Runner: `pnpm --filter aurora-back test` (scope to the file/dir under test). Frontend is verified with `pnpm --filter aurora-front build` + the review gates. `@aurora-catalyst-generated` scaffold plumbing is excluded from TDD; the `#region customizations` we add to generated handlers IS tested.

## 1. Visibility seam (types — trivial, no test)

- [x] 1.1 In `@app/storage-account/file-manager/domain/storage-account-file-manager.types.ts` add a const map `STORAGE_ACCOUNT_VISIBILITY = { PUBLIC: 'public', PRIVATE: 'private' } as const` and its extracted `StorageAccountVisibility` type; add `visibility?: StorageAccountVisibility` to `StorageAccountFileManagerUploadProps` and to `StorageAccountFileManagerFile`; export via the domain barrel.

## 2. Shared private-path resolver (TDD)

- [x] 2.1 [RED] Write `storage-account-resolve-private-path-within-root.function.spec.ts`: rejects `..`/absolute/null-byte/embedded-separator segments, contains within `STORAGE_ACCOUNT_PRIVATE_PATH`, fails closed when the env is unset, returns the absolute path for a valid input. See failing.
- [x] 2.2 [GREEN] Implement `@app/storage-account/shared/functions/storage-account-resolve-private-path-within-root.function.ts` (mirror of `storageAccountResolvePublicPathWithinRoot`); wire the two barrels (`shared/functions/index.ts`, `shared/index.ts`).
- [x] 2.3 [REFACTOR] Replace the inline `StorageAccountGetPrivateFileController.resolveWithinPrivateRoot` with a call to the shared resolver; update the controller spec so serve-side and write-side share one containment (satisfies `storage-account-signed-url` MODIFIED path-traversal requirement).

## 3. Local provider private-write branch (TDD)

- [x] 3.1 [RED] Extend `storage-account-local-file-manager.service.spec.ts`: `visibility: 'private'` writes under the private root via the shared resolver, descriptor carries `visibility: 'private'` and the unsigned `/api/storage-account/file-manager/private/...` url; `public`/absent is unchanged. See failing.
- [x] 3.2 [GREEN] Add the private branch to `StorageAccountLocalFileManagerService.uploadFile`.

## 4. Azure provider private-write branch (TDD)

- [x] 4.1 [RED] Extend `storage-account-azure-file-manager.service.spec.ts`: `visibility: 'private'` targets the container from `AZURE_STORAGE_ACCOUNT_PRIVATE_CONTAINER_NAME`, descriptor carries `visibility: 'private'`; `public`/absent uses the default container unchanged. See failing.
- [x] 4.2 [GREEN] Add the private branch to `StorageAccountAzureFileManagerService.uploadFile` and read the new env (fail-fast when missing under the Azure provider).

## 5. Cross-BC signed-url read port (TDD)

- [x] 5.1 [RED] Write `storage-account-signed-url.adapter.spec.ts`: `signReadUrl(url, expiration)` delegates to `StorageAccountSharedAccessSignatureService.generateReadSharedAccessSignature` (via `storageAccountApplySharedAccessSignatureFunction`) and propagates signing errors fail-closed (mock the SAS service). See failing.
- [x] 5.2 [GREEN] Create `@bridges/storage-account/signed-url/`: `ports/storage-account-signed-url.port.ts` (`IStorageAccountSignedUrl`), `ports/storage-account-signed-url.token.ts` (`STORAGE_ACCOUNT_SIGNED_URL`), `adapters/storage-account-signed-url.adapter.ts` (`StorageAccountSignedUrlAdapter`), `storage-account-signed-url.bridge.ts` (`useExisting`), and the module + `adapters/` sub-barrels (HR-BARRELS-002). Deviation: the bridge provider file lives at `@bridges/providers/storage-account-signed-url.bridge.ts`, matching the REAL repo convention (mirrors `storage-account-file-manager.bridge.ts`) rather than the path literally in this task text.
- [x] 5.3 [GREEN] Register zero-leak (HR-BRIDGES-001): provide `StorageAccountSignedUrlAdapter` in `StorageAccountModule` and export ONLY the adapter; register the bridge in `BridgesModule` and add `STORAGE_ACCOUNT_SIGNED_URL` to its `exports`.

## 6. Pilot — supplier-document uploads private (TDD, hand-authored)

- [x] 6.1 [RED] Extend both upload-files handler specs (admin + tenant) to assert the port is called with `{ visibility: 'private' }`. See failing.
- [x] 6.2 [GREEN] In both `business-partner-portal-upload-files-supplier-document(.-tenant).handler.ts`, pass `{ visibility: 'private' }` to `uploadFiles` inside the existing `#region customizations`.

## 7. Pilot — supplier-document read-signing (TDD, #region in generated handlers)

- [x] 7.1 [RED] Write specs for the admin and tenant find-by-id handlers asserting that `file.url` is signed via a mocked `STORAGE_ACCOUNT_SIGNED_URL` port before return, and that a signing error propagates (no unsigned url leaks). Account for `@Format` firing in `TestingModule`. See failing. Deviation (see final report): the tenant handler (`business-partner-portal-find-by-id-supplier-document-tenant.handler.ts`) is still an unimplemented `TODO` scaffold (returns `[]` unconditionally, no query logic) — its signing logic is extracted as a directly-tested pure function (`businessPartnerPortalSignSupplierDocumentFileUrl`) since it cannot be exercised end-to-end via `handler.main()` today.
- [x] 7.2 [GREEN] In `business-partner-portal-find-supplier-document-by-id.handler.ts` and its tenant variant, inject `STORAGE_ACCOUNT_SIGNED_URL` and sign `file.url` before returning, wrapped in a `#region customizations` block (edit the generated file directly, HR-CODEGEN-001; no shadow module).

## 8. Pilot — frontend consumer

- [x] 8.1 In the supplier-document DETAIL component, render a download link from the signed `file.url` (data-layer skill: the signed url arrives inside the already-fetched detail item; no new fetcher). Verify with `pnpm --filter aurora-front build`.

## 9. Config

- [x] 9.1 Document the new `AZURE_STORAGE_ACCOUNT_PRIVATE_CONTAINER_NAME` env (and add it to any `.env.example`/config template) as an Azure-provider prerequisite; note the pre-existing `STORAGE_ACCOUNT_PRIVATE_PATH` + `STORAGE_ACCOUNT_SIGNING_SECRET` requirement. Note: no `.env.example`/config-template file exists anywhere in this repo (verified); `backend/.env` is a gitignored local file correctly outside tool read/write permissions. Documented instead at the code level (fail-closed error message names the exact env var in `storage-account-resolve-azure-credentials.function.ts`) and this change's own `design.md`/`proposal.md`, which already enumerate the var and the Migration Plan step 4 ops prerequisite.
- [ ] 9.2 (Optional) Add `@rule BR-BPP-SUPPLIER-DOCUMENT` JSDoc citations on the supplier-document upload + read-signing customizations once the rule is promoted.

## 10. Quality gates (fresh context — NOT the implementer)

- [x] 10.1 Run `/security-review` over the change diff in FRESH context (file uploads, new access path, HMAC signing, new env/secret); fix confirmed findings before the final gate.
- [x] 10.2 Run `judgment-day` (Complex tier) in FRESH context — blind dual review, fix confirmed issues, re-judge. The review MUST judge TEST QUALITY (would each new test fail if its logic broke?), not just presence.

## 11. Post-archive

- [ ] 11.1 After `/opsx:archive`, run `/business-rules:promote` to crystallize `BR-BPP-SUPPLIER-DOCUMENT` (supplier-document files are always private, read via short-TTL signed URL) into `blueprint/business-partner-portal/business-rules/supplier-document.md`.
</content>
