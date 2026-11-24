## 1. Schema (YAML)

- [x] 1.1 Add `accountUsername` (`varchar`, `maxLength: 128`, `nullable: true`, no index) right after `accountId` in `blueprint/tools/assistant-usage.module.yaml`, with a description stating it is a snapshot of the token's username refreshed on every increment, why username (never null, SERVICE accounts have no email/user) and why a copy (no `iam` coupling); update the `accountId` description to point at it. Verify with the `catalyst-schema` checklist (description explains WHY, field order, 128 = `iam/account.username`).
- [x] 1.2 Same property in `blueprint/tools/assistant-conversation.module.yaml`, described as frozen when the turn is stored (a later rename does not change old turns); update the `accountId` description. Verify as in 1.1.

## 2. Regeneration and migration

- [x] 2.1 `pnpm cli:build`, then `catalyst generate back module --name=tools/assistant-usage --force` and `--name=tools/assistant-conversation --force`; verify with `catalyst origin list --json` and `git status` that the Drizzle schemas, field schemas, DTOs and GraphQL schema of both modules carry `accountUsername` and that `backend/src/@api/graphql.ts` exposes it on `ToolsAssistantUsage`, `ToolsAssistantConversation` and `ToolsCreateAssistantConversationInput`.
- [x] 2.2 `catalyst generate front module --name=tools/assistant-usage --force` and `--name=tools/assistant-conversation --force`; verify the `accountUsername` column in `assistant-usage.columns.ts` and `assistant-conversation.columns.ts`, the field in both front GraphQL field lists, and the `AccountUsername` key in `frontend/public/i18n/tools/{en,es}.json` (Spanish label «Cuenta», English «Account»; fix by hand if the generator emits another text).
- [x] 2.3 Reconcile every `.origin` ONE file at a time with `catalyst origin diff <path>` (relevance first, per `.claude/skills/catalyst-cli/SKILL.md`): adopt only the `accountUsername` hunks; keep the `#region AI customizations` of `tools-drizzle-assistant-usage.repository.ts` and the principal mapping of the ask resolver and controller; reject drift. Revert `tools.seed.ts`, `tools.navigation.ts` and `tools-icons.providers.ts` unless a hunk provably belongs to this change. Verify `catalyst origin list` is empty and `git diff` holds no unrelated hunk.
- [x] 2.4 `pnpm db:generate --name add-account-username-to-assistant-lists`; verify the new `migration.sql` holds exactly two nullable `ADD COLUMN "account_username" varchar(128)` (one per table) and no data statement, and `pnpm db:check` exits 0.

## 3. Ledger writes the username (TDD)

- [x] 3.1 RED — in `tools-drizzle-assistant-usage.repository.spec.ts`, add a test that `increment({ accountId, accountUsername, period, inputTokens, outputTokens })` issues ONE statement whose inserted values include `account_username` and whose `DO UPDATE SET` assigns it from `excluded.account_username`; run `pnpm --filter aurora-back test src/@app/tools/assistant-usage/infrastructure/drizzle/tools-drizzle-assistant-usage.repository.spec.ts` and see it fail.
- [x] 3.2 GREEN — add `accountUsername: string` to `increment` inside its `#region AI customizations`, written in `values` and refreshed in `onConflictDoUpdate.set` (single statement, HR-PERSISTENCE-001); the 3.1 test passes.
- [x] 3.3 RED — in `tools-assistant-quota.service.spec.ts`, change the record test so `record({ id, username }, usage)` must call `increment` with `accountUsername: username` and the current UTC period; run `pnpm --filter aurora-back test src/@app/tools/assistant-usage/application/quota/tools-assistant-quota.service.spec.ts` and see it fail.
- [x] 3.4 GREEN — change `ToolsAssistantQuotaService.record` to take `account: { id: string; username: string }`, keeping its `@rule BR-TOOLS-ASSISTANT-USAGE-001` JSDoc citation; the 3.3 test passes.

## 4. Principal and turn carry the username (TDD)

