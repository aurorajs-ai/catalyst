## 1. Backend: window read service

- [x] 1.1 Write the failing spec `backend/src/@app/tools/assistant-conversation/application/get-window/tools-get-assistant-conversation-window.service.spec.ts` (repository mocked): the statement carries `accountId` and `conversationId` from the arguments, orders by `rowId desc` with `limit` = size; rows returned newest-first come back oldest-first mapped to `{ question, answer }` only. Verify it fails: `pnpm --filter aurora-back test src/@app/tools/assistant-conversation/application/get-window/`
- [x] 1.2 Implement `ToolsGetAssistantConversationWindowService.main(accountId, conversationId, size)` in `get-window/tools-get-assistant-conversation-window.service.ts`, register it in `ToolsAssistantConversationServices` and export it from the module barrel `index.ts` (HR-BARRELS-005). Verify the 1.1 spec passes with the same command.

## 2. Backend: model port and Anthropic request

- [x] 2.1 Write the failing spec `tools-anthropic-build-assistant-request.function.spec.ts`: empty `previousTurns` gives exactly one `user` message; two turns give `user, assistant, user, assistant, user` in order with the bare question and answer texts; the system prompt is first and identical whatever the turns. Verify it fails: `pnpm --filter aurora-back test src/@app/tools/anthropic/`
- [x] 2.2 Add `ToolsAssistantModelTurn` and the required `previousTurns` field to `ToolsAssistantModelInput` in `assistant-usage/domain/tools-assistant-model.port.ts`; map the turns to alternating messages in `tools-anthropic-build-assistant-request.function.ts` and add the one constant system-prompt line (prior messages only disambiguate the question; answer only from the current sections). Verify `pnpm --filter aurora-back test src/@app/tools/anthropic/` passes and `pnpm --filter aurora-back build` type-checks every `ToolsAssistantModelInput` caller (no `as unknown as`, HR-ACL-001).

## 3. Backend: ask handler

- [x] 3.1 Extend `tools-ask-assistant-assistant-usage.handler.spec.ts` with failing cases: the window service receives `principal.accountId`, `payload.conversationId` and `MAX_ASSISTANT_PREVIOUS_TURNS`, and its result reaches `model.ask` as `previousTurns`; a question refused by length or quota never calls the window service. Verify they fail: `pnpm --filter aurora-back test src/@app/tools/assistant-usage/`
- [x] 3.2 In the handler, export `MAX_ASSISTANT_PREVIOUS_TURNS = 5` beside `MAX_ASSISTANT_SECTIONS`, read the window after `assertAllowed` and before `askModel`, and pass the turns field by field as `previousTurns`. Add the `@rule BR-TOOLS-ASSISTANT-USAGE-003` JSDoc citation to the function that implements it, using the id reserved in 8.1. Verify `pnpm --filter aurora-back test src/@app/tools/assistant-usage/` passes.
- [x] 3.3 Extend `backend/test/acceptance/tools/assistant-ask.e2e-spec.ts` with: a second question carries the first turn; `OTHER_ASKER_ID` with `ASKER_ID`'s `conversationId` sends no previous turns; more than N stored turns sends only the last N oldest first; turns of another conversation of the same account are absent. Verify with `pnpm --filter aurora-back test:e2e` scoped to that file (shared database; read the file header before running).

## 4. Frontend: new conversation

- [x] 4.1 Write the failing cases in `frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.spec.ts`: `newConversation()` empties `messages`; the next `ask` sends a different `conversationId`; `isAvailable()` and `isOpen()` stay true; no status query is issued; the existing account-switch test still guards `reset()`. Verify they fail with `pnpm --filter aurora-front test --include <that spec>`.
- [x] 4.2 Add public `newConversation()` to `tools-assistant.service.ts` and make `reset()` call it after its own state clearing. Verify the 4.1 spec passes, including the account-switch test.
- [x] 4.3 Write the failing cases in `tools-assistant-chat.component.spec.ts`: the header button calls `newConversation()` and is disabled while `isPending()` or `steps()` is not empty. Verify they fail with the scoped `--include` command.
- [x] 4.4 Add the icon-only ghost button («Nueva conversación», lucide icon in `provideIcons`) beside the minimize button in `hlmCardAction`, and the key `tools.assistant.NewConversation` in `frontend/public/i18n/tools/{es,en}.json`. Verify the 4.3 spec passes.

## 5. Frontend: chat stacking above the dialog backdrop

- [x] 5.1 Write the failing case in `tools-assistant-chat.component.spec.ts`: with the chat open, opening a Spartan dialog through the real `Dialog` leaves the chat's overlay host as the last child of `.cdk-overlay-container`, after the dialog's backdrop; with the chat collapsed nothing moves. Verify it fails with the scoped `--include` command.
- [x] 5.2 Subscribe in the chat component to `inject(Dialog).afterOpened` with `takeUntilDestroyed` and, when `assistant.isOpen()`, `appendChild` the chat's overlay host (parent of the closest `.cdk-overlay-pane` of its `hlm-popover-content`) to the end of its container. No `z-index`, no defensive fallback. Verify the 5.1 spec passes.

