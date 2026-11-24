## Context

Three YAML schema fields — `widget.tab`, `widget.detailSort`, `widget.isDetailHidden` —
were canonized in `aurora-1.4.json` and documented in the
`catalyst-form-composer-auditor` skill (`references/catalyst-detail-form-rules.md`,
target rendering hierarchy lines 509-540) but never wired into the codegen
templates. They are dead declarations today: any YAML that uses them has its
fields rendered exactly the same as a YAML without them.

The current form rendering pipeline lives in
`src/templates/codegen/partials/form/form-body.eta`. It iterates the module's
properties through `getFormDetailFieldsProperties`, groups by `widget.group`
(when present), and dispatches to per-type input partials. The rendering
hierarchy is:

```
view-frame.eta (single <section hlmCard>)
  └─ <form>
       └─ form-body.eta
            ├─ ungrouped fields (3-tier grid: compact / medium / full)
            └─ groups[] (each: <fieldset> + 3-tier grid scoped to its fields)
```

The detail shell template (`__module_name__-detail.component.ts.eta`) chooses
between `view-frame.eta` and `dialog-frame.eta` based on `detailMode` (SPEC-08
output). The form component template
(`__module_name__-form.component.ts.eta`) emits the dumb form class with
`signalForm`, `submit()`, conditional imports (e.g.
`HlmDialogImports` only when dialog mode), and per-relationship `Options`
state and `*ItemToString` helpers (SPEC-09 output).

Constraints driving the design:

- **Zero regression** for existing modules. Any module whose YAML doesn't use
  `widget.tab`/`detailSort`/`isDetailHidden` must produce byte-identical
  output (the current i18n/Prettier/lockfile pipeline already verifies this
  via the `[FILE OVERWRITE]` log absence).
- **Codegen philosophy** (memory `project_codegen_philosophy.md`): generation
  is a maintenance channel, not scaffolding. Templates must produce exact
  production code; we don't add a runtime "tab manager" component as an
  escape hatch.
- The skill `catalyst-form-composer-auditor` already DOCUMENTS the target
  markup. This change is implementation, not invention — the skill stays
  authoritative.
- `<hlm-tabs>` is part of the standard Spartan-ng imports already available
  in the runtime (no new dependency to add to the generated frontend).

## Goals / Non-Goals

**Goals:**

- Connect the three already-canonized YAML fields (`widget.tab`,
  `widget.detailSort`, `widget.isDetailHidden`) to the form rendering
  pipeline.
- Render tabs faithful to the skill's documented target markup: one
  `<hlm-tabs>` wrapper, N `<hlm-tabs-trigger>` (one per tab in
  first-appearance order), N `<hlm-tabs-content>` panels each containing a
  full `<section hlmCard>` with header (title + description) and body.
- Calculate the 3-tier grid (compact/medium/full) PER TAB when tabs exist —
  hidden fields don't influence the tier.
- Emit cross-tab error UX: a red badge on each `<hlm-tabs-trigger>` whose
  tab has invalid+touched fields, plus auto-jump to the first tab with
  errors when `submit()` is called on an invalid form.
- Keep the existing `view-frame.eta` partial intact (single-card forms
  produce identical output) and introduce a sibling `view-frame-tabbed.eta`
  for the tabs case. The detail shell template chooses which to include
  based on whether the module declares any `widget.tab`.
- Support `widget.detailSort` ordering ascending within each container
  (tab → group → field) with `Infinity` default and YAML order tiebreak.
- Support `widget.isDetailHidden` to filter fields out of the form before
  groupBy/dispatch — they don't render and don't count toward `fieldCount`.

**Non-Goals:**

- `widget.listSort` and `widget.isListHidden` — list-side ordering and
  hidden are orthogonal and live in different templates (`*.columns.ts.eta`,
  list component). Deferred to SPEC-13 to keep this change focused.
