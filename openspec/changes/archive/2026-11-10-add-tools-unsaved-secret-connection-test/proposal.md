## Why

A saved secret of a file storage or a mailbox direction is never shown again, so today an administrator can only test a
credential AFTER storing it: the test button reads the persisted secret and is disabled while the form has unsaved
changes. To know whether the credential they are typing works, they must save it first, overwriting a working one if it
was an edit. The owner wants to test the data about to be saved, before saving it.

## What Changes

- New stateless GraphQL mutations and REST endpoints that test an UNSAVED secret. They neither read nor write any
  catalog row:
  - `tools/file-storage/test-unsaved-connection` — input `provider` + `secret`.
  - `tools/mailbox/test-unsaved-inbound-connection` — input `provider` + `secret` + `address`.
  - `tools/mailbox/test-unsaved-outbound-connection` — input `provider` + `secret` + `address` + `recipient`; sends a
    real test e-mail, like the stored-secret test.
- The plaintext secret is validated first with the provider descriptor's own `parse` (the save parser). An invalid
  secret is rejected like a save: `400` naming the field, never the value. Nothing is contacted.
- The stateless tests need `create` OR `update` of the module (`tools.fileStorage.create` / `tools.fileStorage.update`,
  `tools.mailbox.create` / `tools.mailbox.update`).
- The outbound unsaved test sends through a one-shot transport built from the outbound descriptor. It never uses or
  touches the per-mailbox transporter cache.
- The existing id-based tests do not change. The list row actions keep using them. They remain the only way to reach
  `VERIFIED` / `CONNECTION_ERROR`.
- Admin detail screens of `tools/file-storage` and `tools/mailbox`:
  - The test buttons also show in create mode. They are no longer disabled because the form is dirty.
  - If the secret textarea of that direction was edited (and is not empty), the button tests its content through the
    stateless mutation.
  - Otherwise, in edit mode, the button tests the stored secret through the id-based mutation (today's behaviour).
  - A test never discards the unsaved edits of the form.
- No automatic test after save. A save keeps leaving the record in `CONFIGURED`.
- Known limit, not solved: an unsaved change to the mailbox `address` (or to a provider) with the textarea untouched is
  ignored by the test. The id-based test uses the stored values, because the stored secret never returns to the
  browser and cannot be combined with unsaved data.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `tools-file-storage-catalog`: adds the stateless test of an unsaved secret and its use from the admin detail screen.
- `tools-mailbox-catalog`: adds the stateless inbound and outbound tests of an unsaved secret and their use from the
  admin detail screen.

## Processes affected

None.

## Business rules affected

### Existentes

- mantiene BR-TOOLS-FILE-STORAGE-001 — la prueba sin guardar valida el secreto con el mismo parser del descriptor que el
  guardado y ninguna respuesta ni error lo cita.
- mantiene BR-TOOLS-FILE-STORAGE-002 — el estado solo lo cambian el guardado (`CONFIGURED`) y la prueba del secreto
  almacenado (`VERIFIED` / `CONNECTION_ERROR`); la prueba sin guardar no lo toca.
- mantiene BR-TOOLS-MAILBOX-001 — mismo parser por dirección y ningún eco del secreto en la prueba sin guardar.
- mantiene BR-TOOLS-MAILBOX-002 — el estado de cada dirección solo lo cambian el guardado y la prueba del secreto
  almacenado; la prueba sin guardar no lo toca.
- mantiene BR-TOOLS-MAILBOX-004 — rige el envío de un buzón guardado. La prueba de salida sin guardar no tiene registro:
  envía desde la dirección escrita en el formulario, sin nombre de remitente, y responde `MAILER_DISABLED` igual que la
  prueba del secreto almacenado cuando el mailer está deshabilitado.

### Nuevas

- en `tools/file-storage` — Probar un secreto sin guardar no escribe nada (ni registro ni estado) y ninguna respuesta ni error cita el secreto
- en `tools/mailbox` — Probar el secreto sin guardar de una dirección no escribe nada (ni registro ni estado) y ninguna respuesta ni error cita el secreto

## Harness rules applicable

- HR-CODEGEN-001 COMPLY — the three endpoints are declared as `additionalApis` and generated; the scaffolds are refined
  in place and any `.origin` is reconciled, with no parallel hand-written module.
- HR-FLOWS-001 COMPLY — no hand-written protocol flow is added; each endpoint is one generated handler with one
  responsibility.
- HR-PORTS-001 COMPLY — the handlers reach the providers only through the existing abstractions
  (`FileStorageCatalogProviders`, `MailboxCatalogProviders`, `MailboxReaderService`); `tools` imports no adapter.
- HR-PERSISTENCE-001 COMPLY — the stateless tests persist nothing, so there is no delta; the id-based tests keep their
  `Obj.diffAtomic` delta unchanged.
- HR-ACL-001 COMPLY — inputs and results use the canonical types from `@api/graphql` with no `as unknown as` double cast.
- HR-BARRELS-005 COMPLY — new handlers, DTOs and shared functions are exported and imported through the module barrels.

## Impact

- **YAML**: `blueprint/tools/file-storage.module.yaml` and `blueprint/tools/mailbox.module.yaml` gain one and two
  `additionalApis` entries; back and front modules are regenerated with the catalyst CLI.
- **Backend** (`backend/src/@api/tools/{file-storage,mailbox}`, `backend/src/@app/tools/{file-storage,mailbox}`): new
  resolvers, controllers, handlers, GraphQL inputs and REST DTOs; the parse-to-`400` mapping of the save path becomes a
  shared function reused by the stateless handlers; `ToolsMailboxSenderService` gains a one-shot send.
- **API**: three new GraphQL mutations and three new `POST` routes, all receiving plaintext credentials (security
  surface). No existing endpoint changes.
- **Frontend** (`frontend/src/app/domains/admin/apps/tools/{file-storage,mailbox}`): new fetchers, connection-test
  composables that choose between stateless and id-based tests, detail toolbars, and the forms expose whether each
  secret was edited.
- **Mirrors**: `packages/cli/src/templates/backend/packages/tools/...` and
  `packages/cli/src/templates/frontend/packages/tools/...`, regenerated with `node scripts/packager/publish.mjs`.
- **Docs**: `backend/.claude/skills/catalyst-tools/SKILL.md` API and permission lines for both modules.
- **Business rules**: two new rules promoted after archive.
