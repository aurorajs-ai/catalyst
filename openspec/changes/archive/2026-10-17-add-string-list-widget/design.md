## Context

See `proposal.md` (Why) and the two delta specs for the required behaviour. The visual and
interaction reference is `handoff/README.md` plus `handoff/screenshots/01..09`; this design records
only where Aurora departs from the handoff and how the pieces are wired.

Measured facts the design rests on:

- `color-picker` is the precedent for a Signal Forms value control in `@aurora`
  (`frontend/src/@aurora/components/color-picker/color-picker.component.ts`: `value = model()`,
  `disabled = input()`, `inputId`, exported as `ColorPickerImports`) and for a widget chain in the
  generator (`WidgetType.COLOR_PICKER` → `FORM_WIDGET_DISPATCH_TYPES` → `dispatchField` in
  `partials/form/form-body.eta` → `partials/fields/color-picker-field.eta` → import gate in
  `__module_name__-form.component.ts.eta`).
- `form-body.eta` is shared: `__module_name__-form-embed.component.ts.eta:416` includes it too, and
  a `front.detailMode: dialog` module renders ONLY the embed form (the list opens it in a dialog).
  The embed template's import gates have no color-picker entry; a string-list field there would
  emit `<au-string-list>` without its import and fail to compile.
- The Signal Forms contract (`@angular/forms/types/signals.d.ts`, `FormUiControl`) offers optional
  `disabled`, `readonly`, `invalid`, `errors`, `touch` (output) and `focus()`; the form model types
  every `array` property as `string[]` with default `[]`
  (`packages/cli/src/generator/domain/property-pick-model.ts`).
- Stacked dialogs (Spartan Brain 1.5.0, CDK 22.2.0): Escape closes only the top dialog
  (`spartan-ng-brain-dialog.mjs:270`) and focus returns to the trigger, but a click on the top
  backdrop closes both because `_isNested` (`:277-284`) only recognises connected positions and the
  CDK outside-click dispatcher notifies every overlay below. Measured in the browser: with a
  backdrop on the list dialog the click lands on it, the list closes, and the dispatcher then reports
  the click as outside to the host, where `_isTopmostOutsideTarget` returns true (`_isNested` never
  sees a centred dialog), so the host closes too. Dropping the list's backdrop only moves the click
  to the HOST backdrop, which dismisses the host. Neither dialog-level option fixes it; the check
  itself is wrong for stacked modal dialogs (1.8.0 carries identical code).
- `hlmBadge` variants are `default | secondary | destructive | outline | ghost | link`
  (`frontend/libs/ui/badge/src/lib/hlm-badge.ts`); the handoff's `success` does not exist.
- Root i18n has no `Aurora` group: the real key behind the `t('Aurora.NoResults')` doc comments is
  the root `NoResults`, and the one `@aurora` component with its own texts uses the root group
  `PdfViewer.*`. The texts of `au-string-list` follow that precedent as the root group
  `StringList.*` in `frontend/public/i18n/{en,es}.json` (owner's decision, criterion #4).

## Goals / Non-Goals

**Goals:**

- One `au-string-list` component that implements both handoff modes over Signal Forms.
- A generator chain for `dialog-string-list` / `inline-string-list` that compiles in both the
  standalone and the embedded form, and refuses any declaration that is not `varchar[]`.
- Automation drops its private input with no loss of behaviour.

**Non-Goals:**

- Virtual scrolling (see D7).
- YAML keys for the component options (`sortable`, `alphabetical`, `insertPosition`, `bulkAdd`,
  `separators`): generated fields use the defaults; a hand-written consumer sets them.
- Rendering the field's error message or hint inside the component (the generated `<hlm-field>`
  already renders label and errors).
- Fixing the missing color-picker gate in the embed template (no incident behind it).

## Decisions

### D1 — Signal Forms value control, no CVA

`StringList` (selector `au-string-list`, exported with `StringListImports` and
`type StringListTexts`, `type StringListMode` from `@aurora/components/string-list/index.ts` and
the root `@aurora` barrel, per HR-BARRELS-004) declares:

