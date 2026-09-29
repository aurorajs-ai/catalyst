## 1. Setup

- [x] 1.1 Add `@azure-rest/ai-document-intelligence` `^1.1.0` to `backend/package.json` dependencies and run `pnpm install` from the worktree root; verify `pnpm-lock.yaml` records it and `node -e "import('@azure-rest/ai-document-intelligence').then(m => console.log(typeof m.default))"` from `backend/` prints `function`
- [x] 1.2 Add `AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT` and `AZURE_DOCUMENT_INTELLIGENCE_KEY` to the local `backend/.env` (owner supplies the values; never commit them, never paste them in logs, task notes or PR text); verify with `grep -c '^AZURE_DOCUMENT_INTELLIGENCE_' backend/.env` → `2`

## 2. Port in the BC core

- [x] 2.1 Create `backend/src/@app/business-partner-portal/shared/invoice-ocr/` with the neutral input/result interfaces (`business-partner-portal-invoice-ocr.types.ts`, flat interfaces per design D2, `rawResponse` as `Record<string, unknown>`, no SDK import) and the abstract port `business-partner-portal-invoice-ocr.service.ts` (one `analyze` method); add its `index.ts` and re-export it from `shared/index.ts`. Types and an abstract class only — no logic, so no test first; verify `npx tsc --noEmit -p tsconfig.json` from `backend/` reports no error in these files

## 3. SDK isolation guard

- [x] 3.1 Write `backend/src/@app/business-partner-portal/business-partner-portal-azure-sdk-isolation.spec.ts`: `vi.mock('@azure-rest/ai-document-intelligence')` that throws, dynamic `import()` of `@app/business-partner-portal/index.js` and `@app/business-partner-portal/shared/index.js` must resolve (design D9; `@config/business-partner-portal` deliberately excluded because it wires Azure)
- [x] 3.2 Prove the guard can fail: temporarily add `export * from '../azure/index.js';` to `shared/index.ts` once the adapter exists (task 7.2), run `npx vitest run src/@app/business-partner-portal/business-partner-portal-azure-sdk-isolation.spec.ts` from `backend/` and see it RED, revert, see it GREEN; record both outcomes in the task notes

## 4. Credential resolution (fail-closed)

- [x] 4.1 RED: write `azure/shared/functions/business-partner-portal-resolve-azure-document-intelligence-credentials.function.spec.ts` — both variables set → returns `{ endpoint, key }`; key missing, key blank (whitespace), endpoint missing, endpoint blank → throws naming the missing variable; the thrown message never contains the other variable's value; run it scoped and see it fail
- [x] 4.2 GREEN: implement the function (same shape as `storage-account-resolve-azure-credentials.function.ts`), export it through `azure/shared/functions/index.ts` and `azure/shared/index.ts`; verify the spec passes

## 5. Classification rule

- [x] 5.1 RED: write `business-partner-portal-azure-classify-invoice.function.spec.ts` with inline, reduced Azure `documents[0]` objects (real shape from the spike, fictitious values): three fields present → `isInvoice: true`, confidence = the minimum (pick values where the minimum is NOT the first field, so a "first confidence" bug fails); `documents` with `docType: 'invoice'`, `confidence: 1` and no fields → `false`/`0`; `InvoiceDate` missing → `false`/`0`; field present without content → treated as absent; minimum 0.35 → still `true`/`0.35` (no threshold); empty `documents` → `false`/`0`. See it fail
- [x] 5.2 GREEN: implement `businessPartnerPortalAzureClassifyInvoice` as one pure function with `INVOICE_KEY_FIELDS = ['InvoiceId', 'InvoiceTotal', 'InvoiceDate'] as const` at the top of its file; verify the spec passes

## 6. Result mapping

- [x] 6.1 RED: write `business-partner-portal-azure-map-invoice-result.function.spec.ts` with inline reduced `analyzeResult` objects (value kinds as measured in design D6 — rates always text, `TaxDetails` without `NetAmount` — fictitious values): header mapping of every field in D6 incl. `currencyCode` fallback to `InvoiceTotal.valueCurrency.currencyCode`; absent `VendorTaxId` → `null` while the rest stays; two lines with description, quantity, unit price, amount and tax rate; a two-rate `TaxDetails` breakdown; the measured rate strings `"21%"` → `21`, `"21%:"` → `21`, `"0%[1]"` → `0`, and a rate with no leading number → `null`; a `TaxDetails` entry without `Rate` → rate `null` and taxable amount `null`; extra fields: one with content at 0.96 returned, one with no content and confidence 0 omitted, one fabricated with content at 0.31 returned, request order preserved; a table with bounding regions on pages 1 and 2 → `pageNumbers: [1, 2]`, `columnCount`, rows of `columnCount` strings in column order with `''` for uncovered positions and `isHeader` set only on the `columnHeader` row. See it fail
- [x] 6.2 GREEN: implement the mapping as pure functions in `azure/shared/functions/` (field by field, no `as unknown as` — HR-ACL-001), exported through the submodule barrels; verify the spec passes

## 7. Azure adapter service

