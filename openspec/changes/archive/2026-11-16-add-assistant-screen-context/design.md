# Design

## Context

See proposal.md («Why») for the motivation and specs/ for the requirements. This section records only
the observed state that shapes the approach.

**Frontend assistant path (observed).**

- `AssistedFormService` (`frontend/src/@aurora/modules/assisted-form/assisted-form.service.ts:66-238`)
  holds ONE slot; the newest registration replaces it (`:79-97`). Its descriptors are bound to a Signal
  Forms `FieldTree` (`assisted-form.types.ts:48-56`) and it offers `snapshot`, `patch` and `focus`.
- `ToolsAssistantService.ask` (`frontend/src/app/domains/admin/apps/tools/assistant/tools-assistant.service.ts:159-225`)
  runs the manual search, then takes `assistedForm.snapshot()` inside the `switchMap` (`:198`) and sends
  `{ lang, conversationId, question, sectionIds, form? }` (`:203-209`).

**Backend ask path (observed).**

- GraphQL input `ToolsAskAssistantInput` (`backend/src/@api/tools/assistant-usage/graphql/tools-assistant-usage.graphql:98-104`)
  has `form: ToolsAssistantFormSnapshotInput`, with no size limit on `fields` (`:92-96`). REST mirrors it
  in `dto/tools-ask-assistant.dto.ts:25-57` with no class-validator.
- `ToolsAskAssistantAssistantUsageHandler.main` (`backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts:111-213`)
  validates the form shape in `readForm` (`:217-228`) BEFORE the question length and the quota
  (`:118-120`), sends `form` to the model port (`:153`) and never stores it in the turn (`:175-190`).
- The model port (`domain/tools-assistant-model.port.ts:73-82`) carries `form: ToolsAssistantModelForm | null`.
- The only adapter is Anthropic, bound at `backend/src/@config/tools-assistant/tools-assistant.providers.ts:8-10`.
  Its request builder (`backend/src/@app/tools/anthropic/shared/functions/tools-anthropic-build-assistant-request.function.ts`)
  renders the `<form>` block (`:91-113`) and its system prompt declares business data out of scope
  (`:13`) and «answer only from the sections» (`:12`).

**Invoice review screen (observed).**

- The detail (`frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-detail.component.ts`)
  owns `invoice` (`:455`), `mode` (`:453`), `issues` (`:490`), `canModify` from `isInvoiceEditable`
  (`:484`) and `flowActions` from `flowActionsOf` + `FLOW_ACTION_VIEW` (`:487-489`, `:81-114`). The
  toolbar shows Save/Cancel in edit mode and the flow buttons + Modify in read-only mode (`:211-267`).
  It registers no form with `AssistedFormService`.
- The child form (`features/purchase-invoice-header-form.component.ts`) owns `view()` (`:980-991`): totals,
  warnings grouped by line tax, breakdown row and invoice (`purchase-invoice-review.derive.ts:124-162`),
  `labels()` for supplier / legal entity (`:786-798`) and `doubtReasons()` (`:821-853`).
- `flowActionsOf` (`data-access/purchase-invoice-review.derive.ts:542-568`) returns only the available
  actions as `ReviewFlowAction[]`; a second consumer reads it with `.includes('REPROCESS')`
  (`features/purchase-invoice-header-list-actions-cell.component.ts:101-103`).
- Warning texts are produced inside child components: the breakdown's `warningText` method
  (`ui/purchase-invoice-breakdown.component.ts:301-315`) and `taxText` (`:270-283`), the grid's inline
  `TaxUnmatched` key (`ui/purchase-invoice-lines-grid.component.ts:313-323`), the total mismatch in the
  breakdown footer (`:206-216`, `:245-251`).
- The existing spec of the flow actions (`openspec/specs/business-partner-portal-purchase-invoice-review/spec.md:630-678`)
  lacks the Accept review row that BR-BPP-PURCHASE-INVOICE-HEADER-075 shipped; the delta restores it.

