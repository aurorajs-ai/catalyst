## Context

See proposal.md — Why. Current state that shapes the approach:

- Both lists are fully CLI-generated from `blueprint/tools/assistant-usage.module.yaml` and
  `blueprint/tools/assistant-conversation.module.yaml`. A `type: id` property with no `relationship`
  produces no list column, so the only way to show a column without hand-written front code is a
  property the generator already renders (a `varchar`).
- The account arrives in the ask flow only through the token: the GraphQL resolver
  (`@api/tools/assistant-usage/resolvers/tools-ask-assistant-assistant-usage.resolver.ts:26-34`) and
  the REST controller (`@api/tools/assistant-usage/controllers/tools-ask-assistant-assistant-usage.controller.ts:31-39`)
  map `@CurrentAccount() currentAccount: AuthenticatedAccount` into
  `ToolsAskAssistantPrincipal { accountId, roleIds, permissions }`
  (`@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:61-65`).
  `AuthenticatedAccount.username` is a non-null `string`
  (`@aurora/modules/authentication/domain/ports/account-loader.port.ts:22-26`); `email` and `user`
  are nullable (a SERVICE account has neither).
- Two write paths, both inside the ask handler:
  - **Usage ledger**: `ToolsAssistantQuotaService.record(accountId, usage)`
    (`@app/tools/assistant-usage/application/quota/tools-assistant-quota.service.ts:75-80`) calls
    `ToolsDrizzleAssistantUsageRepository.increment({ accountId, period, inputTokens, outputTokens })`
    (`@app/tools/assistant-usage/infrastructure/drizzle/tools-drizzle-assistant-usage.repository.ts:42-76`,
    inside the `#region AI customizations` of a generated file), a single
    `INSERT … ON CONFLICT (account_id, period) DO UPDATE`. The handler calls `record` from two
    places: after a successful provider call (handler line 153) and from `askModel` when a provider
    error carries usage (handler line 281, where only `accountId` is passed in today).
  - **Conversation turn**: the handler builds a `ToolsCreateAssistantConversationInput`
    (handler lines 167-181) and stores it through `ToolsCreateAssistantTurnService.main`
    (`@app/tools/assistant-conversation/application/create-turn/tools-create-assistant-turn.service.ts:14-19`),
    which calls the generated repository `create`. No change is needed in that service: the new
    property travels inside the generated input type.
- Hand-edited generated files that a `--force` regen will turn into `.origin` pairs: the usage
  repository (`increment` region), the ask resolver and controller (principal mapping). The ask
  handler, the quota service and the create-turn service carry no `@aurora-catalyst-generated`
  header.

## Goals / Non-Goals

**Goals:**

- Show a human-readable account label in both lists with zero hand-written front code.
- Keep `tools` free of any `iam` import and of any cross-BC read, at write and at read time.

**Non-Goals:**

- Backfilling `accountUsername` on existing rows (no measured need; YAGNI).
- Keeping old conversation turns in sync with a later username change.
- Changing `front.displayField` of either module, adding an index on the new column, or exposing
  the label anywhere other than the two lists, the generated detail forms and their API types. The
  forms and the generated create/update input types carry the field as generator output; no
  mutation consumes those inputs, so nothing can write it from a client.

## Decisions

### D1 — A snapshot property, written from the token (option B, approved)

`accountUsername: varchar(128), nullable` in both YAMLs, placed right after `accountId`. Length 128
matches `iam/account.username` (`blueprint/iam/account.module.yaml:55-61`). Nullable because rows
written before the change have no value and are not backfilled. Precedents for a display copy beside
a plain account id: `blueprint/message/inbox.module.yaml:70-78` (`accountCode`) and
`blueprint/auditing/side-effect.module.yaml:72-86` (`email`). The `accountId` descriptions are updated
to point at the new property; `accountUsername` documents that it is a snapshot from the token, why
(the only never-null human-readable value, no `iam` coupling) and its staleness semantics per
module (D3, D4).

Alternatives (discarded by the user after comparison):

- **A) YAML relation to `IamAccount` with `avoidConstraint: true`** (precedent
  `blueprint/automation/state-machine-history.module.yaml:69-80`). The generated Drizzle schema and
  field schema of `tools` would import `iam` (HR-BRIDGES-004 named relation), contradicting the
  reason documented on `accountId`; and the column turns empty as soon as the account is deleted,
  exactly the rows whose tokens the ledger deliberately keeps.
- **C) A consumer-side read port `findByIds` + list enrichment + custom front cell.** No precedent
  in the repo (no `@ResolveField`, no list enrichment anywhere), needs batching to avoid N+1 with a
  page size of «All» (10000 rows), and is far more hand-written code on both stacks for a label.

### D2 — The principal carries the username

`ToolsAskAssistantPrincipal` gains `accountUsername: string`. Both transports set it from
`currentAccount.username`, identically, beside `accountId` (HR-FLOWS-001: the transports only map,
the single handler decides). The name mirrors the stored property, not `AuthenticatedAccount`, so
the handler copies `principal.accountUsername` into the turn and the ledger without renaming. During
an impersonation `currentAccount` is the impersonated account, so `accountId` and `accountUsername`
stay consistent with each other.