- Tab deep-linking via URL query param (e.g. `?tab=security`). Future scope.
- Visual extras on triggers (icons, field-count badge). MVP is text-only.
- Nested tabs (tabs inside tabs). No real use case has emerged.
- Override default-active tab (e.g. "open in tab `security`"). The first
  tab by appearance order is always active on mount.
- Lazy-loaded tab panels (`<hlm-tabs-content-lazy>`). MVP is eager. The
  resolver already preloads option lists in parallel (SPEC-09), so the cost
  of eager rendering is bounded.
- Adding tabs to dialog mode. Coherent with SPEC-09 deferring
  `grid-elements-manager` in dialog mode: dialog is space-constrained, the
  skill flags it as a PRD violation. We emit a console warning at codegen
  time and render fields without tabs.

## Decisions

### Decision 1 — Per-property `widget.tab` (not module-level declarative tabs[])

**Choice:** Each property carries its own `widget.tab: <id>` and the codegen
infers the tab list by iterating properties in YAML order, collecting unique
ids on first appearance.

**Alternatives considered:**

- *Module-level `tabs:` array* declared once at the schema root, with each
  property referencing a tab id. More explicit ordering, central tab
  metadata.
- *Hybrid* — `tabs:` at root for ordering + `widget.tab` per property.

**Why per-property:** symmetry with `widget.group` (already per-property,
already infers groups from first-appearance order). Adding a module-level
section would diverge two equivalent concepts. The first-field-appearance
ordering is intuitive when reading the YAML top-to-bottom and mirrors how
groups already work today. If at some point we need extra metadata per tab
beyond i18n keys, we can add a sibling `tabsMetadata:` block without
breaking the per-property model.

### Decision 2 — Translation keys symmetric with `widget.group`

**Choice:**

- Tab trigger label + card title (same key reused):
  `<bcKebab>.<modKebab>.<TabPascal>`
- Tab card description: `<bcKebab>.<modKebab>.<TabPascal>Description`

**Alternatives considered:**

- Dedicated namespace `tabs.<id>` separate from existing module namespace.
- `<bc>.<mod>.tabs.<TabPascal>` to disambiguate from group keys.

**Why simple symmetry:** existing modules already emit
`<bc>.<mod>.<GroupPascal>` for `widget.group`. Tabs use the same convention.
Existing `<Mod>DetailsDescription` pattern proves description suffix is
already in the codebase. The risk of collision with a group sharing the
same name is real but small (a designer would likely already think of them
as the same logical section); we accept it. If a future YAML hits a
collision, the i18n JSON is regenerated and the same key serves both.

### Decision 3 — Validation UX: badge + auto-jump combined (not just one)

**Choice (Hilo D from explore phase):** emit BOTH

1. A red badge (text indicator) on each `<hlm-tabs-trigger>` whose tab has
   any invalid+touched control.
2. Auto-jump: when `submit()` is called on an invalid form, the form picks
   the first tab (by declared order) that has errors and sets
   `activeTab` to it BEFORE calling `markAllAsTouched()`.

**Alternatives considered:**

- *Only badge* (B): user has to click around to find errors. Bad UX on long
  forms.
- *Only auto-jump* (C): solves the submit moment but doesn't give visual
  feedback while editing across tabs.
- *Inline summary above the form* listing all error fields with anchor
  links. Heavier UI, deviates from skill's target markup.

**Why both:** the badge is the passive feedback while editing; the auto-jump
is the proactive feedback at submit. Together they cover both flows
(in-progress editing + final submit attempt).

### Decision 4 — Per-tab grid tier (not global)

**Choice:** when tabs exist, each tab independently calculates its own
`fieldCount` (after hidden filter) and chooses its own tier
(compact / medium / full). Without tabs, the global calculation is
preserved.

**Alternatives considered:**

- *Global tier* across all tabs: simpler logic, but a tab with 2 fields
  would render in `full` (3-col) layout if the module's other tab has 12
  fields, looking sparse and inconsistent with single-card 2-field modules.
- *Tier locked at module level* configurable via YAML.

