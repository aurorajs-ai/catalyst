## Context

See proposal.md (Why) for the motivation. The facts that shape the approach, measured in the code:

- **One message per request.** `toolsAnthropicBuildAssistantRequest` sends `system` plus a single
  `user` message holding language, sections, offered actions and the question
  (`backend/src/@app/tools/anthropic/shared/functions/tools-anthropic-build-assistant-request.function.ts:22-31,34-62`).
  The neutral port input is `{ question, lang, sections, actions }`
  (`assistant-usage/domain/tools-assistant-model.port.ts:33-38`).
- **The ask flow has no transaction.** The resolver and the controller call
  `ToolsAskAssistantAssistantUsageHandler.main(payload, principal, { timezone })` with `accountId`
  taken from `@CurrentAccount()` (`@api/tools/assistant-usage/resolvers/tools-ask-assistant-assistant-usage.resolver.ts:19-34`).
  `main` validates, checks the quota, reads the sections, asks the model, records usage and stores the
  turn as sequential awaits (`tools-ask-assistant-assistant-usage.handler.ts:91-166`). The GraphQL input
  `ToolsAskAssistantInput` has no account field (`@api/tools/assistant-usage/graphql/tools-assistant-usage.graphql:67-72`).
- **Turns are rows of `tools_assistant_conversation`**, written only by
  `ToolsCreateAssistantTurnService` (`assistant-conversation/application/create-turn/tools-create-assistant-turn.service.ts:6-19`).
  The table has `row_id` (identity, unique index), `created_at` (nullable), and one index each on
  `account_id` and `conversation_id` (`infrastructure/drizzle/tools-drizzle-assistant-conversation.schema.ts:21,37,42-44`).
  The generated repository's `get({ queryStatement, constraint })` merges both statements and runs one
  find-many, so `where`, `order` and `limit` of the Query DSL reach SQL
  (`packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-catalyst.repository.ts:170-190`).
  The precedent for an account-bound hand-written service is `ToolsUpdateOwnAssistantConversationService`,
  which takes `accountId` as an argument and applies it as a constraint (`application/update-own/tools-update-own-assistant-conversation.service.ts:6-24`).
- **Two existing tunable patterns.** `tools.assistant.maxQuestionLength` is a key-value seeded at
  `2000` (`backend/src/@app/tools/tools.seed.ts:549-557`) and read on every question, where
  `null` means «no limit» (`handler.ts:175-183`). `MAX_ASSISTANT_SECTIONS = 10` is a code constant
  that bounds the input tokens of one question (`handler.ts:38-39`).
- **Frontend chat state.** `ToolsAssistantService.reset()` is private and does six things: status
  off, chat collapsed, pending off, messages empty, steps empty, new `conversationId`
  (`frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.ts:331-338`). Its only
  caller is `loadStatus()` on an account switch (`:116-121`). The send button is disabled while a
  question is pending (`tools-assistant-chat.component.ts:418`).
- **All overlays share one container, stacked by DOM order.** CDK 22 would put each overlay in
  the browser top layer by default (`usePopover ?? true`,
  `frontend/node_modules/@angular/cdk/fesm2022/_overlay-module-chunk.mjs:2050-2058`). This app turns
  that off: `provideSpartanHlm()` provides `OVERLAY_DEFAULT_CONFIG` with `{ usePopover: false }`
  (`frontend/libs/ui/utils/src/lib/provide-spartan-hlm.ts:27-33`), registered in
  `frontend/src/app/app.config.ts:27`. Every overlay host is therefore a child of the single
  `.cdk-overlay-container`, and stacks by DOM order. A backdrop is inserted right before its host
  (`_overlay-module-chunk.mjs:959-975`). The only code that restores the order is
  `OverlayRef._updateStackingOrder()`, which moves the host to the end of its parent with
  `appendChild` (`:984-988`). It is private and called only from `OverlayRef.attach()` (`:754`).
  Measured in the browser (orchestrator, `iam/tenant` create, chat opened first): the container
  children are, in order, the chat's `cdk-overlay-connected-position-bounding-box`, the dialog's
  `cdk-overlay-backdrop`, then the dialog's `cdk-global-overlay-wrapper`. `elementFromPoint` at the
  centre of the chat textarea returns `cdk-overlay-backdrop`. The chat is a Spartan popover
  (`BrnOverlay` over `Overlay.create`, `hasBackdrop: false`; `@spartan-ng/brain` 1.9.0
  `spartan-ng-brain-popover.mjs:18-25`, `spartan-ng-brain-overlay.mjs:254-266`).