| Member | Kind | Notes |
| --- | --- | --- |
| `value` | `model<string[]>([])` | the committed value |
| `disabled`, `readonly`, `invalid` | `input<boolean>(false)` | filled by `[formField]`; `disabled` and `readonly` both render the view-only state |
| `touch` | `output<void>()` | emitted after Apply/close (dialog) and when focus leaves the panel (inline) |
| `focus()` | method | focuses the trigger (dialog) or the panel header (inline) |
| `mode` | `input<'dialog' \| 'inline'>('dialog')` | |
| `label` | `input<string>()` | dialog title; also part of the trigger's accessible name |
| `inputId` | `input<string \| null>(null)` | forwarded to the trigger/header button so `<label for>` works (same fallback-id trick as color-picker) |
| `insertPosition`, `sortable`, `alphabetical`, `bulkAdd`, `separators`, `validator` | inputs | as the handoff API |
| `translations` | `input<Partial<StringListTexts>>({})` | D3 |

No `errors` input: the message belongs to the surrounding field (`field-errors.eta`); `invalid` is
enough for the destructive border. The handoff's `placeholder` input is dropped in favour of
`translations.searchPlaceholder` — one source for that text.

Alternative rejected: `ControlValueAccessor` (handoff). Aurora forms bind `[formField]`; a CVA
would need the interop layer every other `@aurora` control avoids.

### D2 — Pure list logic beside the component

Parsing (split by `separators`, trim, drop empties, in-input dedupe), the add algorithm (restore a
pending removal, ignore existing, validator rejections, `insertPosition`), alphabetical sorting,
draft commit, display ordering and the summary counts live as pure functions in
`string-list.logic.ts` (the `color-utils.ts` precedent). The component holds the handoff's signals
(`draft`, `query`, `error`, `info`, `bulkMode`, `bulkText`, `sessionAdded`, `lastRemoved`, `open`/
`expanded`) and calls them. Rationale: the behaviour table of the spec becomes unit tests with no
DOM, and the template stays thin.

