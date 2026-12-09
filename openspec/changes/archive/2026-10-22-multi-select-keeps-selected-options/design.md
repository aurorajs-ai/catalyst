## Context

See proposal.md (Why) for the defect and its measurement. The current state that shapes the
approach:

- Both components (`frontend/src/@aurora/components/multiple-search-select/multiple-search-select.component.ts`,
  `.../async-multiple-search-select/async-multiple-search-select.component.ts`) wrap
  `hlm-combobox-multiple`. They pass it
  `[value]="selectedOptions()"`, where `selectedOptions = options().filter(o => value().includes(o.value))`,
  and map the combobox's returned options back to ids in `onValueChange`. Spartan's combobox only
  knows objects it is given, so an id without an option is invisible and is lost on the next change.
- The edit screens already receive the related OBJECTS. The generated resolvers request
  `constraint.relations: { <rel>: true }` for every m2m relation with a widget, in the list
  paginate (dialog mode) and in the detail findById (view mode)
  (`packages/cli/src/templates/codegen/frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta:74-85`).
  The fragment selects every scalar of the target (`__module_name__.graphql.ts.eta:88-118`). The
  form then keeps only the ids
  (`__module_name__-form.component.ts.eta:706,732`: `(init?.<rel> ?? []).flatMap(...)`).
- `__module_name__-form.component.ts.eta:513` and `__module_name__-form-embed.component.ts.eta:441`
  both declare `readonly initial = input<Aggregate | null>(null)`. Both include the relationship
  partials through `partials/form/form-body.eta:155-160`, which is the only include site of the two
  multi partials.
- Measured from `@spartan-ng/brain` 1.5.0 (`fesm2022/spartan-ng-brain-command.mjs`):
  - `BrnCommand.filter(value, search)` applies to EVERY item of the command
    (`BrnCommandItem.visible`, line 270);
  - `BrnCommandEmpty` shows only when NO item at all is visible (line 135);
  - `BrnCommandSeparator` hides itself while the search is not empty (line 362);
  - `BrnCommand.valueChange` emits on keyboard highlight, not on selection (line 83). Selection is
    the item's `selected` output, fired by click and by Enter.
- Legacy reference (`/Users/carlos/Projects/aurora/aurora/frontend/src/app/modules/admin/apps/message/message/message-detail.component.html:242-309`).
  It is a `mat-select multiple` with the search as the first row, a `SelectedOptions` optgroup and a
  divider on top, and a main list without the selected ids. Selected objects live in a separate Map,
  seeded in edit mode from the detail relation.

## Goals / Non-Goals

**Goals:**

- One selection model shared by the sync and the async component. A selected id is a fact of
  `value`. It is never derived from `options`.
- Functional fidelity to the legacy selector, rendered with Spartan primitives.
- Generated forms pass the labels of what is already selected, with no new form input.

**Non-Goals:**

- Moving the IAM tenant selector to the async variant (T-307).
- Changing how resolvers load options, their limits or page sizes.
- `au-search-select` / `au-async-search-select` (single value). They are not affected by this
  defect and keep `hlm-combobox`.
- Resetting the host's async options when the panel closes. Today's behaviour is kept: the host
  keeps its last search results.

## Decisions

### D1 — Popover + command, with the component owning the filter

Both components render the same structure, built with the Spartan helm layer:

```
hlm-popover (closed) → touch.emit()
├── button hlmBtn variant="outline" hlmPopoverTrigger [id]=inputId [disabled]
│     triggerLabel (labels joined by ", ") | placeholder (muted) + chevron icon
└── hlm-popover-content *hlmPopoverPortal (p-0, width = trigger width)
      hlm-command [filter]=acceptAll [(search)] (sync) / (searchChange) (async)
        hlm-command-input
        hlm-command-list
          @if selectedRows().length → hlm-command-group + hlm-command-group-label ('SelectedOptions' | t)
                                       button hlmCommandItem (checked indicator) per selected row
          @if selectedRows().length && mainRows().length → hlmSeparator   (helm separator, NOT hlmCommandSeparator)
          main list: flat, or one hlm-command-group per section (sync groups)
                     button hlmCommandItem [value]=opt.value [disabled] (selected)=toggle(opt) (unchecked indicator)
          @if mainRows().length === 0 && !loading → <div hlmCommandEmpty>{{ emptyMessage() }}</div>
          async only: @if loading → hlm-spinner ; #loadMoreSentinel
```