**Why per-tab:** tabs are explicitly a way to break a large form into
smaller surfaces. The visual density should match each surface, not the
sum. Each tab is conceptually a small form — and small forms get compact
layout in the existing logic. Per-tab matches user intent.

### Decision 5 — `isDetailHidden` filters before groupBy/dispatch (not at render time)

**Choice:** apply the `isDetailHidden` filter at the very start of
`form-body.eta` — before tab grouping, before `widget.group` grouping,
before per-tab `fieldCount` calculation.

**Alternatives considered:**

- *Filter at the input partial level* (each input partial early-returns if
  `isDetailHidden`). Distributes the check across N input partials.
- *CSS hide* (`hidden` attribute or `display: none`) — keeps DOM but
  invisible.

**Why early filter:** the render passes (groupBy, tab grouping, fieldCount
tier calc) all assume the property list is the visible set. Filtering once
at the top means every downstream pass is correct without per-pass guards.
Filtering at the input level would still leave the field counted in
`fieldCount` (incorrect tier) and grouped in groups (empty fieldsets if all
hidden). CSS hide leaves the FormControl alive — sometimes desirable, but
out of scope for this change (the YAML field is named `isDetailHidden`,
not `isDetailVisuallyHidden`; the intent is "don't render at all").

### Decision 6 — Frame partial split: new `view-frame-tabbed.eta`

**Choice:** introduce `view-frame-tabbed.eta` as a sibling of
`view-frame.eta`. The detail shell decides which partial to include based
on `hasTabs` (a boolean computed from `properties.some(p => !!p.widget?.tab)`).

**Alternatives considered:**

- *Branch inside `view-frame.eta`* with a giant `<% if hasTabs %>`. Single
  file, more conditionals.
- *Always emit `<hlm-tabs>` wrapper* even with one synthetic tab. Smaller
  template diff but produces a different DOM shape for non-tab modules
  (regression).
- *New shared partial `tabs-wrapper.eta`* injected from inside
  `view-frame.eta` only when needed.

**Why split:** zero-regression goal is paramount. A separate file means
non-tab modules read exactly the same template as before — the diff is
strictly additive. It also keeps each partial single-responsibility and
matches the existing `dialog-frame.eta` precedent (separate file for a
different mode).

### Decision 7 — Detail shell decides via `hasTabs` flag

**Choice:** compute `hasTabs` once in the detail shell template and use it
as a single switch between `view-frame.eta` and `view-frame-tabbed.eta`.

**Alternatives considered:**

- Pass the full property array to the chosen frame and let it decide whether
  to render tabs internally.
- Detect `hasTabs` inside `form-body.eta` and switch internally.

**Why shell-level:** the frame partial defines the OUTER markup
(`<section hlmCard>` with `<hlm-tabs>` wrapping multiple
`<hlm-tabs-content>` each owning its own card). That outer markup
fundamentally differs between the two cases. Detecting at the shell keeps
each frame partial focused on its own markup; `form-body.eta` can stay
agnostic of "am I inside a tab panel or a single card" and just receive
the property subset to render. This also keeps `view-frame.eta` byte-
identical for non-tab modules.

### Decision 8 — Per-tab error computeds (one per tab) on the form class

**Choice:** the form component class emits one `computed` per tab named
`<tabIdCamel>HasErrors`, plus a `findFirstTabWithErrors()` method:

```typescript
readonly activeTab = signal<string>('<firstTabId>');

protected readonly personalDataHasErrors = computed<boolean>(() => {
  const fields = ['name', 'email'];
  return fields.some(name => {
    const c = this.signalForm.get(name);
    return !!(c && c.invalid && c.touched);
  });
});

protected readonly securityHasErrors = computed<boolean>(() => { /* ... */ });

private findFirstTabWithErrors(): string | null {
  const tabs: Array<[string, () => boolean]> = [
    ['personal-data', () => this.personalDataHasErrors()],
    ['security', () => this.securityHasErrors()],
  ];
  return tabs.find(([, has]) => has())?.[0] ?? null;
}

submit(): void {
  if (this.signalForm.invalid) {
    const firstTabWithErrors = this.findFirstTabWithErrors();
    if (firstTabWithErrors) this.activeTab.set(firstTabWithErrors);
    this.signalForm.markAllAsTouched();
    return;
  }
  this.save.emit(this.signalForm.value as T);
}
```