- **What a backdrop click does today.** The Spartan dialog opens a CDK `Dialog` with
  `disableClose: true` and handles dismissal itself (`spartan-ng-brain-dialog.mjs:221-247`). A
  backdrop click calls `dismiss('backdrop')`, which closes only when `closeOnOutsidePointerEvents` is
  true (`:98-107,266-269`). The CDK `DialogRef` also listens to that click and, with `disableClose`,
  calls `_recaptureFocus()` (`@angular/cdk/fesm2022/dialog.mjs:365-372`): focus goes back into the
  dialog.
- **Packager mirror.** Every file under `packages/cli/src/templates/{backend,frontend}/packages/` is
  packager output: «never edit by hand; edit the source and run the packager»
  (`scripts/packager/README.md:36`). The assistant backend and frontend files are mirrored there too
  (`packages/cli/src/templates/{backend,frontend}/packages/tools/...`).

## Goals / Non-Goals

**Goals:**

- Pick the source of N, the read of the window, and its mapping to provider messages.
- Split `reset()` so «Nueva conversación» does not touch status or open state.
- Pick a mechanism that puts the chat above a dialog backdrop without a manual `z-index`, grounded in
  the browser measurement.

**Non-Goals:**

- A new index, a schema change or a migration. The `conversation_id` index already narrows the read
  to the rows of one conversation.
- Cancelling an in-flight question when the user starts a new conversation.
- Changing hand-written dialogs outside the generator. Only the generated form dialogs get
  `closeOnOutsidePointerEvents="false"` (spec `frontend-module-generator`).
- Reopening a collapsed chat while a dialog is open (see Risks).

## Decisions

### A. Source of N: a code constant beside `MAX_ASSISTANT_SECTIONS`

**Decision.** `export const MAX_ASSISTANT_PREVIOUS_TURNS = 5;` in
`tools-ask-assistant-assistant-usage.handler.ts`, next to `MAX_ASSISTANT_SECTIONS` (`:38-39`). It is
exported so the handler spec asserts against the same value.

| Option | For | Against |
| --- | --- | --- |
| **Code constant** (chosen) | Same nature as `MAX_ASSISTANT_SECTIONS`: a bound on the input tokens of one question. No seed entry, no read per question, no null policy. | Changing N needs a deploy. |
| Key-value `tools.assistant.previousTurns` | Tunable at runtime, same as `maxQuestionLength`. | The existing read pattern says `null` = «no limit» (`handler.ts:175-183`). Applied here, `null` gives an unbounded window, which breaks the spec («SHALL NOT grow beyond N»). The other existing pattern, retention, says `null` = «off» (`tools-assistant-conversation-retention.service.ts:50-53`), which would be a window of 0. Choosing between them would be a new fallback policy. Also adds a seed entry, a per-question read and a test of the null case. |

The reason: the existing key-value pattern cannot hold this value without either breaking the spec or
inventing a null policy. Nobody has asked to tune N at runtime (YAGNI). If an operator ever needs to,
moving the constant to a key-value is a seed entry plus one read; that need then decides the null
semantics.

**Why 5.** The follow-up case of the proposal («quiero express») needs the previous exchange; 5 turns
covers a short clarification thread. The worst case is bounded: questions are capped by
`maxQuestionLength` (2000 characters) and answers by `max_tokens: 2000`
(`tools-anthropic-build-assistant-request.function.ts:24`). Typical answers are «short and direct»
(system prompt). Every token counts against the existing quota (BR-TOOLS-ASSISTANT-USAGE-001,
unchanged).

### Window read: an account-bound service in `assistant-conversation`

**Decision.** A new hand-written service, following the `create-turn` and `update-own` shape:
`assistant-conversation/application/get-window/tools-get-assistant-conversation-window.service.ts`,
`ToolsGetAssistantConversationWindowService.main(accountId, conversationId, size)`. It returns
`{ question: string; answer: string }[]` in chronological order. It is added to
`ToolsAssistantConversationServices` and exported from the module barrel `index.ts` (HR-BARRELS-005).
The handler imports it from `@app/tools/assistant-conversation/index.js`, as it already does for
`ToolsCreateAssistantTurnService` (`handler.ts:5`).

The query, through the generated repository:

```ts
{
  where: { accountId: { eq: accountId }, conversationId: { eq: conversationId } },
  order: [{ field: 'rowId', dir: 'desc' }],
  limit: size,
}
```

