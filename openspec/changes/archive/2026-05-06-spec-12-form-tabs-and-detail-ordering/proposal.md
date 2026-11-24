## Why

Three YAML schema fields are canonized in `aurora-1.4.json` but NOT consumed by
the runtime — they are dead declarations in the schema and dead documentation
in the `catalyst-form-composer-auditor` skill. Forms regenerated today ignore
them entirely. The fields:

- **`widget.tab`** (string): tab identifier per property. Fields sharing a tab
  render together in a `<hlm-tabs-content>` panel. The skill already documents
  the target rendering hierarchy in `references/catalyst-detail-form-rules.md`.
- **`widget.detailSort`** (number): ordinal position for ordering fields
  ascending within their container. Default `Infinity`.
- **`widget.isDetailHidden`** (boolean): hides a property from the detail form.
  Default `false`.

Connecting them now unlocks larger forms (>10 fields with logical groupings),
explicit field ordering independent of YAML order, and the ability to keep
internal-only fields (system audit, computed) in the aggregate without
exposing them in the form.

The list-side counterparts (`widget.listSort`, `widget.isListHidden`) are
orthogonal and live in different templates (`*.columns.ts.eta`, list
component); they are deferred to a separate SPEC-13 to keep this change
focused on the form/detail surface.

## What Changes

- **BREAKING (template-internal, not runtime)**: every regenerated module
  whose YAML uses any of `widget.tab`, `widget.detailSort`, or
  `widget.isDetailHidden` produces a different output. Modules that don't
  declare any of these are byte-identical (zero regression).
- **`form-body.eta` gains tab support** when any field declares
  `widget.tab`: it renders `<hlm-tabs>` + `<hlm-tabs-list>` + N
  `<hlm-tabs-content>` panels. Each panel has its own
  `<section hlmCard>` with header (translated title + description) and
  the form body inside. Match exact (`personal-data` ≠ `PersonalData`).
  Tabs ordered by first-field-appearance.
- **`form-body.eta` gains detailSort ordering** ascending within each
  container (tab → group → fields). Default `Infinity` → tail; tiebreak by
  YAML order.
- **`form-body.eta` gains isDetailHidden filter** before groupBy/dispatch.
  Hidden fields are excluded from `fieldCount`, so they don't influence
  grid-tier selection.
- **Grid tier calculated PER TAB** when tabs exist. Each tab independently
  evaluates its own `fieldCount` (after hidden filter) → compact / medium /
  full. Without tabs, the global calculation is preserved (zero regression).
- **New partial `view-frame-tabbed.eta`** — emits the `<hlm-tabs>` wrapper
  + N panels. The existing `view-frame.eta` is left untouched (single-card
  forms keep their exact output). The detail shell template
  (`__module_name__-detail.component.ts.eta`) chooses which partial to
  include based on whether the module declares any `widget.tab`.
- **Form component class gains `activeTab` signal** and **`<tabId>HasErrors`
  computeds** (one per tab) when tabs are present. The `submit()` method
  jumps to the first tab with errors before marking touched (Hilo D
  decision: badge + auto-jump combined).
- **`HlmTabsImports`** added to the form template's conditional imports
  block when tabs are present.
- **Dialog mode + tabs declared** = console warning + render fields without
  tabs (coherent with SPEC-09 `grid-elements-manager` deferral). The skill
  documents this as PRD violation; the warning surfaces it at codegen time.

## Capabilities

### New Capabilities
<!-- None — frontend-module-generator already covers the schema/template surface. -->

### Modified Capabilities
- `frontend-module-generator`: extends form rendering with tab/detailSort/
  isDetailHidden semantics. Adds the `view-frame-tabbed.eta` partial. Form
  component contract gains `activeTab: Signal<string>` + `<tabId>HasErrors:
  Signal<boolean>` per tab when tabs are present, plus updated `submit()`
  semantics for cross-tab error navigation. Existing requirements about
  `*-form.component.ts contract`, `*-detail.component.ts thin shell`, and
  `Shell frame partials` get extended scenarios.

## Impact

- **Templates affected**:
  `src/templates/codegen/partials/form/form-body.eta` (filter + tab
  rendering + detailSort ordering),
  `src/templates/codegen/partials/form/view-frame-tabbed.eta` (NEW),
  `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-form.component.ts.eta`
  (activeTab signal, HasErrors computeds, submit override, conditional
  HlmTabsImports),
  `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta`
  (chose between view-frame and view-frame-tabbed based on hasTabs).
- **Generator code**: minimal — possibly a new helper in
  `src/generator/domain/property-filters.ts` to pick visible+sorted fields
  per tab/group.
- **Aurora runtime (NOT generated)**: none — `<hlm-tabs>` already exists
  in the runtime as part of Spartan-ng standard imports.
- **YAMLs in `aurora-catalyst/blueprint/`**: no changes required. Existing
  YAMLs without tabs continue to work as today. Only YAMLs that opt into
  tabs by adding `widget.tab` will get the new layout.
- **Translations**: regenerated modules with tabs need new keys —
  `<bc>.<mod>.<TabPascal>` for trigger label and card title,
  `<bc>.<mod>.<TabPascal>Description` for card description. The codegen
  emits these into the i18n JSON; existing translation files gain new
  entries on regeneration.
- **Downstream**: SPEC-13 (list-side ordering + hidden) becomes
  parallelizable. The skill `catalyst-form-composer-auditor` will need a
  follow-up sync (SPEC-11 expands its scope or a new sub-change) to
  reflect the now-implemented behavior — the skill already DOCUMENTS
  this layout, so the sync is mostly removing "future" wording.
- **Zero runtime breakage** for non-tab modules.
