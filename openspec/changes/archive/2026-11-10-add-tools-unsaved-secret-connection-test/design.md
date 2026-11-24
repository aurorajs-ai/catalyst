## Context

See `proposal.md` (Why). The current mechanism, measured:

- **file-storage test** — `toolsTestConnectionFileStorage({ id })` (`@Auth('tools.fileStorage.update')`) →
  `ToolsTestConnectionFileStorageHandler` (no `@ApplySchema`) → `ToolsFileStorageConnectionTestService.main`: reads the
  row, decrypts, calls `FileStorageCatalogProviders.descriptor(provider).testConnection(secret)` (never throws an
  expected failure), records `VERIFIED` / `CONNECTION_ERROR` with an `Obj.diffAtomic` delta (BR-TOOLS-FILE-STORAGE-002).
- **file-storage save** — the plaintext secret is encrypted by `@ApplySchema` (`encrypted` type), then
  `toolsFileStorageResolveSecret` decrypts it, runs `descriptor(provider).parse` and maps a `FileStorageError` to `400`
  `tools.error.fileStorageSecretInvalid` naming the field (BR-TOOLS-FILE-STORAGE-001).
- **mailbox inbound test** — `ToolsTestInboundConnectionMailboxHandler`: reads the row, decrypts, calls
  `MailboxReaderService.testConnection({ address, provider, secret }, [MAILBOX_INBOX_FOLDER])`, which throws
  `MailboxReaderError`; records `inboundStatus` (BR-TOOLS-MAILBOX-002).
- **mailbox outbound test** — `ToolsTestOutboundConnectionMailboxHandler` validates the recipient with
  `SINGLE_ADDRESS_PATTERN`, calls `ToolsMailboxSenderService.send(id, …)`, maps
  `ToolsMailboxMailerDisabledException` → `MAILER_DISABLED` (no status write) and `MailboxReaderError` → status +
  `errorCode`. The sender caches one transporter per mailbox in the platform `MailerService`
  (`tools-mailbox-<id>`, rebuilt on a fingerprint change), sends `from` the mailbox address (BR-TOOLS-MAILBOX-004) and
  maps `EAUTH` → `INVALID_CREDENTIALS`, anything else → `PROVIDER_UNAVAILABLE`, with no provider text.
- **mailbox save** — `toolsMailboxResolveDirections` parses each new secret with `inboundDescriptor` /
  `outboundDescriptor` through a private `parseWithDescriptor` that maps the error to `400`.
- **Frontend** — the detail toolbars show the test buttons only in edit mode, disabled while
  `form.signalForm().dirty()`. After a test the composable's `onTested` calls `shell.fetchForEdit(id)`, which reseeds the
  form model (a `linkedSignal` over `initial`). The forms seed every secret with `''`, mark it dirty when a template is
  loaded, and drop an empty secret from the update payload in edit mode.
- **Auth** — `@Auth(...permissions)` passes when the account holds ANY of them
  (`authorization-permissions.guard.ts:18`, `Arr.intersects`); `automation/save-rules-engine-definition` already uses
  two permissions this way.

## Goals / Non-Goals

**Goals:**

- One stateless test per direction that validates and tests a plaintext secret with the exact parser and transport the
  saved secret would use, and persists nothing.
- The detail screens pick the right test per direction from the secret field's own state, in create and edit mode,
  without losing unsaved edits.

**Non-Goals:**

- Rate limiting or abuse protection of the new endpoints (the permission gate is the same population that can already
  save and test credentials; no incident motivates more).
- Combining the stored secret with unsaved address or provider data (known limit, see Risks).
- Testing automatically after save, or reaching `VERIFIED` from an unsaved test.
- Any change to the id-based tests, the list row actions or the writer / sender ports.

## Decisions

### D1 — A new stateless mutation per test, not an extension of the id-based one