- [x] 7.1 RED: write `azure/infrastructure/business-partner-portal-azure-invoice-ocr.service.spec.ts` mocking the SDK at its boundary (default client factory, `path().post()`, `isUnexpected`, `getLongRunningPoller().pollUntilDone()`), with both env variables set to fictitious values: empty extra-field list → the request carries NO `features`/`queryFields`; two names → `features: ['queryFields']` and `queryFields` with those names; 21 names → rejects with the "at most 20 … received 21" error AND `post` is never called; exactly 20 → `post` called once; model id is `prebuilt-invoice` and the body carries the base64 of the input bytes; the returned `rawResponse` deep-equals the poller's final body; classification and mapping come from that body (assert concrete values from the inline response, not the mock's return); `isUnexpected` → rejects with the service error code/message and without the key. Missing key → constructor throws. See it fail
- [x] 7.2 GREEN: implement `BusinessPartnerPortalAzureInvoiceOcrService extends BusinessPartnerPortalInvoiceOcrService` (`@Injectable()`, credentials resolved and client built once in the constructor, API/model per design D8), export it through `azure/infrastructure/index.ts` and `azure/index.ts`; verify the spec passes, then run task 3.2

## 8. Composition point and module wiring

- [x] 8.1 RED: write `backend/src/@config/business-partner-portal/business-partner-portal.providers.spec.ts`: the port token binds by `useClass` to `BusinessPartnerPortalAzureInvoiceOcrService`; constructing the bound class with both variables set (fictitious) does not throw; with the key deleted it throws naming `AZURE_DOCUMENT_INTELLIGENCE_KEY`. See it fail
- [x] 8.2 GREEN: create `business-partner-portal.providers.ts` exporting `businessPartnerPortalProviderBindings: Provider[]` with a fixed `useClass` (no env read, no ternary) and its `index.ts`; re-export from `backend/src/@config/index.ts`; verify the spec passes
- [x] 8.3 Spread `...businessPartnerPortalProviderBindings` (imported from `@config/business-partner-portal/index.js`) into `providers:` of `backend/src/@api/business-partner-portal/business-partner-portal.module.ts`, inside `#region customizations` (HR-MODULES-001, HR-CODEGEN-001); verify `grep -n "businessPartnerPortalProviderBindings" backend/src/@api/business-partner-portal/business-partner-portal.module.ts` shows the import and the spread, and no concrete OCR class is named there

## 9. Whole-chain verification

- [x] 9.1 From `backend/`: `pnpm --filter aurora-back test` green (unit suite, whole), `pnpm --filter aurora-back test:e2e` green (boots the app with the adapter wired and the local variables), `pnpm --filter aurora-back build` green, and `node -e "await import('./dist/src/app.module.js')"` loads the compiled graph (the deploy workflow's own check); report the pass counts
- [x] 9.2 Lint and format on the diff: `pnpm back:lint` with no new finding, `pnpm hr:lint-barrels <changed .ts files>` exit 0 or 2 (no blocking violation), Prettier check clean on the changed files; verify `grep -rn "as unknown as" backend/src/@app/business-partner-portal/azure backend/src/@app/business-partner-portal/shared/invoice-ocr` returns nothing and `grep -rn "@azure-rest" backend/src --include=*.ts` lists only files under `@app/business-partner-portal/azure/` and the isolation spec

## 10. Spec conformity (fresh context, read-only verifier)

- [x] 10.1 A READ-ONLY verifier in FRESH context (not the implementer; Read/Grep/Glob plus Bash for scoped tests, no edits) walks every requirement and scenario of `specs/business-partner-portal-invoice-ocr/spec.md` and `specs/business-partner-portal-ocr-provider-selection/spec.md`, classifies each as implemented / partial / missing with evidence (file:line and the covering test); ticked boxes here are not evidence. Any partial or missing item goes back to implementation before task 11

## 11. Security review (fresh context)

- [x] 11.1 Run `/security-review` over the change's diff in FRESH context, not by the implementer (surface: secrets in env/SOPS, credential handling in error messages and logs, invoice data sent to a third party, new dependency); fix confirmed findings and record the verdict in the T-145 notes (AC#5)

## 12. Final verification (fresh context)

- [x] 12.1 Run `judgment-day` (two blind judges → orchestrator verifies every severe finding against the code → fix → one scoped re-judge). Judges also judge TEST QUALITY: for each new test, would it fail if the logic it covers broke? A tautological test or one asserting the mock is a finding to fix

## 13. Environments and acceptance

- [ ] 13.1 Owner action before merge: add both variables to every environment's SOPS-encrypted backend `.env` (re-encrypt and update each environment's `BACK_DOT_ENV_ENC`), because `deploy-unified.yml` runs `test:e2e` right after decrypting it and the wired adapter fails closed; confirm per environment in the T-145 notes (names only, never values)
- [ ] 13.2 Tick T-145 acceptance criteria #1–#6 with evidence (file:line and covering test for each; AC#6 as reworded by the orchestrator — inline responses with the real Azure shape, fictitious data) before opening the PR to `main`
