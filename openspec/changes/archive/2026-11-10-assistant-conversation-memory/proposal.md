## Why

Each question reaches the model alone: the provider request carries one single user message
(`tools-anthropic-build-assistant-request.function.ts:26`), and `conversationId` "carries no meaning
for the model" (`tools-ask-assistant-assistant-usage.handler.ts:43`). A follow-up such as «quiero
express» therefore arrives with no context and cannot be answered. Separately, with a generated form
dialog open, a click on the assistant chat lands on the dialog's `cdk-overlay-backdrop` and closes the
dialog, losing the typed values (measured on `iam/tenant` create; on reopen «Nombre» is empty). Both
block T-371 and T-377, which assume a conversation that remembers and a chat usable beside an open
form.

## What Changes

- **Conversation memory (backend).** The ask flow sends the model a FIXED window of the last N stored
  turns of the same `conversationId` AND the same account (`accountId` taken from the token, never
  from the payload), as prior question/answer pairs before the current question. Only `question` and
  `answer` of each turn enter the window: no sections, citations, actions or form data. No summary,
  no compaction, no growth beyond N. Turns are ALWAYS filtered by the `accountId` taken from the
  token (never from the client payload) together with `conversationId`: a `conversationId` that
  belongs to another account returns no turns.
- The neutral model port (`ToolsAssistantModelInput`) gains the prior turns; the Anthropic adapter
  maps them to alternating `user`/`assistant` messages ahead of the current question. The system
  prompt stays fixed and first, so the cacheable prefix is preserved.
- Turns stay stored exactly as today (one row per answered question). The window is read from the
  existing `ToolsAssistantConversation` rows; no schema change. A turn removed by the retention job
  simply leaves the window.
- **New conversation (frontend).** The chat header gains a «Nueva conversación» button that empties
  the messages and generates a new `conversationId`, so the next question starts with an empty window.
- **Chat usable beside an open dialog (frontend + generator).** The chat panel stays above any dialog
  backdrop, so a pointer event on the chat reaches the chat. The generated form dialogs (`<hlm-dialog>`
  of `*-list.component.ts` in `detailMode: dialog`) declare `closeOnOutsidePointerEvents="false"`; the
  dialog still closes with Cancel, the X and Escape.
- Out of scope (T-371): reading the open form, explaining fields, prefilling selectors,
  `AssistedFormService`, `hasAssistant`. A form snapshot is never stored in a turn.

### Open points for design

- **Value of N.** The ask handler already reads a tunable limit from key-value
  (`tools.assistant.maxQuestionLength`, seeded in `tools.seed.ts:550`, read through
  `ToolsKeyValueConfigService` at `tools-ask-assistant-assistant-usage.handler.ts:178`). A key-value
  entry for N is one option; a code constant (like `MAX_ASSISTANT_SECTIONS`, handler `:39`) is the
  other. Not decided here.
- **«Nueva conversación» vs. the existing `reset()`.** `ToolsAssistantService.reset()`
  (`tools-assistant.service.ts:331-338`) is private and, besides clearing messages and rotating the
  `conversationId`, switches `_isStatusOn` off and collapses the chat; called as-is from the button,
  the launcher would disappear until the next status load. Design decides how to split it so the
  account-switch path keeps its full reset.
- **How the chat stays above the backdrop.** The chat is a Spartan `hlm-popover` (CDK overlay pane,
  `tools-assistant-chat.component.ts:86-90`); a dialog opened later stacks its pane and backdrop above
  it. The vendored Spartan skill forbids manual `z-index` on overlays (`rules/styling.md:140-143`).
  Design picks a mechanism that honours it or records the exception.

### Known risk (not scope)

- **Manual sections for a follow-up.** Section selection does not change: the frontend still chooses
  `sectionIds` by a manual search on the current question text only
  (`tools-assistant.service.ts:168-183`). A follow-up such as «quiero express» may therefore get no
  manual section and, since the system prompt says to answer only from the given sections, answer
  `NOT_FOUND`. It is measured in the browser during apply; only a measured failure opens new work.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `user-manual-assistant`: «The assistant answers only from manual sections chosen by id» today says
  the backend sends «only the question and the resolved sections»; it changes to also send the fixed
  window of the last N prior turns (question and answer) of the same conversation and account.
- `tools-assistant-chat`: a «Nueva conversación» control that starts an empty conversation with a new
  conversation id; the chat stays reachable and usable while a form dialog is open.
- `frontend-module-generator`: «`*-list.component.ts` embeds dialog in dialog mode» adds that the
  generated `<hlm-dialog>` does not close on outside pointer events and still closes with Cancel, the
  X and Escape.