Three new `additionalApis`: `tools/file-storage/test-unsaved-connection`, `tools/mailbox/test-unsaved-inbound-connection`,
`tools/mailbox/test-unsaved-outbound-connection` (all `resolverType: mutation`, `httpMethod: post`). GraphQL fields
`toolsTestUnsavedConnectionFileStorage`, `toolsTestUnsavedInboundConnectionMailbox`,
`toolsTestUnsavedOutboundConnectionMailbox`. Inputs (hand-written SDL in the module's `*-connection.graphql`, beside the
existing ones, and hand-written REST DTOs):

| Input | Fields |
| --- | --- |
| `ToolsTestUnsavedConnectionFileStorageInput` | `provider: ToolsFileStorageProviderEnum!`, `secret: GraphQLString!` |
| `ToolsTestUnsavedInboundConnectionMailboxInput` | `provider: ToolsMailboxInboundProviderEnum!`, `secret: GraphQLString!`, `address: GraphQLString!` |
| `ToolsTestUnsavedOutboundConnectionMailboxInput` | `provider: ToolsMailboxOutboundProviderEnum!`, `secret: GraphQLString!`, `address: GraphQLString!`, `recipient: GraphQLString!` |

Results reuse `ToolsFileStorageConnectionTestResult` and `ToolsMailboxConnectionTestResult` unchanged.

**Rejected — A: extend the id mutation with optional `secret` / `provider`.** One endpoint would have two behaviours
(stateful with an id, stateless without), the status write would depend on which fields arrived, and its permission
(`update`) is wrong for create mode, where no record exists yet. Separate endpoints keep each permission and each
side-effect contract explicit.

### D2 — CLI generation through `additionalApis`, scaffolds refined (HR-CODEGEN-001)

Per `catalyst-handler-composer` (`references/additional-apis-workflow.md`), a custom verb is declared in the YAML and
generated, never hand-written. After `pnpm cli:build`, run
`node packages/cli/bin/run.js generate back module --name=tools/<module> --force` and the front twin for both modules.
The CLI emits, per entry, the controller, resolver, `@app` handler stub, SDL field and the frontend GraphQL document.
Refinements to the scaffold:

- Payload type → the new input / DTO; return type → the existing result type.
- **Remove `@ApplySchema`** from the three handlers. It is not cosmetic: the payload carries `secret`/`provider`/`address`
  names that coincide with aggregate fields, and the `encrypted` type handler would ENCRYPT the plaintext secret before
  `main()` runs. The handler needs the plaintext, and there is no record to validate against. A comment states why, as in
  the existing test handlers.
- `@Auth('tools.fileStorage.create', 'tools.fileStorage.update')` and
  `@Auth('tools.mailbox.create', 'tools.mailbox.update')` on both resolver and controller (D5).
- `.origin` files of previously customized files are reconciled per `catalyst-cli` (relevance first, then authorship).

The YAML files are not mirrored; the regenerated code is, through the packager (D9).

### D3 — Parse first, with the save path's own mapping (BR-TOOLS-FILE-STORAGE-001, BR-TOOLS-MAILBOX-001)

The parse-to-`400` mapping is extracted so save and test share it, instead of copying it:

- file-storage: a shared function (e.g. `toolsFileStorageParseSecret(providers, provider, plaintext)`) that runs
  `descriptor(provider).parse` and maps `FileStorageError` → `400` `tools.error.fileStorageSecretInvalid` with the field
  name only. `toolsFileStorageResolveSecret` calls it after decrypting; the stateless handler calls it on the plaintext.
- mailbox: the private `parseWithDescriptor` of `toolsMailboxResolveDirections` is exported from the shared functions
  barrel and reused.

Both keep their `@rule` citations. An invalid secret never reaches the provider.

### D4 — The stateless handlers write nothing

- **file-storage**: parse (D3), then `descriptor(provider).testConnection(secret)` and return its result as is. The
  handler does NOT go through `ToolsFileStorageConnectionTestService` (it reads and records a row). It injects
  `FileStorageCatalogProviders` only.
