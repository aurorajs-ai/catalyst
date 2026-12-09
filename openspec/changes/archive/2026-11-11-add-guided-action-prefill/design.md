## Context

See proposal.md (Why, What Changes, Architectural artifacts) for motivation. The current state that
shapes the approach:

- **Ask flow.** One handler serves GraphQL and REST
  (`backend/src/@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.ts`).
  It validates the input (`assertInput`, ~180), reads the allowed sections (~110), builds the offered
  actions from them (~115), calls the model port (~121-134), keeps only offered action ids (~140-142),
  stores the turn with `question` and `answer` only (~144-159) and returns the actions without
  `prefill` (~169-175). The REST DTO (`@api/tools/assistant-usage/dto/tools-ask-assistant.dto.ts`) has
  no class-validator and there is no global `ValidationPipe`: the handler is the only place that
  validates both transports.
- **Model port and adapter.** `ToolsAssistantModelInput` carries question, lang, sections, actions
  (`id, label, kind`) and previous turns; the output carries `chosenActions: { actionId }[]`
  (`domain/tools-assistant-model.port.ts:39-54`). The Anthropic adapter puts a fixed system prompt
  first for caching (`@app/tools/anthropic/shared/functions/tools-anthropic-build-assistant-request.function.ts:5-17`),
  renders the user message as text blocks (~41-69) and asks for a structured answer whose JSON schema
  sets `additionalProperties: false` (`shared/types/tools-anthropic-assistant-answer.types.ts:5-28`);
  the parser narrows it with type guards, no casts (`tools-anthropic-parse-assistant-answer.function.ts`).
- **Compiled `prefill`.** The manual compile writes `prefill: string[]` (field names only) on each
  compiled action (`scripts/manual/compile.ts:533-553, 605, 622`; spec `tools-assistant-guided-actions`,
  «A compiled creation action carries the fields the assistant may fill»). The backend type is
  `ManualActionRecord.prefill` (`backend/src/@aurora/modules/manual/domain/manual.types.ts:16`). The
  section reader drops it (`application/manual-catalog-section-reader.ts:49`) and so does the index
  the command palette reads (`application/manual-find-index.handler.ts:13`).
- **Runner.** `GuidedActionRunner` (`frontend/src/@aurora/modules/manual/guided-action-runner.service.ts`)
  navigates, clicks the list's `main-action` control and starts the tour. It already bounds its waits
  with `CREATE_CONTROL_TIMEOUT_MS = 5000` (~25, 105, 131). Importers: `tools-assistant.service.ts:5`
  and `command-palette.component.ts:14` (both through `@aurora/modules/manual`), plus the palette
  README.
- **Generated form.** The form owns `readonly signalForm = form(this.model, …)` (template ~757 / 781).
  Every field and relation partial binds its control with `[formField]="signalForm.<prop>"`
  (`packages/cli/src/templates/codegen/partials/{fields,relationships}/*.eta`). Reading the required
  `mode` input during construction throws NG0950 (template comment ~748-750). Enum labels follow the
  key `<bc>.<module>.<Field>.<OPTION>` (`partials/fields/enum-field.eta:11`). No template reads
  `hasAssistant` today; the schema accepts it on the module and the property
  (`packages/cli/src/generator/domain/model.ts:258-259, 397`), and the property flag is documented as
  «excludes the property from the fields the assistant may fill».
- **Signal Forms 22.2.0** (`frontend/node_modules/@angular/forms`, measured below in D4).

## Goals / Non-Goals

**Goals:**

- One registry of the open form with three operations, fed only by what the YAML declares.
- One validator of written values: the live options of the open form.
- The snapshot crosses the backend to the provider and is never stored.

**Non-Goals:**

- Custom field values (`customFieldValues`) in the snapshot: they are not declared in the module YAML,
  so the generated registration does not list them (golden rule 1).