## 6. Generator: dialog flag, template and generated lists

- [x] 6.1 Run `pnpm --dir packages/cli install` once, then write the failing `packages/cli/test/codegen/frontend/dialog-close-on-outside-emission.test.ts`, modelled on `dialog-autofocus-emission.test.ts`: dialog mode emits `closeOnOutsidePointerEvents="false"` on the `<hlm-dialog>`; view mode emits no dialog. Verify it fails with `pnpm cli:test`.
- [x] 6.2 Add `closeOnOutsidePointerEvents="false"` to the `<hlm-dialog>` of `packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta` and update the two golden fixtures (`baseline-dialog-list.component.ts.golden` and its lock golden) under `packages/cli/test/generator/handlers/__fixtures__/excluded-{create,api-ui}-baseline/dialog-mode/`. Verify `pnpm cli:test` passes.
- [x] 6.3 Edit directly the 27 generated `*-list.component.ts` under `frontend/src/app/domains/admin/apps/` that emit the dialog (precedent: commit `4e21e0b17`, `@aurora-catalyst-generated` files are not TDD'd), adding the same attribute. Verify with `grep -rL closeOnOutsidePointerEvents` over the files containing `<hlm-dialog` returning none, and `pnpm --filter aurora-front build` compiling.

## 7. Packager refresh and formatting

- [x] 7.1 Run `node scripts/packager/publish.mjs` so the mirrored `tools` package (backend and frontend) and the 25 package list components carry the changes; never edit `packages/cli/src/templates/{backend,frontend}/packages/` by hand. Verify `git diff --stat` shows those mirrors changed and `pnpm test:packager` passes.
- [x] 7.2 Run Prettier from inside each touched workspace (`backend`, `frontend`, `packages/cli`) on the changed files. Verify `prettier --check` on them passes and the touched specs still pass.

## 8. Business rule and process checks

- [x] 8.1 Reserve `BR-TOOLS-ASSISTANT-USAGE-003` for the rule the proposal declares in «Business rules affected» (statement in Spanish: only the question and answer of the last N turns, always filtered by the token account and the `conversationId`; another account's `conversationId` returns no turns; never summarised or compacted). The rule is NOT written now: per `catalyst-business-rules-guard` workflow A step 5.a and convention 8 it is created by `/business-rules:promote` after archive (10.1), which assigns the next id and would duplicate a rule written before it. Verified: the catalog ends at USAGE-002, so promote assigns 003, matching the `@rule` citation in the handler (orphan until promote; `br:validate:citations` is advisory); `pnpm br:validate` reports 0 errors and 0 warnings.
- [x] 8.2 Run `/business-rules:check` for `tools` and `/processes:check` for `tools`. Verify the first reports no contradiction with BR-TOOLS-ASSISTANT-USAGE-001/002, BR-TOOLS-ASSISTANT-CONVERSATION-001 and BR-IAM-ACCOUNT-009, and the second reports no change to `tools.set-up-custom-field`.

## 9. Verification

- [x] 9.1 Browser verification on the running app (`pnpm dev` from the worktree, open the frontend URL it prints): on `iam/tenant` create dialog with the chat open, click and type in the chat; the dialog stays open and «Nombre» keeps its value. Cancel, X and Escape still close the dialog. «Nueva conversación» empties the chat and the assistant stays on. Record whether a follow-up such as «quiero express» answers or returns `NOT_FOUND` (measurement only, no fix).
- [x] 9.2 Real-model follow-up quality: covered by the 9.1 browser measurement (dev backend, real model, plain-text history): «¿Cómo creo un tenant?» then «¿y el código lo puedo cambiar después?» answered about the tenant code and cited the tenant edit sections, no NOT_FOUND. The contract suite has no follow-up case (`questions.es.json` and the harness send single questions); extending it (optional `previousTurns` per row, fixed prior answers, passed to the production builder) waits for a measured follow-up failure or a change to the prompt or section selection.
- [x] 9.3 SPEC CONFORMITY, in FRESH context by a read-only verifier (Read/Grep/Glob plus Bash for scoped tests, never edits code, not the implementer): walk every requirement and scenario of the three delta specs (`user-manual-assistant`, `tools-assistant-chat`, `frontend-module-generator`) and classify each as implemented, partial or missing with file:line and covering test; checked boxes are not evidence. Anything partial or missing returns to implementation before 9.4.
- [x] 9.4 `/security-review` over the diff in FRESH context (the change reads account-scoped data through a token-derived `accountId`, an authorization and data boundary); fix confirmed findings before 9.5.
- [x] 9.5 FINAL verification in FRESH context: `judgment-day` with two blind judges (data boundary touched), orchestrator verifies every severe finding, fix, one scoped re-judge; add `/code-review high` because the diff touches `packages/`. It must judge test quality: each new test would fail if the logic it covers broke.

## 10. After archive

- [x] 10.1 After `/opsx:archive`, run `/business-rules:promote` to crystallize the rule declared in the proposal's «Business rules affected» into the catalog.