## Processes affected

None. `tools.set-up-custom-field` is the only process of the BC and is untouched; the change adds no
screen and changes no path between screens (`/processes:check`: sin cambios).

## Business rules affected

### Existentes

- mantiene BR-TOOLS-ASSISTANT-USAGE-001 — la ventana de turnos previos aumenta los tokens de entrada,
  pero toda llamada sigue registrando lo que el proveedor reporta y el límite y el tope se comprueban
  antes de llamar, igual que hoy.
- mantiene BR-TOOLS-ASSISTANT-USAGE-002 — los turnos previos no aportan acciones: solo se ofrecen las
  declaradas por las secciones enviadas en el turno actual, y nada envía ni guarda un formulario
  (cerrar el diálogo sigue siendo Cancelar, la X o Escape).
- mantiene BR-TOOLS-ASSISTANT-CONVERSATION-001 — la retención no cambia y un turno borrado sale de la
  ventana. El backend lee los turnos propios de la cuenta solo para construir la petición al modelo y
  no los devuelve al cliente; la lectura expuesta sigue exigiendo `tools.assistantConversation.get`.
  Resolución (c), confirmada por el propietario: no hay conflicto, la regla gobierna la API de lectura.
  La lectura interna filtra siempre por la cuenta del token junto con el `conversationId`.
- mantiene BR-IAM-ACCOUNT-009 — la cuenta que acota la ventana sale del token, nunca del payload.

### Nuevas

- en `tools/assistant-usage` — El asistente envía al modelo, como contexto, solo la pregunta y la
  respuesta de los últimos N turnos filtrados siempre por la cuenta del token (nunca del payload)
  junto con el `conversationId`; un `conversationId` de otra cuenta no devuelve ningún turno, y los
  turnos nunca se resumen ni se compactan

## Harness rules applicable

- HR-FLOWS-001 COMPLY — the ask flow stays one handler; the window read is a service of
  `assistant-conversation` reused by it, with no new hand-written protocol flow.
- HR-CODEGEN-001 COMPLY — the generated `*-list.component.ts` files are edited in place (or
  regenerated) and any `.origin` is reconciled; no parallel module.
- HR-PERSISTENCE-001 COMPLY — the change only reads turns; no update delta is computed.
- HR-ACL-001 COMPLY — prior turns are mapped from the canonical turn type with no `as unknown as`
  double cast.
- HR-BARRELS-002 COMPLY — no `@bridges` contract or adapter is added or moved.
- HR-BARRELS-005 COMPLY — new services and port types are exported and imported through the module
  barrels.

## Impact

- **Backend** (`backend/src/@app/tools/`): `assistant-usage/domain/tools-assistant-model.port.ts`
  (`ToolsAssistantModelInput` gains the prior turns); `assistant-usage/application/ask-assistant/`
  (reads the window before asking the model); `assistant-conversation/application/` (a read of the
  last N turns by `conversationId` + `accountId`); `anthropic/shared/functions/tools-anthropic-build-assistant-request.function.ts`
  (prior turns as messages, system prompt possibly gains a line about them). Optionally
  `tools.seed.ts` if N becomes a key-value. No YAML, schema or migration change; no new API.
- **Frontend** (`frontend/src/app/domains/admin/apps/tools/assistant/`): `tools-assistant.service.ts`
  (public new-conversation operation) and `tools-assistant-chat.component.ts` (header button, panel
  above the dialog backdrop); new i18n key for «Nueva conversación».
- **Generator** (`packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta:494`):
  the `<hlm-dialog>` gains `closeOnOutsidePointerEvents="false"`. The same change must reach every
  emitted file carrying `@aurora-catalyst-generated`: the 27 `*-list.component.ts` under
  `frontend/src/app/domains/admin/apps/` that emit the dialog, and the 25 mirrored copies under
  `packages/cli/src/templates/frontend/packages/` (business-partner-portal, hub, identity,
  production-planning, reporting, sap-integration, tools). Those copies, and the mirrored tools
  files, are packager output, never edited by hand (`scripts/packager/README.md:36`); they are
  refreshed with `node scripts/packager/publish.mjs`.
- **Specs**: delta specs for `user-manual-assistant`, `tools-assistant-chat`,
  `frontend-module-generator`.
- **Catalog**: one new rule in `blueprint/tools/business-rules/assistant-usage.md` after archive
  (`/business-rules:promote`); `blueprint/tools/processes.yaml` unchanged.
- **Cost**: input tokens per question grow with N (bounded by the fixed window), counted against the
  existing quota.