- Registration of hand-written screens (rules engine, workbenches): they take part only when someone
  registers them by hand, when a real need appears (T-371 comment #1).
- The form-embed component (`*-form-embed.component.ts`): the spec contract covers `*-form.component.ts`.
- Writing relation or text fields, resolving a name to an id, saving.
- A confirmation control for writes (exploration decision 6).
- A size cap on the snapshot beyond the GraphQL body limit (see Risks).

## Decisions

### D1. Module placement and the runner move

- `frontend/src/@aurora/modules/assisted-form/`: `assisted-form.service.ts` (root `@Service()`),
  `assisted-form.types.ts`, `assisted-form.service.spec.ts`, `index.ts`, `README.md`.
- `frontend/src/@aurora/modules/guided-action/`: `guided-action-runner.service.ts` and its spec, moved
  with `git mv` from `manual/`, `index.ts`, `README.md`. The runner keeps importing `TourRunnerService`,
  `ManualService` and the `ManualIndexAction` type from `manual/`; `manual/` never imports
  `guided-action/` (one direction, no cycle).
- `manual/index.ts` drops its `guided-action-runner.service` export; `@aurora/modules/index.ts` gains
  `./assisted-form` and `./guided-action` (HR-BARRELS-005). The two importers switch to
  `@aurora/modules/guided-action`; the palette README row points to the new module.
- READMEs follow `command-palette/README.md`: what belongs (registry of the open form; running a
  declared action), what does not (DOM writes, saving, inferring fields), the public surface.

*Alternative considered:* keep the runner in `manual/`. Rejected in the exploration (decision 2): two of
its three users are not the manual.

### D2. Registry contract (`AssistedFormService`)

```ts
type AssistedFieldKind = 'enum' | 'boolean' | 'text' | 'relation' | 'other';

interface AssistedFieldDescriptor {
  name: string;          // key in signalForm
  kind: AssistedFieldKind;
  labelKey: string;      // i18n key of the field label
  options?: { value: string; labelKey?: string }[]; // enum and boolean only; a boolean option has no labelKey and the registry labels it with the root-catalog `Yes` / `No`
  isMasked: boolean;     // password, encrypted or hasAssistant: false
}

register(registration: {
  formId: string;        // '<bc>.<module>', the chapter-id convention
  mode: Signal<'new' | 'edit'>;
  form: FieldTree<…>;    // the form's signalForm
  fields: AssistedFieldDescriptor[];
}): void;                // must run in an injection context; unregisters on the caller's DestroyRef

isOpen: Signal<boolean>; // the runner waits on it for the registration (D13)
currentRegistration(): { formId: string } | null; // identity of the open registration (D10: an answer acts only on the one it was asked from)
snapshot(): AssistedFormSnapshot | null;
patch(values: { field: string; value: string }[]): { written: string[]; dropped: string[] } | null;
focus(field: string): boolean;
clearHighlight(): void;
```

- One slot. A new registration replaces the current one; unregistering clears the slot only when it
  still holds that registration (a dialog closing after a newer form opened does not erase it).
- `null` from `snapshot`/`patch` and `false` from `focus` mean «no open form»: nothing changed.
- The registry knows only what the descriptor declares. Signal Forms has no option metadata, so the
  options come from the YAML through the generated descriptor (D6). A field not in the descriptor does
  not exist for the registry.
- `mode` is passed as the signal, never read at registration: reading it during construction throws
  NG0950.
- Wire encoding of values to patch: every option is carried as a string (`'true'`/`'false'` for a
  boolean). `patch` finds the option whose string equals the given value, by exact comparison, and
  writes the typed option (`true`/`false`, or the enum literal). No case folding, no label matching.
- `patch` writes only `kind` `enum` or `boolean` with `isMasked: false` whose field state is not
  `disabled()` (the generated form disables create-only fields in edit mode and base fields while a
  non-base locale is edited). Each written field is marked dirty: a write through the field state does
  not, and the generated Save waits for a dirty form. A masked enum
  (`hasAssistant: false`) is not writable: the YAML flag means «not fillable by the assistant»
  (`model.ts:258`), the same rule the compile applies to `prefill`.

### D3. Snapshot content (open point d)

Decision: the snapshot carries, per field, `name`, translated `label`, `kind`, `options` (value and
translated label, enum and boolean only), `value`, `isMasked`, `isDisabled`, `isRequired`, `isEmpty` and `errors`
(the `kind` of each `ValidationError`), plus `formId` and `mode`. A masked field carries no `value`
and no `options`.

Reason:

- To explain a field the model needs its label and kind; the manual section names it by its label,
  not by its key.
- To turn «quiero express» into a valid write the model needs the option values and their labels;
  without the values it guesses, and `patch` drops the guess.
- The backend does not validate values (D9), so it needs neither types nor options for itself; they
  exist for the model.

*Alternative considered:* values and errors only, as the proposal lists them. Rejected: the model
could not choose a valid option and every write would be dropped.

### D4. Focus and highlight on non-native controls (open point a)

Measured by reading the installed source (`@angular/forms` 22.2.0):

- `FieldState.focusBoundControl()` focuses the first binding in DOM order
  (`fesm2022/_validation_errors-chunk.mjs:1369-1376`); a binding focuses with `focuser`, which defaults
  to `this.element.focus()` on the `[formField]` host (`fesm2022/signals.mjs:1263, 1336-1338`).
- The default is replaced only when the control registers a `focus` option: a custom control
  (`FormValueControl`) does so with its optional `focus()` method (`signals.mjs:951-954`;
  `types/signals.d.ts:609-615`); a `ControlValueAccessor` never does (`signals.mjs:1015`, only `reset`).
- `hlm-select` / `hlm-select-multiple` bind through `BrnSelect`, a `ControlValueAccessor`
  (`@spartan-ng/brain/fesm2022/spartan-ng-brain-select.mjs:46-51`); its host declares no `tabindex`
  (`frontend/libs/ui/select/src/lib/hlm-select.ts`). `au-search-select`, `au-async-search-select` and
  `aurora-grid-select-element` are `FormValueControl`s with no `focus()` and only `class: 'block'` on
  the host (`frontend/src/@aurora/components/{search-select,async-search-select,grid-select-element}/`).
- Conclusion from the source: on every relation control, `focusBoundControl()` calls `focus()` on a
  host that is not focusable, which does nothing. Native `input`/`textarea` (text fields) receive the
  focus.

Not measured: the browser behavior (whether any runtime attribute makes those hosts focusable).

Decision:

- `focus(field)`, text or relation: call `focusBoundControl()`; when `document.activeElement` is not
  inside `formFieldBindings()[0].element`, focus the first tabbable descendant of that element (the
  select trigger button, the search input). Both steps use the public API and the bound element; no id
  and no `data-*` is added.
- `focus(field)`, enum or boolean: highlight `formFieldBindings()[0].element` by adding literal
  Tailwind classes (a ring) defined in `assisted-form.service.ts`, so the Tailwind scan finds them.
- **First apply task: a spike** in the browser on a generated form with a `select`, a `search-select`
  and an enum: confirm the no-op and that the descendant step lands on the trigger/input. If
  `focusBoundControl()` already works on a control, the descendant step simply does not run for it.

*Alternative considered:* implement `focus()` on the three Aurora controls (the public hook,
`FormUiControl.focus`). Rejected as the only fix: `hlm-select` is a vendored Spartan
`ControlValueAccessor`, which has no such hook, so the descendant step is needed anyway; one step in
the registry covers every control.

### D5. Highlight lifecycle

- At most one highlighted element. `highlight` removes the previous one first.
- The registry records the field's value when it highlights and runs an effect on that field's
  `value()`: a value different from the recorded one clears the highlight. Recording after the write
  keeps the patch's own write from clearing its highlight.
- The chat calls `clearHighlight()` in `ask()` before sending (event «another question»).
- Unregistering clears it (event «the form closes»).
- No timer anywhere.
- A patch that writes several fields highlights the last one written; the announcement (D10) lists
  all of them. Reason: the spec allows one highlight at a time.

### D6. Generated registration under `hasAssistant: true`

- Gate: `const hasAssistant = it.schema.hasAssistant === true;` in the form template, following the
  `hasCustomFields` precedent. Strict literal: the loader already rejects non-booleans
  (`schema-loader.ts:136`). A child module reads its own schema, so a parent's flag never reaches it.
- With the flag, the template adds `AssistedFormService` to the `@aurora` imports and, after
  `signalForm`, a constructor (no field: `register` returns `void`):

  ```ts
  constructor() {
    inject(AssistedFormService).register({
      formId: '<bc>.<module>',
      mode: this.mode,
      form: this.signalForm,
      fields: [/* one descriptor per emitted field */],
    });
  }
  ```

- Descriptors are built from `emittedFormFields`, the fields the form renders; `emittedFields` (the
  model) would add hidden members such as `id` with no control to point at. The kind comes from
  a new pure helper beside the existing predicates in `packages/cli/src/generator/domain/`:
  `enum` (single-value enum), `boolean`, `relation` (any `relationship`), `text` (`varchar`, `char`,
  `text`), `other` (the rest, including enum arrays). `isMasked` is `password`, `encrypted` or
  `hasAssistant === false`. Options come from `enumOptions`; the label keys reuse `propLabel` and the
  enum key convention.
- Without the flag the template emits nothing new; the render is byte-identical.
- No `blueprint/**/*.module.yaml` gains the flag in this change (golden rule 1). No form is regenerated.

### D7. The compiled `prefill` carries the options of each field

Problem: today the compiled `prefill` holds field names only (`compile.ts:543-552`). When the model
proposes an action the form is not open yet, so there is no snapshot and the model does not know the
option values (`GOOGLE`, `IMAP`…: `blueprint/tools/mailbox.module.yaml:56-59`). The manual names options
by their labels, never by their codes (`catalyst-user-manual`, «The reader is the end user»), and
`patch` drops a guessed value, so an enum prefill would almost always be dropped.

Decision (owner, 2026-11-11): the compile writes `prefill: { field: string; options: string[] }[]`.

- `enum` property: `options` is its `enumOptions`, in declaration order. An `enum` property that
  declares no `enumOptions` (absent or empty) is not listed: there is nothing to choose from, and the
  compile does not invent options (golden rule 1).
- `boolean` property: `options` is `['true', 'false']`, the wire encoding of D2.
- The selection rule is unchanged (module `hasAssistant: true`; not `readOnly`; not
  `hasAssistant: false`; `password`/`encrypted` never listed), and so is the empty list for `open`
  actions, modules without the flag and routes without a module YAML. The spec delta is the MODIFIED
  «A compiled creation action carries the fields the assistant may fill» in
  `specs/tools-assistant-guided-actions/spec.md`.
- Files: `scripts/manual/compile.ts` (`ManualAction.prefill` ~51, `computePrefill` ~533-553) and its
  test `scripts/manual/compile.test.ts` («guided actions prefill», ~870-930); the mirror
  `packages/cli/src/templates/monorepo/scripts/manual/{compile,compile.test}.ts` is regenerated by
  `node scripts/packager/publish.mjs`, never edited (HR-ARTIFACTS-001); the hand-written backend mirror
  of the JSON contract, `ManualActionRecord.prefill` (`backend/src/@aurora/modules/manual/domain/manual.types.ts:16`);
  `ManualReadAction` gains the same `prefill` and the section reader keeps it
  (`manual-catalog-section-reader.ts:49`). The palette index keeps omitting it
  (`manual-find-index.handler.ts:13`).
- The options are a hint for the model, not the validator: the backend checks the field against the
  list (D9) and `patch` checks the value against the live form (D2). A form regenerated after a YAML
  edit and a manual compiled before it can disagree for one deploy; `patch` drops the stale value.

*Alternative considered:* keep `prefill: string[]` with zero contract change. Rejected by the owner:
enum prefill, half of the feature, would not work.

### D8. Wire contract

GraphQL (`tools-assistant-usage.graphql`), mirrored by the REST DTOs:

```graphql
input ToolsAssistantFormOptionInput { value: GraphQLString!  label: GraphQLString! }
input ToolsAssistantFormFieldInput {
  name: GraphQLString!  label: GraphQLString!  kind: GraphQLString!
  options: [ToolsAssistantFormOptionInput!]!  value: JSON
  isMasked: GraphQLBoolean!  isDisabled: GraphQLBoolean!  isRequired: GraphQLBoolean!  isEmpty: GraphQLBoolean!
  errors: [GraphQLString!]!
}
input ToolsAssistantFormSnapshotInput {
  formId: GraphQLString!  mode: GraphQLString!  fields: [ToolsAssistantFormFieldInput!]!
}
# ToolsAskAssistantInput gains:   form: ToolsAssistantFormSnapshotInput
type ToolsAssistantFieldValue { field: GraphQLString!  value: GraphQLString! }
# ToolsAssistantAction gains:     prefill: [ToolsAssistantFieldValue!]!
# ToolsAssistantAnswer gains:     formWrites: [ToolsAssistantFieldValue!]!  focusField: GraphQLString
```

- `form` is optional: a question outside a form sends none. `value` uses the existing `JSON` scalar
  because a field value can be text, number, date, list or id.
- GraphQL rejects a `form` that is not the input object. For REST, the handler checks the shape with
  type guards in `assertInput` (extended) and throws `toolsAssistantInvalidInput()` before the quota
  and the provider. This is the «free text fails validation» scenario on both transports. HR-ACL-001:
  narrowing by guards, no double cast.
- `@api/graphql.ts` (backend) and `frontend/src/app/aurora.types.ts` are regenerated.
- Additive change: an old client keeps working (new outputs default to `[]` / `null`).

### D9. Backend validation

- **Action prefill (spec, allow-list).** The reader passes the compiled `prefill` (D7). For each
  chosen action the handler keeps a value only when its field is one of the `field`s of that action's
  compiled `prefill`; others are dropped and the action is still returned. The value itself is not checked here: `patch` checks it against the live form.
- **Form writes and focus.** Kept only when the request carried a snapshot and the field is in it;
  otherwise dropped. Membership only, like the action-id check (~140-142): the snapshot comes from the
  client, so a value check here would only repeat, with client data, what `patch` does with the live
  form.
- The palette index keeps excluding `prefill` (`manual-find-index.handler.ts:13`): the palette never
  prefills.

### D10. Chat behavior

- `ask()`: `clearHighlight()`, then `payload.form = assistedForm.snapshot() ?? undefined`.
- On the answer, only when the registration open now is the one the question was sent from
  (`currentRegistration()` compared by identity: another form, or another record of the same `formId`,
  is not): `patch(formWrites)`; the chat appends to the assistant message one announcement line
  per field in `written` («Prioridad: Exprés», built from the snapshot labels and an i18n key of the
  `tools` scope). A dropped value produces no line. Then `focus(focusField)` when present. Otherwise the answer is shown as text only: nothing is
  written, focused or announced. A boolean is announced with the translated yes / no.
- The system prompt tells the model not to state writes in its answer: the announcement comes from what
  `patch` actually wrote, so an invalid value is never announced as written (spec «A value outside the
  options is dropped and not announced as written») without trusting the model's prose.
- `runAction()` passes `action.prefill` to the runner; the palette passes nothing.

### D11. Prompt and parser changes (`@app/tools/anthropic/`)

- System prompt, fixed lines added (the prefix stays cacheable): the open form is what the user is
  filling; explain any field from the form and the sections; write a field only when the user asks in
  the current question, only `enum`/`boolean`, only a listed option value; never text, relation or
  masked fields; never say in the answer that a field was written; name in `focusFields` the field an
  explanation is about; give prefill only for the listed fields of an offered action.
- User message: after the sections, a `<form id mode>` block with one line per field (masked fields
  show state only); each offered action line adds its compiled prefill fields with their options
  (`prefill: priority [NORMAL, EXPRESS], isUrgent [true, false]`).
- Answer schema: `chosenActionIds` becomes `chosenActions: [{ actionId, prefill: [{ field, value }] }]`;
  new `formWrites: [{ field, value }]` and `focusFields: string[]` (the handler keeps the first valid
  one). Every object keeps `additionalProperties: false`; values are strings (D2 encoding), so the
  schema needs no union or nullable type.
- Port: `ToolsAssistantModelInput` gains `form: ToolsAssistantModelForm | null` and
  `prefill: { field, options }[]` on actions; the output gains `prefill` per chosen action, `formWrites` and `focusField`. Neutral
  types; the adapter maps them (HR-PORTS-001).

### D12. The snapshot is never stored

The turn input is built field by field (~144-158) and gains nothing; the window of previous turns reads
question and answer only (BR-TOOLS-ASSISTANT-USAGE-003, `readPreviousTurns` ~213-218). Neither the
handler nor the adapter logs the snapshot (same rule as the question). A handler test asserts the
stored turn has no snapshot data, and a request-builder test asserts previous turns never carry a
`<form` block.

### D13. Form that never registers (open point c)

Decision: after opening the form, the runner waits for the registry slot to be filled, bounded by the
existing `CREATE_CONTROL_TIMEOUT_MS`. If nothing registers, it writes nothing, logs one
`console.warn` naming the action id, and resolves as today. No retry, no extra chat message.

Reason:

- The wait is not speculative: a view-mode form registers after a lazy route loads, a dialog form after
  the dialog renders, so `patch` right after the click would always find an empty slot.
- The bound reuses the runner's own constant, so a missing registration ends the wait instead of
  leaving a pending promise.
- The failure stays visible: the form shows empty fields and the chat announces nothing (D10). The
  warning names the action for the developer (precedent: `widget-permission-filter.ts`). The real cause
  (a form whose registration was removed by hand) is fixed in that form, not covered downstream.

### D14. Business rules

- BR-TOOLS-ASSISTANT-USAGE-002 is derogated by `/business-rules:promote` after archive; its statement
  becomes false (an action now prefills).
- Reserved ids, following the block-1 precedent (catalog ends at USAGE-003):
  BR-TOOLS-ASSISTANT-USAGE-004 (actions with prefill, replaces 002) and BR-TOOLS-ASSISTANT-USAGE-005
  (assistance inside the open form). The rules are not written before promote.
- Citations: the five `@rule BR-TOOLS-ASSISTANT-USAGE-002` sites (handler, section reader, runner,
  chat service, palette) move to `004`; the registry's `patch`/`focus`, the snapshot handling in the
  handler and the chat's write/announce code cite `005`. Orphans until promote; `br:validate:citations`
  is advisory.
- Kept: 001 (the snapshot only adds input tokens, still recorded), 003 (the snapshot is not a turn),
  BR-TOOLS-ASSISTANT-CONVERSATION-001, BR-TOOLS-KEY-VALUE-001 (as stated in the proposal).

### D15. Harness rules

HR-FLOWS-001 (one handler, new fields), HR-PORTS-001 (neutral port fields, adapter maps them),
HR-ACL-001 (guards, no double cast), HR-BARRELS-005 (two barrels in `@aurora/modules/index.ts`),
HR-CODEGEN-001 (template change, no parallel module), HR-ARTIFACTS-001 (mirrors under
`packages/cli/src/templates/` refreshed with `node scripts/packager/publish.mjs`, never by hand).

### D16. Test strategy and runners (TDD active)

Generated registration (open point b): proved inside the existing CLI template suite,
`packages/cli/test/codegen/frontend/`, which already renders the form template with in-test schemas
and typechecks the output (`custom-field-value-form.test.ts:47-61`,
`test/helpers/typecheck-rendered-frontend.ts`). No YAML of the repo turns the flag on, and no new test
category, fixture bounded context or directory is created.

| Unit | Test file | Runner |
| --- | --- | --- |
| Registration emitted with the flag; masked and `hasAssistant: false` fields marked; options from `enumOptions`; no reference without the flag; a child without the flag emits none; rendered output typechecks | new `packages/cli/test/codegen/frontend/assisted-form-registration.test.ts` (in-test schemas; `@aurora` ambient in `typecheck-rendered-frontend.ts` gains `AssistedFormService`) | `pnpm cli:test` (scoped: `pnpm --dir packages/cli exec mocha --forbid-only <file>`) |
| Flag-off byte identity | existing baseline `encrypted-field-form.test.ts:215-228` (`iam/credential`, no flag) must stay green | `pnpm cli:test` |
| Kind helper | test beside the existing domain predicates | `pnpm cli:test` |
| Registry: slot, snapshot (masking, live values), patch (exact option match, drops), focus, highlight's four events and no timer | `frontend/src/@aurora/modules/assisted-form/assisted-form.service.spec.ts` | `cd frontend && npx ng test --include='src/@aurora/modules/assisted-form/**/*.spec.ts' --watch=false` |
| Runner: waits for registration, patches, no patch when nothing registers, palette path without prefill | moved `guided-action-runner.service.spec.ts` | `cd frontend && npx ng test --include='src/@aurora/modules/guided-action/**/*.spec.ts' --watch=false` |
| Chat: snapshot sent only with an open form, highlight cleared on ask, announcement only for written fields | existing specs under `frontend/src/app/domains/admin/apps/tools/assistant/` | `cd frontend && npx ng test --include='src/app/domains/admin/apps/tools/assistant/**/*.spec.ts' --watch=false` |
| Handler: prefill allow-list, writes/focus dropped without snapshot or unknown field, invalid snapshot shape rejected before the quota, turn stored without snapshot | handler spec | `pnpm --filter aurora-back test src/@app/tools/assistant-usage/` |
| Reader keeps `prefill`; index still omits it | specs under `backend/src/@aurora/modules/manual/application/` | `pnpm --filter aurora-back test src/@aurora/modules/manual/` |
| Request builder (form block, masked fields without value, no form in previous turns) and parser (new shape) | specs under `backend/src/@app/tools/anthropic/` | `pnpm --filter aurora-back test src/@app/tools/anthropic/` |
| Compile writes `{ field, options }` (enum options in order, boolean `['true','false']`, enum without `enumOptions` not listed, existing exclusions kept) | `scripts/manual/compile.test.ts` | `pnpm test:manual` |

Each test must fail when its logic breaks: removing the `isMasked` check makes the password scenario
fail; removing the allow-list makes the `reference: A-1` scenario fail; recording the highlight value
before the write makes the «patched field is highlighted» scenario fail. The on-demand contract suite
(`pnpm --filter aurora-back test:assistant-contract`) is not a gate; it may gain questions for the new
behavior.

## Risks / Trade-offs

- [«Only when the user asks» is enforced by the prompt, not by code] → the write is limited to listed
  options of fixed-option fields, is highlighted and announced, and is never saved; the user sees it
  and changes it.
- [The descendant focus step relies on the control's inner markup] → it uses only the bound element
  and the standard tabbable set; the spike (D4) confirms it on the three relation controls before the
  registry is built.
- [User-typed values in the prompt can carry instructions] → it is the user's own text in their own
  session; the output is narrowed by the backend and by `patch`, and nothing is saved.
- [A large form grows input tokens; a crafted request could overshoot the month by one call] →
  counted against the account's own quota (BR-TOOLS-ASSISTANT-USAGE-001), same bound as today's
  concurrent overshoot.
- [Only one field stays highlighted after a multi-field write] → the announcement lists every written
  field.
- [Snapshot labels depend on the active language] → they are sent in the language of the question,
  which is what the model answers in.

## Migration Plan

1. Land backend, frontend and generator changes; run `node scripts/packager/publish.mjs`.
2. No data migration, no regeneration: no module declares `hasAssistant: true`.
3. A project opts in by setting `hasAssistant: true` on a module and regenerating its form; the
   compile then fills its `prefill`.

Rollback: revert the pull request. The GraphQL change is additive, and nothing was persisted.