Duplicate detection is an exact, case-sensitive match (search is case-insensitive) — the server's
EMAIL_LIST and allowed-values checks compare exactly (BR-AUTOMATION-RULES-ENGINE-015).
`alphabetical` sorts with `Intl.Collator(undefined, { sensitivity: 'base' })` (the runtime locale,
not the handoff's hard-coded `'es'`); when both `alphabetical` and `sortable` are true the component
`console.warn`s once in dev mode (`isDevMode()`) and `alphabetical` wins.

### D3 — Texts: `StringListTexts`, English defaults, functions for counts and values

The component never imports Transloco (HR-PORTS-001: nothing app-coupled in `@aurora`). It merges
`translations()` over `STRING_LIST_DEFAULT_TEXTS` in a `computed`. Composite messages are built by
the component from small parts joined with ` · `, so each part is one plural choice for the
consumer. The project has no messageformat: a count text picks its `One`/`Other` key.

| `StringListTexts` key | Type | i18n key(s) under `StringList` | English default |
| --- | --- | --- | --- |
| `itemsInList` | `(n) => string` | `ItemsInListOne` / `ItemsInListOther` | `1 item in the list` / `{n} items in the list` |
| `emptyList` | `string` | `EmptyList` | `No items in the list` |
| `previewMore` | `(n) => string` | `PreviewMore` | `and {n} more` |
| `add` | `string` | `Add` | `Add` |
| `view` | `string` | `View` | `View` |
| `description` | `string` | `Description` | `Search, add or remove items.` |
| `descriptionBulk` | `string` | `DescriptionBulk` | `… Paste a list into the search box to add several at once.` |
| `searchPlaceholder` | `string` | `SearchPlaceholder` | `Search or add an item…` |
| `clearSearch` | `string` | `ClearSearch` | `Clear search` (accessible name of the clear button) |
| `bulkAdd` | `string` | `BulkAdd` | `Bulk add` |
| `bulkPlaceholder` | `string` | `BulkPlaceholder` | `One item per line` |
| `bulkHint` | `string` | `BulkHint` | `Separate items with line breaks, commas or semicolons.` |
| `bulkDetected` | `(n) => string` | `BulkDetectedOne` / `BulkDetectedOther` | `{n} items detected` |
| `bulkExisting` | `(n) => string` | `BulkExisting` | `{n} already in the list` |
| `addCount` | `(n) => string` | `AddCount` | `Add {n}` |
| `back` | `string` | `Back` | `Back` |
| `addValue` | `(value) => string` | `AddValue` | `Add «{value}»` |
| `addMany` | `(n) => string` | `AddMany` | `Add {n} items` |
| `itemCount` | `(n) => string` | `ItemCountOne` / `ItemCountOther` | `{n} items` |
| `matchCount` | `(matches, total) => string` | `MatchCountOne` / `MatchCountOther` | `{matches} matches of {total}` |
| `noMatches` | `string` | `NoMatches` | `No item matches the search.` |
| `inlineHint` | `string` | `InlineHint` | `Type to filter. Enter adds it if missing.` |
| `show` | `string` | `Show` | `Show` |
| `newBadge` | `string` | `NewBadge` | `New` |
| `remove` | `string` | `Remove` | `Remove` |
| `undo` | `string` | `Undo` | `Undo` |
| `restoreRemoved` | `string` | `RestoreRemoved` | `Restore removed` |
| `removedValue` | `(value) => string` | `RemovedValue` | `Removed «{value}»` |
| `duplicate` | `(value) => string` | `Duplicate` | `«{value}» is already in the list.` |
| `allDuplicates` | `string` | `AllDuplicates` | `All items are already in the list.` |
| `added` | `(n) => string` | `AddedOne` / `AddedOther` | `{n} items added` |
| `duplicatesIgnored` | `(n) => string` | `DuplicatesIgnoredOne` / `DuplicatesIgnoredOther` | `{n} duplicates ignored` |
| `invalidIgnored` | `(n) => string` | `InvalidIgnoredOne` / `InvalidIgnoredOther` | `{n} invalid ignored` |
| `addedCount` | `(n) => string` | `AddedCountOne` / `AddedCountOther` | `{n} added` |
| `removedCount` | `(n) => string` | `RemovedCountOne` / `RemovedCountOther` | `{n} removed` |
| `noChanges` | `string` | `NoChanges` | `No changes` |
| `reordered` | `string` | `Reordered` | `Order changed` (footer, when the order is the only change) |
| `cancel` | `string` | `Cancel` | `Cancel` |
| `apply` | `string` | `Apply` | `Apply` |
| `reorder` | `(value) => string` | `Reorder` | `Reorder «{value}»` (handle aria-label) |
| `moved` | `(position, total) => string` | `Moved` | `Moved to position {position} of {total}` |

`es.json` carries the handoff copy (`{{n}} elementos en el listado`, `Añadir en bloque`, …). The
validator's message is shown verbatim.

Deviation from the owner's example signature `added: (n, ignored) => string`: split into `added`,
`duplicatesIgnored` and `invalidIgnored` so the validator rejections fit the same message and each
part stays a single plural choice in a single-expression template arrow function.

### D4 — "New" badge uses `hlmBadge variant="secondary"`

The vendored Helm is not edited. Alternatives: `outline` + `bg-success/10 text-success` classes
(closest to the handoff green, the `--success` token exists in `styles.css`) — rejected because the
Spartan rule is built-in variants before custom classes and the owner suggested `secondary`; a new
`success` variant in `hlm-badge.ts` — rejected, vendored code is out of scope.

### D5 — Stacked dialogs: a patch of Brain's outside-click check

The list dialog is an ordinary `<hlm-dialog>` with its normal backdrop, stacked or not. The defect
is in `BrnDialogService._isTopmostOutsideTarget`, so it is fixed there, with `pnpm patch` of
`@spartan-ng/brain@1.5.0` (`patches/@spartan-ng__brain@1.5.0.patch`, `patchedDependencies` in
`pnpm-workspace.yaml`): when the topmost attached overlay has a backdrop and the overlay being asked
is not that one, it returns false, because a modal overlay above blocks outside-dismissal of
everything below it. Anything else keeps the previous behaviour. The visible result: a click on the
list dialog's backdrop closes only the list (its draft is discarded through the same close path as
Cancel), Escape closes only the topmost dialog and focus returns to the trigger. Two dim layers show
when stacked; the handoff and the spec ask for no single-dim rendering, so none is built.

`au-string-list` ships to every scaffolded app, so the packager copies `patches/` into the monorepo
template and the emitted `pnpm-workspace.yaml` keeps `patchedDependencies` (`monorepo.mjs`, asserted
by `monorepo.test.mjs` and `monorepo-mirror-artifacts.test.mjs`). `patches/README.md` records what
belongs in `patches/` (measured defects only, each with an upstream link), what does not, and how to
drop a patch.

