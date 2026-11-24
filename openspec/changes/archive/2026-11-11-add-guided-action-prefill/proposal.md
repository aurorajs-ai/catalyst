## Why

The assistant can open the creation form of a guided action, but it cannot see that form or help
inside it. The user does not know what is missing or what an option means, and must tick by hand
what they already said in the conversation («quiero express»). Three facts block it today:

- A guided action carries only `actionId`, `label`, `route`, `kind` and `tourId`
  (`backend/src/@api/tools/assistant-usage/graphql/tools-assistant-usage.graphql:80-86`).
- The compiled `prefill` list that block 2 computes is dropped before the assistant sees it
  (`backend/src/@aurora/modules/manual/application/manual-catalog-section-reader.ts:49`).
- No generated form accepts values from outside: the form is a private `signalForm`
  (`packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta:757,781`).

T-338 deferred this filling phase. This change is block 3 of 3. Block 1 (conversation memory, chat
usable beside a dialog) and block 2 (`hasAssistant`, the computed `prefill`) are archived.

## What Changes

- **Assisted-form registry (frontend framework).** A new `AssistedFormService` in
  `frontend/src/@aurora/modules/assisted-form/`. An open form registers with it, and it exposes
  three operations over that form's `signalForm`:
  - `snapshot()`: a photo of the form;
  - `patch()`: write values, each one validated against the options of the open form; a value that
    is not among them is dropped;
  - `focus()`: put the focus on a field, or highlight it.
- **Generated forms register.** Every generated form of a module that declares `hasAssistant: true`
  registers with `AssistedFormService`. A module without the flag emits nothing new.
- **The chat sends the photo of the open form.** With each question it sends:
  - the values;
  - the errors;
  - the required fields that are still empty.

  For `password` and `encrypted` fields, and for fields that declare `hasAssistant: false`, it sends
  their state only, never their value. The photo is not stored in the turn, so it never enters the
  conversation window.
- **Help inside the form.**
  - The assistant may explain any field.
  - It writes a field only when the user asks for it, and only a fixed-option selector (`enum`,
    `boolean`). The write is direct, with no confirmation button: the field is highlighted and the
    answer announces the write.
  - It never writes text or relation fields: the user fills those. It never submits or saves.
- **Focus and highlight.** These use the public API of Signal Forms 22: `focusBoundControl()` for
  text and relation fields, and `formFieldBindings()[0].element` for a temporary highlight. No new
  ids or `data-*` attributes are added. Four events remove the highlight, with no timer:
  - the field's value changes;
  - another field is highlighted;
  - the user sends another question;
  - the form closes.
- **Prefill when proposing an action.**
  - When the model proposes a guided action, it may give values only for the fields in that
    action's compiled `prefill`. That list is computed from the module YAML and written into
    `manual.<lang>.json`.
  - The backend validates the fields against that list. It returns the values with the action.
  - The runner opens the form, waits for the form to register, then calls `patch()`.
- **`GuidedActionRunner` moves** from `frontend/src/@aurora/modules/manual/guided-action-runner.service.ts`
  to `frontend/src/@aurora/modules/guided-action/`.
- **The command palette does not fill anything.** Its actions come from the manual index, whose
  action type leaves out `prefill`
  (`backend/src/@aurora/modules/manual/application/manual-find-index.handler.ts:13`).
- **The assistant input changes (GraphQL).** `ToolsAskAssistantInput` gains the form photo.
  `ToolsAssistantAction` gains the prefill values.

### Open points for design

- **Focus on a non-native control.** `focusBoundControl()` on an `hlm-select` still needs a
  prototype (exploration decision 4).
- **No module opts in today.** No `blueprint/**/*.module.yaml` declares `hasAssistant: true` (measured).
  Golden rule 1 forbids the framework from choosing modules for the developer. Design decides how
  the generated registration is proven, for example with a test fixture.

## Capabilities

### New Capabilities

- `assisted-form`: the frontend registry of the open form:
  - registration;
  - `snapshot()`, including which fields are excluded from the photo;
  - `patch()`, validated against the options of the open form;
  - `focus()` and highlight, and the four events that clear the highlight.
- `tools-assistant-form-assistance`: what the assistant does inside an open form:
  - it reads the photo, which is never stored;
  - it explains fields;
  - it writes fixed-option selectors only when the user asks, with highlight and announcement;
  - it never writes text or relations, and never saves.

### Modified Capabilities

