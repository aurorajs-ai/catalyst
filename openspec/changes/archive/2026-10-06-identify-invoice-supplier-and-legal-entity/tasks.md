Test runner for every RED/GREEN task: `pnpm --filter aurora-back test business-partner-portal`
(scope it further to the file under test when iterating). Paths are relative to
`backend/src/@app/business-partner-portal/` unless they start with `backend/`, `frontend/` or `blueprint/`.

## 1. YAML, regeneration and catalogs

- [x] 1.1 Edit `blueprint/business-partner-portal/purchase-invoice-trace.aurora.yaml`: add `SUPPLIER_DATA_COPIED`, `LEGAL_ENTITY_DATA_COPIED`, `SUPPLIER_TIN_MISMATCH`, `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY` to `eventType.enumOptions` and describe each one's `detail` shape (design D5, D6); edit `blueprint/business-partner-portal/legal-entity-contact.aurora.yaml`: add `SUPPLIER_TIN_MISMATCH` to `notificationTypes` and its description; edit `blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml` descriptions only (design D9.3). Verify with `grep -c SUPPLIER_TIN_MISMATCH` on both enum YAMLs
- [x] 1.2 `pnpm cli:build`, then `catalyst generate back module --name=business-partner-portal/<module> --force` and `catalyst generate front module --name=business-partner-portal/<module> --force` for `purchase-invoice-trace`, `legal-entity-contact` and `purchase-invoice-header`; reconcile each `.origin` file one at a time per `.claude/skills/catalyst-cli/SKILL.md` (relevance first, never a directory accept); revert `business-partner-portal.seed.ts`, `navigation.ts` and `icons.providers.ts` changes unless they belong to this change. Verify: `catalyst origin list` empty, `grep -n SUPPLIER_TIN_MISMATCH backend/src/@api/graphql.ts frontend/src/app/aurora.types.ts` shows both enums, existing customizations of the update-by-id and transition handlers still present (`git diff` shows no lost `#region customizations` body)
- [x] 1.3 RED: extend `legal-entity-contact/shared/functions/…notification-types-are-valid.function.spec.ts` with `SUPPLIER_TIN_MISMATCH` accepted; see it fail. GREEN: add it to `BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_CONTACT_NOTIFICATION_TYPES`; verify the spec passes
- [x] 1.4 Add `notice.subject.SUPPLIER_TIN_MISMATCH` and `notice.body.SUPPLIER_TIN_MISMATCH` to `backend/src/i18n/en/businessPartnerPortal.json` and `backend/src/i18n/es/businessPartnerPortal.json` (body states the CIF read differs from the portal supplier's); verify both files parse (`node -e "JSON.parse(require('fs').readFileSync(p))"`) and the keys exist

## 2. CIF normalizer

- [x] 2.1 RED: `shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.spec.ts` — keys of `B-70000013` = `b70000013` = `B 70000013` = `B.70000013`; `ESB70000013` matches `B70000013`; `FR 12 345678901` matches `12345678901`; `B70000013` yields one key; `B70000013` ≠ `B70000010`; null/blank match nothing; see it fail
- [x] 2.2 GREEN: implement `businessPartnerPortalTinKeys` and `businessPartnerPortalTinsMatch` (design D3) and the folder `index.ts` exporting only the pure function and the types; verify the spec passes

## 3. OCR supplier address

- [x] 3.1 RED: extend `azure/shared/functions/…azure-map-invoice-result.function.spec.ts` — `VendorAddress.valueAddress` with streetAddress, unit, postalCode, city, state, countryRegion → `supplierAddress` with those values; streetAddress absent → `houseNumber`+`road`; no `VendorAddress` → `supplierAddress: null`; see it fail
- [x] 3.2 GREEN: add `supplierAddress` to `shared/invoice-ocr/…invoice-ocr.types.ts`, `valueAddress` to `azure/shared/types/…analyze-result.types.ts`, map it field by field (no `as unknown as`, HR-ACL-001); verify the spec passes and `npx tsc --noEmit -p tsconfig.json` from `backend/` reports no error in the touched files
- [x] 3.3 RED: extend `shared/purchase-invoice-extraction/…map-invoice-ocr-result-to-purchase-invoice.function.spec.ts` — address fields written; `ES` and `es` → `ES`; `ESP`, `Spain` and null → `supplierCountryCode` null with the rest stored; over-long values cut to column length; see it fail
- [x] 3.4 GREEN: write the six header fields in the extraction mapper (design D8); verify the spec passes

## 4. State mover

- [x] 4.1 RED: `purchase-invoice-header/shared/services/…state-mover.service.spec.ts` — port `transition` and update service run inside one `db.transaction` with the tx in `repositoryOptions`; `StateEnteredService` runs after the transaction resolves (sequence array); a rejected port call writes nothing and calls no StateEntered; `moveTo` with an unknown code throws naming the state; see it fail
- [x] 4.2 GREEN: move the transaction body of the transition handler into the mover; the handler calls it and keeps `@EmitEvent`; verify the new spec and the existing `…transition-purchase-invoice-header.handler.spec.ts` pass

## 5. Volcado

- [x] 5.1 RED: `shared/purchase-invoice-identification/…master-data-copy.service.spec.ts` — supplier: `supplierLegalName` = tenant name (partner read with `relations: { tenant: true }`), `supplierTin` = master tin and left out of the result when the master tin is NULL (same for `legalEntityTin`), address fields absent from the result, `fiscalPositionId` = `purchasesFiscalPositionId` only when the invoice value is null; legal entity: `legalName ?? name` (both cases) and `tin`; trace line with origin, id and previous/new value per written field; see it fail
- [x] 5.2 GREEN: implement the copy service (design D5); verify the spec passes

## 6. Resolve

- [x] 6.1 RED: `…identification-resolve.service.spec.ts` — supplier cases: PORTAL channel with NULL header id (divergent CIF still assigned, mismatch reported; read CIF null → no mismatch), kept on match with no copy, kept with no copy when the assigned supplier's master tin is NULL (re-evaluation of a PORTAL invoice whose supplier has no tin never reports `NOT_FOUND`), unique match assigned, the search filtered by `type` contains `SUPPLIER` (a `CUSTOMER`-only partner with the same CIF is neither counted for `SEVERAL` nor assigned; assert the `where` sent to the get service carries `{ type: { contains: ['SUPPLIER'] } }`), the PORTAL channel supplier assigned even when not of type `SUPPLIER`, several → NULL + `SEVERAL`, none or no CIF → NULL + `NOT_FOUND` (including clearing a previously assigned supplier); legal entity cases: kept on match, unique CIF match overrides the channel's, none/several/no CIF → keep assigned + copy + `WITHOUT_LEGAL_ENTITY` with the read CIF, no assigned legal entity → no copy; header update and trace lines inside one transaction and nothing persisted when a trace write rejects; no state move and no notice called; see it fail
- [x] 6.2 GREEN: implement resolve and the outcome types (design D4); verify the spec passes

## 7. Verdict

- [x] 7.1 RED: `…identification-verdict.service.spec.ts` — `NOT_FOUND` → mover to `BLOCKED_WITHOUT_SUPPLIER` then `BLOCKED_WITHOUT_SUPPLIER` notice to the invoice legal entity (after the move resolves); `NOT_FOUND` + `WITHOUT_LEGAL_ENTITY` → blocked wins and the customer-CIF trace line is still written; `SEVERAL` → `IN_REVIEW`; `WITHOUT_LEGAL_ENTITY` → `IN_REVIEW` + trace line with the read CIF; all clear → no move, no notice; `tinMismatch` → `SUPPLIER_TIN_MISMATCH` trace line and notice; no legal entity → no notice of any kind; see it fail
- [x] 7.2 GREEN: implement verdict (design D6); verify the spec passes

## 8. Pipeline and entry points

- [x] 8.1 RED: `…identification.service.spec.ts` — resolve then verdict with the resolve outcome passed unchanged (the seam); the OCR port is never injected (assert the constructor signature has no OCR dependency); see it fail. GREEN: implement; verify
- [x] 8.2 RED: extend `…extraction-completion.service.spec.ts` — `INVOICE` without failures runs identification with `IDENTIFICATION` after the move to `EXTRACTED`; doubtful or failed listener → no identification; moves go through the mover; see it fail. GREEN: update the completion service; verify all its existing tests still pass (BR-BPP-PURCHASE-INVOICE-HEADER-002 cases)
- [x] 8.3 RED: extend `…transition-purchase-invoice-header.handler.spec.ts` — manual move into `EXTRACTED` runs identification with `RE_IDENTIFICATION` after the mover and returns the re-read invoice; automatic move into `EXTRACTED` and manual move into another state do not; see it fail. GREEN: implement in the handler; verify
- [x] 8.4 RED: extend `…update-purchase-invoice-header-by-id.handler.spec.ts` — copy only when a non-null id differs from the stored one; copied values win over `supplier*`/`legalEntity*` of the payload; delta + trace written in one transaction with the account from `handlerMeta.currentAccount`; `BLOCKED_WITHOUT_SUPPLIER` + supplier assigned → mover automatic to `EXTRACTED` then identification after commit; `IN_REVIEW` + assignment → no move; unchanged id + edited name → no copy, name stored; a partner without type `SUPPLIER` is accepted (no type filter on manual assignment); see it fail. GREEN: implement in the customizations regions keeping `Obj.diffAtomic` (HR-PERSISTENCE-001); forward `@CurrentAccount()` into `handlerMeta.currentAccount` in the update-by-id resolver and controller (customizations region, same shape as the transition resolver); verify
- [x] 8.5 RED: `…business-partner-released.listener.spec.ts` — created/updated payload with tin `B70000013` releases only the blocked invoices whose CIF matches (incl. `ES-B70000013`), each moved automatically to `EXTRACTED` then identified with `RE_IDENTIFICATION`; one failing invoice is logged and the next still runs; no tin → nothing; a partner whose `type` lacks `SUPPLIER` → nothing (get service never called); see it fail. GREEN: implement with `@OnEvent` on both event names; verify
- [x] 8.6 AC7 test: in the copy/resolve specs, copy supplier S, then change the S mock (tin, tenant name) and run the master listener for an invoice NOT in `BLOCKED_WITHOUT_SUPPLIER` and a kept-on-match resolve → the invoice update service is never called with the new master values; verify it passes and would fail if the listener ignored the state filter
- [x] 8.7 Register the new services and the listener as providers in `backend/src/@api/business-partner-portal/business-partner-portal.module.ts` inside its customizations region (leaf imports, HR-MODULES-001); verify the DI graph with the `AppModule` compile probe (`backend/test/app.e2e-spec.ts`, launched by the user because it boots against the shared database) and `pnpm --filter aurora-back build`

## 9. Documentation and rule citations

- [x] 9.1 Update `blueprint/business-partner-portal/CONTEXT.md` (Purchase Invoice Extraction and lifecycle sections: identification steps, entry points, copy and freeze, new notice type, supplier address) in present tense; add `@rule BR-BPP-PURCHASE-INVOICE-HEADER-002` where the completion service hands over (optional citations for the new rules after promote)

## 10. Whole-chain verification

- [x] 10.1 `pnpm --filter aurora-back test business-partner-portal` green; `pnpm --filter aurora-back build` green; `pnpm back:lint` with no new finding; `pnpm hr:lint-barrels <changed .ts files>` exit 0 or 2; Prettier check clean on the diff; `grep -rn "as unknown as"` over the new folders returns nothing; frontend `pnpm --filter <frontend> build` green after the regen; report pass counts

## 11. Spec conformity (fresh context, read-only verifier)

- [x] 11.1 A READ-ONLY verifier in FRESH context (not the implementer; Read/Grep/Glob plus Bash for scoped tests, no edits) walks every requirement and scenario of `specs/business-partner-portal-purchase-invoice-identification/spec.md` and `specs/business-partner-portal-invoice-ocr/spec.md` and the 12 acceptance criteria of T-142, classifying each as implemented / partial / missing with evidence (file:line and covering test); checked boxes are not evidence. Partial or missing items go back to implementation before task 12

## 12. Security review (fresh context)

- [x] 12.1 Run `/security-review` over the change's diff in FRESH context, not by the implementer. Surface: the update-by-id operation releases a `BLOCKED_WITHOUT_SUPPLIER` invoice through an automatic transition that skips the transition role check; account forwarding into `handlerMeta`; notice content built from invoice data. Fix confirmed findings before task 13

## 13. Final verification (fresh context)

- [x] 13.1 Run `judgment-day` (two blind judges → orchestrator verifies every severe finding against the code → fix → one scoped re-judge). Judges also judge TEST QUALITY: for each new test, would it fail if the logic it covers broke? A tautological test or one asserting a mock's own return is a finding to fix

## 15. Indexed supplier search by stored tax-id keys (owner decision, design D11)

- [x] 15.1 RED: extend `shared/purchase-invoice-identification/business-partner-portal-tin-keys.function.spec.ts` — `B/70000013`, `B_70000013`, `(B)70000013` match `B70000013`; `RNC 101500156` does NOT match `101500156` (documented limit); a value made only of separators yields no key; existing cases still pass; see it fail
- [x] 15.2 GREEN: widen the normalization to `replace(/[^A-Z0-9]/g, '')` after uppercasing and update the function's docblock (no longer "no normalized column"); verify the spec passes
- [x] 15.3 Add `tinKeys` to `blueprint/business-partner-portal/business-partner.aurora.yaml` (varchar array, nullable, `readOnly: true`, `index: index`, `indexUsing: GIN`, `indexName: bpp_business_partner_tin_keys`, description: system-computed keys of `tin`, never client-writable); `pnpm cli:build`, then `catalyst generate back module --name=business-partner-portal/business-partner --force` and the front equivalent; reconcile each `.origin` one at a time (keep the IAM provisioning customizations of the create/update/delete handlers); revert BC-scope files unless needed. Verify: `catalyst origin list` empty; the Drizzle schema declares the column and `index('bpp_business_partner_tin_keys').using('GIN', …)`; `tinKeys` absent from the create/update GraphQL inputs and present in the output type of `@api/graphql.ts` and `frontend/src/app/aurora.types.ts`
- [x] 15.4 Generate the schema migration with drizzle-kit (per `backend/.claude/skills/catalyst-schema-migrations/SKILL.md`) and write a Drizzle custom migration (`pnpm db:generate --name backfill-business-partner-tin-keys --custom`) with the backfill SQL keys per design D11.4. Verify: the drizzle migration contains only the new column and the GIN index (no phantom renames); a spec or script compares, on a fixture list of tins (incl. `ES-B70000013`, `B/70000013`, `FR 12 345678901`, `B70000013`, NULL, `--`), the backfill expression's output (measured once against the database with `db:query`) with `businessPartnerPortalTinKeys`
- [x] 15.5 RED: extend the `business-partner` create and update-by-id handler specs — create stores `tinKeys` computed from `tin`; update recomputes them from the resulting tin (payload or stored); tin NULL → `tinKeys` NULL; a payload carrying `tinKeys` never reaches the service with the client value; IAM provisioning assertions still pass; see it fail. GREEN: compute in the customizations regions (and in the bulk update handler if it is generated); verify
- [x] 15.6 RED: update `…identification-resolve.service.spec.ts` — the supplier search sends `{ and: [{ tinKeys: { overlap: keys(headerTin) } }, { type: { contains: ['SUPPLIER'] } }] }` to the get service and uses its result as the candidate set (one → assigned, several → `SEVERAL`, none → `NOT_FOUND`); no header CIF → no query and `NOT_FOUND`; the previous `tin isNull` filter and in-memory scan are gone; see it fail. GREEN: implement; verify
- [x] 15.7 RED: update `…business-partner-released.listener.spec.ts` — matching of the blocked invoices uses the widened keys (`B/70000013` releases an invoice read as `ES-B70000013`); see it fail. GREEN: implement; verify
- [x] 15.8 Update `blueprint/business-partner-portal/CONTEXT.md` (business-partner `tinKeys`; indexed supplier search) in present tense; whole-chain re-check as in 10.1 (scoped tests, build, lint, barrels lint, Prettier, frontend build) and the `AppModule` compile probe plus migrate-on-boot launched by the user
- [x] 15.9 Spec conformity on the delta, FRESH context, read-only verifier: the widened tax-id requirement, the indexed search clause of the supplier requirement and the new `tinKeys` requirement, each classified implemented / partial / missing with file:line and covering test
- [x] 15.10 Run `judgment-day` with TWO blind judges over the group-15 diff (migration + data backfill touch a data boundary) → orchestrator verifies every severe finding → fix → one scoped re-judge; judges also judge test quality

## 14. After archive

- [x] 14.1 After `/opsx:archive`, run `/business-rules:promote` to apply the derogation of BR-BPP-SUPPLIER-DOCUMENT-012 and scaffold the new rules declared in the proposal (purchase-invoice-header ×6, supplier-document ×1); fill their bodies and run `pnpm br:generate && pnpm br:validate`