### D3 — The ledger refreshes the label on every increment

`ToolsAssistantQuotaService.record` takes the account as `{ id, username }` instead of a bare id:
`record(account: { id: string; username: string }, usage)`. The quota service does not import the
handler's principal type (the handler depends on the quota service, not the reverse). Both handler
call sites pass `{ id: principal.accountId, username: principal.accountUsername }`; `askModel`
therefore receives the principal (or that account object) instead of the bare `accountId`.

`increment` takes `accountUsername: string` and writes it in `values(...)` and in the
`onConflictDoUpdate.set` as `excluded.account_username`. It stays ONE statement
(HR-PERSISTENCE-001): no read of the row, no second write. Two concurrent increments of the same
account carry the same token username, so the last one winning is harmless. Consequence: a usage
row shows the username of its latest call, and a renamed account's current month refreshes on its
next question; a past month keeps the last username it saw.

`record` keeps `@rule BR-TOOLS-ASSISTANT-USAGE-001`; the rule's statement is unchanged (mantiene).

### D4 — The turn freezes the label

The handler sets `accountUsername: principal.accountUsername` in the `ToolsCreateAssistantConversationInput`
it already builds. Turns are never rewritten with a newer username: a turn records who asked, as
they were called then. That staleness is the accepted cost of D1.

### D5 — Regeneration, reconciliation and migration

Edit both YAMLs, `pnpm cli:build`, then
`catalyst generate back module --name=tools/<module> --force` and
`catalyst generate front module --name=tools/<module> --force` for `assistant-usage` and
`assistant-conversation`. Reconcile each `.origin` one file at a time (`catalyst origin diff`), by
relevance first (`catalyst-cli` skill): adopt only the `accountUsername` hunks; keep the
`increment` region and the principal mapping of the transports; reject drift. Revert the three
BC-scope files (`tools.seed.ts`, `tools.navigation.ts`, `tools-icons.providers.ts`) unless a hunk
provably belongs to this change. Then `pnpm db:generate --name add-account-username-to-assistant-lists`
(two nullable `ADD COLUMN`, no data statement) and `pnpm db:check`.

HR-CODEGEN-001: hand edits to generated files survive through the `.origin` merge; none is
re-applied blindly. HR-BRIDGES-004: the regenerated `tools` schemas import nothing from `iam`.

### D6 — Front: generated column only

The generator renders a nullable varchar as a plain text column (searchable, filterable, sortable,
exportable per the template). No custom cell, no `relation` entry. Labels come from the generated
i18n keys in `frontend/public/i18n/tools/{en,es}.json` (`AccountUsername`); the Spanish label is
corrected by hand to «Cuenta» if the generator emits the English one.

### D7 — Test strategy

TDD applies to the hand-written backend logic only; the CLI-generated files (`@aurora-catalyst-generated`)
are not TDD'd. Runner: `pnpm --filter aurora-back test <file>` scoped to each spec:

- `tools-drizzle-assistant-usage.repository.spec.ts` (SQL recorder, no database): the upsert carries
  `account_username` in the inserted values AND in the `DO UPDATE SET`, still in one statement.
- `tools-assistant-quota.service.spec.ts`: `record` forwards the username to `increment`.
- `tools-ask-assistant-assistant-usage.handler.spec.ts`: the stored turn carries the principal's
  username; `record` receives it on the success path and on the provider-error-with-usage path; a
  payload carrying `accountUsername` does not change what is stored.

Each test must fail if the username is dropped at its link. The acceptance specs
`backend/test/acceptance/tools/assistant-usage-increment.e2e-spec.ts` (calls `increment`) and
`assistant-ask.e2e-spec.ts` (real token whose account has a `username`) are updated so they compile,
and the second asserts the stored `account_username` of the usage row and the turn
(`pnpm --filter aurora-back test:e2e <file>`). Front: the task's command
`pnpm --filter aurora-front test --include=src/app/domains/admin/apps/tools/assistant-*/**/*.spec.ts --watch=false`
is run as a regression check; today no spec exists under those folders, so the front is verified by
the build (`pnpm --filter aurora-front build`) and by opening both lists.

## Risks / Trade-offs

- [Old turns show a previous username after a rename] → Accepted (D4); the immutable `accountId`
  still identifies the account.
- [Existing rows show an empty account column] → Accepted; the usage row of the current month fills
  in on the account's next question, old turns age out with the retention period.
- [A `--force` regen silently drops the `increment` region or the principal mapping] → Reconcile per
  file with `catalyst origin diff`; the repository and handler unit specs fail if the username link
  is lost.
- [The regen revives unrelated BC-scope entries or duplicates permissions] → Revert the three
  BC-scope files; the `catalyst-regen-review` hook blocks duplicate permissions.
- [The front test command matches no spec file] → Treated as a verification step, not as the proof;
  the build and the manual check of both lists close it.

## Migration Plan

One Drizzle migration adds `account_username varchar(128) NULL` to `tools_assistant_usage` and
`tools_assistant_conversation`; it runs at boot (`DATABASE_MIGRATE_ON_BOOT`) or with
`pnpm db:migrate`. No backfill. Rollback: revert the commit and drop the two columns; no other data
depends on them.
