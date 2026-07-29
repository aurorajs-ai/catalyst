## ADDED Requirements

### Requirement: `widget.tab` rendering in `form-body.eta`

The generator SHALL emit a tabbed layout when ANY aggregate property in the
schema declares `widget.tab` (string identifier). The shared `form-body.eta`
partial SHALL detect tabs upstream and split rendering: when `hasTabs` is
true, fields are grouped by their `widget.tab` value into separate
`<hlm-tabs-content>` panels; when `hasTabs` is false, the partial keeps the
single-card layout used today.

Tab id matching is **exact and case-sensitive** — `personal-data` and
`PersonalData` are different tabs. Each unique tab id appearing in any
field's `widget.tab` produces one panel. Tabs are ordered by **first-field
appearance** in the YAML (the order in which the schema's
`aggregateProperties` introduces each tab id).

The default active tab is the first declared tab. There is no override
mechanism in this scope — a follow-up may add it.

#### Scenario: Module with no tabs renders single card

- **WHEN** a module's `aggregateProperties` declares no `widget.tab` values
- **THEN** `form-body.eta` renders the existing single-`<section hlmCard>` layout (zero regression)

#### Scenario: Module with tabs renders hlm-tabs wrapper

- **WHEN** a module has at least one property with `widget.tab: 'personal-data'`
- **THEN** the rendered output contains `<hlm-tabs>` wrapping `<hlm-tabs-list>` (with `<button hlmTabsTrigger>` per unique tab) and `<hlm-tabs-content>` panels per tab

#### Scenario: Tabs ordered by first-field appearance

- **WHEN** the YAML declares fields in the order `name (tab=personal)`, `password (tab=security)`, `email (tab=personal)`
- **THEN** the rendered tab list is `[personal, security]` (personal appears first because `name` is the first field with that tab; email reuses an existing tab without reordering)

#### Scenario: Tab id match is exact

- **WHEN** two fields declare `widget.tab: 'PersonalData'` and `widget.tab: 'personal-data'`
- **THEN** the rendered output produces TWO separate tabs (no case-folding, no kebab/pascal normalization)

### Requirement: Each tab renders its own `<section hlmCard>`

