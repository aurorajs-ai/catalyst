## 1. Usage policies and quota in `tools` (BR-TOOLS-ASSISTANT-USAGE-POLICY, BR-TOOLS-ASSISTANT-USAGE)

TDD is active for every hand-written piece of this group: write the failing test, see it fail, then
the implementation. Runner: `pnpm --filter aurora-back test <path under test>`.

- [x] 1.1 State that the standalone `Tools` package requires Identity (D11), worded like
      `production-planning` / `reporting`: the front banner in `installers/front/tools.ts` (today
      «Tools frontend installed — …»), a back banner in `installers/tools.ts` (it has none today;
      precedent `installers/production-planning.ts`), and the `PACKAGES` comment in
      `packages/cli/src/generator/domain/config.ts`; adjust the installer tests (`pnpm cli:test`).
- [x] 1.2 Write `blueprint/tools/assistant-usage-policy.aurora.yaml` and
      `blueprint/tools/assistant-usage.aurora.yaml` with `catalyst-schema` (D2): policy `roleId`
      many-to-one to `iam/role`, unique, `onDelete: cascade`, `monthlyTokenLimit`; usage `accountId`
      plain id, `period`, `inputTokens`, `outputTokens`, unique `(accountId, period)`, write operations
      excluded, `additionalApis` `tools/assistant-usage/ask-assistant` (mutation) and
      `tools/assistant-usage/get-assistant-status` (query).
- [x] 1.3 Run `catalyst generate` for both modules (back and front), generate the Drizzle migration,
      and reconcile every `.origin` with `catalyst-cli`.
- [x] 1.4 Add the «Assistant» section to the generated `tools.navigation.ts` like the custom-fields
      section (url `/tools/assistant`, permission `tools.assistant.access`, the two modules nested),
      its `navigation.Assistant` keys in en/es, and move the two generated entries inside it.
- [x] 1.5 Add `#region tools.assistant` to `backend/src/@app/tools/tools.seed.ts`: permissions
      `tools.assistant.access` and `tools.assistant.ask` (`roleIds: []`), key-value keys
      `tools.assistant.isEnabled`, `tools.assistant.monthlyTokenCap` (D10). The key values are seeded at boot by `backend/src/@api/tools/tools.seeder.ts`
      (`ToolsSeeder`, registered in `ToolsModule`), without `value` in `conflictUpdateFields`.
- [x] 1.6 Failing tests, then implementation, of the atomic increment in the `assistant-usage`
      repository (`INSERT … ON CONFLICT DO UPDATE`, two concurrent records both added, new period
      creates a row).
- [x] 1.7 Failing tests, then implementation, of `ToolsAssistantQuotaService` (D3): switch off or
      null → `DISABLED`; null cap → no global check; cap reached → `GLOBAL_CAP`; effective limit is the
      maximum among the roles' policies; no policy → no per-account check; limit reached →
      `ACCOUNT_LIMIT`; otherwise `ALLOWED`. Cite `@rule` for both new rules.
- [x] 1.8 Failing tests, then implementation, of `ManualSectionReader` in
      `backend/src/@aurora/modules/manual/` (sections by id filtered by permission; forbidden ids
      dropped), exported by `ManualModule`; the scaffold binds no assistant (D4).
- [x] 1.9 E2E in `backend/test/acceptance/tools/`: policy CRUD under its permissions, duplicate role
      refused, role deletion removes the policy, no write route for usage, section permission seeded.
- [x] 1.10 Update `backend/.claude/skills/catalyst-tools/SKILL.md` with the sixth capability
      (assistant: permission, keys, ports, composition point), then run
      `catalyst-update-skill-registry`.
- [x] 1.11 SPEC CONFORMITY against `tools-assistant-usage-policies`; `/security-review` (new
      permissions, secret key); `judgment-day`; `/code-review high` when `packages/` was touched.

## 2. Assistant, conversations and guided actions

- [x] 2.1 Confirm `add-in-app-user-manual` is archived before this change, so the
      `user-manual-assistant` delta applies to a main spec.
- [x] 2.2 Document the consented artifacts D12 (a) (concepts chapter) and D12 (b)
      (`blueprint/<bc>/manual/actions.yaml`) in `catalyst-user-manual` with their «belongs / does not»
      lists, point to them from `/manual:write`, and run `catalyst-update-skill-registry`.