- **mailbox inbound**: validate `address` with the single-address pattern (moved next to the recipient check into the
  shared functions so both handlers use one constant), parse with `inboundDescriptor`, then
  `MailboxReaderService.testConnection({ address, provider, secret }, [MAILBOX_INBOX_FOLDER])`. A `MailboxReaderError`
  becomes `{ success: false, errorCode }`; any other error surfaces. No find, no update service injected.
- **mailbox outbound**: validate `address` and `recipient`, parse with `outboundDescriptor`, then the one-shot send of D6.
  `ToolsMailboxMailerDisabledException` → `{ success: false, errorCode: MAILER_DISABLED }`; `MailboxReaderError` →
  `{ success: false, errorCode }`.

Not injecting the find/update services is the structural guarantee of "writes nothing"; the unit tests assert it too.
HR-PERSISTENCE-001 holds trivially (no delta). Each handler cites the new rule once promoted (task in the promote step).

### D5 — Permission: `create` OR `update`

The stateless test is part of filling a form; whoever may save a record (create or update) may test what they are about
to save. Relying on the measured any-of semantics of `@Auth`. The id-based tests keep `update`. No new permission is
created, so no IAM seed changes.

### D6 — Outbound one-shot transport, never the per-id cache

`ToolsMailboxSenderService` gains `sendUnsaved(connection: MailboxOutboundConnection, mail)`:

1. No `MailerService` → `ToolsMailboxMailerDisabledException` (same visible failure as the stored path, spec requirement
   "Outbound sending fails visibly when the mailer is disabled").
2. `outboundDescriptor(provider).createTransport(connection)`; register it under a unique name
   (`tools-mailbox-unsaved-<randomUUID>`) with `addTransporter`, send `from: connection.address` (no display name: no
   record exists), and `removeTransporter` in `finally`.
3. Errors are mapped by the same private function as `send` (extracted from it), so `EAUTH` → `INVALID_CREDENTIALS`,
   anything else → `PROVIDER_UNAVAILABLE`, no provider text, no `cause`.

The `fingerprints` map and the `tools-mailbox-<id>` names are never read or written by this path.

**Rejected — build a bare nodemailer transport and call `sendMail` on it directly.** It would bypass the platform mailer
pipeline the real send uses (so the test would prove less) and would ignore the `MAILER_ENABLED` contract.
**Rejected — reuse `send(id)`** with a temporary row: it writes a record, which this change forbids.

### D7 — Frontend: per-field "edited" state decides the test

The deciding signal is the secret FIELD's state, never the whole form: `edited = field.dirty() && value.trim() !== ''`.

- `dirty` alone is not enough: in edit mode an emptied field means "keep the stored secret" (the submit already drops
  it), and after a save the model is reseeded with `''`.
- The form components expose this as a public `computed` per secret (`secretEdited` for file-storage;
  `inboundSecretEdited` / `outboundSecretEdited` for mailbox) plus a method returning the unsaved test input from the
  current model (provider, secret, and for mailbox the address). The detail asks the form; it never reads form
  internals.
- Toolbar (inside the existing `#region customizations`): the button shows in both modes. Disabled when testing, when the
  direction has no provider selected in the form (mailbox), and in create mode when the secret is not edited.
- Composables `useFileStorageConnectionTest` / `useMailboxConnectionTests` gain the unsaved variants, wired to new
  fetchers in `*-actions.fetcher.ts` over the generated documents in `*.graphql.ts` (per `catalyst-data-layer`:
  fetcher for the call, composable for the signals). The list row actions keep calling the id-based variants.
- After an unsaved test there is no reload (no status changed).
- After an id-based test from the detail, the status must be refreshed WITHOUT reseeding the form: today's
  `shell.fetchForEdit` would wipe the unsaved edits now that the button is enabled on a dirty form. The detail refreshes
  only the status shown (re-reads the record and updates the status the form displays, leaving the model alone). The
  list keeps its reload.
- The outbound recipient dialog is reused unchanged; on confirm the detail picks the variant.
- i18n: existing toast keys are reused; new keys only if a label must change, added to both `es` and `en`.

### D8 — Business rules

