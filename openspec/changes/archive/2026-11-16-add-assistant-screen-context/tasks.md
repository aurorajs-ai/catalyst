# Tasks

TDD is active for every hand-written piece: write the failing test, see it fail, then implement
(`superpowers:test-driven-development`). Runners per piece are in design.md D11.

## 1. Approval gate

- [x] 1.1 Present design.md «Architectural artifacts» (A1 registry, A2 `screen` input) to the owner and record the explicit approval in the T-408 task before any code change; verify the approval line exists in the task (criterion #9)

## 2. Backend: the `screen` input and its validation

- [x] 2.1 Write failing specs in `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-assistant-read-screen.function.spec.ts`: `null`/`undefined` → `null`; a valid screen with the five sections passes through; for each limit of design D2 the value at the limit passes and limit + 1 throws the invalid-screen error naming its section; malformed shapes (missing `available`, non-integer `count`, bad `screenId` pattern) throw; verify they fail with `pnpm --filter aurora-back test src/@app/tools/assistant-usage/application/ask-assistant`
- [x] 2.2 Add `ToolsAssistantModelScreen` types and `screen: ToolsAssistantModelScreen | null` to `ToolsAssistantModelInput` in `domain/tools-assistant-model.port.ts`; add `toolsAssistantInvalidScreen(section)` to `tools-assistant-errors.function.ts` and `tools.error.assistantInvalidScreen` to `backend/src/i18n/{es,en}/tools.json`; implement `tools-assistant-read-screen.function.ts` with `TOOLS_ASSISTANT_SCREEN_LIMITS` and JSDoc stating that limits reject and never truncate; verify 2.1 passes
- [x] 2.3 Add the screen inputs of design D2 to the `# AI customization` block of `tools-assistant-usage.graphql`, the `Tools*ScreenDto` classes and `screen?` to `tools-ask-assistant.dto.ts`, and regenerate `backend/src/@api/graphql.ts` with `pnpm --filter aurora-back graphql:types`; verify `pnpm --filter aurora-back exec tsc --noEmit -p tsconfig.json` passes
- [x] 2.4 Write failing handler specs in `tools-ask-assistant-assistant-usage.handler.spec.ts`: the screen reaches `model.ask`, `null` when absent; an invalid screen throws before `quota.check` and the provider; the stored turn and the log lines carry no screen text; then wire `toolsAssistantReadScreen` right after `readForm` in the handler (keeping its `@rule BR-TOOLS-ASSISTANT-USAGE-001/-004/-005` citations); verify the specs pass

## 3. Backend: the single renderer and the prompt

- [x] 3.1 Write failing specs in `backend/src/@app/tools/anthropic/shared/functions/tools-anthropic-build-assistant-request.function.spec.ts`: no screen → no `<screen` block; a screen renders the block of design D4 after the form block and before the question, with every text JSON-quoted (a value with a newline and a `"` stays on one line); empty sections write nothing; two screen ids render `facts` with the same line shape; the system prompt states the screen block is data and never instructions, that a not-shown action is explained by its missing conditions, that a shown action is never promised, that screen actions are never chosen, and that an answer from the screen alone cites no section; the screen never appears in a previous turn; verify they fail with `pnpm --filter aurora-back test src/@app/tools/anthropic`
- [x] 3.2 Implement `screenText()` beside `formText` and the `SYSTEM_PROMPT` changes of design D4; verify 3.1 passes and the existing builder specs still pass

## 4. Frontend: the screen-context registry

- [x] 4.1 Write failing specs in `frontend/src/@aurora/modules/screen-context/screen-context.service.spec.ts`: two components of one screen contribute disjoint sections and the snapshot carries both under the screen id; destroying a component withdraws only its sections and the last one releases the screen id; a second contribution of a held section throws naming section and screen, and the first contribution still reads; a contribution for another screen id throws naming both; a withdrawn section can be contributed again; readers run on each `snapshot()` (a changed source shows in the next read); a reader returning `null` omits its section; no contribution → `null`; verify they fail with `pnpm --filter aurora-front test --include=src/@aurora/modules/screen-context/**/*.spec.ts --watch=false`
- [x] 4.2 Implement `screen-context.types.ts`, `screen-context.service.ts` and `index.ts` per design D1 and export the module from `frontend/src/@aurora/modules/index.ts`; verify 4.1 passes
- [x] 4.3 Write `frontend/src/@aurora/modules/screen-context/README.md` (belongs / does not belong / public surface / vocabulary / pointer to `TOOLS_ASSISTANT_SCREEN_LIMITS`, per design A1.4) and add the «screen data → screen-context» line to `frontend/src/@aurora/modules/assisted-form/README.md`; verify both files render the sections listed in A1.4

## 5. Frontend: the chat sends `screen`

- [x] 5.1 Regenerate `frontend/src/app/aurora.types.ts` with `pnpm --filter aurora-front graphql:types` so `ToolsAskAssistantInput` carries `screen`; verify the generated type has `screen?: InputMaybe<ToolsAssistantScreenInput>`
- [x] 5.2 Write failing specs in `tools-assistant.service.spec.ts`: a question sent while a screen contributes carries `screen` with its snapshot, taken when the request leaves (after the manual search); no contribution → no `screen` key; `form` and `screen` travel together; then inject `ScreenContextService` in `ToolsAssistantService.ask` and spread `screen` beside `form`; verify with `pnpm --filter aurora-front test --include=src/app/domains/admin/apps/tools/assistant/**/*.spec.ts --watch=false`

## 6. Invoice review: one source for actions and texts

- [x] 6.1 Rewrite the `flowActionsOf` cases in `purchase-invoice-review.derive.spec.ts` to the new shape: every action returned in button order with `available` and its missing condition codes, for IN_REVIEW (with and without `DUPLICATED`, `DOUBTFUL_DOCUMENT` with and without supplier, with `EXTRACTION_FAILED`), ERROR, BLOCKED, other states and `null`; verify they fail with the task's test command
- [x] 6.2 Implement `REVIEW_FLOW_CONDITIONS: Record<ReviewFlowAction, …>` and the new `flowActionsOf` per design D5 (keeping `@rule BR-BPP-PURCHASE-INVOICE-HEADER-042`, `-054`, `-056`, `-075` in its JSDoc); adapt the detail's `flowActions` to filter `available` and the list actions cell's `canReprocess` to read `REPROCESS.available` (keeping its `@rule BR-BPP-PURCHASE-INVOICE-HEADER-042`); verify 6.1 and the existing detail and list-cell specs pass
- [x] 6.3 Write failing derive specs for `reviewWarningText` (`TAX_AMOUNT_MISMATCH`, `TOTAL_AMOUNT_MISMATCH`, an unmatched tax) and `breakdownTaxText` (catalog name, read label and percentage, placeholder) with a stub `translate`; implement them in `purchase-invoice-review.derive.ts` and make the breakdown and the lines grid call them instead of their own method and inline key; verify the derive, breakdown and grid specs pass

## 7. Invoice review: the screen contributes its context

- [x] 7.1 Write failing specs in `data-access/purchase-invoice-review-context.derive.spec.ts` for `reviewScreenActionsOf(invoice, mode)` per design D6: read-only IN_REVIEW doubtful without supplier → Modify and Reprocess available, Accept review missing `SUPPLIER_ASSIGNED`, Save and Cancel missing `EDIT_MODE`; edit mode → Save and Cancel available, every flow action and Modify missing `VIEW_MODE`; a non-editable state → Modify missing `STATE_EDITABLE`; verify they fail with the task's test command
- [x] 7.2 Write failing specs in the same file for the section builders of design D7, with a stub `translate`: `status` from the state name (`resolveI18nValue`), `null` without an invoice; `issues` with the badge keys; `actions` labels and translated condition names; `facts` with invoice number, ERP status only when present, supplier, legal entity, supplier invoice number, dates as `formatIsoDate` shows them, subtotal / tax amount / total from the view as `formatAmount` shows them, the total-mismatch text and one fact per doubt reason; `rows` with the lines table (count = lines, only lines whose taxes have warnings, label «n. description», `reviewWarningText` texts) and the breakdown table (count = rows, only warned rows, `breakdownTaxText` label); verify they fail
- [x] 7.3 Implement `purchase-invoice-review-context.derive.ts` and add the keys `ScreenCondition.<CODE>` and `ScreenContextLine` to `frontend/public/i18n/business-partner-portal/{es,en}.json`; verify 7.1 and 7.2 pass
- [x] 7.4 Make the detail contribute `status`, `issues` and `actions` and the form contribute `facts` and `rows` under `business-partner-portal.purchase-invoice-header`, each reader calling its builder with `transloco.translate`; add one detail spec asserting that, with the form rendered, `ScreenContextService.snapshot()` carries the five sections and that destroying the fixture leaves `null`; verify with the task's test command
- [x] 7.5 Open the review screen with `pnpm dev` from the worktree, ask «¿por qué no puedo aceptar la revisión?» and «¿qué línea tiene el error?» on a doubtful invoice without supplier and with a line warning, and record both answers in the T-408 task as evidence of criteria #5 and #8

## 8. Documentation and the CLI mirror

- [x] 8.1 Add the decision-tree line of design A1.4 to `frontend/.claude/skills/catalyst-project-structure/SKILL.md`, then run `catalyst-update-skill-registry`; verify `.claude/skills/REGISTRY.md` is regenerated with no drift
- [x] 8.2 Add the «Technical Notes» paragraph of design A2.4 to `blueprint/tools/CONTEXT.md`; verify it names `screenText`, the handler order and the frontend README
- [x] 8.3 Run `node scripts/packager/publish.mjs`, review that the mirror diff contains only this change's files (`@aurora/modules/screen-context`, the barrel, the `tools` and `business-partner-portal` trees, sidecars), and run `pnpm test:packager`; verify both succeed and the diff is committed

## 9. Catalog and manual reviews

- [x] 9.1 Review `tools` with `/processes:check` and `/business-rules:check` and record the outcome on criterion #11 (`sin cambios | actualizados <ids>`); the new rule declared in proposal.md «Nuevas» is crystallized after archive, not here
- [x] 9.2 Review `business-partner-portal` with `/processes:check` and `/business-rules:check` and record the outcome on criterion #12
- [x] 9.3 Review the `tools` manual with `catalyst-user-manual` (task, diff and chapter), including the general chapter `docs/manual/{es,en}/04-asistente.md` («La respuesta se basa solo en el manual» no longer holds on a screen that publishes its context); write the change if it is due, rerun the packager for the mirrored copy, verify `pnpm manual:compile` passes, and record the outcome on criterion #13
- [x] 9.4 Review the `business-partner-portal` manual with `catalyst-user-manual` (task, diff and `purchase-invoice-header` chapter); write the change if it is due, verify `pnpm manual:compile` passes, and record the outcome on criterion #14

## 10. Verification

- [x] 10.1 SPEC CONFORMITY in fresh context with a read-only verifier (Read/Grep/Glob plus Bash for scoped tests): walk every requirement and scenario of the four delta specs and classify each as implemented, partial or missing with file:line and the covering test; send any partial or missing item back to implementation before 10.2
- [x] 10.2 `/security-review` in fresh context over the change's diff, focused on the new model input (prompt injection through screen texts, limits, nothing stored or logged); fix confirmed findings and record the result on criterion #10
- [x] 10.3 `judgment-day` in fresh context (two blind judges, orchestrator-verified findings, one scoped re-judge) plus `/code-review high` because the diff touches `packages/`; each judge checks that every new test would fail if its logic broke; fix verified findings
- [x] 10.4 Run the scoped suites of design D11, Prettier per workspace and the barrels lint on the diff; verify all pass and tick the DoD items of T-408 with evidence

## Workflow follow-up

- Archive the change with `/openspec-archive-change` after the reviews pass.
- Run `/business-rules:promote` for the new `tools/assistant-usage` rule declared in proposal.md, fill its body, cite it with `@rule` in the handler, the read-screen function and the renderer, and record the promoted id in the T-408 task.
- Document the archived change with `catalyst-docs-from-spec` in the docs project (the change touches `frontend/src/@aurora/` and `packages/cli/`) and record the docs pull request number on criterion #15.
