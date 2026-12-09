TDD is active for every hand-written code task (`superpowers:test-driven-development`): write the
failing test, see it fail, then implement. Runner, scoped to the spec under work:
`pnpm --filter aurora-back test src/@app/business-partner-portal/<path>.spec.ts`; full scope
`pnpm --filter aurora-back test src/@app/business-partner-portal/`. Every task that changes code
implementing BR-BPP-PURCHASE-INVOICE-HEADER-016 keeps its `@rule BR-BPP-PURCHASE-INVOICE-HEADER-016`
citation in the same task (the new rule's id exists only after promote; task 8.2 swaps it).

## 1. Shared field declarations

- [x] 1.1 RED: create `purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-fields.service.spec.ts`, moving from the registration spec the tests of invoice fields, NUMBER coercion, `SUPPLIER_EXISTS` and supplier-master fields (all read from PERSISTED state through the run options), plus a test that the service returns exactly the invoice fields, `SUPPLIER_EXISTS` and the master fields; verify it fails because the service does not exist
- [x] 1.2 GREEN: create `business-partner-portal-purchase-invoice-header-rules-engine-fields.service.ts` holding `INVOICE_FIELDS`, `SUPPLIER_MASTER_FIELDS`, `SUPPLIER_EXISTS`, the shared `Item` type and the readers `persisted()` / `persistedSupplier()` (design D9), with `@rule BR-BPP-PURCHASE-INVOICE-HEADER-016`; export it from `purchase-invoice-header/shared/services/index.ts`; verify the spec of 1.1 passes

## 2. Business registration without the association

- [x] 2.1 RED: in `business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts` change the test "declares exactly DELETE, APPROVE, ASSOCIATE_TO_SUPPLIER, FORWARD_PDF and HOLD…" to expect exactly `DELETE`, `APPROVE`, `FORWARD_PDF` and `HOLD` (still with `stateMachine`), add a test that its fields start with the shared fields service's declarations followed by `STATE`, the T-136 condition and the custom fields, and remove the tests moved in 1.1 and the `ASSOCIATE_TO_SUPPLIER` block (moved in 3.1); verify the changed tests fail
- [x] 2.2 GREEN: in `business-partner-portal-purchase-invoice-header-rules-engine.registration.ts` drop `ASSOCIATE_TO_SUPPLIER` from the action map and the declaration, remove the supplier options resolver, compose the fields from the shared fields service, use its `persisted()` in `APPROVE`/`HOLD`, update the header comment (the order "associate before supplier-dependent rules" is now the table order, not priority) and keep `@rule BR-BPP-PURCHASE-INVOICE-HEADER-016`/`-021`; verify the registration spec passes

## 3. Identification registration

- [x] 3.1 RED: create `business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.spec.ts` asserting: one registration at bootstrap through the registrar token; entity type `BusinessPartnerPortalPurchaseInvoiceSupplierIdentification`, different from the state machine's entity type; no `stateMachine`; exactly one action `ASSOCIATE_TO_SUPPLIER`; fields equal to the shared fields service's declarations; plus the `ASSOCIATE_TO_SUPPLIER` tests moved from the business spec (REFERENCE parameter, options, success with copy and trace through the action options, no/several suppliers, blank parameter, a later condition sees the stored supplier); verify it fails
- [x] 3.2 GREEN: create `business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.ts` (`OnApplicationBootstrap`) with the entity-type constant, its own action map, the moved supplier options resolver and `ASSOCIATE_TO_SUPPLIER` handler unchanged, and the header comment of design D7 (identification only, no state machine, evaluated right after resolve and before the business table); cite `@rule BR-BPP-PURCHASE-INVOICE-HEADER-006` and `-016`; export it from the services barrel; verify the spec of 3.1 passes

## 4. Evaluation of both tables

- [x] 4.1 RED: in `business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts` add tests that `identifySupplier()` evaluates the identification entity type and records the trace inside ONE transaction with the same options and the run's account, returns `isSupplierAssociated` true only for a succeeded `ASSOCIATE_TO_SUPPLIER`, and runs no post-commit effect (no state-entered, hold release, PDF forward nor file deletion); change the `main()` tests so it no longer returns `isSupplierAssociated`; verify they fail
- [x] 4.2 GREEN: add `identifySupplier()` to the rules evaluation service over a private evaluate-and-record core shared with `main()` (design D10); `main()` keeps its post-commit effects and drops `isSupplierAssociated`; keep `@rule BR-BPP-PURCHASE-INVOICE-HEADER-016`/`-021`/`-022` and update the JSDoc; verify the evaluation spec passes

## 5. Pipeline and manual save

- [x] 5.1 RED: in `business-partner-portal-purchase-invoice-identification.service.spec.ts` assert the call order resolve → `identifySupplier()` → `main()` → verdict → duplicate → tax validation; `ASSIGNED_BY_RULE` with no TIN mismatch when the identification associated; the outcome unchanged otherwise; a business `DELETE` stops before the verdict; the account forwarded to both evaluations; verify the new tests fail
- [x] 5.2 GREEN: change `business-partner-portal-purchase-invoice-identification.service.ts` `main()` to that order (design D11), update its JSDoc and the seam comment in `business-partner-portal-purchase-invoice-identification.types.ts`, keep `@rule BR-BPP-PURCHASE-INVOICE-HEADER-016`; verify the pipeline spec passes
- [x] 5.3 RED: in `business-partner-portal-purchase-invoice-header-edition.service.spec.ts` assert that a save that does not release a blocked invoice calls `identifySupplier()` and then `main()` with the user's handler meta, in that order, and that the release branch calls the pipeline only (no direct evaluation); verify it fails
- [x] 5.4 GREEN: change `afterCommit()` in `business-partner-portal-purchase-invoice-header-edition.service.ts` accordingly and update its JSDoc, keeping `@rule BR-BPP-PURCHASE-INVOICE-HEADER-007`/`-016`; verify the edition spec and the update-by-id and review-save handler specs pass

## 6. Wiring and migration

- [x] 6.1 Register the shared fields service and the identification registration as providers in `backend/src/@api/business-partner-portal/business-partner-portal.module.ts` (in place, HR-CODEGEN-001), updating the comment above the rules-engine imports; verify `pnpm --filter aurora-back exec tsc --noEmit -p tsconfig.json` reports no error
- [x] 6.2 Generate the migration from `backend/` with `pnpm db:generate --name remove-associate-to-supplier-from-invoice-business-rules --custom`; verify a new folder with an empty `migration.sql` and a chained `snapshot.json` exists
- [x] 6.3 Fill `migration.sql` per design D5 (header comment with the reason; delete cells, columns, rule actions and the action type, children first, each scoped to code `ASSOCIATE_TO_SUPPLIER` of entity type `BusinessPartnerPortalPurchaseInvoiceHeader`, `--> statement-breakpoint` between statements); verify `pnpm db:check` exits 0 and the SQL touches no other entity
- [x] 6.4 Ask the user to run the `AppModule` compile probe (`backend/test/app.e2e-spec.ts`, it uses the shared database) to prove DI with both registrations; verify it passes

## 7. Documentation

- [x] 7.1 Update `blueprint/business-partner-portal/CONTEXT.md`: the "Reglas" step of *Purchase Invoice Identification* describes the two tables and the order resolve → identification rules → business rules → verdict → duplicates → tax validation, and the review `save` paragraph says both tables are re-evaluated; verify no remaining text says the save evaluates "solo" one rules table or lists `ASSOCIATE_TO_SUPPLIER` among the business actions
- [x] 7.2 Add to `backend/.claude/skills/catalyst-automation/SKILL.md` (rules-engine "Register at boot") the note that a BC may register several entities, each with its own `entityType`, and only one carries `stateMachine` (sharing the state machine's `entityType`), citing the portal's two registrations as the example; verify the note is present
- [x] 7.3 Regenerate `.claude/skills/REGISTRY.md` with `.claude/skills/catalyst-update-skill-registry/SKILL.md`; verify the registry diff reflects the skill edit and nothing else drifted

## 8. Verification

- [x] 8.1 Format and lint: `npx prettier --write` over the touched backend files only, `pnpm back:lint` and `pnpm hr:lint-barrels`; verify all exit 0, then run `pnpm --filter aurora-back test src/@app/business-partner-portal/` and verify it is green
- [x] 8.2 SPEC CONFORMITY, in FRESH context by a read-only verifier (Read/Grep/Glob and Bash for scoped tests; it edits nothing), not the implementer: walk every requirement and scenario of `specs/business-partner-portal-purchase-invoice-identification/spec.md` and `specs/business-partner-portal-purchase-invoice-review/spec.md`, classify each as implemented / partial / missing with file:line and the covering test; checked boxes are not evidence; any partial or missing item returns to implementation before 8.3
- [x] 8.3 FINAL verification in FRESH context, not by the implementer: `judgment-day` with two blind judges (Complex), the orchestrator verifies every severe finding against the code, fixes, one scoped re-judge; judges also check test quality ("would this test fail if the logic broke?"); no `/code-review high` because `packages/` is not touched, and no `/security-review` because the security surface is not touched (no auth, secrets, endpoint, upload, raw query in application code, or crypto)

## 9. After archive

- [x] 9.1 After `/opsx:archive`, run `/business-rules:promote` to derogate BR-BPP-PURCHASE-INVOICE-HEADER-016 and scaffold its replacement in `blueprint/business-partner-portal/business-rules/purchase-invoice-header.md`; fill the new rule's body (Spanish), set it `active`, replace the `@rule BR-BPP-PURCHASE-INVOICE-HEADER-016` citations in the touched code with the new id, refresh the pointers to -016 in BR-…-007 and -014 (`Reglas relacionadas`, `Trigger en`), and verify `pnpm br:generate && pnpm br:validate` exit 0
