## Why

The admin lists «Assistant usage» and «Assistant conversations» do not say which account each row
belongs to: `accountId` is a plain `id` with no relationship to `iam` on purpose (a deleted
account's tokens keep counting toward the month's total, and `tools` takes no coupling to the `iam`
account table), so the generator emits no column for it. An administrator watching the cost of the
assistant, or a manual owner reviewing a bad answer, cannot tell whose row it is.

## What Changes

- Add the property `accountUsername` (`varchar(128)`, nullable) to `blueprint/tools/assistant-usage.module.yaml`
  and `blueprint/tools/assistant-conversation.module.yaml`: a snapshot of the account's username taken
  from the authenticated token when the row is written. Username is the one human-readable value of
  an account that is never null (a SERVICE account has no email and no user).
- The ask flow's principal (`ToolsAskAssistantPrincipal`), built by the GraphQL resolver and the
  REST controller from `@CurrentAccount()`, also carries the account's username.
- The usage ledger's atomic increment writes the username on insert and refreshes it on every
  increment of the `(account, period)` row, so a usage label follows a username change on the next
  question.
- The conversation turn stores the username of the token that asked.
- Regenerate both modules with the catalyst CLI: the column appears in both lists, the Drizzle
  schemas, field schemas, DTOs and GraphQL types gain the field, and a Drizzle migration adds the two
  nullable columns.
- Update the descriptions of both `accountId` properties and describe `accountUsername` (snapshot,
  why, accepted staleness).
- Existing rows keep `accountUsername = null`; there is no backfill.
- `tools` imports no `iam` code and gains no cross-BC port or read.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `tools-assistant-usage-policies`: the usage ledger entry also records the account's username taken
  from the token, refreshed on every increment, and the usage screen shows it.
- `tools-assistant-conversations`: every stored turn also records the username of the token's
  account at the time of the question, and the conversations screen shows it.

## Processes affected

None. `blueprint/tools/processes.yaml` declares only `tools.set-up-custom-field`; the change adds a
column to two read-only screens and changes no sequence of screens.

## Business rules affected

- `BR-TOOLS-ASSISTANT-USAGE-001` — mantiene. Every call that reached the provider is still recorded
  for the token's account (case 14: no client data names the account); the username written beside
  it also comes from the token. `record` keeps its `@rule` citation.
- `BR-TOOLS-ASSISTANT-USAGE-POLICY-001` — mantiene. Its path covers the quota service, whose
  `record` signature changes; `check` and the effective limit are untouched.
- `BR-TOOLS-ASSISTANT-CONVERSATION-001` — mantiene. Retention and the dedicated read permission are
  unchanged; the new column is deleted with the turn.
- `BR-IAM-ACCOUNT-009` — mantiene. No client payload names the account or its username; both are
  taken from `@CurrentAccount()`.

## Harness rules applicable

- `HR-CODEGEN-001` — COMPLY. The YAML change is propagated with `catalyst generate --force`; the
  hand-edited generated files (the usage repository's `increment` region, the ask resolver and
  controller) are reconciled hunk by hunk through their `.origin` files.
- `HR-FLOWS-001` — COMPLY. The single ask handler keeps the business logic; the resolver and the
  controller only map `@CurrentAccount()` into the principal, identically.
- `HR-PERSISTENCE-001` — COMPLY. The ledger stays a single `INSERT … ON CONFLICT DO UPDATE`; the
  username is written from `excluded`, never by a read-modify-write.
- `HR-BRIDGES-004` — COMPLY. The two `*.schema.ts` and `*.field-schema.ts` of `tools` gain a plain
  varchar column and import no table or schema of another bounded context.
- `HR-ACL-001` — COMPLY. The username is read from the typed `AuthenticatedAccount`; no
  `as unknown as` cast is introduced.
- `HR-BARRELS-005` — COMPLY. No new import path: the transports keep importing
  `AuthenticatedAccount` from the `domain/ports` sub-barrel and the handler from the module barrel.
- `HR-BARRELS-002` — COMPLY. No file under `@bridges/` is touched.

## Impact

- **YAML**: `blueprint/tools/assistant-usage.module.yaml`, `blueprint/tools/assistant-conversation.module.yaml`.
- **Backend (hand-written)**: `ToolsAskAssistantAssistantUsageHandler` and its principal,
  `ToolsAssistantQuotaService.record`, `ToolsDrizzleAssistantUsageRepository.increment`, the ask
  resolver and controller; their unit specs and the two acceptance specs that call `increment` or
  read the stored rows.
- **Backend (generated)**: Drizzle schemas, field schemas, DTOs, GraphQL schema and
  `@api/graphql.ts` types of both modules; one new Drizzle migration (two `ADD COLUMN`, nullable).
- **Frontend (generated)**: columns, GraphQL fields and i18n labels of both lists.
- **Manual**: the «Consumo» and «Conversaciones» chapters (`blueprint/tools/manual/{es,en}/`) list the
  new column.
- **API**: additive only — a nullable `accountUsername` field on `ToolsAssistantUsage` and
  `ToolsAssistantConversation`. No write operation is exposed.