BR-TOOLS-FILE-STORAGE-001/002 and BR-TOOLS-MAILBOX-001/002/004 are kept (`mantiene`): none of their cases changes,
because every one of them is about a stored record. A new sibling rule per module records the invariant this change
adds — an unsaved test writes nothing and echoes nothing. Derogating the 002 rules was rejected: their statement stays
true. An exception rule was rejected: there is no exception, the unsaved test simply has no record to act on.

### D9 — Mirrors

Every touched file under `backend/src/@app|@api/tools/...` and `frontend/src/app/domains/admin/apps/tools/...` has a
copy under `packages/cli/src/templates/{backend,frontend}/packages/tools/...` (and i18n under
`packages/cli/src/templates/frontend/packages/tools/public/i18n/tools/`). They are regenerated with
`node scripts/packager/publish.mjs`, never edited by hand, and the drift check must be clean. `blueprint/tools/*.module.yaml`
is not mirrored.

### D10 — Test strategy (TDD)

Hand-written logic goes test-first (red → green → refactor). Generated files (`@aurora-catalyst-generated`) are not
TDD'd; the refined handlers are, because their body is hand-written.

- Backend unit (`pnpm --filter aurora-back test <file>`), beside each subject:
  - the shared parse functions (save path still green, invalid secret → `400` naming the field, no value in the error);
  - each stateless handler: parse before any provider call; success / failure mapping; NO find or update call (the
    services are absent from the testing module, and the provider fake is asserted not called on a parse failure);
    address / recipient validation; `MAILER_DISABLED`; an unexpected error surfaces;
  - `ToolsMailboxSenderService.sendUnsaved`: a uniquely named transporter added and removed even on failure; the
    `tools-mailbox-<id>` transporter of a stored mailbox untouched; `from` is the given address; `EAUTH` mapping.
- Backend e2e in `backend/test/acceptance/tools/` (`pnpm --filter aurora-back test:e2e <file>`), on the model of
  `file-storage-catalog.e2e-spec.ts` / `mailbox-catalog.e2e-spec.ts`, with the provider descriptor / reader overridden
  by fakes (no real SFTP or mail server): GraphQL and REST reach the handler; an invalid secret answers `400` naming
  the field and not echoing values; a stored row keeps its secret and status after an unsaved test; the response never
  contains the secret; permissions (`create` only passes, `get` only is `403`) using the `@Auth` seed pattern of
  `catalyst-backend-testing`.
- Frontend (`pnpm --filter aurora-front test --include <spec>`): form `*Edited` computeds (template load, typing,
  emptying, after reseed); composable variants call the right fetcher; detail chooses stateless vs id-based per
  direction, enables in create mode, and an id-based test leaves unsaved edits in the model.
- Each test must fail if the logic it covers is broken (no assertion on the mock itself).

## Risks / Trade-offs

- [Known limit — decision 8] An unsaved `address` or provider with the secret untouched is ignored: the id-based test uses
  the stored values. → Accepted by the owner; the stored secret never returns to the browser. Not solved.
- [New endpoints receive plaintext credentials] → Security-review task before the final gate: no logging of payloads,
  no secret in errors (only the field name from the parser), parse before connect, `@ApplySchema` removed so nothing
  is persisted or transformed, permission gate verified. The global request logging, if any, must not dump the body of
  these mutations — the review checks it.
- [The file-storage probe] An unsaved SFTP test writes a probe file on the target server like the stored test does. →
  Same behaviour the owner accepted for the stored test (never deleted).
- [Outbound unsaved test sends a real e-mail to any recipient] → Same capability the stored test already gives to the
  same population; abuse protection is a non-goal without an incident.
- [Template content tested as is] Loading a template marks the field edited, so a press right after it tests the
  placeholders and gets the parser's `400`. → Correct behaviour: placeholders never pass `parse` by design.
- [Status refresh without reseed] A wrong implementation would drop unsaved edits. → Covered by a detail test.

## Migration Plan

No data migration and no permission seed change. Deploy is additive (new endpoints only); rollback is reverting the
change. Installed projects receive the new code through the packager mirror and a CLI upgrade.
