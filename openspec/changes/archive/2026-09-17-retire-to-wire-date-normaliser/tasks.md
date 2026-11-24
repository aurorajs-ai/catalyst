## 1. Preparation

- [x] 1.1 Confirm the worktree can run both suites: `pnpm --dir packages/cli install` and `pnpm install` from the worktree root, then `pnpm cli:build` — verify `packages/cli/dist/` exists and is newer than `packages/cli/src/` (the global `catalyst` binary runs the MAIN checkout's `dist/`, so a worktree run must go through `node packages/cli/bin/run.js`).
- [x] 1.2 Record the baseline call sites so nothing is missed later: `grep -rn "toWireDate\b" frontend/src packages/cli` — verify it reports 9 form components (18 call sites, 9 import sites), the helper and its spec, the CLI test, the two `.eta` templates, and the two scaffold-mirror files.

## 2. Generator contract — red

- [x] 2.1 Rewrite `packages/cli/test/codegen/frontend/date-wire-normalization.test.ts` to assert the NEW contract: a `date` field is emitted as `startDate: init?.startDate ?? null,`, the rendered form contains no `toWireDate` symbol at all, `issuedAt: toWireDateTime(init?.issuedAt),` still holds, `timestamp` stays raw, and the `@aurora` import block carries `toWireDateTime` but never `toWireDate`. Update the file's header comment to state the measured reason (the GraphQL scalar is a passthrough; `date` already arrives in the contract shape). Verify the suite FAILS against the current templates: `cd packages/cli && OCLIF_TEST_ROOT="$(pwd)" pnpm exec mocha --forbid-only "test/codegen/frontend/date-wire-normalization.test.ts"`.
- [x] 2.2 Extend the same test file with the embed-template case — render `__module_name__-form-embed.component.ts.eta` for the `iam/date-columns` fixture and assert the identical contract — and verify the new cases FAIL too, with the same scoped command.

## 3. Generator contract — green

- [x] 3.1 In `packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`, delete the `else if (f.property.type === it.propertyType.DATE)` branch of the `pickModel` dispatch (around line 481) so a `date` property falls through to the generic branch, and delete the `if (hasDateField) auroraImports.push('toWireDate');` line (around line 250). Keep the `DATE_TIME` branch and the `toWireDateTime` push untouched. Verify the emitted output has no stray blank line: the `eta-templating` trim rules apply (`<% … -%>` on control-only lines).
- [x] 3.2 Apply the identical change to `__module_name__-form-embed.component.ts.eta` (branch around line 446, import push around line 240).
- [x] 3.3 Replace the shared comment block above the normaliser import pushes in BOTH templates with the measured justification per design.md D4 — the scalar `GraphQLISODateTime` is declared with no implementation, so graphql-js serialises it with `identityFunc` and the driver's raw text reaches the browser; `dateTime` therefore needs normalising and `date` does not. Verify no backtick, `${` or unescaped `\` enters the OUTPUT portion of either template (`eta-templating` Rule 4c — these files render into a component `template:` literal).
- [x] 3.4 Verify the generator suite is GREEN: `cd packages/cli && OCLIF_TEST_ROOT="$(pwd)" pnpm exec mocha --forbid-only "test/codegen/frontend/date-wire-normalization.test.ts"`, then the full `pnpm cli:test`.

## 4. Framework lib

- [x] 4.1 Remove the `toWireDate` `describe` block from `frontend/src/@aurora/lib/to-wire-date.spec.ts`, leaving the `toWireDateTime` block intact, and verify the file no longer imports `toWireDate`.
- [x] 4.2 Remove the `toWireDate` export and the now-unused `import { utcDatePrefix }` from `frontend/src/@aurora/lib/to-wire-date.ts`. Do NOT touch `utc-date-prefix.ts` — it keeps three live call sites (`date-picker.component.ts`, `format-utc-date.ts`, `format-iso-date.ts`). Verify with `grep -rn "utcDatePrefix" frontend/src`.
- [x] 4.3 Rewrite the JSDoc of `toWireDateTime` with the measured reason (design.md D4), including one line stating that a `date` value needs no equivalent because it already arrives as a bare `YYYY-MM-DD`, so the wrapper is not restored "for symmetry". Keep it short and factual; no review provenance, no before/after narrative.
- [x] 4.4 Verify the helper suite is GREEN: `pnpm --filter aurora-front exec ng test --include "src/@aurora/lib/to-wire-date.spec.ts"`.

## 5. Align the live generated components

- [x] 5.1 In each of the 9 affected form components, replace every `<field>: toWireDate(init?.<field>),` with `<field>: init?.<field> ?? null,` and drop the `toWireDate` specifier from the `@aurora` import (keeping `toWireDateTime` where the component also has it). Files and call counts: `biller/charge` (1), `biller/customer` (2), `biller/device` (4), `biller/tariff` (2), `business-partner-portal/payment-collection-mode` (1), `business-partner-portal/purchase-invoice-header` (3), `business-partner-portal/sales-invoice-header` (2), `business-partner-portal/supplier-document` (1), `production-planning/production-order-header` (2) — all under `frontend/src/app/domains/admin/apps/<bc>/<module>/features/<module>-form.component.ts`. Remove the import specifier and its last use in the SAME edit (the organize-imports hook prunes an unused import between edits). Verify `grep -rn "toWireDate\b" frontend/src/app` returns nothing.
- [x] 5.2 Verify the frontend still compiles: `pnpm front:build`.
- [x] 5.3 Verify the frontend suite is green: `pnpm front:test`.

## 6. Prove template and live code agree

- [ ] 6.1 Regenerate ONE affected module against the new template and diff it against the hand-edited file (design.md D2). Run `node packages/cli/bin/run.js generate front module --name=business-partner-portal/supplier-document --force --noGraphQLTypes` from the worktree root — this module is the probe because it is the only affected one carrying BOTH a `date` and a `dateTime` property. Verify the `.origin` proposal's `pickModel` block is IDENTICAL to the hand-edited `supplier-document-form.component.ts` (`diff` the two files and confirm no difference inside the model-seeding block, and that `toWireDate` appears in neither).
- [ ] 6.2 Clean up the probe without leaving debris: `node packages/cli/bin/run.js origin reject <path>` for each `.origin` file produced (one file at a time, never a directory), and `git checkout --` the bounded-context-scope files the regen rewrote with no `.origin` and no warning — `frontend/src/app/domains/admin/apps/business-partner-portal/business-partner-portal.navigation.ts` and `…-icons.providers.ts`. Verify `git status --porcelain` afterwards shows ONLY the intended edits from groups 2–5.
- [x] 6.3 If step 6.1 cannot run because the CLI binary will not build in the worktree, fall back to the render-level check (design.md D2): render `frontend/module/__module_name__/features/__module_name__-form.component.ts.eta` against the real `blueprint/business-partner-portal/supplier-document.aurora.yaml` schema into the scratchpad and diff its `pickModel` block against the hand-edited file. Record in this checkbox which of the two routes was used. ROUTE USED: the render-level check for the `pickModel` block, plus `pnpm exec prettier --check` from `frontend/` over the nine components for the emitted formatting. The render alone does not reproduce what the generator writes, because `file-writer.ts` formats every render with the consumer's Prettier before writing and hashing; the Prettier check covers that step.

## 7. Scaffold mirror

- [x] 7.1 Regenerate the CLI scaffold mirror with `node scripts/packager/publish.mjs` (the same command `.github/workflows/cli-template-drift-check.yml` runs) — never hand-edit the twin files (design.md D5). Verify `git status --porcelain -- packages/cli/src/templates/{backend,frontend,monorepo}` lists ONLY `…/frontend/application/src/@aurora/lib/to-wire-date.ts` and `…/to-wire-date.spec.ts`; report anything else as pre-existing mirror drift and do NOT fold it into this change.
- [x] 7.2 Verify the twin matches its source byte for byte: `diff frontend/src/@aurora/lib/to-wire-date.ts packages/cli/src/templates/frontend/application/src/@aurora/lib/to-wire-date.ts` and the same for the `.spec.ts` — both must report no difference.
- [x] 7.3 Verify the packager's own guards still pass: `pnpm test:packager`.

## 8. Catalog pointer

- [x] 8.1 Refresh the `### Implementa` pointer of `BR-BILLER-001` in `blueprint/biller/business-rules/device.md` so it quotes the new expression and the correct line of `device-form.component.ts`. This is a citation maintenance edit — do NOT touch the `### Enunciado` or the `### Casos exhaustivos` table, and do NOT derogate. Verify with `pnpm br:generate && pnpm br:validate` (exit 0).

## 9. Verification gates

- [x] 9.1 SPEC CONFORMITY — run in FRESH context, NOT by the implementer, with a READ-ONLY verifier (Read/Grep/Glob plus Bash for scoped tests). Walk EVERY requirement and scenario in `openspec/changes/retire-to-wire-date-normaliser/specs/frontend-module-generator/spec.md` and classify each as implemented, partial, or missing, citing evidence as `file:line` plus the covering test. Checked boxes above are self-reported and are not evidence. Any partial or missing requirement goes back to implementation BEFORE the next gate.
- [x] 9.2 FINAL VERIFICATION — `judgment-day` in FRESH context, NOT by the implementer: two blind judges over the full diff, orchestrator verifies every severe finding against the code, fix, then ONE scoped re-judge of the fixed hunks. Add `/code-review high` because this change runs in Framework mode (it edits `packages/cli/`). The judges MUST assess test quality, not presence: for each changed test, would it fail if the logic it covers were broken?
- [x] 9.3 Before opening the PR, sweep the added lines for review provenance — no "round N", no "finding 7", no before/after narrative in comments or test titles — and verify `git status --porcelain` shows no `.origin` file and no unintended bounded-context-scope file.