- **Both** variants pass `[filter]="acceptAll"` (`() => true`) to `hlm-command`. The sync variant
  filters the main list itself, in a `computed` over a local `search` signal, with the brain's own
  default predicate applied to the label (`label.toLowerCase().includes(search.toLowerCase())`).
  This deviates from the wording "command default filter" of the approved design, for a measured
  reason: the brain filter also hides the "Selected options" rows (Context, `visible`). That breaks
  "the group is ALWAYS shown". Owning the filter keeps both decisions of the approved design: the
  selected group is never filtered, and the main list is filtered on the client with the same
  semantics as before.
- For the same measured reasons, the empty message uses a conditional `hlmCommandEmpty`
  (styling-only directive), not the structural `brnCommandEmpty`. The separator uses `hlmSeparator`,
  not `hlmCommandSeparator`.
- Rows are `button hlmCommandItem` with `[value]="opt.value"` (the id; the value only feeds
  `data-value` and the unused brain filter) and `(selected)="toggle(opt)"`. Keyboard navigation and
  Enter come from `BrnCommand`. `valueChange` of the command is NOT used (it is highlight, not
  selection).
- The check indicator is a decorative box with `lucideCheck` (`aria-hidden="true"`), not a nested
  `hlm-checkbox`: an interactive control inside the row button is invalid ARIA. The row carries
  `[attr.aria-checked]` (allowed on `option`), and the list does not carry `aria-multiselectable`: brain binds `aria-selected` to the highlighted row, so declaring multi-select would make it contradict the checked state.