Test (TDD, `string-list.component.spec.ts`): a host `<hlm-dialog>` with the list inside; open the
list, pointer-press and click the topmost backdrop, assert the list is gone and the host dialog is
still open; Escape closes only the list; once the list is gone a click on the host backdrop closes
the host. Seen red without the patch (the host closed with the list).

Alternatives rejected: opening the list without a backdrop when stacked (the first implementation:
the click lands on the host backdrop and closes the host); `closeOnOutsidePointerEvents = false` for
the list (a click outside would do nothing, contrary to the handoff); `inline` mode inside dialogs
only (the owner wants `dialog-string-list` in T-275's dialog forms); a wrapper around
`BrnDialogService` (re-implements the dismissal wiring Brain owns).

### D6 — Sortable via CDK drag and drop, keyboard via LiveAnnouncer

`cdkDropList` on the list, `cdkDrag` per row, `cdkDragHandle` on the grip, `moveItemInArray`; the
2px `--primary` insertion line is the CDK placeholder styled. `cdkDropListDisabled` while a query is
present. The handle's `(keydown.alt.arrowup/down)` moves one position and announces
`texts.moved(position, total)` with `LiveAnnouncer`. In dialog mode reordering edits the draft; in
inline mode it writes the value.

### D7 — No virtual scrolling

The handoff asks for `cdk-virtual-scroll-viewport` only past "a few hundred" items and warns it does
not combine with drag and drop. The measured consumers (automation allowed values and email lists,
T-275's `admittedValues`, OAuth-style URI lists) hold tens of entries. Building it now has no
incident behind it (YAGNI) and would force a sortable/virtual split; the list keeps
`max-height: 300px` (dialog) / `320px` (inline) with native scroll. Revisit when a real list is
measured slow.

### D8 — Generator chain mirrors color-picker, plus the embed gate and a fail-fast validator

- `WidgetType.DIALOG_STRING_LIST = 'dialog-string-list'`, `INLINE_STRING_LIST = 'inline-string-list'`,
  both added to `FORM_WIDGET_DISPATCH_TYPES`.
- `dispatchField` routes both to a new `partials/fields/string-list-field.eta`, passing the mode.
  The partial emits `<hlm-field>` + `field-label` + `<au-string-list inputId mode [formField]
  [label]="t(propLabel)" [translations]="{ … }" />` + `field-errors`. The `translations` literal is
  produced from ONE key table at the top of the partial (property name, i18n key, kind: plain,
  value, count One/Other, two-arg), each entry a single-expression arrow function such as
  `itemsInList: (n) => n === 1 ? t('StringList.ItemsInListOne', { n: n }) :
  t('StringList.ItemsInListOther', { n: n })`. Output contains no backtick, `${` or trailing
  backslash (eta Rule 4c: it lands inside a `template:` literal); comments inside JS blocks use
  `/* */` (Rule 4b).
- Import gate `hasStringListField` → `StringListImports` from `@aurora` in BOTH
  `__module_name__-form.component.ts.eta` and `__module_name__-form-embed.component.ts.eta` (the
  latter is the only form a dialog-mode module renders; without it the T-275 use case does not
  compile). This adds an import gate; it does not change the layout of the dialog form.
- `validateStringListWidgets(schema)` in `front.handler.ts`, called at step 0 beside
  `validateGridMultiNotInDialog`, throws `[string-list ERROR] <bc>/<module>.<prop> declares
  widget.type: '<widget>' but is type: '<type>'<, arrayOptions.type: '<t>'>. This widget requires
  type: array with arrayOptions.type: varchar.` before any file is written.
- No change to `getDefaultSpan`: a `varchar[]` already defaults to span 12.

Test strategy (TDD, mocha, `pnpm --dir packages/cli exec mocha --forbid-only "<file>"`, full suite
`pnpm --dir packages/cli test`): `test/generator/domain/widget-type.test.ts` (tokens),
`test/codegen/frontend/string-list-widget.test.ts` (render the form and the embed form from
fixtures under `test/codegen/frontend/__fixtures__/blueprint/`: element, `mode`, bindings, import gates
both ways, plain `varchar[]` still not rendered, every `StringList.*` key referenced by the
render exists in the scaffold mirror's `frontend/public/i18n/{en,es}.json`, and the render parses
with `ts.transpileModule`), a validator test (scalar varchar, enum array, valid case, nothing
written), and `form-field-dispatch-parity.test.ts` picks the new tokens up automatically.

### D9 — Automation binds `[value]` + `(valueChange)`, dialog mode

Both call sites edit a list that is not a form field: `column.allowedValues ?? []` is an expression,
and `listOf(spec)` is a method result. Two-way `[(value)]` needs a writable signal or property as
target, which neither is; `[value]` + `(valueChange)` is exactly the model's input/output pair and
keeps the existing handlers (`setAllowedValues(column.id, $event)`, `onList(spec, $event)`)
untouched. Both use `mode="dialog"` (owner decision: inline would grow table rows to 320px).

- Editor: `[disabled]="!canEditStructure()"`, `[inputId]="idOf('allowed-' + column.id)"` (the
  visible `<label for>` keeps naming it), `[label]` = the "allowed values" text.
- Cell (`EMAIL_LIST`): `[label]="labelOf(spec)"`, `[validator]="(v) => isValidEmail(v) ? null :
  t('automation.rules-engine-definition.StringListInvalidEmail', { value: v })"` with
  `isValidEmail` exposed on the class from `../data-access`; `translations.searchPlaceholder`
  overridden with `StringListEmailPlaceholder` to keep today's `name@example.com` hint.
- Both pass the same `translations` literal the generator emits (root `StringList.*` keys,
  available because the root scope loads eagerly).
- Automation keys `StringListAdd`, `StringListPlaceholder`, `StringListRemove`,
  `StringListDuplicate` are deleted from `public/i18n/automation/{en,es}.json`;
  `StringListEmailPlaceholder` and `StringListInvalidEmail` stay. The doc comment of `isValidEmail`
  ("the string-list input reuses it") is updated.
- Specs: `rules-engine-definition-editor.component.spec.ts` and
  `rules-engine-definition-cell.component.spec.ts` query `au-string-list` / `By.directive(StringList)`
  instead of the deleted component, open the dialog, type, add and apply. Written first (red against
  the old component), then the swap.

Test runner for every frontend step: `pnpm --filter aurora-front test --include=<spec glob>
--watch=false` (no `--` before the arguments).

### D10 — Documentation

- `.claude/skills/catalyst-schema/front-presentation.md`: a `widget.type` section for the string-list
  pair — valid only on `varchar[]`; `inline-string-list` for detail pages with vertical room,
  `dialog-string-list` for dense places and forms already inside a dialog; a `select` /
  `multiple-select` / enum array when the options are a given closed set; the fail-fast error.
  The `catalyst-schema/SKILL.md` reference line names the new section, so the
  `catalyst-update-skill-registry` procedure runs afterwards.
- `string-list.stories.ts` per `catalyst-component-story-composer`: title
  `@aurora/components/string-list`, shim `'../../story.types'`, variants Default (dialog), Inline,
  Readonly, Sortable, WithValidator, Translated (Spanish texts). `parameters.aurora.whenNot` names
  `multiple-search-select` (choose among given options) — the semantic answers come from the
  owner's decisions recorded here, so the phase-B questions are already answered.

## Risks / Trade-offs

- [Template arrow functions may not get contextual parameter types from `Partial<StringListTexts>`
  in the type-check block, leaving `n` as implicit `any` under strict mode] → the first generator
  task compiles a generated form before writing the rest; if it fails, stop and ask the owner
  (the fallback would move the object into the class, which the owner ruled out).
- [The `translations` literal is ~45 lines per field and repeats in each string-list field and in
  the two automation templates] → accepted: one recipe, generated from one key table; a shared
  builder would need Transloco or a class member, both ruled out.
- [Badge `secondary` is grey, not the handoff's green] → recorded deviation (D4).
- [A list of thousands of entries renders every row] → D7; no consumer is near that size.
- [The Brain patch is tied to 1.5.0] → `patches/README.md` says how to re-create it on a bump or
  drop it when upstream fixes `_isTopmostOutsideTarget`; the upstream issue link is a placeholder
  the orchestrator fills.

## Migration Plan

Internal only: the automation component is replaced in the same PR. No data migration, no backend
change. Rollback is a revert of the PR. The `aurora-json-schema` enum ships as its own commit in
that repository; until it is published, editors flag the new values while generation works.

## Open Questions

None that change the specs or tasks.