- `tools-assistant-guided-actions`, four requirements change:
  - «A compiled creation action carries the fields the assistant may fill»: each prefill entry
    becomes `{ field, options }`, so the model sees the valid codes of an enum or boolean field.
  - «The assistant never submits or saves a form»: running an action may now also prefill the
    fields of its `prefill`, and still never submits or saves.
  - «The model chooses only among declared actions the user may open»: the backend also drops any
    prefill field outside the compiled list.
  - «Navigate, open the form and start the tour»: after opening the form, the runner waits for the
    form to register and patches the prefill values.
- `user-manual-assistant`, two requirements change:
  - «The assistant answers only from manual sections chosen by id»: the backend also sends the photo
    of the open form.
  - «Business concepts are in scope, business data is not»: the open form the user is filling
    becomes part of the context, with the declared exclusions. Today this requirement says the only
    context is the question, the sections and the actions.
- `frontend-module-generator`: the `*-form.component.ts` contract adds that a module with
  `hasAssistant: true` registers its form with `AssistedFormService`. A module without the flag
  generates exactly as today.

## Architectural artifacts

Two artifacts are architectural under the Architectural Artifact Gate. Both were decided with the
user in the T-371 exploration (2026-11-08, decisions 1, 2 and 5). The five steps are recorded here
so they can be confirmed at proposal review.

### A. Two new framework modules: `@aurora/modules/assisted-form/` and `@aurora/modules/guided-action/`

1. **Reason.** The assistant must read and write the open form while it is open. Navigation state
   delivers once and cannot follow later edits. Writing to the DOM skips the model's validation.
   Both alternatives were rejected in the exploration.
2. **Conflict check.**
   - `@aurora/modules/manual/`: it owns the manual reader and tours. The runner sits there only
     because it was born with the manual. Two of its users, the chat and the palette, are not the
     manual, so it moves out (SRP).
   - `packages/core-front`: it only holds pieces without UI, and the forms import from `'@aurora'`.
     It does not fit.
   - The name `bridge` was rejected because it clashes with the backend `@bridges`.
3. **Impact.**
   - `frontend/src/@aurora/modules/index.ts` gains two barrels.
   - The BR-TOOLS-ASSISTANT-USAGE-002 citations in the runner move with it.
   - The packager mirror (`packages/cli/src/templates/frontend/application/src/@aurora/`) is
     regenerated.
4. **Documentation.** One `README.md` beside each module, in the same style as
   `frontend/src/@aurora/modules/command-palette/README.md`.
5. **Consent.** Exploration 2026-11-08 (decisions 1-2); explicit consent given by the owner at proposal review (2026-11-11).

### B. The generated form registers when `hasAssistant: true` (generation-contract change)

1. **Reason.** The photo goes to an external AI provider. Data protection and secrets that their
   type does not reveal make this an explicit decision per module (exploration decision 5).
   Block 2 accepted the flag but emits nothing from it.
2. **Conflict check.** No template reads `hasAssistant` today (measured under
   `packages/cli/src/templates/codegen/`). The existing gating precedent is `hasCustomFields`.
3. **Impact.**
   - The form template and its spec change.
   - Every emitted form of a module with the flag must be regenerated. Today there are none.
4. **Documentation.** The `catalyst-schema` skill's "`hasAssistant`" pattern states what the form
   emits.
5. **Consent.** Exploration 2026-11-08 (decision 5); explicit consent given by the owner at proposal review (2026-11-11).

## Processes affected

None. `tools.set-up-custom-field` is the only process of the BC and is untouched. The change acts
inside an open form, adds no screen and changes no path between screens (judgment table of
`catalyst-processes-guard`). `/processes:check` confirms this before the pull request.

## Business rules affected

### Existentes

- deroga BR-TOOLS-ASSISTANT-USAGE-002 — su «ejecutar una acción como máximo navega, abre el
  formulario de alta y lanza el recorrido» deja de ser cierto: la acción también rellena los campos de
  su `prefill`. La sustituye la primera regla nueva.
- mantiene BR-TOOLS-ASSISTANT-USAGE-001 — la foto del formulario aumenta los tokens de entrada, pero
  toda llamada sigue registrando lo que reporta el proveedor, y el límite y el tope se comprueban
  antes de llamar.
- mantiene BR-TOOLS-ASSISTANT-USAGE-003 — la regla gobierna la ventana de turnos previos, y la foto
  pertenece a la pregunta actual. La foto no se guarda en el turno, así que nunca entra en la
  ventana (caso 6). Resolución (c): no hay conflicto.