- The panel width follows the trigger: the trigger element's width is read when the popover opens
  and bound as the content width, with a minimum of `w-72` (Spartan's default). It mirrors the
  legacy `mat-select` panel.
- Sync groups: `sections` keeps its algorithm (first appearance, ungrouped first) but runs over the
  filtered, unselected main list. A section with no rows is not rendered, which satisfies "hidden
  with its header".
- Alternatives considered: keep `hlm-combobox-multiple` and pass it synthetic options for missing
  ids. Rejected, because the owner chose the legacy interaction (selected group, no chips), and the
  combobox does not render a separate selected group. A `brnCommand` without helm was also rejected:
  helm already gives the styled pieces (spartan skill, "compose, do not reinvent").

### D2 — Selection model: `value` is the truth, labels are memory

- `value = model<string[]>([])` stays the only selection state, so `[formField]`
  (`FormValueControl<string[]>`) and `[value]`/`(valueChange)` keep working unchanged.
- New `selected = input<Option[]>([])` (sync: `Option[]`; group is irrelevant for selected rows).
- A label memory `knownOptions` is a `linkedSignal` over `{ selected, options, value }` whose
  computation merges into the previous Map: every `selected` entry, plus every option whose id is
  in `value`. Rows the user picks are already in `options`, so they enter through the same merge
  once `value` changes. This is pure (no `effect` writing signals) and never forgets a label within
  the component's life.
- `selectedRows = computed(() => value().map(id => knownOptions().get(id) ?? { value: id, label: id }))`.
  The fallback to the raw id is deliberate. It is a visible failure for the developer who did not
  pass `selected` (golden rule 2: no silent omission, no defensive filter).
- `triggerLabel = selectedRows().map(r => r.label).join(', ')`.
- `mainRows` = `options()` minus ids in `value` (sync: then label-filtered by `search`).
- `toggle(opt)`: if `opt.value` is in `value` → `value.set(value().filter(id => id !== opt.value))`,
  else `value.set([...value(), opt.value])`. No other id is touched, which satisfies AC #2.
- The pure parts (merge, resolve, toggle, filter by label) live in ONE new helper file,
  `frontend/src/@aurora/lib/multi-select-selection.ts` (exported from `@aurora/lib/index.ts`). It
  follows the existing `@aurora/lib/<name>.ts` + `<name>.spec.ts` pattern, so it is not a new
  artifact category. Both components import it the way sibling components import lib files
  (`../../lib/<file>`). Reason: the bug was born from duplicated selection logic. One copy keeps the
  fix in one place.

### D3 — Async specifics stay as they are

The `searchChange` debounce `Subject` (`debounce` input, `distinctUntilChanged`), the `loadMore`
IntersectionObserver effect on the sentinel (root = sentinel parent, emits only when
`options().length > 0`) and the `loading` spinner keep their current code. Only their wiring moves:
`(searchChange)` comes from `hlm-command`, and the sentinel sits inside `hlm-command-list` after the
main list.

### D4 — "Selected options" header translated inside the component

The group header uses the root key `SelectedOptions` through `TranslocoDirective`
(`*transloco="let t"`), the same pattern `column-toggle.component.ts` uses for its own chrome. It is
also the legacy key name. The key is added to `frontend/public/i18n/en.json` ("Selected options")
and `es.json` ("Opciones seleccionadas"). The packager mirrors it into the scaffold. Alternative
considered: a `selectedLabel` input fed by every host. Rejected, because it adds one more binding to
both partials and to every consumer for a fixed piece of component chrome.

### D5 — Generation contract: the `[selected]` expression

Both partials compute, next to `displayFieldTemplate`:

```
const selectedSource = it.property.relationship?.type === 'many-to-many' && displayFieldTemplate
  ? 'initial()?.' + it.fmt.toCamelCase(it.property.name)
  : null;
```

and emit, right after the `[options]` line:

```
<% if (selectedSource) { -%>
    [selected]="<%= selectedSource %> | toOptions:'<%= displayFieldTemplate %>'"
<% } -%>
```

The emitted binding is `[selected]="initial()?.<relationCamel> | toOptions:'<displayFieldTemplate>'"`.
For example: `[selected]="initial()?.permissions | toOptions:'{name}'"`.

- `initial()` is the existing input of both `*-form` and `*-form-embed`. In edit mode it is the
  record with its m2m relation loaded (Context). In new mode it is `null`, so `?.` yields
  `undefined`. `ToOptionsPipe.transform` accepts `null | undefined` arrays and `null` elements and
  returns `[]`. No new input, import or resolver change is needed: `ToOptionsPipe` is already
  imported whenever a relational search-select field exists, and the binding is only emitted
  together with the `| toOptions` options binding.
- `<relationCamel>` is `it.fmt.toCamelCase(it.property.name)`, the same expression the model
  projection reads (`__module_name__-form.component.ts.eta:706,732`).
- Gate: many-to-many AND a resolved display field. A scalar array that declares the widget
  (`o-auth/client.scopeOptions`, `tools/custom-field-group.entityTypes`) has no relation objects.
  Its labels come from its own options, so it gets no `[selected]` (golden rule 1: the YAML
  declares a scalar, so nothing is inferred). Eta rules: slurp tags for the declaration, `-%>` on
  control lines, and no backtick or `${` in the output, which lands inside the component's
  `template:` literal (eta-templating Rule 4c).
- Consent: the owner consented explicitly to this generation-contract change (T-306, AC #4).

### D6 — Consumers

Verified one by one on 2026-10-21 (`grep -rn "<au-multiple-search-select\|<au-async-multiple-search-select" frontend/src`):

| Consumer | Field | Edit-mode objects? | Change |
| --- | --- | --- | --- |
| `o-auth/client/features/client-form.component.ts:84` (generated header) | `applicationIds` | yes, `initial.applications` (`client.resolvers.ts:30,61`) | `[selected]="initial()?.applications \| toOptions: '{name}'"` |
| `o-auth/client/features/client-form.component.ts:102` | `scopeOptions` | scalar codes | none |
| `iam/account/features/account-form.component.ts:288` | `tenantIds` | yes, `initial.tenants { id name code … }` (`account.graphql.ts`) | `[selected]="initial()?.tenants \| toOptions: '{name}'"` |
| `iam/account/features/account-form.component.ts:322,337` | `tags`, `scopes` | scalar strings | none |
| `iam/account/features/account-form.component.ts:352` | `roleIds` | yes, `initial.roles { id name code }` | `[selected]="initial()?.roles \| toOptions: '{name}'"` |
| `tools/custom-field-group/features/custom-field-group-form.component.ts:144` (generated) | `entityTypes` | scalar | none |
| `production-planning/production-order-position/features/production-order-position-form{,-embed}.component.ts:140,160,184` (generated) | `roomIds` (scalar uuid array), `equipmentSelectionKeys` (derived keys), `accountIds` | `initial.accounts` lacks `name`/`surname`, which the operator label `operatorAccountOptions` uses; the options are the full operator catalog | none |
| `business-partner-portal/purchase-invoice-header/ui/purchase-invoice-lines-grid.component.ts:207` | tax ids (`[value]`/`(valueChange)`, grouped) | full tax catalog | none |
| `@aurora/components/custom-field-capture-form/custom-field-capture-form.component.ts:169` | multiselect definition | static options | none |

`au-async-multiple-search-select` has no app usage (only generator output). The copies under
`packages/cli/src/templates/frontend/**` are the packager mirror and are regenerated, never edited
(`node scripts/packager/publish.mjs`). The client form carries the `@aurora-catalyst-generated`
header. It is edited in place to the exact shape the new template emits (HR-CODEGEN-001, case 1), so
no `catalyst generate` run is needed. The account form is hand-written. These template-only edits
change no function that implements `BR-IAM-ACCOUNT-015` or `-017`, so they add no `@rule` citation.

### D7 — Stories (semantic answers pre-agreed, per catalyst-component-story-composer)

- Phase A: add `selected` to `argTypes` (`'object'`) and `args` (`[]`). Remove nothing else.
- B.1/B.2: the existing `parameters.aurora` `when`/`whenNot` pairs of both stories stay. Only the
  "chips" wording, where present, becomes "trigger label".
- B.3 new variant in both stories: `SelectedOutsideOptions`. `value` holds two ids, `selected`
  carries their labels, and `options` contains neither (async: a first page of other rows).
- B.4 description: "Demonstrates that values selected outside the current options (edit mode,
  truncated or searched lists) stay listed in the Selected options group and in the trigger;
  choosing another row keeps them."
- Phase C: `pnpm --filter aurora-front exec tsc --noEmit -p tsconfig.app.json` passes.

### D8 — Test strategy and runners

TDD (red → green → refactor) on every behaviour. Tests are DOM-level: open the panel by clicking
the trigger, read `[role="option"]` rows and group headers from `document.body` (overlay portal),
and click rows. They replace the tests that read the protected `selectedOptions` computed.

- Components: `pnpm --filter aurora-front test --include=src/@aurora/components/**/*multiple-search-select*.spec.ts --watch=false`.
  Each spec provides `TranslocoTestingModule.forRoot({ langs: { en: { SelectedOptions: 'Selected options' } }, translocoConfig: { defaultLang: 'en' } })`
  (pattern: `grid-pick-dialog.component.spec.ts:43`). JSDOM lacks `ResizeObserver`,
  `IntersectionObserver` (the async sentinel mounts when the panel opens) and
  `Element.prototype.scrollIntoView` (the brain activates the first item on render). Stub them in
  `beforeAll`, as `multiple-search-select.component.spec.ts` (open list block) and
  `account-form.component.spec.ts:22` already do.
- The test `should ignore ids without a matching option` locks the bug in. It is deleted and
  replaced by the 2026-10-21 reproduction for both variants: select `a`, replace `options` with a
  list without `a`, assert that the trigger and the group still show `A`, choose `c`, and assert
  that `value` is `["a","c"]`.
- Helper: `pnpm --filter aurora-front test --include=src/@aurora/lib/multi-select-selection.spec.ts --watch=false`.
- IAM account form (requirement "Edit mode shows and keeps every direct tenant and role"):
  `pnpm --filter aurora-front test --include=src/app/domains/admin/apps/iam/account/**/*.spec.ts --watch=false`.
- Generator: `pnpm --dir packages/cli install` once per worktree. Scoped:
  `pnpm --dir packages/cli exec mocha --forbid-only test/codegen/frontend/dialog-m2m-widgets.test.ts`.
  Full: `pnpm cli:test`. The fixture `test/codegen/frontend/__fixtures__/blueprint/iam/dialog-m2m.aurora.yaml`
  gains a third m2m property `roles` (target `iam/role`, fixture present) with
  `widget.type: multiple-search-select`. This finally covers the third widget that the suite's
  header names. The other test that loads this fixture (`select-display-field-template.test.ts:157`)
  only asserts the `tags` output. The scalar-array "no `[selected]`" case extends
  `relational-widget-without-relationship.test.ts`. The parse check uses `ts.transpileModule` with
  `reportDiagnostics: true` (as `field-hint.test.ts`).
- Regression: the consumer specs that render these components must stay green with no edits beyond
  `SelectedOptions` translations if they open the panel:
  `account-form`, `account-detail`, `purchase-invoice-lines-grid`, `purchase-invoice-header-form`,
  `production-order-position-form-embed`, `custom-field-capture-form`.

### D9 — Harness rules

HR-CODEGEN-001 (generated consumers edited in place, D6), HR-BARRELS-005 (Spartan helm and
`@ng-icons` through their public entry points; the new lib helper exported from `@aurora/lib/index.ts`),
HR-PORTS-001 (the components take plain `Option[]`; no IAM or app type enters `@aurora`). No
`@bridges` barrel is touched (HR-BARRELS-002).

## Risks / Trade-offs

- [The DOM, slots and classes change for every consumer (no chips, no inline input)] → The public
  inputs and outputs are unchanged. The regression specs (D8) are run, and the only spec that
  matches combobox internals (`purchase-invoice-lines-grid.component.spec.ts:177`, which excludes
  `[role="combobox"], [hlmComboboxChipInput]` inputs) only gets fewer matches. A real-browser check
  of the IAM account form and the o-auth client dialog is part of the tasks.
- [The trigger shows long label lists] → It truncates with an ellipsis (`truncate`) and keeps the
  full text as `title`. This matches the legacy joined-label trigger.
- [Raw ids appear where a host forgot `selected`] → This is intended (D2). It points at the missing
  binding instead of silently dropping data.
- [A popover inside a dialog: an outside click on the page can close the dialog below] → It is
  unchanged from today's combobox: the patched brain covers backdrop dialogs only
  (`patches/README.md`).
- [Label memory grows during the component's life] → It is bounded by the ids ever selected plus
  the `selected` input. It is released with the component.

## Migration Plan

No data or API migration. Order inside the PR: helper → components → i18n → stories → partials →
consumers → docs → packager mirror. Rollback is reverting the PR. Scaffolded apps receive the new
components with the next scaffold update (packager mirror). Already generated modules in
solution repos keep compiling without `[selected]`, because the input defaults to `[]`. They gain
the fix for ids outside the options when regenerated with the new template.
