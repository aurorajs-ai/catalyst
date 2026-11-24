## 1. Engine contract and boot validation (backend, `@bridges/automation/rules-engine`)

- [x] 1.1 Write the failing specs in `adapters/automation-rules-engine-declaration.validator.spec.ts`: an action with the optional `MULTILINE_TEXT` parameter `body` and no resolver is accepted; a field of type `MULTILINE_TEXT` throws naming the entity and the field; a `MULTILINE_TEXT` parameter with an options resolver throws naming the entity, the action and the parameter. Verify: `pnpm --filter aurora-back test automation-rules-engine-declaration.validator` fails on the accepted case only.
- [x] 1.2 Implement: `'MULTILINE_TEXT'` in `AutomationRulesEngineParameterType` of `ports/automation-rules-engine-declaration.dto.ts` (never in `AutomationRulesEngineValueType`) and in `PARAMETER_TYPES` of `adapters/automation-rules-engine-declaration.validator.ts`; update the JSDoc of both to name the type and why it is a parameter type only. Keep `@rule BR-AUTOMATION-RULES-ENGINE-024`. Verify: the 1.1 specs pass.

## 2. Definition save validation (backend, `@app/automation/shared/functions`)

- [x] 2.1 Write the failing specs in `automation-rules-engine-definition-validation.function.spec.ts`: a `MULTILINE_TEXT` parameter holding `Hello,\n\nThe invoice is attached.\n\nRegards` is accepted; a `MULTILINE_TEXT` parameter holding `42` is rejected with `rulesEngineDefinitionParameterInvalid`. Verify: `pnpm --filter aurora-back test automation-rules-engine-definition-validation` fails on both.
- [x] 2.2 Implement `case 'MULTILINE_TEXT':` together with `case 'TEXT':` in `validateActionCell`; keep its `@rule BR-AUTOMATION-RULES-ENGINE-025`. Verify: the 2.1 specs pass and `pnpm --filter aurora-back test automation-rules-engine` is green.

## 3. FORWARD_PDF body (backend, `business-partner-portal/purchase-invoice-header`)

- [x] 3.1 Write the failing specs: in `business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts`, `FORWARD_PDF` declares `body` as `MULTILINE_TEXT` and `subject` as `TEXT`, and `execute` returns a multi-line body with its inner line breaks and only the edges trimmed; in `business-partner-portal-purchase-invoice-header-pdf-forwarder.service.spec.ts`, a body with line breaks reaches `sendMail` as `text` unchanged. Verify: `pnpm --filter aurora-back test purchase-invoice-header-rules-engine.registration` fails on the declaration case.
- [x] 3.2 Implement: declare `body` as `MULTILINE_TEXT` in the registration. Verify: the 3.1 specs pass with `pnpm --filter aurora-back test purchase-invoice-header-rules-engine.registration purchase-invoice-header-pdf-forwarder`.

## 4. Rules editor (frontend, `automation/rules-engine-definition`)

- [x] 4.1 Write the failing specs: in `data-access/rules-engine-definition-panel.derive.spec.ts`, `parameterControlKind('MULTILINE_TEXT')` is `CELL_CONTROL.MULTILINE_TEXT` and `parameterControlKind('TEXT')` stays `CELL_CONTROL.TEXT`; in `ui/rules-engine-definition-cell.component.spec.ts`, a `MULTILINE_TEXT` parameter renders a `textarea` that writes the typed value with its line breaks, and a `TEXT` parameter still renders an `input`. Verify: from `frontend/`, `npx ng test --include='src/app/domains/admin/apps/automation/rules-engine-definition/**/*.spec.ts' --watch=false` fails on the new cases.
- [x] 4.2 Implement: `MULTILINE_TEXT` in `PARAMETER_TYPE` and `CELL_CONTROL` of `rules-engine-definition-panel.derive.ts`; an `@case ('MULTILINE_TEXT')` in the cell component with an `hlmTextarea` bound like the `TEXT` input (Spartan primitive, no hand-written markup); `onText` reads from `HTMLInputElement | HTMLTextAreaElement`. Verify: the 4.1 specs pass and `npx ng build` from `frontend/` succeeds (templates are not checked by `tsc`).

## 5. Documentation

- [x] 5.1 Document `MULTILINE_TEXT` in `backend/.claude/skills/catalyst-automation/SKILL.md` (what it is, when to pick it over `TEXT`, that it is a parameter type only) and in `blueprint/automation/CONTEXT.md` (the list of parameter types). Verify: both files name the type and the skill keeps its frontmatter.
- [x] 5.2 Run the `catalyst-update-skill-registry` skill. Verify: `.claude/skills/REGISTRY.md` is regenerated and its diff only reflects the edited skill (5.1 changed only the body of the skill, not its frontmatter, so the registry has no diff; 42 SKILL.md on disk, 42 rows, none missing).

## 6. Verification

- [x] 6.1 Run Prettier and the barrels lint on the diff and the scoped backend and frontend test commands above. Verify: all exit 0 (barrels lint: exit 2 from files outside the diff; none of the changed files appears in its output).
- [x] 6.2 SPEC CONFORMITY, in FRESH context, by a read-only verifier that is not the implementer: walk every requirement and scenario of the four delta specs and classify each as implemented, partial or missing with file:line and the covering test. Verify: every item is implemented; anything partial or missing goes back to its implementation task before 6.3. (Fresh read-only verifier: every requirement and scenario of the four deltas implemented, none partial or missing.)
- [x] 6.3 `judgment-day` (Complex): two blind judges, the orchestrator verifies every severe finding, fixes, one scoped re-judge; each judge also asks of every new test "would it fail if the logic broke?". Verify: verdict APPROVED or every confirmed finding fixed. (Round 1: both judges returned zero findings — JUDGMENT: APPROVED.)
- [x] 6.4 Run the app and confirm in the browser that a `FORWARD_PDF` rule saves a multi-line body from the textarea and that reopening the row shows the same lines. Verify: observed in the running app. (2026-10-20, worktree app on :4243: the body textarea saved `Hello,\n\nThe invoice is attached.\n\nRegards`; after a reload the row reopened with the same value, and the subject stayed an `INPUT`.)

## 7. Business rules (after `/opsx:archive`)

- [x] 7.1 `/business-rules:promote` for the archived change: derogate BR-AUTOMATION-RULES-ENGINE-025, create its successor with `MULTILINE_TEXT` in the parameter types (validated as a string), fill its body and set it `active`; then replace every `@rule BR-AUTOMATION-RULES-ENGINE-025` citation with the successor. Verify: `pnpm br:generate` and `pnpm br:validate` exit 0 and `grep -rn "@rule BR-AUTOMATION-RULES-ENGINE-025" backend/src frontend/src` returns nothing. (BR-AUTOMATION-RULES-ENGINE-025 derogated; successor BR-AUTOMATION-RULES-ENGINE-029 active; 4 citations moved to 029; br:validate 0 errors, 0 warnings.)