- mantiene BR-TOOLS-ASSISTANT-CONVERSATION-001 — la foto no se guarda en el turno; la retención y la
  lectura de turnos no cambian.
- mantiene BR-TOOLS-KEY-VALUE-001 — el valor de un `SECRET` es un `varchar` que su tipo no delata.
  Solo sale hacia el proveedor si el módulo declara `hasAssistant: true` sin excluir el campo con
  `hasAssistant: false`, y esa decisión es del YAML (regla de oro 1).

### Nuevas

- en `tools/assistant-usage` — El asistente solo ofrece acciones declaradas por la pantalla, a
  pantallas que la cuenta puede abrir; al ejecutarlas navega, abre el formulario de alta, lanza el
  recorrido y rellena solo los campos de su `prefill` compilado con valores que están entre las
  opciones del formulario abierto; nunca envía ni guarda un formulario
- en `tools/assistant-usage` — Dentro de un formulario abierto, el asistente recibe su foto sin el
  valor de los campos `password`, `encrypted` ni de los que declaran `hasAssistant: false`, no la
  guarda en el turno, explica cualquier campo y solo escribe selectores de opciones fijas cuando el
  usuario lo pide, resaltando el campo y anunciándolo; nunca escribe texto ni relaciones ni guarda

## Harness rules applicable

- HR-FLOWS-001 COMPLY — the ask flow stays one handler. The form photo and the prefill values are
  new fields of its existing input and output, not a new hand-written protocol flow.
- HR-CODEGEN-001 COMPLY — the generated forms change through the `.eta` template and are regenerated
  or edited in place, with any `.origin` reconciled. No parallel module is created.
- HR-PERSISTENCE-001 COMPLY — the change adds no update delta and stores nothing new. The photo is
  not persisted.
- HR-ACL-001 COMPLY — the photo and the prefill values are mapped from the canonical
  `@api/graphql` types with no `as unknown as` double cast.
- HR-PORTS-001 COMPLY — the model port (`tools-assistant-model.port.ts`) gains neutral fields, and
  the Anthropic adapter maps them. The manual section reader in `backend/src/@aurora/` only stops
  discarding `prefill`. No cross-layer dependency is added.
- HR-BARRELS-005 COMPLY — the two new `@aurora` modules export through their barrels and through
  `frontend/src/@aurora/modules/index.ts`. Consumers import from `'@aurora'`.
- HR-BARRELS-002 COMPLY — not exercised: no `@bridges` contract or adapter is added or moved.
- HR-ARTIFACTS-001 COMPLY — the mirrored copies under `packages/cli/src/templates/` are refreshed with
  `node scripts/packager/publish.mjs`, never edited by hand.

## Impact

- **Backend**:
  - `backend/src/@app/tools/assistant-usage/`: the model port, and the ask handler, which validates
    prefill fields against the compiled list and returns the values with the action
    (`tools-ask-assistant-assistant-usage.handler.ts:140,169-174`).
  - `backend/src/@app/tools/anthropic/`: the request builder and the response parsing gain the photo
    and the prefill values.
  - `backend/src/@api/tools/assistant-usage/`: `ToolsAskAssistantInput` and `ToolsAssistantAction`
    in the GraphQL schema, plus the regenerated `@api/graphql.ts`.
  - `backend/src/@aurora/modules/manual/application/manual-catalog-section-reader.ts:49`: it keeps
    `prefill` for the assistant.
- **Frontend**:
  - `frontend/src/@aurora/modules/assisted-form/` (new);
  - `frontend/src/@aurora/modules/guided-action/`, which receives the runner from `manual/`;
  - the chat and the assistant service (`frontend/src/app/domains/admin/apps/tools/assistant/`);
  - the command palette import of the runner;
  - `frontend/src/app/aurora.types.ts`, regenerated.
- **Generator**: `packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`
  and its tests.
- **Mirrors**: the copies of the touched files under `packages/cli/src/templates/{backend,frontend}/`,
  refreshed by the packager.
- **Catalog**: `blueprint/tools/business-rules/assistant-usage.md` after archive
  (`/business-rules:promote`). `blueprint/tools/processes.yaml` does not change.
- **Security surface**: new data leaves for the AI provider, and an existing public operation gains
  a new input field. This triggers the security gate.
- **Cost**: input tokens per question grow with the size of the open form, counted against the
  existing quota.