**Alternatives considered:**

- *One generic `tabHasErrors(tabId: string)` method* taking the tab id and
  iterating a runtime map. Less template emit, but loses signal reactivity
  (would need an explicit dependency on `signalForm.statusChanges` or
  `markAllAsTouched` events).
- *Single `tabsWithErrors` computed* returning the array, then template
  reads `tabsWithErrors().includes('personal-data')`. Less readable in the
  template; the computed runs `O(n)` per trigger render.

**Why N computeds:** signal reactivity is per-computed, so each trigger's
badge updates independently. The codegen knows the tab list and field
membership at generation time, so emitting N computeds is straightforward
and the template stays declarative. The cost is N computed signals per
form — negligible for typical N ≤ 5.

### Decision 9 — Dialog mode + tabs declared = console warning + ignore tabs

**Choice:** if a module has `detailMode: dialog` AND any property declares
`widget.tab`, emit a console warning at codegen time
(`[CATALYST] WARN: <module> has widget.tab declared but detailMode: dialog → tabs ignored`)
AND render fields as if no tabs were declared (flat list / groupBy only).

**Alternatives considered:**

- *Hard error* and abort generation. Too disruptive for early adopters.
- *Render tabs in dialog* anyway. Skill flags it as PRD violation; UX is
  bad (vertical tabs in a tight modal feel cramped).
- *Auto-promote to view mode* — silently change the user's `detailMode`.
  Hidden behavior change, surprise factor too high.

**Why warn + ignore:** matches the SPEC-09 `grid-elements-manager`
deferral pattern (warn + skip). Surfaces the PRD violation at codegen so
the YAML author sees it; doesn't break the build; produces a working
(if non-tabbed) form.

### Decision 10 — Helper for visible+sorted property selection lives in `property-filters.ts`

**Choice:** add a helper in
`src/generator/domain/property-filters.ts` (or extend the existing
`getFormDetailFieldsProperties` callsite) that takes the property list and
returns the visible (after `isDetailHidden` filter) properties sorted by
`detailSort` ascending with YAML order tiebreak. Optionally accept a
`tab` parameter to pre-filter to a single tab's fields.

**Alternatives considered:**

- Inline the filter+sort in `form-body.eta` template logic (Eta supports
  JS expressions). More logic in templates, harder to unit-test.
- New helper file `src/generator/domain/form-fields.ts`. Splits naming for
  closely-related concerns.

**Why extend `property-filters.ts`:** the file is the existing home of
`getFormDetailFieldsProperties`, which is the closest-purpose function.
Co-locating keeps related logic discoverable. The helper is pure
(no side effects), unit-testable, and reusable across the codegen.

## Risks / Trade-offs

- **Translation key collision** (group name == tab name) → both share the
  same i18n key `<bc>.<mod>.<TabPascal>`. **Mitigation:** acceptable
  because designers think of them as the same logical section in practice;
  document in SPEC-12 archive memo for future spotters; if a real
  collision emerges, switch to `<bc>.<mod>.tabs.<TabPascal>` namespace
  in a follow-up SPEC.
- **Per-tab grid tier produces visual inconsistency** across tabs (tab A
  is `compact`, tab B is `full`) → user perceives "different layouts". 
  **Mitigation:** intentional and expected — each tab is a separate
  surface with its own field density, and the user opts into tabs
  precisely because the form is too long for one surface. Document in
  the SPEC archive.
- **`HlmTabsImports` already part of standard Spartan-ng bundle** → 
  should be safe to add as conditional import. **Mitigation:** verify
  during apply that the runtime aurora-catalyst frontend actually re-
  exports it under `@spartan-ng/helm/tabs` matching the skill's docs;
  fallback to the canonical Spartan-ng path if not.