- [x] 2.3 Failing tests (`pnpm test:manual`), then implementation, of the guided-action compile in
      `scripts/manual/compile.ts`: keys `id`, `route`, `kind`, `tourId`, `label` only (unknown keys
      rejected); route resolved against the navigation tree; tour ids against the compiled tour files;
      declarations in `manual.<lang>.json`; the section reader returns them, permission-filtered.
- [x] 2.4 Write `blueprint/tools/assistant-conversation.aurora.yaml` with `catalyst-schema` (D14):
      `hasTenant: false`, the turn fields, writes excluded, `additionalApis`
      `tools/assistant-conversation/rate-assistant-answer` and
      `tools/assistant-conversation/report-assistant-action`; `catalyst generate` back and front,
      migration, `.origin` reconciled; nest its entry in the «Assistant» section; add
      `tools.assistant.conversationRetentionDays` (NUMBER, 90) to the `#region tools.assistant` key
      values seeded through `TOOLS_KEY_VALUE_SEEDER`.
- [x] 2.5 Failing tests, then implementation, of the two turn updates (D14): only the caller's own
      turn (another account's → not found), reason required when not useful, refined to
      `@Auth('tools.assistant.ask')`.
- [x] 2.6 Failing tests, then implementation, of `ToolsAssistantConversationRetentionService`
      (D14): daily `@Cron` in UTC on the existing `ScheduleModule` registration (import without
      `forRoot`), advisory lock of its own, real `DELETE` older than the key's days, key read on each
      run, `null` deletes nothing, lock not acquired skips. Cite `@rule` for
      BR-TOOLS-ASSISTANT-CONVERSATION.
- [x] 2.7 Failing tests, then implementation, of `ToolsAskAssistantHandler` (D5, D8): quota refusal
      without a provider call; a question longer than `tools.assistant.maxQuestionLength` refused
      first, before the quota and with nothing recorded or stored (`null` = no limit); sections and
      actions filtered; usage recorded also for a declined
      question; nothing recorded on a provider error without usage; unknown or forbidden actions
      dropped; citations limited to sent ids; a turn stored with question, answer, coverage, sent and
      cited ids, tokens and offered actions; no question or answer text in any log call. Refine the
      scaffolded resolver and controller to `@Auth('tools.assistant.ask')` with
      `catalyst-handler-composer`. Translated `tools.error.assistant*` messages in backend i18n.
- [x] 2.8 Model port `ToolsAssistantModel` (`TOOLS_ASSISTANT_MODEL`) in the `assistant-usage`
      domain, the first provider submodule at `@app/tools/<provider>/` (own barrel), and the
      composition point `backend/src/@config/tools-assistant/tools-assistant.providers.ts` spread
      into the `tools` module, following `catalyst-provider-composition`. The adapter reads the key
      and the model id (`tools.assistant.model`, STRING, seeded `claude-haiku-5-5`) through key-value and returns token usage and the declared `coverage` (an unknown value is a
      provider error with its usage recorded).
- [x] 2.9 On-demand adapter contract suite, outside CI (D13): the questions the compiled manual supports (about 30 today) with expected
      cited sections, action ids and coverage; out-of-scope questions expected `NOT_FOUND`; in-scope
      questions expected `ANSWERED`; a retrieval check reported apart; a candidate-count comparison
      (accuracy vs input tokens); an instruction-ablation mode. Document the three failure layers and
      the «too much» direction with the fix each signal points at, beside the suite.
- [x] 2.10 E2E in `backend/test/acceptance/tools/` with a fake model: 401, 403 without
      `tools.assistant.ask`, forbidden sections and actions dropped, refusal without provider call
      when disabled or over quota, usage recorded, turn stored, provider key absent from every
      response; conversations: 403 without `tools.assistantConversation.get` (also when holding
      `tools.assistant.access`), no write route, rating another account's turn refused, a purge
      removes turns older than the retention.
- [x] 2.11 Packager and installers: the `tools` composition point and the chat mount are stripped
      from the scaffold and restored by the `tools` / Identity installers; `pnpm cli:test` and
      `pnpm test:packager` green; the scaffold without `tools` has no assistant operation.
- [x] 2.12 From `frontend/`, install `ng g @spartan-ng/cli:ui --name=message`, `message-scroller`,
      `bubble` and `trace` (CLI 1.9.0 ships all four; measured). The steps render with `hlm-trace`
      (D7).
- [x] 2.13 Failing tests (`pnpm --filter aurora-front test --include='**/tools/assistant*/**'`), then
      implementation, of `ToolsAssistantService` and the chat (D7): launcher only with permission and
      switch on; empty state with example questions that ask; steps while pending; jump-to-latest
      button; no backdrop and page clicks reach the page; minimize keeps the conversation; Escape
      collapses; citation opens the help sheet on the chapter; hidden while `isTourRunning` and
      restored after; useful / not useful with a reason sends the rating once per answer.
- [x] 2.14 Failing tests, then implementation, of `ToolsGuidedActionRunner` (D8): navigate, open the
      creation route per detail mode, start the declared tour once the route is active only when the
      user chose the guide, never call a
      mutation; reports the opened action and the completed tour on the turn. Expose
      `isTourRunning` from the T-327 tour runner.
- [x] 2.15 Mount the chat in `frontend/src/app/domains/admin/layout/layout.component.ts` beside
      `<au-manual-help-panel />`.
- [x] 2.16 SPEC CONFORMITY against `tools-assistant-guided-actions`, `tools-assistant-chat`,
      `tools-assistant-conversations` and `user-manual-assistant`; `/security-review` covering the
      new endpoints, the secret, the data sent to a provider and the conversation store (its own read
      permission, owner-only rating, retention deletes for real, no conversation text in logs);
      `judgment-day`; `/code-review high` when `packages/` was touched.

## 3. Adapt to the new manual structure (T-338.4, D16)

- [x] 3.1 Merge `origin/main` into the branch and resolve the conflicts of `scripts/manual/compile.ts`
      and its test, `manual-tour-runner.service(.spec).ts`, `manual.service.ts`, the
      `catalyst-user-manual` skill and their packager mirrors, keeping `actions.yaml`, the `actions`
      field, `isFailureLogged` on `manualSearch`, `tourById` and `replayWhenRendered`. The compiler
      emits `actions` on every section (empty when the chapter declares none) and the compiled manual
      is regenerated, so the reader needs no guard against a missing field.
- [x] 3.2 Failing tests (`node --test` via `tsx` on `scripts/manual/compile.test.ts`), then
      implementation, of `links` on each compiled section: anchored link to a section id, link
      without anchor to a chapter id, compile error naming the file and the link when the target does
      not exist. Run it on every chapter of `main` and fix the broken links it finds at their source.
- [x] 3.3 Failing tests (`pnpm --filter aurora-back test src/@aurora/modules/manual/`), then
      implementation, of the one-hop expansion in `ManualSectionReader` (D16 table): after the cap on
      the searched ids, in link order, same permission filter, no repeats, no second hop.
- [x] 3.4 Failing tests (`pnpm --filter aurora-back test src/@app/tools/`), then implementation, of
      `screen`, `route` and `linkedFrom` in the request each adapter sends, and one line of the system
      prompt that reads a linked common section as the steps of the screen that linked it.
- [x] 3.4b Failing tests, then implementation, of the optional `route` of `manualSearch` (backend
      handler and engine, GraphQL input, frontend client): the hits of that route first, the others
      after, nothing dropped; the assistant chat sends the current route, the help sheet does not.
- [x] 3.5 `create-key-value` points to the tour `general.form`; the compiler rejects a `tourId` that
      no compiled tour has; the guided-action runner starts it (frontend tests of the runner).
- [x] 3.6 Update `backend/test/assistant-contract/questions.es.json` to the new manual: replace the
      ids of removed sections, set `expectedActionIds` of «¿Cómo creo una clave-valor nueva?» to
      `create-key-value`, and add at least one question of each type (common action of a screen,
      field or action of one screen, process across screens such as `iam.account` «Dar acceso a una
      persona a la aplicación»). Run the paid suite only after the owner says which provider key to
      use.
- [x] 3.7 Packager mirror (`node scripts/packager/publish.mjs`) and `pnpm --dir packages/cli lint`
      before the push; SPEC CONFORMITY against the D16 requirement of `user-manual-assistant`;
      `/security-review` (the expansion is a permission boundary); `judgment-day`; `/code-review
      high` when `packages/` was touched.

## 4. Business rules

- [x] 4.1 After `/opsx:archive`, run `/business-rules:promote` for the four new rules in
      `blueprint/tools/business-rules/`, then `pnpm br:generate && pnpm br:validate`.