The service then reverses the rows and maps each one to `{ question, answer }`. No other column leaves
the service: no sections, citations, actions or tokens.

- **Account required by signature.** `accountId` is a positional argument, not an optional
  constraint. A caller cannot read a window without an account. The handler passes
  `principal.accountId`, which the transport takes from the token (`resolver.ts:29`). The payload has
  no account field (`.graphql:67-72`). A `conversationId` of another account matches no row, and the
  result is identical to an empty conversation, so nothing leaks (same stance as `update-own`, `:6-9`).
  This honours BR-IAM-ACCOUNT-009 and BR-TOOLS-ASSISTANT-CONVERSATION-001 (resolution (c) of the
  proposal: an internal read, never returned to the client).
- **`rowId`, not `createdAt`.** `row_id` is an identity column with a unique index (`schema.ts:21,42`):
  strictly increasing in insertion order. `created_at` is nullable (`:37`), and two rows could share a
  timestamp. The chat sends one question at a time (send disabled while pending, `chat.component.ts:418`),
  so insertion order is conversation order.
- **`desc` + `limit`, then reverse.** «The last N» means the newest N. SQL returns those with
  `ORDER BY row_id DESC LIMIT N`; the in-memory reverse turns them oldest-first, as the spec asks.
- **No transaction.** The ask flow has none (`handler.ts:91-166`), and this is a plain read. It runs
  after `assertAllowed` (`:100`), so a refused question reads nothing, and before `askModel` (`:111`).
  The current turn is stored only after the answer (`:148`), so the window never contains the
  question being asked.
- **Retention.** The purge deletes rows, so a purged turn simply stops matching.

Alternative considered: call the generated `ToolsGetAssistantConversationsService` from the handler
with the same statement. Rejected. The account filter would be an optional argument written at the
call site. That is the invariant the new business rule states («filtrados siempre por la cuenta del
token»), and the named service makes it impossible to omit. HR-FLOWS-001: the ask flow stays one
handler; the read is a service reused by it, not a new flow.

### Port and adapter: prior turns as alternating messages

**Decision.**

- `ToolsAssistantModelInput` gains `previousTurns: ToolsAssistantModelTurn[]`, with
  `ToolsAssistantModelTurn = { question: string; answer: string }`, in `tools-assistant-model.port.ts`.
  It is required (an empty array for the first question), so every adapter must handle it. The
  handler maps the service result field by field. No cast is needed (HR-ACL-001).
- `toolsAnthropicBuildAssistantRequest` builds the messages like this:

  ```ts
  messages: [
    ...input.previousTurns.flatMap((turn) => [
      { role: 'user', content: turn.question },
      { role: 'assistant', content: turn.answer },
    ]),
    { role: 'user', content: userText(input) },
  ]
  ```

  The sequence starts with `user`, alternates, and ends with the current `user` message, as the
  Messages API requires. Prior user messages carry only the bare question. The current message keeps
  its shape (language, sections, actions, question).
- **The system prompt stays fixed and first.** It gains one constant line: earlier messages are
  previous exchanges of this conversation; use them only to understand what the current question
  refers to, and answer only from the sections of the current message. Without that line, a prior
  answer could become a source, which breaks «answer only from the sections». Because the line is a
  constant, the system prefix is still identical across questions (`function.ts:5-7`).
- Prior answers stay plain text, while the current answer is constrained by `output_config.format`
  (`function.ts:27-30`). The format constrains only the generated response, so mixed history is valid
  input. Whether it affects answer quality is measured by the contract suite (see Risks).

### B. Split `reset()`: a public `newConversation()` that `reset()` reuses

**Decision.**

```ts
/** Starts an empty conversation: the next question goes out with no previous turns. */
newConversation(): void {
  this._messages.set([]);
  this.conversationId = crypto.randomUUID();
}

private reset(): void {
  this._isStatusOn.set(false);
  this._isOpen.set(false);
  this._isPending.set(false);
  this._steps.set([]);
  this.newConversation();
}
```

The account-switch path (`loadStatus`, `:116-121`) keeps its full reset unchanged. The header button
calls `newConversation()`. It is disabled while `isPending()` or while `steps()` is not empty, the
same signals that already disable the send and action buttons (`chat.component.ts:254,271,418`). So
`newConversation()` never runs with a question in flight. It also does not need to clear pending or
steps.

