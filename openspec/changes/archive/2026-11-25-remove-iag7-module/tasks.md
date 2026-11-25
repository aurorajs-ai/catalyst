# Tasks

## 1. Setup

- [x] 1.1 From the worktree root run `bash scripts/worktree-link.sh` and `pnpm install`; verify `pnpm br:validate` exits 0 before any change (baseline).

## 2. Delete the iag7 code and its guards

- [x] 2.1 `git rm -r backend/src/@app/iag7 backend/src/@bridges/iag7 blueprint/iag7`; verify `git ls-files | grep -i '/iag7/'` prints nothing.
- [x] 2.2 `git rm backend/src/@config/business-partner-portal/business-partner-portal.providers.iag7-isolation.spec.ts scripts/packager/iag7-exclusion.test.mjs`; verify both paths are gone.
- [x] 2.3 Rewrite the comment block of `backend/src/@config/business-partner-portal/business-partner-portal.providers.ts:21-36` as design D1 states (sending, archiving and custom-field bullets without the client name or `@bridges/iag7` paths, WHY kept, no code change); verify `grep -i iag7` on the file prints nothing and `pnpm --filter aurora-back test src/@config/business-partner-portal/` passes.
- [x] 2.4 Verify the backend still compiles with no reference to the deleted trees: `pnpm --filter aurora-back build` exits 0.

## 3. Packager and lint tests

- [x] 3.1 In `scripts/packager/business-partner-portal-package.test.mjs`: drop the clause "and no trace of the installation-only `iag7` context" from the header (`:4-5`); in the test at `:75` remove the isolation-spec assertion (`:79-81`) and retitle it "ships the provider bindings"; delete the comment and test at `:117-129`. Verify with `pnpm test:packager`.
- [x] 3.2 In `scripts/harness-rules/lint-barrels.test.ts:977`, `:987` and `:997` replace `@bridges/iag7/purchase-invoice-sending/adapters/index.js` with `@bridges/business-partner-portal/country/adapters/index.js` (design D3); regenerate the mirror with `node scripts/packager/publish.mjs` so `packages/cli/src/templates/monorepo/scripts/harness-rules/lint-barrels.test.ts` matches; verify `diff` of the two files is empty, `pnpm test:catalog` and `pnpm hr:lint-barrels` pass.
- [x] 3.3 Run `pnpm test:packager` after the regeneration; verify it passes (drift check included) and no `iag7` test remains in its output.

## 4. Business-rules catalog

- [x] 4.1 In `blueprint/business-partner-portal/business-rules/purchase-invoice-header.md` delete the `iag7` evidence lines of the derogated BR-BPP-PURCHASE-INVOICE-HEADER-036 (`### Implementa` `:3608-3609`, `### Tests` `:3621-3624`) and BR-BPP-PURCHASE-INVOICE-HEADER-037 (`### Implementa` `:3715-3716`, `### Tests` `:3744-3751`); touch no `Enunciado`, case table or `Origen` (design D5). Verify `pnpm br:generate && pnpm br:validate` exits 0 and `grep -n '@app/iag7\|@bridges/iag7'` on the file prints nothing.

## 5. Spec Purpose paragraphs

- [x] 5.1 Edit the `## Purpose` of `openspec/specs/business-partner-portal-purchase-invoice-sending/spec.md` to drop "For IAG7 the adapter targets IAG7's BTP app as measured in doc-13." and of `openspec/specs/business-partner-portal-purchase-invoice-archiving/spec.md` to end at the legal entity's choice of file storage (no IAG7 archiver clause); verify `sed -n '/^## Purpose/,/^## Requirements/p'` on both files shows no `IAG7`, and `openspec validate remove-iag7-module --strict` passes.

## 6. Verification gates

- [x] 6.1 Run `git grep -n -i iag7 -- ':!.backlog' ':!openspec/changes/archive'` and verify every remaining hit is in the leave-alone list of design (Non-Goals), in this change's own artifacts, or in a main-spec requirement this change REMOVES or MODIFIES (those leave at archive).
- [x] 6.2 SPEC CONFORMITY — in FRESH context, a read-only verifier (not the implementer) walks every requirement and scenario of the four delta specs and classifies each as implemented, partial or missing with evidence (file:line and covering test; for REMOVED requirements, evidence that the code is gone and nothing else implements it). Checked boxes are not evidence. Any partial or missing item returns to its group before 6.3.
- [x] 6.3 FINAL VERIFICATION — `judgment-day` single-judge mode (Medium) in FRESH context, with the proposal's What Changes as checklist, judging that nothing the product needs was deleted and that no surviving test became tautological; fix verified findings and re-run `pnpm --filter aurora-back test src/@config/business-partner-portal/`, `pnpm test:packager`, `pnpm test:catalog`, `pnpm br:validate` and `openspec validate remove-iag7-module`.

## Workflow follow-up

- Archive the change with `/openspec-archive-change`; the proposal declares only `mantiene` actions, so `/business-rules:promote` records `sin cambios` in T-451.
- Release the CLI (`pnpm release:cli`) so IAG7 receives the rewritten composition-point comment on its next `catalyst upgrade`.