When tabs are emitted, the generator SHALL render each
`<hlm-tabs-content>` panel containing its own `<section hlmCard>` with
`<div hlmCardHeader>` (with `<h3 hlmCardTitle>` and `<p hlmCardDescription>`)
and `<div hlmCardContent>` (with the `<form [formGroup]="signalForm">` body
for that tab's fields).

The card title and description SHALL come from translation keys following
the convention:

- Title: `<bcKebab>.<modKebab>.<TabPascal>` (e.g. `iam.account.PersonalData`)
- Description: `<bcKebab>.<modKebab>.<TabPascal>Description` (e.g. `iam.account.PersonalDataDescription`)

The trigger label uses the SAME key as the title — one translation entry
covers both surfaces.

#### Scenario: Tab card uses translation keys

- **WHEN** a tab has id `personal-data` in module `iam.account`
- **THEN** the trigger label is `{{ t('iam.account.PersonalData') }}`, the card title is `{{ t('iam.account.PersonalData') }}`, and the card description is `{{ t('iam.account.PersonalDataDescription') }}`

#### Scenario: Each tab self-contained

- **WHEN** a module has two tabs `personal-data` and `security`
- **THEN** each `<hlm-tabs-content>` contains its own `<section hlmCard>` independent of the other; both cards have their own header + content + form body

### Requirement: `widget.detailSort` ordering

The generator SHALL order fields ascending by `widget.detailSort` within
their container. Default value is `Infinity` (effectively meaning "at the
end"). Fields with the same `detailSort` (including those without an
explicit value, all defaulting to `Infinity`) SHALL preserve their YAML
declaration order as tiebreaker.

The hierarchy of containers (deepest first):

1. Within a `widget.group`: ordered by `detailSort` asc.
2. Within a `widget.tab`: groups ordered by first-field appearance, then
   fields without group ordered by `detailSort` asc, then groups (already
   sorted internally) in order.
3. Across tabs: tabs ordered by first-field appearance (per the previous
   requirement).

#### Scenario: detailSort orders within group

- **WHEN** a group "general" contains fields with `detailSort: 3, 1, 2`
- **THEN** the rendered order is the field with `detailSort: 1`, then `2`, then `3`

#### Scenario: Default Infinity goes to tail with stable tiebreak

- **WHEN** group "general" has fields A (detailSort: 1), B (no detailSort), C (detailSort: 2), D (no detailSort)
- **THEN** the rendered order is A, C, B, D (B and D both default to Infinity, kept in YAML order)

#### Scenario: Ordering applies even without tabs

- **WHEN** a module has no `widget.tab` and uses only `widget.detailSort`
- **THEN** the form-body still respects detailSort ordering across the whole form (no tab is required to enable the feature)

### Requirement: `widget.isDetailHidden` filter

The generator SHALL exclude any aggregate property with
`widget.isDetailHidden: true` from the form body rendering. Hidden fields
are filtered BEFORE the groupBy/dispatch step, so they do NOT participate
in the layout in any way: no grid cell, no tab assignment, no group title,
no FormGroup control auto-emitted from the field set.

Crucially, hidden fields ALSO do NOT count toward the `fieldCount` used to
choose the grid tier (compact / medium / full). The tier is computed from
the count of fields that will actually render.

#### Scenario: Hidden field not rendered

- **WHEN** a property declares `widget.isDetailHidden: true`
- **THEN** the form-body does NOT include any markup for that property (no `<hlm-field>`, no input, no relationship dispatch)

#### Scenario: Hidden field excluded from fieldCount

- **WHEN** a module has 7 properties total but 3 declared `widget.isDetailHidden: true`
- **THEN** the grid tier is computed from `fieldCount = 4` (compact: ≤5), not 7

#### Scenario: Hidden field still in FormGroup if listed in formGroupFields

- **WHEN** a hidden property is also a member of `formGroupFields` (because it's a normal aggregate property the FormGroup tracks for create/update)
- **THEN** the FormGroup declaration retains its `[propName]: [...]` entry — the form holds the value invisibly for round-tripping

### Requirement: Per-tab grid tier calculation

When tabs are emitted, the generator SHALL compute the grid tier
(`compact` / `medium` / `full`) PER TAB, using the per-tab `fieldCount`
(after `isDetailHidden` filter). Each `<hlm-tabs-content>` panel emits
its own grid wrapper class with the appropriate tier.

When tabs are NOT emitted, the global `fieldCount` (after `isDetailHidden`
filter) drives the tier as today (zero regression).

#### Scenario: Per-tab tier with mixed sizes

- **WHEN** a module has tab `personal-data` with 4 visible fields and tab `permissions` with 12 visible fields
- **THEN** the `personal-data` panel uses `compact` (grid-2), the `permissions` panel uses `full` (grid-12)

#### Scenario: Hidden fields excluded from per-tab fieldCount

- **WHEN** a tab has 8 fields total but 3 are `widget.isDetailHidden: true`
- **THEN** the tab uses `compact` (≤5), based on the visible 5 fields

#### Scenario: No tabs preserves global tier

- **WHEN** a module has 7 visible fields and no tabs
- **THEN** the form uses the global tier `medium` (6–10 range)

### Requirement: New `view-frame-tabbed.eta` partial

The generator SHALL provide a new partial
`src/templates/codegen/partials/form/view-frame-tabbed.eta` for view-mode
detail shells that need tabs. The partial emits the `<hlm-tabs>` wrapper +
`<hlm-tabs-list>` (one trigger per tab with translation key + error badge
when present) + N `<hlm-tabs-content>` panels (each with its own card
wrapping the corresponding fields).

The existing `view-frame.eta` partial is **NOT modified** — it continues
to emit the single-card layout for forms without tabs.

The `*-detail.component.ts.eta` template SHALL include the appropriate
partial: `view-frame.eta` when no tabs declared, `view-frame-tabbed.eta`
when at least one field declares `widget.tab`.

#### Scenario: Detail template chooses correct frame

- **WHEN** the generator emits a detail component for a module without tabs
- **THEN** the template includes `<%~ include('/partials/form/view-frame', it) %>` (current behavior)

#### Scenario: Detail template includes tabbed frame

- **WHEN** the generator emits a detail component for a module with at least one `widget.tab`
- **THEN** the template includes `<%~ include('/partials/form/view-frame-tabbed', it) %>` instead

### Requirement: Form component gains `activeTab` signal and per-tab error computeds

When tabs are emitted, the generator SHALL declare on the form class:

- `readonly activeTab = signal<string>('<firstTabId>')` — initialized to the
  first tab in render order.
- `protected readonly <tabIdCamel>HasErrors = computed<boolean>(...)` —
  one per tab, each returning `true` when any FormControl belonging to
  fields of that tab has `invalid && touched` state.

The `<hlm-tabs>` wrapper SHALL bind `[tab]="activeTab()"` and
`(tabChange)="activeTab.set($event)"` so that user-driven tab switches
update the signal.

#### Scenario: Form declares activeTab signal initialized to first tab

- **WHEN** a module has tabs `[personal-data, security]`
- **THEN** the emitted form component declares `readonly activeTab = signal<string>('personal-data')`

#### Scenario: Form declares one HasErrors computed per tab

- **WHEN** a module has tabs `personal-data` (with fields name, email) and `security` (with field password)
- **THEN** the emitted form component declares `personalDataHasErrors = computed(...)` checking `name` and `email`, AND `securityHasErrors = computed(...)` checking `password`

#### Scenario: HasErrors only true when invalid AND touched

- **WHEN** a tab has a field with `invalid: true` but `touched: false` (user hasn't interacted)
- **THEN** the tab's `<X>HasErrors` returns `false` — the badge does NOT appear before user interaction

### Requirement: `submit()` jumps to first tab with errors

When tabs are emitted, the generator SHALL extend the form's `submit()`
method to detect the first tab (in render order) whose
`<tabIdCamel>HasErrors` returns `true`. If found, `submit()` SHALL set
`activeTab.set(thatTabId)` BEFORE calling `signalForm.markAllAsTouched()`.

The user is moved automatically to the tab containing the first error,
giving them visibility of the issue without manual navigation.

#### Scenario: Submit jumps to first tab with errors

- **WHEN** a user clicks Save with form invalid: errors in tab `security`, no errors in tab `personal-data`
- **THEN** `submit()` sets `activeTab.set('security')` then `markAllAsTouched()`; the user sees the error tab

#### Scenario: Submit does not navigate when valid

- **WHEN** the form is valid
- **THEN** `submit()` proceeds to emit `save` without touching `activeTab` (current tab stays active)

#### Scenario: Submit jumps to first tab in render order

- **WHEN** errors exist in BOTH tabs `personal-data` and `security`, with `personal-data` declared first
- **THEN** `submit()` jumps to `personal-data` (NOT to whichever tab was previously active)

### Requirement: Trigger badge for tabs with errors

The `<hlm-tabs-trigger>` SHALL render a visible error indicator next to
the label when the tab's `<X>HasErrors` returns `true`. The MVP uses
a `<span>` with `text-destructive` class (red) containing an exclamation
character or equivalent simple marker. Icon, count badge, or other
visual extras are out of scope.

#### Scenario: Error badge visible when tab has errors

- **WHEN** the tab `security` has `securityHasErrors() === true`
- **THEN** the rendered `<button hlmTabsTrigger="security">` contains the label text AND a `<span class="text-destructive">!</span>` (or equivalent)

#### Scenario: Error badge hidden when tab has no errors

- **WHEN** all fields in tab `personal-data` are valid (or untouched)
- **THEN** the rendered trigger contains only the label text, no badge span

### Requirement: `HlmTabsImports` conditional import

The form template SHALL import `HlmTabsImports` from `@spartan-ng/helm/tabs`
ONLY when the module declares at least one `widget.tab`. Otherwise the
import is omitted (zero regression for non-tabbed forms).

The same conditional drives the import of `computed` from `@angular/core`
(if not already imported for `async-search-select` adapters), used by the
`<X>HasErrors` computeds.

#### Scenario: Tabbed module imports HlmTabsImports

- **WHEN** a module has at least one `widget.tab`
- **THEN** the emitted form imports `HlmTabsImports` from `@spartan-ng/helm/tabs` AND lists it in the `@Component.imports` array

#### Scenario: Non-tabbed module does NOT import HlmTabsImports

- **WHEN** a module has no `widget.tab` declared anywhere
- **THEN** the emitted form does NOT import `HlmTabsImports`

### Requirement: Dialog mode + tabs declared = warning

The generator SHALL emit a console warning at codegen time when a module
has `front.detailMode === 'dialog'` AND at least one property declares
`widget.tab`. Example warning:
`[SPEC-12 warning] tabs declared on module <name> with detailMode: dialog
— tabs are ignored in dialog mode (space too limited). Render proceeds
without tabs.`

The dialog form continues rendering as today: a single dialog content
panel with all fields (no `<hlm-tabs>`). `widget.detailSort` and
`widget.isDetailHidden` ARE still respected — only the tab grouping is
ignored.

#### Scenario: Dialog mode warns about tabs

- **WHEN** a module has `front.detailMode: 'dialog'` AND `widget.tab` on any field
- **THEN** the generator emits a console warning naming the module and continues rendering without tabs

#### Scenario: Dialog mode honors detailSort and isDetailHidden

- **WHEN** a dialog-mode module has `widget.detailSort` and/or `widget.isDetailHidden` on its fields
- **THEN** the dialog form respects ordering and hidden filtering as in view mode

## MODIFIED Requirements

### Requirement: `*-form.component.ts` contract

The emitted form component SHALL be a DUMB component that owns its
`FormGroup`, validators, and the `<form>` body layout (the field grid). It
SHALL NOT own mutations (no `useGraphqlDetail`, no Apollo) AND SHALL NOT
own any frame — no `<section hlmCard>`, no `<hlm-dialog-content>`, no
page header, no action buttons. Chrome and action buttons are the
responsibility of the shell that embeds the form.

It SHALL expose this surface, using Angular's signal-based `input()` /
`output()` API (NOT the legacy `@Input()` / `@Output()` decorators), to stay
consistent with the rest of the Aurora runtime:

```typescript
import { input, output, signal, computed } from '@angular/core';

readonly initial = input<T | null>(null);               // default null = "new"; object = "edit"
readonly mode = input.required<'new' | 'edit'>();       // required — shell must pass it explicitly (compile error otherwise)
readonly save = output<T>();                            // emits FormGroup value when submit() validates
readonly cancel = output<void>();                       // emitted when the shell requests cancel
submit(): void;                                          // public method; validates and emits `save` if valid, marks touched otherwise

// Per relational property — added by SPEC-09
readonly <relSingularName>Options = input<TargetAggregate[]>([]);
// Additionally, when widget.type is grid-select-element or
// grid-select-multiple-elements, the form gains a Columns input:
readonly <relSingularName>Columns = input<DataTableColumnDef<TargetAggregate>[]>([]);

// Per tab — added by SPEC-12 (only when the module declares any widget.tab)
readonly activeTab = signal<string>('<firstTabId>');
protected readonly <tabIdCamel>HasErrors = computed<boolean>(() => {
  const fields = ['<field1>', '<field2>'];
  return fields.some(name => {
    const c = this.signalForm.get(name);
    return !!(c && c.invalid && c.touched);
  });
});
```

For each aggregate property whose `widget.type` is one of the 5
relational types (`select`, `multiple-select`, `async-search-select`,
`grid-select-element`, `grid-select-multiple-elements`), the form component
SHALL declare an additional `input<T[]>()` named `<relSingularName>Options`
where `relSingularName` is the camelCase form of `relationship.singularName`
(or `relationship.field` as fallback for many-to-one). The form does NOT load
these values — the shell, fed by the route resolver, passes them in.

For relations using `grid-select-element` or `grid-select-multiple-elements`,
the form SHALL ALSO declare `<relSingularName>Columns: input<DataTableColumnDef<T>[]>([])`
because those Spartan components require `[columns]` as `input.required`. The
shell sources the columns from the target aggregate's
`get<TargetPascal>BaseColumns({ translator })` factory (already shipped in
SPEC-06).

When the module declares any `widget.tab` (added by SPEC-12), the form
component SHALL ALSO declare:

- `activeTab = signal<string>('<firstTabId>')` — initialized to the first
  tab in render order; bound to `<hlm-tabs>` `[tab]` and `(tabChange)`.
- One `<tabIdCamel>HasErrors = computed<boolean>(...)` per tab, returning
  `true` when any FormControl bound to a field of that tab is
  `invalid && touched`. Used by the trigger badge and by `submit()`.

`mode` is `input.required()` specifically so that a shell forgetting to
pass it becomes a compile-time error rather than a silent default.

The component SHALL be embeddable without modification in any of these shells:
the routed detail shell (view mode), the list-with-dialog shell (dialog mode),
and the SPEC-06 `grid-elements-manager` (relational child form, deferred to
SPEC-10 in production).

The `submit()` method SHALL behave as follows:

- If `signalForm.valid`: emit `save` with the FormGroup value.
- If `signalForm.invalid` AND module has tabs: identify the first tab (in
  render order) whose `<tabIdCamel>HasErrors` returns `true`, set
  `activeTab.set(thatTabId)`, then `signalForm.markAllAsTouched()`. Do NOT
  emit `save`.
- If `signalForm.invalid` AND module has no tabs: simply
  `signalForm.markAllAsTouched()`. Do NOT emit `save`.

#### Scenario: Form does not import Apollo or detail config

- **WHEN** the generator emits `*-form.component.ts`
- **THEN** the file does NOT import `useGraphqlDetail`, any Apollo symbol, or `*_DETAIL_CONFIG`

#### Scenario: Mode is passed explicitly, not derived

- **WHEN** the parent shell wants to clone an existing row as a new record
- **THEN** it can pass `[initial]="existingRow"` together with `[mode]="'new'"` and the form treats it as a new record, not an edit

#### Scenario: Submit emits form value when valid

- **WHEN** a shell calls the form's public `submit()` method and `signalForm.valid` is true
- **THEN** the component emits `(save)` with the current FormGroup value; it does NOT call any mutation

#### Scenario: Submit is a no-op when invalid in non-tabbed form

- **WHEN** a shell calls `submit()` and `signalForm.valid` is false on a form without tabs
- **THEN** the component does NOT emit `(save)`; it marks invalid controls as touched so field-level validation messages appear; activeTab is NOT involved

#### Scenario: Submit jumps to first tab with errors when invalid in tabbed form

- **WHEN** a shell calls `submit()` and `signalForm.valid` is false on a form WITH tabs, and the first tab in render order with errors is `security`
- **THEN** the component sets `activeTab.set('security')` BEFORE `markAllAsTouched()`, and does NOT emit `(save)`

#### Scenario: Cancel emits without side effects

- **WHEN** the user clicks the cancel button
- **THEN** the component emits `(cancel)` with no payload; it does NOT navigate or close any dialog

#### Scenario: Form gains options input per relational widget

- **WHEN** an aggregate has a property with `widget.type: 'select'` (or any other relational type) and `relationship.singularName: 'boundedContext'` (or `relationship.field` for many-to-one)
- **THEN** the emitted form component declares `readonly boundedContextOptions = input<IamBoundedContext[]>([])` alongside the other inputs

#### Scenario: Form without relational widgets has no relation inputs

- **WHEN** an aggregate has no relational `widget.type` (e.g. a pivot or a flat aggregate)
- **THEN** the emitted form component declares ONLY `initial`, `mode`, `save`, `cancel`, `submit` — no `*Options` inputs

#### Scenario: Form without tabs declares no activeTab

- **WHEN** a module has no `widget.tab` declared on any field
- **THEN** the emitted form component does NOT declare `activeTab` or any `<X>HasErrors` computed

#### Scenario: Tabbed form declares activeTab and HasErrors per tab

- **WHEN** a module declares two tabs `personal-data` and `security`
- **THEN** the emitted form declares `activeTab = signal<string>('personal-data')`, `personalDataHasErrors = computed(...)`, and `securityHasErrors = computed(...)`

### Requirement: Shell frame partials (`view-frame.eta`, `dialog-frame.eta`)

The generator SHALL provide three Eta partials under
`src/templates/codegen/partials/form/`:

- `view-frame.eta` — emits the view-mode frame for forms without tabs:
  a toolbar with Cancel (`router.back()`) and Save (`f.submit()`) buttons
  above a `<section hlmCard>` containing `<div hlmCardHeader>` +
  `<div hlmCardContent><bc-form #f ... /></div>`.
- `view-frame-tabbed.eta` — emits the view-mode frame for forms with tabs:
  a toolbar with Cancel/Save buttons above a `<hlm-tabs>` wrapper
  containing `<hlm-tabs-list>` (one trigger per tab with translation key +
  error badge) and N `<hlm-tabs-content>` panels (each panel containing
  its own `<section hlmCard>` with header/content for the fields of that
  tab). The form reference `#f` is shared across panels — there is a
  single `<bc-form #f>` instance whose `<form [formGroup]>` body is split
  visually by tabs but logically remains one FormGroup.
- `dialog-frame.eta` — emits the dialog-mode frame: `<hlm-dialog-content
  *hlmDialogPortal="let ctx">` wrapping `<hlm-dialog-header>` + `<bc-form #f ... />`
  + `<hlm-dialog-footer>` with Cancel (`ctx.close()`) and Save (`f.submit()`) buttons.
  Dialog mode IGNORES tabs (per the dialog-mode-tabs warning requirement);
  `widget.tab` declarations on fields are still preserved in the schema
  but produce no tabs in dialog markup.

All partials SHALL use a template-reference variable (`#f`) on the form
element and call `f.submit()` from the Save button. The `<bc-form>` tag in
all partials SHALL receive `[initial]`, `[mode]`, `(save)`, and `(cancel)`
bindings from the shell that includes the partial.

The view-mode detail shell template SHALL include `view-frame.eta` when
the module has no tabs, OR `view-frame-tabbed.eta` when the module has
at least one `widget.tab`. The dialog-mode list shell template SHALL wrap
`dialog-frame.eta` inside its `<hlm-dialog>` element regardless of tab
declarations.

#### Scenario: view-frame includes form with template-ref and save button wired to submit()

- **WHEN** a view-mode detail component template (no tabs) includes `view-frame.eta`
- **THEN** the rendered output contains `<bc-...-form #f ... />` inside a `<section hlmCard>` and a `<button (click)="f.submit()">` in the toolbar

#### Scenario: view-frame-tabbed wraps form in hlm-tabs with N panels

- **WHEN** a view-mode detail component template (module has tabs `personal-data` and `security`) includes `view-frame-tabbed.eta`
- **THEN** the rendered output contains `<hlm-tabs>` with `<hlm-tabs-list>` containing two triggers, plus two `<hlm-tabs-content>` panels each with its own `<section hlmCard>` and the form body for that tab

#### Scenario: dialog-frame wraps form in hlm-dialog-content with ctx.close on cancel

- **WHEN** a dialog-mode list component template includes `dialog-frame.eta` inside `<hlm-dialog>`
- **THEN** the rendered output contains `<hlm-dialog-content *hlmDialogPortal="let ctx">`, `<bc-...-form #f ... />`, and `<hlm-dialog-footer>` with `(click)="ctx.close()"` on Cancel and `(click)="f.submit()"` on Save

#### Scenario: Detail template chooses correct frame based on hasTabs

- **WHEN** the generator emits a detail component for a module without tabs
- **THEN** the detail template includes `view-frame.eta` (existing behavior)

#### Scenario: Detail template chooses tabbed frame when tabs declared

- **WHEN** the generator emits a detail component for a module with at least one `widget.tab`
- **THEN** the detail template includes `view-frame-tabbed.eta` instead of `view-frame.eta`