- **Renaming a tab id in YAML breaks i18n + auto-jump** → the new id has
  no translation entry, the previous tab's `<id>HasErrors` computed
  vanishes from the regenerated class. **Mitigation:** standard codegen
  rename semantics (the regeneration emits the new keys; the i18n JSON
  may have orphan entries until manual cleanup). Same DX as
  `widget.group` rename today. Documented as a "rename tab = rename in
  i18n too" in the skill follow-up.
- **Signal-based reactivity assumes `markAllAsTouched()` triggers
  computed re-evaluation** → this is true today
  (`AbstractControl.statusChanges` plus signal interop), but if Angular's
  signal-form alignment (planned ~1 month out) changes the contract, the
  badge UX may degrade. **Mitigation:** add a smoke test post-SPEC-12
  apply that touches a field, asserts the badge appears; revisit when
  signal forms land.
- **Eager-loaded tab panels means all option resolvers fetch on mount**
  → memory + initial network footprint scales with tab count.
  **Mitigation:** SPEC-09 already preloads in parallel via the
  `useAggregateShell` resolver; the cost is amortized. Lazy panels can
  be added later in a sub-SPEC if a real performance issue surfaces.
- **`view-frame-tabbed.eta` and `view-frame.eta` divergence over time**
  → bug fixes to the card chrome may need to be applied twice. 
  **Mitigation:** the tabbed variant emits N copies of the card chrome
  (one per panel); if a future change touches the card chrome, both
  files must be updated. Document in the partial header. Could be
  factored into a shared `card-chrome.eta` mini-partial in a follow-up
  if the duplication becomes painful.

## Migration Plan

This is a template-only change with zero generated runtime breakage:

1. **Implementation phase** (`/opsx:apply spec-12-form-tabs-and-detail-ordering`):
   - Add the helper to `src/generator/domain/property-filters.ts`.
   - Modify `form-body.eta` to filter by `isDetailHidden`, sort by
     `detailSort`, and group by `tab` when present.
   - Create `view-frame-tabbed.eta`.
   - Modify the detail shell template to choose between view-frame and
     view-frame-tabbed based on `hasTabs`.
   - Modify the form template to emit `activeTab`, per-tab error
     computeds, `findFirstTabWithErrors`, updated `submit()`, and the
     conditional `HlmTabsImports`.
   - Add the dialog+tabs warning at codegen-time.

2. **Validation phase**:
   - Regenerate all existing modules in `blueprint/` of
     `aurora-catalyst/backend`; assert `[FILE OVERWRITE]` is empty (zero
     regression).
   - Regenerate one canary module after declaring `widget.tab` in its
     YAML; assert tabs render, badge appears on invalid+touched, submit
     auto-jumps. Manual smoke against the running frontend.

3. **Rollback**: revert the change set; templates return to pre-SPEC-12
   state. No data migration, no runtime contract changes — pure
   regenerable output.

4. **Follow-up coordination**:
   - SPEC-13 (list-side `listSort` + `isListHidden`) becomes
     parallelizable.
   - The skill `catalyst-form-composer-auditor` needs a sync to remove
     "future" wording around tabs in
     `references/catalyst-detail-form-rules.md` (parked as a sub-change
     after SPEC-12 archives).

## Open Questions

- **Should the per-tab `<section hlmCard>` chrome (header with title +
  description) be factorable into a `card-chrome.eta` mini-partial?**
  Defer to first follow-up if the duplication between `view-frame.eta`
  and `view-frame-tabbed.eta` causes a maintenance issue. For SPEC-12,
  duplicate is fine.
- **Tab-level metadata (icon, count badge, hidden trigger when empty)?**
  Out of scope for this SPEC. Add as separate sub-SPEC when a concrete
  designer ask emerges.
- **Should `detailSort` be allowed at group level too** (i.e. order
  groups themselves, not just fields within a group)? Today groups
  appear in first-field-appearance order. If group ordering becomes a
  real ask, extend in a follow-up; not blocking SPEC-12.