- [x] 4.1 RED — in `tools-ask-assistant-assistant-usage.handler.spec.ts`, give the test principal an `accountUsername` and assert: (a) the stored turn carries it; (b) `quota.record` receives `{ id: ACCOUNT_ID, username }` on the success path, on the declined-question path and on the provider-error-with-usage path; (c) a payload carrying `accountUsername: 'attacker'` stores the principal's username. Run `pnpm --filter aurora-back test src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.spec.ts` and see it fail.
- [x] 4.2 GREEN — add `accountUsername: string` to `ToolsAskAssistantPrincipal`; set `accountUsername: principal.accountUsername` in the turn input; pass `{ id: principal.accountId, username: principal.accountUsername }` to both `quota.record` calls (`askModel` receives the account instead of the bare id). Keep the class `@rule BR-TOOLS-ASSISTANT-USAGE-001` citation. The 4.1 tests pass and the rest of the handler spec stays green.
- [x] 4.3 Map `accountUsername: currentAccount.username` in `tools-ask-assistant-assistant-usage.resolver.ts` and `tools-ask-assistant-assistant-usage.controller.ts`, identically and beside `accountId` (HR-FLOWS-001; generated transports, no TDD); verify `pnpm --filter aurora-back build` compiles with no `as unknown as` (HR-ACL-001).

## 5. Acceptance specs

- [x] 5.1 Update `backend/test/acceptance/tools/assistant-usage-increment.e2e-spec.ts` to pass `accountUsername` to `increment` and assert the row's `account_username` is the last call's value after two increments with different usernames; run `pnpm --filter aurora-back test:e2e test/acceptance/tools/assistant-usage-increment.e2e-spec.ts` (it applies the migration to the shared database: check the run path is this worktree).
- [x] 5.2 Extend `backend/test/acceptance/tools/assistant-ask.e2e-spec.ts` to assert that, after a successful ask, the usage row and the turn of the account hold its `iam_account.username`; run `pnpm --filter aurora-back test:e2e test/acceptance/tools/assistant-ask.e2e-spec.ts`.

## 6. Manual, processes and business rules review

- [x] 6.1 Run `/processes:check` over the branch and record the outcome (expected `sin cambios`: no screen added or reordered) in the T-400 acceptance criterion #4.
- [x] 6.2 Run `/business-rules:check` over the branch and record the outcome (expected `sin cambios`: BR-TOOLS-ASSISTANT-USAGE-001, BR-TOOLS-ASSISTANT-USAGE-POLICY-001, BR-TOOLS-ASSISTANT-CONVERSATION-001 and BR-IAM-ACCOUNT-009 kept) in criterion #4.
- [x] 6.3 Review the `tools` manual with `.claude/skills/catalyst-user-manual/SKILL.md` against the task, the diff and the chapters: add the account column to `blueprint/tools/manual/{es,en}/assistant-usage.md` and `assistant-conversation.md` (column table and list sentence; note that rows recorded before the change show it empty and that a turn keeps the name the account had when it asked). Verify `pnpm manual:compile` passes and record the outcome in criterion #5.

## 7. Verification

- [x] 7.1 Run the task's front command `pnpm --filter aurora-front test --include=src/app/domains/admin/apps/tools/assistant-*/**/*.spec.ts --watch=false` and `pnpm --filter aurora-front build`; then start `pnpm dev` from this worktree, open «Consumo» and «Conversaciones», ask one question and verify both lists show the username in the account column (acceptance criteria #1 and #2).
- [x] 7.2 Verify acceptance criterion #3: `grep -rn "@app/iam\|@api/iam\|iam_account\|iamAccount" backend/src/@app/tools/assistant-usage backend/src/@app/tools/assistant-conversation backend/src/@api/tools/assistant-usage backend/src/@api/tools/assistant-conversation` returns nothing, and no port or `@bridges` file was added.
- [x] 7.3 SPEC CONFORMITY — in FRESH context, a READ-ONLY verifier (not the implementer) walks every requirement and scenario of `specs/tools-assistant-usage-policies/spec.md` and `specs/tools-assistant-conversations/spec.md` and classifies each as implemented, partial or missing with evidence (file:line and covering test); checked boxes do not count. Any partial or missing item returns to implementation before 7.4.
- [x] 7.4 SECURITY — `/security-review` over the change's diff in FRESH context, not by the implementer: the principal built from the token is the data boundary that BR-IAM-ACCOUNT-009 protects. Fix confirmed findings before 7.5.
- [x] 7.5 FINAL — `judgment-day` (two blind judges, orchestrator verifies every severe finding, fix, one scoped re-judge) in FRESH context, not by the implementer; the judges also check that each new test fails if the username link it covers is broken.
