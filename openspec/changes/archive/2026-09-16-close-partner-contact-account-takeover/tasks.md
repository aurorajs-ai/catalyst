## 1. Ground the surface

- [x] 1.1 Enumerate EVERY bulk write handler of `partner-contact` under `backend/src/@app/business-partner-portal/partner-contact/application/` (bulk update, and bulk create if one is generated), and record which ones write to the repository without passing through the provisioning service. Verify by listing the handler paths and quoting the service call each one makes.
- [x] 1.2 Record the exact shape of what the account loader port returns — in particular the property carrying the account's OAuth client and the property carrying its tenant — so the provenance guard compares real fields. Verify by quoting the port's type declaration.

## 2. Bulk write guard (spec: bulk write rejects provisioning-owned properties)

- [x] 2.1 Write the FAILING unit tests beside `business-partner-portal-update-partner-contacts.handler.ts`, one per property (`accountId`, `isUser`, `isPrincipal`), plus one asserting an ordinary payload still succeeds, plus one asserting a multi-property payload is rejected in full. Verify each new test FAILS before any implementation, and that it fails because the property was accepted, not because of a wiring error.
- [x] 2.2 Extend the bulk update handler's rejection to the three properties, reusing the shape the existing `businessPartnerId` rejection already uses (same exception type, same translatable message key convention, offending property named). Verify the tests of 2.1 pass.
- [x] 2.3 If task 1.1 found a bulk CREATE handler on the same footing, repeat 2.1 and 2.2 for it. Verify with its own failing-then-passing tests; if no such handler exists, record that explicitly.
      **No bulk create handler exists.** `blueprint/business-partner-portal/partner-contact.aurora.yaml:202-204` lists `createBatch` under `excludedOperations`, so the CLI emits none, and the module barrel (`backend/src/@app/business-partner-portal/partner-contact/index.ts`) exports exactly one plural write handler: `BusinessPartnerPortalUpdatePartnerContactsHandler`. Nothing to repeat.

## 3. Provenance guard (spec: account synchronisation verifies provenance)

- [x] 3.1 Write the FAILING unit tests beside `business-partner-portal-iam-provisioning.service.spec.ts`: a target account whose OAuth client is not the portal's is rejected; a target account whose tenant is not the contact's is rejected; a legitimate account synchronises; provisioning a brand-new account triggers no provenance rejection. Verify each fails first, and that the rejection tests fail because the synchronisation went through.
- [x] 3.2 Add the private provenance guard to the provisioning service, mirroring `deprovisionContactAccount`: load the account through the existing account-loader port, compare its OAuth client against the portal's configured client id, and compare its tenant against the contact's tenant. Reject on either mismatch, per design D3. Verify the tests of 3.1 pass.
- [x] 3.3 Call the guard before EVERY path that reaches `syncAccount`, including the branch that takes the `accountId` from the stored contact rather than from the payload. Verify by grepping the service for `syncAccount` and showing a guard call dominates each site.
      **One call site, dominated.** `accountProvisioner.syncAccount(` appears exactly once under `backend/src/@app/` and `backend/src/@api/`: `business-partner-portal-iam-provisioning.service.ts:449`, inside the `true→true` branch — which is the branch that takes `accountId` from the stored contact (`payload.accountId` is forced to `previousContact.accountId ?? null` at line 423). The guard call sits at line 447, immediately before it, inside the same `if`. The remaining `syncAccount` matches in the tree are the port declaration, the bridge adapter implementation and specs, none of which is a call from this service.
- [x] 3.4 Add the `@rule BR-BPP-003` JSDoc citation on the guard, since it enforces that rule's statement that the service owns `accountId`. Verify the citation is present and the identifier exists in the catalogue.

## 4. Acceptance tests

- [x] 4.1 Write the FAILING acceptance test for the FULL takeover chain under `backend/test/acceptance/business-partner-portal/`: seed a victim account, attempt to point a contact at it through the bulk path, then attempt an individual update carrying a new password, then assert the victim's password is unchanged and the victim still authenticates with the original one. Verify it fails against the unfixed code at the step it is meant to catch.
- [x] 4.2 Run the full scoped suite with `pnpm --filter aurora-back test` and verify every new and existing test passes.

## 5. Gates

- [x] 5.1 SPEC CONFORMITY, in FRESH context, by a READ-ONLY verifier that is NOT the implementer: walk every requirement and every scenario of the delta spec, classify each as implemented, partial or missing, and cite file:line plus the covering test for each. Checked boxes in this file are self-reported and count as no evidence. Any partial or missing item returns to implementation before task 5.2.
- [x] 5.2 SECURITY REVIEW: run `/security-review` over the change's diff in FRESH context, NOT by the implementer. The diff touches authorization wiring, an IAM account write path and password handling, so this gate applies. Fix every confirmed finding before task 5.3.
- [x] 5.3 FINAL VERIFICATION: run `judgment-day` with two blind judges in FRESH context, NOT by the implementer. The orchestrator verifies every severe finding against the code, applies the fixes, and runs one scoped re-judge over the fixed hunks. The judges must also judge TEST QUALITY: a test that would still pass with the defect present is itself a finding.