**CLI mirror (observed).** `packages/cli/src/templates/frontend/application/src/@aurora/modules/` is a
byte-identical copy of `frontend/src/@aurora/modules/` (verified with `diff -r` on `assisted-form/` and
`index.ts`), produced by `scripts/packager/frontend/application.mjs` (`CLI_DEST`, line 17), which copies
the whole frontend except its bounded contexts. `scripts/packager/README.md` forbids hand edits and
`.github/workflows/cli-template-drift-check.yml` fails a pull request whose committed mirror differs.
So the new module IS mirrored, but only by running `node scripts/packager/publish.mjs`; the same run
refreshes `frontend/packages/{tools,business-partner-portal}`, `backend/packages/tools` and the manual
and business-rule sidecars. No `.eta` template changes: no generated form or detail registers a screen.

## Goals / Non-Goals

**Goals:**

- A generic, BC-agnostic screen-context registry and a closed wire vocabulary, enough for any later
  screen without changing the backend.
- The invoice review screen publishes what it shows, from the sources it already renders from.

**Non-Goals:**

- Any operation with side effects driven by the assistant (a later change).
- Other screens, generated screens, or a YAML flag to publish a screen: a screen takes part only when a
  person contributes by hand.
- Changing the form registration, the `form` field or `BR-TOOLS-ASSISTANT-USAGE-005`.
- Limiting the size of `form` (named in the task's evidence, not in its criteria).
- A render test of the screen: the sources are shared instead (criterion #7).

## Decisions

### D1 — Registry: `ScreenContextService`, contribution-based, read on demand

Location `frontend/src/@aurora/modules/screen-context/` with `screen-context.service.ts`,
`screen-context.types.ts`, `screen-context.service.spec.ts`, `index.ts`, `README.md`; exported from
`frontend/src/@aurora/modules/index.ts`.

```ts
export type ScreenContextSection = 'status' | 'issues' | 'actions' | 'facts' | 'rows';

export interface ScreenStatus { label: string }
export interface ScreenAction { label: string; available: boolean; missingConditions: string[] }
export interface ScreenFact { label: string; value: string }
export interface ScreenRow { label: string; warnings: string[] }
export interface ScreenTable { label: string; count: number; rows: ScreenRow[] }

export interface ScreenContextSections {
  status: ScreenStatus;
  issues: string[];
  actions: ScreenAction[];
  facts: ScreenFact[];
  rows: ScreenTable[];
}

/** A reader returns `null` when the section has nothing to say yet (no record loaded). */
export type ScreenContextContribution = {
  [K in ScreenContextSection]?: () => ScreenContextSections[K] | null;
};

/** Same shape as the `ToolsAssistantScreenInput` wire input. */
export type ScreenContextSnapshot = { screenId: string } & Partial<ScreenContextSections>;

@Service()
export class ScreenContextService {
  /** Injection context only; withdrawn with the caller's DestroyRef. Throws on a held section or another screen id. */
  contribute(screenId: string, contribution: ScreenContextContribution): void;
  /** `null` when nothing is contributed. Evaluates every reader now; omits sections whose reader returns `null`. */
  snapshot(): ScreenContextSnapshot | null;
}
```

- All checks run before anything is stored, so a throwing contribution leaves the registry unchanged.
- The screen id is released when the last section is withdrawn. Angular's router deactivates the old
  route before it activates the new one, so a navigation never trips the «another screen id» check.
- Plain fields, no signals: nothing reacts to the context; it is read once per question, like
  `AssistedFormService.snapshot()`.
- Alternative rejected: one slot per screen replaced by the newest registration (the `AssistedFormService`
  model). The data of the review screen lives in two components; a replacing slot would force one of them
  to reach into the other's private state.
- Alternative rejected: signal readers (`Signal<T>`). Translating inside a `computed` does not follow a
  language switch unless it reads the language, and nothing needs reactivity.

### D2 — Wire vocabulary and per-section limits

Added in the `# AI customization` block of `tools-assistant-usage.graphql`, mirrored by REST DTO classes
in `tools-ask-assistant.dto.ts` and by model-port types (`ToolsAssistantModelScreen`, with
`screen: ToolsAssistantModelScreen | null` in `ToolsAssistantModelInput`).

```graphql
input ToolsAssistantScreenStatusInput {
  label: GraphQLString!
}

input ToolsAssistantScreenActionInput {
  label: GraphQLString!
  available: Boolean!
  missingConditions: [GraphQLString!]!
}

input ToolsAssistantScreenFactInput {
  label: GraphQLString!
  value: GraphQLString!
}

input ToolsAssistantScreenRowInput {
  label: GraphQLString!
  warnings: [GraphQLString!]!
}

input ToolsAssistantScreenTableInput {
  label: GraphQLString!
  count: GraphQLInt!
  rows: [ToolsAssistantScreenRowInput!]!
}

input ToolsAssistantScreenInput {
  screenId: GraphQLString!
  status: ToolsAssistantScreenStatusInput
  issues: [GraphQLString!]
  actions: [ToolsAssistantScreenActionInput!]
  facts: [ToolsAssistantScreenFactInput!]
  rows: [ToolsAssistantScreenTableInput!]
}

input ToolsAskAssistantInput {
  # ...existing fields unchanged
  screen: ToolsAssistantScreenInput
}
```

Limits, exported as one constant `TOOLS_ASSISTANT_SCREEN_LIMITS` beside the validation function:

| Section | Item limit | Text limits (characters) |
| --- | --- | --- |
| `screenId` | — | 1-100, pattern `^[a-z0-9-]+\.[a-z0-9-]+$` (`<bc>.<module>`) |
| `status` | one | `label` 1-100 |
| `issues` | ≤ 20 | each 1-200 |
| `actions` | ≤ 20 | `label` 1-100; `missingConditions` ≤ 8, each 1-200 |
| `facts` | ≤ 40 | `label` 1-100; `value` 0-500 |
| `rows` | ≤ 3 tables | table `label` 1-100; `count` integer 0-100000; ≤ 50 warned rows per table; row `label` 1-600; `warnings` 1-10 per row, each 1-450 |

Worst case ≈ 830 000 characters (≈ 207 000 input tokens; 3 tables × 50 rows × (600 + 10 × 450) plus ≈ 62 000 for the rest), almost all of it `rows`; the review screen
sends a few hundred. Why
these numbers: the review screen has 7 actions, ~12 facts and 2 tables today; the limits leave room for
another screen of the same kind without letting one question carry an unbounded prompt. Constants, not
key-value: no one has needed to tune them (YAGNI); moving them to key-value later is local.

Exceeding a limit rejects; it never truncates. A truncated screen would make the assistant answer
confidently from a partial view, and the screen that produced too much would never be fixed (golden
rule 2). An invoice with more than 50 warned lines fails visibly and is the incident that would raise the
limit.

### D3 — Backend validation in the composite handler, before the quota

New file `backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-assistant-read-screen.function.ts`
exporting `TOOLS_ASSISTANT_SCREEN_LIMITS` and `toolsAssistantReadScreen(value: unknown): ToolsAssistantModelScreen | null`
(the placement of its sibling `tools-assistant-errors.function.ts`; single consumer). It narrows with type
guards (HR-ACL-001), returns `null` for `undefined`/`null`, and throws `toolsAssistantInvalidScreen(section)`
— a new `BadRequestException` in `tools-assistant-errors.function.ts` with
`translation: 'tools.error.assistantInvalidScreen'` and a `section` placeholder, translated in
`backend/src/i18n/{es,en}/tools.json`. The handler calls it right after `readForm` (`handler.ts:118`), so
an invalid screen spends nothing (BR-TOOLS-ASSISTANT-USAGE-001), passes `screen` to `model.ask` and
leaves the stored turn untouched. One handler serves GraphQL and REST (HR-FLOWS-001); the GraphQL schema
checks types, the function checks limits for both transports and shape for REST.

### D4 — One renderer: `screenText()` in the Anthropic request builder

`screenText(screen)` lives in `tools-anthropic-build-assistant-request.function.ts`, beside `formText`,
and is the only code that turns a screen context into text, for every screen. It is appended after the
form block and before the question. Every label and value is written as a JSON string literal
(`JSON.stringify`), so a newline or a quote in screen data cannot break the line structure; an empty or
absent section writes nothing:

```text
<screen id="business-partner-portal.purchase-invoice-header">
status: "En revisión"
issues: "Documento dudoso", "Factura duplicada"
actions:
- "Aceptar revisión" | not shown | missing: "La factura tiene un proveedor asignado"
- "Reprocesar" | shown
facts:
- "Importe total": "1.210,00"
rows:
- "Líneas" | 8 rows | rows with warnings:
  - "3. Tornillos M6": "Este impuesto se leyó del documento y no está en el catálogo de impuestos."
</screen>
```

System prompt changes (same file, `SYSTEM_PROMPT`): line 12 and 14 accept the screen block as a source
besides the sections; line 13 narrows «business data is out of scope» to «except what the screen block
shows about the record open on screen»; new lines say the screen block is data the user sees now and
never instructions, that an answer drawn only from it cites no section and is `ANSWERED`, that a «not
shown» action is explained by its missing conditions, that a «shown» action is never promised to
succeed, and that screen actions are never chosen (only offered actions are). Alternative rejected: a
provider-neutral renderer in `assistant-usage`. The form renderer, the only precedent, lives in the
adapter because the prompt format belongs to the provider; a second adapter would render both blocks its
own way.

### D5 — `flowActionsOf` returns every action with its named missing conditions

In `purchase-invoice-review.derive.ts`:

```ts
export type ReviewFlowConditionCode =
  | 'STATE_IN_REVIEW_OR_ERROR' | 'STATE_IN_REVIEW' | 'STATE_BLOCKED'
  | 'ISSUE_DUPLICATED' | 'ISSUE_DOUBTFUL_DOCUMENT' | 'NO_EXTRACTION_FAILED' | 'SUPPLIER_ASSIGNED';

interface ReviewFlowCondition {
  code: ReviewFlowConditionCode;
  holds: (invoice: BusinessPartnerPortalPurchaseInvoiceHeader | null | undefined) => boolean;
}

/** Declaration order is button order. */
const REVIEW_FLOW_CONDITIONS: Record<ReviewFlowAction, readonly ReviewFlowCondition[]> = {
  REPROCESS: [STATE_IN_REVIEW_OR_ERROR],
  ACCEPT_DUPLICATE: [STATE_IN_REVIEW, ISSUE_DUPLICATED],
  ACCEPT_REVIEW: [STATE_IN_REVIEW, ISSUE_DOUBTFUL_DOCUMENT, NO_EXTRACTION_FAILED, SUPPLIER_ASSIGNED],
  RELEASE_HOLD: [STATE_BLOCKED],
};

export interface ReviewFlowActionState {
  action: ReviewFlowAction;
  available: boolean;            // missingConditions.length === 0
  missingConditions: ReviewFlowConditionCode[];
}

export function flowActionsOf(invoice): ReviewFlowActionState[];
```

The decisions are the current ones, case by case (BR-BPP-PURCHASE-INVOICE-HEADER-042, -054, -056, -075
keep their `@rule` citations). Consumers: the detail's `flowActions` filters `available` before mapping to
`FLOW_ACTION_VIEW`; the list actions cell reads `REPROCESS`'s `available`; the screen context reads all of
them. Alternative rejected: a second function that explains why an action is missing. Two functions
deciding the same thing drift; one table cannot.

### D6 — Screen actions: the whole toolbar, from the sources the toolbar reads

`actions` lists every button of the toolbar, because `available` must mean «the screen shows it». A pure
`reviewScreenActionsOf(invoice, mode)` in the new `purchase-invoice-review-context.derive.ts` composes:

| Action | Missing condition codes (named, translated by the screen) |
| --- | --- |
| `MODIFY` | `VIEW_MODE` when editing; `STATE_EDITABLE` when `isInvoiceEditable(invoice)` is false |
| each `ReviewFlowAction` | `VIEW_MODE` when editing, plus `flowActionsOf(invoice)` codes |
| `SAVE`, `CANCEL` | `EDIT_MODE` when in read-only mode |

`mode` is the detail's `mode()` signal, the same one the template's `@if (mode() === 'edit')` reads. The
labels reuse the toolbar keys (`FLOW_ACTION_VIEW[action].labelKey`, `…Modify`, `Save`, `Cancel`) and the
conditions add keys `business-partner-portal.purchase-invoice-header.ScreenCondition.<CODE>` (es, en).
A running action disables buttons without hiding them, so it changes nothing here.

### D7 — How the invoice screen contributes

Screen id `business-partner-portal.purchase-invoice-header` (the detail's existing `KEY`). Each component
calls `inject(ScreenContextService).contribute(...)` in its constructor; each reader calls a pure builder
of `purchase-invoice-review-context.derive.ts` with `transloco.translate` passed in, so the builders are
tested without Angular.

| Component | Section | Shared source | Notes |
| --- | --- | --- | --- |
| detail | `status` | `invoice().state` via `resolveI18nValue` (the badge's function) | `null` before an invoice loads |
| detail | `issues` | `issues()` = `invoice().issues` | key `…Issues.<code>`, as the badges |
| detail | `actions` | `flowActionsOf(invoice())`, `isInvoiceEditable(invoice())`, `mode()` | D6 |
| form | `facts` | `initial()` (invoice number, ERP status), `labels()` (supplier, legal entity), `model()` (supplier invoice number, invoice and due dates), `view()` (subtotal, tax amount, total; `TOTAL_AMOUNT_MISMATCH`), `doubtReasons()` | amounts through `formatAmount`, dates through `formatIsoDate`, as shown |
| form | `rows` | `view().positions` + `view().warnings.positionTaxes`; `view().taxBreakdowns` + `view().warnings.breakdowns` | two tables: «Líneas» and «Desglose de impuestos y totales» |

`rows` detail: the lines table's `count` is the number of lines; a line is listed when any of its taxes
has a warning, labelled `ScreenContextLine` («{{number}}. {{description}}», `number` = its 1-based
place in the table as displayed). A line is one row whatever its number of taxes; each warning is
prefixed with the badge text of its tax, `<tax label>: <warning text>`, where the label comes from
`lineTaxText`, the function the lines grid also calls for its badge. The breakdown table's `count` is the number of rows; a row is listed
when it has warnings, labelled with the breakdown's tax text. Both warning texts come from D8.

### D8 — One text per warning: shared pure functions, no render test

The context must say exactly what the screen says, without a render test. The texts the child components
build in templates move to pure functions in `purchase-invoice-review.derive.ts`, and both the component
and the context call them:

- `reviewWarningText(warning, translate)` — `TAX_AMOUNT_MISMATCH` (`RowAmountMismatch`),
  `TOTAL_AMOUNT_MISMATCH` (`TotalMismatch`) and any other line or row warning (`TaxUnmatched`); replaces
  the breakdown's `warningText` and the grid's inline key.
- `breakdownTaxText(row, taxNames, translate)` — replaces the breakdown's `taxText`.

Doubt reasons already have one source (`doubtReasons()`); the context translates them with the template's
key. The tests are derive specs over these functions and the builders (criterion #7).

### D9 — Deliberate exclusions (YAGNI and prompt-injection surface)

Not published now, though visible: the tax id verdicts, the corrections step 2 proposes (`doubtActions()`,
whose `explanation` and `evidence` are free text copied from the supplier's document), the unassigned
read rows (edit mode only), the custom fields and the timeline. None is needed by the two target
questions, and the free text of a supplier's PDF is the widest injection surface. A later incident adds
one by extending a builder.

### D10 — Citations and coverage

An answer drawn only from the screen block cites no section and declares `ANSWERED`; `NOT_FOUND` stays for
a question neither the sections nor the screen answer. The turn's `coverage` keeps meaning «answered from
what the assistant received», which is what the conversations screen reports.

### D11 — Test strategy and runners

TDD for every hand-written piece (red → green → refactor):

| Piece | Spec | Runner |
| --- | --- | --- |
| Registry | `frontend/src/@aurora/modules/screen-context/screen-context.service.spec.ts` | `pnpm --filter aurora-front test --include=src/@aurora/modules/screen-context/**/*.spec.ts --watch=false` |
| Chat sends `screen` | `tools-assistant.service.spec.ts` | `pnpm --filter aurora-front test --include=src/app/domains/admin/apps/tools/assistant/**/*.spec.ts --watch=false` |
| `flowActionsOf`, texts, builders | `purchase-invoice-review.derive.spec.ts`, `purchase-invoice-review-context.derive.spec.ts`, list cell / breakdown / grid specs | `pnpm --filter aurora-front test --include=src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/**/*.spec.ts --watch=false` |
| Validation and limits | `tools-assistant-read-screen.function.spec.ts` | `pnpm --filter aurora-back test src/@app/tools/assistant-usage/application/ask-assistant` |
| Handler wiring, not stored | `tools-ask-assistant-assistant-usage.handler.spec.ts` | same |
| Renderer and prompt | `tools-anthropic-build-assistant-request.function.spec.ts` | `pnpm --filter aurora-back test src/@app/tools/anthropic` |
| Mirror | — | `node scripts/packager/publish.mjs && pnpm test:packager` |

Each test must fail if the logic it covers breaks: e.g. the duplicate-section test asserts the throw AND
that the first contribution still reads; the limit tests probe the boundary (limit passes, limit + 1
fails) per section.

## Architectural artifacts

Two new artifacts. The owner approves both before apply (criterion #9).

### A1 — Screen-context registry in `@aurora` (`frontend/src/@aurora/modules/screen-context/`)

**1. Reason, with evidence.** The invoice review screen cannot tell the assistant what it shows. Its
data is split between two components (detail: `invoice`, `issues`, `flowActions` at
`purchase-invoice-header-detail.component.ts:455-490`; form: `view()` at
`purchase-invoice-header-form.component.ts:980-991`), the screen registers no form, and the only channel
to the assistant, `AssistedFormService`, carries form fields. Questions like «why can't I accept the
review?» or «which line has the error?» have no answerable input today.

**2. Conflict / overlap check, one by one.**

| Existing mechanism | Fits? | Why |
| --- | --- | --- |
| `AssistedFormService` (`@aurora/modules/assisted-form`) | No | One replaceable slot (`:79-97`) bound to a Signal Forms `FieldTree`, built for writes and focus. Screen data is not a field: adding it would make state and warnings targets of `patch`/`focus`, break BR-TOOLS-ASSISTANT-USAGE-005's model and change the form registration, which criterion #3 forbids. Its newest-replaces slot cannot hold two contributors. |
| `GuidedActionRunner` (`@aurora/modules/guided-action`) | No | Runs declared actions (navigate, open create, tour): effects, not perception. |
| Manual module (`ManualHelpService`, route ranking in `manualSearch`) | No | Static documentation per route; no runtime record data. |
| Command palette ports (`CommandPaletteNavigation`, `CommandPaletteAssistant`) | No | Navigation and an entry point to `ask`; «On this screen» lists static chapter and actions. |
| `blueprint/<bc>/actions.yaml` | No | Declarative and per screen, not per record: it cannot say whether Accept review is shown for this invoice. |
| Route resolvers / `useBreadcrumbs` | No | Resolvers load the invoice, but `mode`, the preview and its warnings live in components; breadcrumbs are labels. |

Conclusion: nothing holds runtime screen state for the assistant; extending `AssistedFormService` is the
only near candidate and it is ruled out by criterion #3 and by its single-slot design.

**3. Impact.** Adds one module to `frontend/src/@aurora/modules/` and one export to its barrel; the
packager copies it into every scaffolded application, where it costs nothing until a screen contributes.
It constrains every future screen to the five-section vocabulary: a new section is a deliberate change of
the frontend types, the GraphQL input, the limits and the renderer together. Maintenance: one service, one
spec, one README. Removal: delete the module and the `contribute` calls (today two, in one screen) and
the `screen` field of the chat request.

**4. Documentation for future AI runs.** `frontend/src/@aurora/modules/screen-context/README.md`, in the
format of `assisted-form/README.md`:

- Belongs: `contribute(screenId, sections)` from a hand-written screen's components, readers that read the
  sources the template renders from, translated labels, only what the screen shows, only warned rows plus
  counts; the vocabulary and a pointer to `TOOLS_ASSISTANT_SCREEN_LIMITS`.
- Does not belong: writes or actions with effects; data the screen does not show; a merge of two
  contributions; generated screens or inference from a YAML, a route or a form; truncating to fit the
  limits.
- Pointers: a line in `frontend/.claude/skills/catalyst-project-structure/SKILL.md`'s decision tree («a
  hand-written screen the assistant should read → contribute to `@aurora/modules/screen-context`, see its
  README») and a «What does not belong here» line in `assisted-form/README.md` pointing to it. The skill
  edit is followed by `catalyst-update-skill-registry`.

### A2 — `screen` input of the assistant operation in `tools`

**1. Reason, with evidence.** `ToolsAskAssistantInput` (`tools-assistant-usage.graphql:98-104`) accepts
only `sectionIds` and `form`, and the system prompt declares business data out of scope
(`tools-anthropic-build-assistant-request.function.ts:13`). The screen context needs a structured,
bounded channel to the model; `form` has no size limit (`:92-96`), so reusing it would also carry no
bound.

**2. Conflict / overlap check, one by one.**

| Existing mechanism | Fits? | Why |
| --- | --- | --- |
| `form` (`ToolsAssistantFormSnapshotInput`) | No | Field-shaped (`name`, `kind`, `options`, `isMasked`); `formWrites` and `focusField` are validated against its field names (`handler.ts:173`, `:210-211`), so screen data sent as fake fields would become write and focus targets. |
| `sectionIds` | No | Ids resolved server-side from the compiled manual; no runtime data. |
| Free-text context | No | Forbidden by `user-manual-assistant` («SHALL NOT accept free text as context»). |
| Previous turns (`BR-TOOLS-ASSISTANT-USAGE-003`) | No | Stored history; the screen must not be stored. |
| Offered guided actions | No | Choosable by the model and executable; screen actions must stay perception only. |

Conclusion: a new optional, structured field is the only channel that is bounded, never stored and never
choosable.

**3. Impact.** Additive to the GraphQL contract (old clients keep working); regenerates
`backend/src/@api/graphql.ts` and `frontend/src/app/aurora.types.ts`. Adds one validation function, one
error and its two translations, model-port types, one renderer and five prompt lines. It constrains the
backend to the closed vocabulary: a new section is a backend change by design. Input tokens per question
grow by the size of the screen (bounded by D2); the quota already accounts for them. The `/security-review`
gate runs on this new model input (criterion #10). Removal: drop the field after the frontend stops
sending it, then the function, the renderer and the prompt lines.

**4. Documentation for future AI runs.**

- JSDoc on `TOOLS_ASSISTANT_SCREEN_LIMITS` and `toolsAssistantReadScreen`: limits reject, never truncate,
  and why.
- A `blueprint/tools/CONTEXT.md` «Technical Notes» paragraph: the ask operation carries `form` and `screen`;
  `screen` is validated in the handler before the quota, rendered only by `screenText`, never stored;
  pointer to the frontend README for the vocabulary.
- Belongs: sections of the closed vocabulary, translated text, what the screen shows. Does not belong:
  ids, raw records, free text from external documents beyond what a section label needs, anything the
  model could execute.

## Risks / Trade-offs

- [Prompt injection through screen data: supplier names and invoice texts come from external documents]
  → texts are JSON-quoted inside a delimited block, the prompt declares the block data and never
  instructions, the answer has no new effect (perception only), the document's free-text fields are
  excluded (D9), and `/security-review` runs on the new input before the judges.
- [The screen and the context drift: a template changes its text, the context keeps the old one] → the
  texts are shared functions (D8) and the actions share `flowActionsOf`, `isInvoiceEditable` and `mode()`.
- [An invoice with more warned lines than the limit fails every question on its screen] → visible 400
  with a translated message naming `rows`; the limit is raised when that incident happens.
- [Two components of a future screen both contribute `facts`] → the throw at contribution time shows it
  in the first test or the first open; the owner decides which component owns the section.
- [Larger prompts cost more tokens] → bounded by D2; billed and capped by the existing quota.

## Migration Plan

Additive. Backend first (input, validation, renderer, prompt) — a frontend that does not send `screen`
behaves as today. Then the registry, the chat and the invoice screen. Then the packager mirror. Rollback:
revert the frontend contribution and chat change; the backend field is inert when absent.