| Option | Against |
| --- | --- |
| **Extract `newConversation()`** (chosen) | — |
| Make `reset()` public with a flag (`reset({ keepStatus: true })`) | A boolean argument hides two different operations behind one name. Every caller must know which half it wants. |
| Call `reset()`, then `open()` and `loadStatus()` | The launcher disappears until the status query answers, and the button costs a network call. Both contradict the spec («no need to reload the assistant status»). |
| Allow the button while pending and cancel the request | Needs a cancellation path in `ask()`. Without it, the old answer would land in the new, «empty» conversation. Disabling the button prevents that with the signal already in place. Nobody has asked to cancel a question (YAGNI). |

New i18n key `tools.assistant.NewConversation` («Nueva conversación» / «New conversation») in
`frontend/public/i18n/tools/{es,en}.json`, used as the button's `aria-label`. The button is an
icon-only `hlmBtn size="icon-sm" variant="ghost"` beside the minimize button in `hlmCardAction`, with a
lucide icon registered in `provideIcons`.

### C. Chat above the dialog backdrop: move the chat's overlay host to the end of the container when a dialog opens

**Measured (orchestrator, browser, `iam/tenant` create, chat opened first, then the dialog):**

1. Moving the chat's bounding-box host to the end of `.cdk-overlay-container` with `appendChild`
   makes `elementFromPoint` at the centre of the chat textarea return the textarea. This is the
   same operation `_updateStackingOrder()` performs (`_overlay-module-chunk.mjs:984-988`).
2. With only that move (the dialog's `closeOnOutsidePointerEvents` still `true`), a real click in the
   chat and typing work, but the dialog CLOSES and the typed «Nombre» is lost. The click on the chat
   is an «outside» pointer event for the dialog. The dialog is still the last overlay of the
   outside-click dispatcher, so `dismiss('outside')` closes it (`brain-dialog.mjs:258-264,280-292`).
   So the generator flag is required.
3. With `closeOnOutsidePointerEvents="false"` on the `hlm-dialog` AND the host moved: a real click
   into the chat, then typing « mundo», leaves the dialog open with «Nombre» = «Prueba medición».
   The chat holds «hola mundo», and `document.activeElement` is the chat textarea. CDK did not pull
   focus back into the dialog: `_recaptureFocus()` runs only on a backdrop click
   (`cdk/dialog.mjs:365-372`), and the click no longer reaches the backdrop. PASS.

So the flag alone is NOT enough: it keeps the dialog and its values, but the click still lands on
the backdrop. The move alone is NOT enough either: the chat works, but the dialog closes. Both
pieces are needed.

**Decision: option (b), a direct DOM move of the chat's own overlay host, triggered by
`Dialog.afterOpened`.**

- **Trigger.** The chat component subscribes to `inject(Dialog).afterOpened` (`@angular/cdk/dialog`),
  with `takeUntilDestroyed`. `Dialog` is a root service (`cdk/dialog.mjs:653-672`), and the Spartan
  dialog opens through it (`brain-dialog.mjs:194`). `afterOpened` emits at the end of `open()`
  (`cdk/dialog.mjs:493`). By then `_attachContainer()` (`:478`) has run `OverlayRef.attach()`, and
  attach has already appended the dialog host and inserted its backdrop synchronously
  (`_overlay-module-chunk.mjs:747-775`). This also covers the alert dialog (delete confirmation),
  which is harmless: the chat stays usable above it too.
- **Move.** On each emission, unless the manual help sheet is open (`ManualHelpService.isOpen()`),
  the component takes the element of its `hlm-popover-content` and walks up to the overlay host: the parent of the closest `.cdk-overlay-pane`.
  It then calls `host.parentElement.appendChild(host)`, exactly the body of `_updateStackingOrder()`.
  `appendChild` moves the node and does not destroy it, so Angular views, the position and the
  textarea draft are kept (measured in steps 1 and 3).
  The move does not depend on the chat state: when the chat is collapsed its popover content is not
  rendered, so there is no host to move. The exception is the manual help sheet, where the chat's
  citations are read: while it is open, the sheet stays on top of the chat. Accepted trade-off: a form
  dialog opened while the help sheet is already open leaves the chat under it.
- **What it depends on.** It does not depend on any TypeScript-private member. It does depend on CDK's
  DOM contract: the pane carries the class `.cdk-overlay-pane`, which is part of CDK's public
  stylesheet (`_overlay-module-chunk.mjs:569`). Its parent is the host, and the host's parent is the
  container. If a CDK upgrade changes that structure, the chat falls back under the backdrop, which
  is visible at a glance. No defensive fallback is added.
- **No `z-index`**, so the Spartan rule (`rules/styling.md:140-143`) holds. The generated dialogs keep
  their backdrop: the page behind stays blocked, and only the chat, now after the backdrop in DOM
  order, takes pointer events.

| Option | Verdict |
| --- | --- |
| (a) Re-attach through a public API so `attach()` runs `_updateStackingOrder()` | Not available. Spartan keeps the CDK `OverlayRef` private: `private readonly _overlayRef` in `BrnOverlayRef` and `BrnOverlay` (`@spartan-ng/brain/types/spartan-ng-brain-overlay.d.ts:52,118,132`). `BrnOverlay.open()` on a live overlay only calls `reopen()` and never re-attaches (`spartan-ng-brain-overlay.mjs:492-498`). Even with the `OverlayRef`, a `detach()` emits on `detachments()`, which Spartan maps to `forceClose()` (`:286-289`), so the chat would close instead of re-stacking. |
| **(b) Move the overlay host to the end of the container** (chosen) | Measured to work together with the generator flag. Touches only the chat, not the 52 generated files. Depends on CDK's DOM structure (pane class, pane → host → container), not on a private TypeScript API. |
| (c) Close and reopen the chat popover through its `state` | Uses only the public API, and a fresh overlay is appended at the end. But it plays the close and open animations, and it must wait for the close to finish: while closing, `open()` only calls `reopen()` (`spartan-ng-brain-overlay.mjs:492-498`). It emits `(closed)`, which collapses the chat through `assistant.collapse()` (`chat.component.ts:93`), so the service state flips. It re-renders the chat content and moves focus (`autoFocus`). Rejected. |
| Manual `z-index` on the chat pane | Forbidden by the Spartan rule. All overlay layers already share `z-index: 1000` and stack by DOM order. |
| Move the chat out of the overlay into a `position: fixed` element of the layout | The `.cdk-overlay-container` (fixed, `z-index: 1000`) paints over the page, and the backdrop covers the viewport, so a layout element is under it. The launcher, already such an element (`chat.component.ts:95-104`), is covered today for that reason. Beating the container would need a manual `z-index`. |
| `hasBackdrop="false"` or a `pointer-events: none` backdrop on the generated dialogs | Makes the whole page clickable behind a form dialog: a second «Edit» could re-target the open form. A UX change to 52 files that no spec asks for. |

### Generator: `closeOnOutsidePointerEvents="false"` on the generated dialog

**Decision.** One attribute on the `<hlm-dialog>` of
`packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta:494-500`.
This follows the precedent of commit `4e21e0b17` (the `autoFocus` attribute): the template, the 27
emitted `*-list.component.ts` under `frontend/src/app/domains/admin/apps/` edited directly (they carry
`@aurora-catalyst-generated`, and a one-line edit equals what the next regen emits), an emission test,
and the two golden fixtures (`baseline-dialog-list.component.ts.golden` and its lock golden) of
`packages/cli/test/generator/handlers/__fixtures__/excluded-{create,api-ui}-baseline/dialog-mode/`.
Regenerating 27 modules with `--force` was rejected: it would produce an `.origin` file per diverged
file and rewrite the BC-scope files, all for a one-line change. The 25 copies under
`packages/cli/src/templates/frontend/packages/` are NOT edited by hand. They are refreshed by
`node scripts/packager/publish.mjs` (`scripts/packager/README.md:36`), as are the mirrored assistant
backend and frontend files. HR-CODEGEN-001 is honoured: generated files are edited in place, with no
parallel module. Escape, the X and Cancel still close the dialog: `disableClose` stays false and only
the outside dismissal is gated (`brain-dialog.mjs:98-107`).

### Test strategy (TDD; runners)

Each test is chosen so it fails if the logic it covers breaks.

- **Backend, unit** — `pnpm --filter aurora-back test -- <file>`:
  - `tools-anthropic-build-assistant-request.function.spec.ts`: an empty `previousTurns` gives
    exactly one `user` message (first-question scenario). Two turns give
    `user, assistant, user, assistant, user` in order, with the bare question and answer texts. The
    system prompt is first and identical whatever the turns.
  - `tools-get-assistant-conversation-window.service.spec.ts` (repository mocked): the statement
    carries `accountId` and `conversationId` from the arguments, orders by `rowId desc` with `limit`
    = size. The rows returned newest-first come back oldest-first, mapped to `{ question, answer }`
    only. The ordering and the mapping are the real logic here. The SQL filter itself is proved by
    the e2e below, not by asserting the mock.
  - `tools-ask-assistant-assistant-usage.handler.spec.ts`: the window service receives
    `principal.accountId`, `payload.conversationId` and `MAX_ASSISTANT_PREVIOUS_TURNS`, and its
    result reaches `model.ask` as `previousTurns`. A question refused by length or quota never calls
    it.
- **Backend, e2e** — `test/acceptance/tools/assistant-ask.e2e-spec.ts`, `pnpm --filter aurora-back
  test:e2e`. It already boots the real `AppModule` with a recording fake model (`:94,112,376`). The
  account filter and the window are proved here against real SQL. Scenarios:
  - a second question carries the first turn;
  - `OTHER_ASKER_ID` asking with `ASKER_ID`'s `conversationId` sends no previous turns;
  - more than N stored turns sends only the last N, oldest first;
  - turns of another conversation of the same account are absent.

  The suite runs against the shared database and is executed by the owner, not by CI (its header).
- **Frontend** — `pnpm --filter aurora-front test --include <spec>`:
  - `tools-assistant.service.spec.ts`: `newConversation()` empties `messages`; the next `ask` sends a
    different `conversationId`; `isAvailable()` and `isOpen()` stay true; no status query is issued.
    The existing «drops the conversation when the account changes» test keeps guarding `reset()`.
  - `tools-assistant-chat.component.spec.ts`: the header button calls `newConversation()` and is
    disabled while pending.

  - `tools-assistant-chat.component.spec.ts`: with the chat open, opening a Spartan dialog through
    the real `Dialog` leaves the chat's overlay host as the last child of `.cdk-overlay-container`,
    after the dialog's backdrop. While the manual help sheet is open, the chat's host is left where it
    is, before the dialog's. DOM order is observable in
    jsdom. Hit-testing (`elementFromPoint`) and the real click and typing are not, so the spec
    scenarios are re-checked in the running app as in the orchestrator measurement.
- **CLI** — `pnpm cli:test`: a new
  `packages/cli/test/codegen/frontend/dialog-close-on-outside-emission.test.ts`, modelled on
  `dialog-autofocus-emission.test.ts`. Dialog mode emits `closeOnOutsidePointerEvents="false"` on the
  `<hlm-dialog>`; view mode emits no dialog. Golden fixtures updated.
- **Quality of answers with history** — `pnpm --filter aurora-back test:assistant-contract` (real
  model, on demand) before archive, with one follow-up case.

## Risks / Trade-offs

- [The follow-up gets no manual section and answers `NOT_FOUND` (proposal, Known risk)] → Measured in
  the browser during apply. Only a measured failure opens new work.
- [Plain-text prior answers next to a JSON-constrained current answer change answer quality] → The
  contract suite run above. The system-prompt line keeps the sections as the only source.
- [A CDK or Spartan upgrade changes the overlay DOM (pane class, pane → host → container), or
  re-enables `usePopover` in `provideSpartanHlm()`, so the move stops working] → Visible at a glance
  (the chat goes back under the backdrop), and the chat component spec on DOM order fails. No
  defensive fallback is added.
- [Escape typed in the chat input while a dialog is open closes the dialog] → The dialog is still the
  last overlay of the keyboard dispatcher (`brain-dialog.mjs:270-277`). Escape is an allowed close of
  the dialog per the spec. Accepted.
- [With a dialog open, a collapsed chat cannot be reopened] → Still holds. The launcher is a
  `position: fixed` page element (`chat.component.ts:95-104`), under the `.cdk-overlay-container` and
  the full-viewport backdrop. The move applies only to an open chat's overlay host. Outside the spec
  scenarios, which start with the chat open. Recorded; no work without an incident.
- [Hand-written dialogs keep `closeOnOutsidePointerEvents` true, so a click on the moved chat closes
  them] → The spec covers generated form dialogs only. A hand-written dialog that needs it declares the
  same attribute.
- [Input tokens per question grow up to N turns] → Bounded by the constant and counted by the
  existing quota (BR-TOOLS-ASSISTANT-USAGE-001).

## Migration Plan

No schema, data or key-value change. Deploy is the usual backend + frontend release. After the source
edits, run `node scripts/packager/publish.mjs` so the mirrored `tools` package and the 25 package list
components carry the change, then `pnpm test:packager`. Rollback is a revert: no stored data depends
on the change, and turns are written exactly as before.
