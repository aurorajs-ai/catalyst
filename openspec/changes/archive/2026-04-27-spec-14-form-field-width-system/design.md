## Context

The form rendering pipeline today (after SPEC-08, SPEC-09, SPEC-12) lives in
`src/templates/codegen/partials/form/form-body.eta`. The width logic in that
template has accreted layer by layer:

- A `pickGridMode(count, isDialog)` function maps the visible field count to
  one of three tiers (`compact`, `medium`, `full`).
- A `gridClasses` map associates each tier with a Tailwind grid wrapper
  (`grid-cols-1 sm:grid-cols-2`, `grid-cols-2 md:grid-cols-6`, or
  `grid-cols-6 md:grid-cols-12`).
- A `lengthToProportion(length)` helper buckets `varchar`/`int`/`bigint`
  field lengths into four proportions (`third`, `half`, `twoThirds`, `full`).
- A `SPAN_TABLE[gridMode][proportion]` lookup re-maps each proportion to a
  per-tier integer (e.g. `twoThirds` is 1 in compact, 4 in medium, 8 in full).
- A `calculateFieldColSpan(property, gridMode)` `switch` overlays per-type
  rules: `boolean`/`date`/`enum` blanket to `third`, `password` to `half`,
  `char` reads `length`, the rest read `maxLength`, and grid relations
  blanket to `full`.
- SPEC-12 added a `containerSize === 1 ? 'col-span-full' : ...` override
  inside `fieldCtx` to fix the single-field dialog bug.

The accumulated complexity has produced several real defects:

1. The keyword `twoThirds` does NOT mean 2/3 in compact tier — it means 1/2,
   because the only way to fit "two-thirds" in a 2-col grid is to round
   down to 1 col. The naming lies about the layout.
2. `maxLength` is a domain-level validation hint that has been overloaded as
   a UI presentation hint. Email fields with `maxLength: 254` only render
   full-width by accident (the `> 90` fallback bucket).
3. There is no escape hatch in the YAML — the layout is a property of the
   template, not of the schema, so a designer cannot override `boolean` to
   full-width without editing the codegen.
4. Mid-row gaps are common. Two `varchar(20)` fields in medium tier render
   as `[col-span-2, col-span-2]` inside a 6-column grid, leaving a 33% gap
   on the right. Nothing in the algorithm detects or fixes this.
5. The tier transitions are abrupt. Adding the sixth field flips the grid
   from 2 columns to 6 columns — the visual layout reflows dramatically
   for one extra row.

The constraints driving the redesign:

- **Two modules in production today** (`tag`, `account` in dialog mode), so
  byte-identical output for non-changing modules is NOT a hard requirement.
  This SPEC accepts BREAKING template-internal as the cost of a clean reset.
- **Aurora runtime untouched.** This is a pure Tailwind class change in the
  emitted markup — no runtime types, no signal contracts, no resolver
  changes.
- **Codegen philosophy** (memory `project_codegen_philosophy.md`) — generation
  is a maintenance channel, not scaffolding. Templates emit production-grade
  markup with explicit decisions, not lowest-common-denominator output.
- **SPEC-12 already in flight.** Tabs and per-tab grids must keep working;
  the auto-expand pass needs to run per-container, where containers are
  `[form, group, tab]` depending on what the YAML declares.

## Goals / Non-Goals

**Goals:**

- Replace the three-tier grid with a single uniform 12-column grid.
- Decouple `maxLength` from UI sizing — `maxLength` only influences the
  default span for `varchar` (where it is a reasonable proxy of typical
  value length). All other types derive span from the type alone.
- Expose `widget.span` in the YAML schema as a per-property integer 1–12,
  giving the designer a direct override.
- Provide a sensible type-based default table so most YAMLs render well
  without declaring `widget.span` at all.
- Auto-expand the last field of an incomplete row so the layout never has
  trailing gaps.
- Remove the legacy width helpers (`SPAN_TABLE`, `pickGridMode`,
  `lengthToProportion`, `gridClasses`, `calculateFieldColSpan`) from the
  template — they become unreachable code in the new model.
- Keep the algorithm straightforward — single pass per container, no
  multi-row balancing, no cross-tab coordination.

**Non-Goals:**

- Per-breakpoint span (e.g. `widget.span: { md: 6, lg: 4 }`). Single-value
  spans cover the 99% case; can be added later as
  `{ default, md, lg }` syntax without breaking the 1–12 scalar form.
- Auto-balance across the entire row (distribute remaining space among ALL
  fields of an incomplete row). MVP only expands the LAST field. Balanced
  distribution is a follow-up if real demand emerges.
- Module- or BC-level default span overrides. If a designer wants
  `boolean` to be 6 instead of 3 across all forms, they add `widget.span: 6`
  to each `boolean` property, or open a sub-feature SPEC for global config.
- Cap dialog mode to a maximum effective span. The modal CSS `max-width`
  (already in `dialog-frame.eta`) determines rendered width; the template
  emits the same 12-column grid in both modes.
- Visual variants per type (icons, badges, hints in the field). Out of
  scope.
- Migration documentation. Two modules generated today (`tag`, `account`),
  both will be regenerated and visually inspected. No backward-compat
  shims.

## Decisions

### Decision 1 — Uniform 12-col grid (no tiers)

**Choice:** every form, group, and tab uses
`grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-5`. The
`compact`/`medium`/`full` tiers are deleted.

**Alternatives considered:**

- *Keep tiers but normalize to 12-col internally* (each tier picks a
  different "natural" span set within a 12-col grid). Preserves the
  density-by-count idea but keeps the cognitive load.
- *Two grids: one for dialog (compact), one for view (full)*. Simpler than
  three tiers, but still mixes concerns and re-introduces the dialog/view
  divergence we're trying to remove.
- *No grid wrapper at all, fields are inline-flex*. Drops the alignment
  guarantees (no consistent gutters, no clean column edges).

**Why uniform 12-col:** the density-by-count was solving a problem that
doesn't exist for Aurora forms — the card `max-width` in `view-frame.eta`
already limits visual density (max-w-lg / max-w-3xl / unbounded based on
field count). Combining a uniform grid with the existing max-width gives
the same visual result without the bugs and complexity. `col-span-6`
becomes "always half a row", and the designer's mental model is fixed.

### Decision 2 — `widget.span` as integer 1–12 (only)

**Choice (Hilo C, confirmed by user):** `widget.span` accepts only an
integer in `[1, 12]`. No keyword aliases (`'half'`, `'full'`).

**Alternatives considered:**

- *Keywords only*: `'third' | 'half' | 'twoThirds' | 'full'`. More
  declarative but loses precision (no way to express 5/12 or 7/12).
- *Both keywords and integers*: more flexibility, but two ways to do the
  same thing increases the surface area of the schema and tests.

**Why integer-only:** the user chose this in the explore phase ("fijemos un
concepto"). Two concepts (keywords + integers) means designers see two
forms in YAMLs across the codebase, which adds cognitive load. Keywords
also locked us into a small fixed set; integers cover the full grid space.
Integer-only is the simplest contract.

### Decision 3 — Defaults are per-type, with `maxLength` only for varchar

**Choice:** the default span comes from a flat lookup in the type-based
table (proposal section). `maxLength` is consulted ONLY for `varchar`.

**Alternatives considered:**

- *Same heuristic everywhere*, including for non-varchar types — keeps the
  current `lengthToProportion` shape but normalizes to 12-col. Continues
  the validation/UI confusion.
- *Type-only, no `maxLength` at all* — drops the `varchar` bucket entirely
  and emits 12 always for varchar, leaving width to the user via
  `widget.span`. Cleaner but more YAML noise.
- *Static defaults of 12 for everything*, designer-explicit otherwise. Same
  as above; verbose.

**Why type-based + `maxLength`-for-varchar:** `varchar` is the only type
where `maxLength` carries useful UI signal (a 30-char varchar is "short
identifier" and probably wants col-span-4; a 254-char varchar is "free
text" and probably wants col-span-12). For numbers, booleans, dates, the
type itself dictates a natural width. Using `maxLength` on those would be
treating bytes as pixels.

### Decision 4 — Auto-expand the LAST field, not all fields

**Choice:** when a row is incomplete at the end of a container, ONLY the
last field is expanded to fill the gap.

**Alternatives considered:**

- *Auto-balance*: distribute the remaining space among ALL fields of the
  incomplete row proportionally. Smarter visual but the algorithm becomes
  multi-pass (need to know the row composition before adjusting), and
  designer intent is lost (a 4-span field becomes a 6-span field
  unexpectedly).
- *No auto-expand*: leave the gap. Closest to current behavior, but the
  bug we're fixing (single field at 50%) requires SOME form of expansion.
- *Auto-expand FIRST field*: rare, would feel inconsistent with reading
  order (left-to-right; the rightmost field is "where the gap lives").

**Why last-field-only:** simplest algorithm, single pass, predictable for
designers (the last field of a container "stretches"). The existing
`containerSize === 1` fix is just a special case of this rule (the only
field is also the last).

### Decision 5 — Helper lives in a new `property-width.ts`

**Choice:** create
`src/generator/domain/property-width.ts` exposing `getDefaultSpan(property)`
and `resolveFieldSpan(property)`. The auto-expand pass remains inside
`form-body.eta` (it's a render-time concern over a list of resolved spans,
not a per-property concern).

**Alternatives considered:**

- *Extend `property-pick-model.ts`*: convenient (same neighbor), but the
  file is named after `pickModel` (initial-value defaults for FormBuilder).
  Span resolution is a separate concern; a new file is cleaner.
- *Extend `property-filters.ts`*: that file is already 600+ lines; adding
  more concerns dilutes its identity.
- *Inline everything in `form-body.eta`*: hard to unit-test, hard to
  reuse if the form-list-columns or any other surface needs the same
  defaults later.

**Why a new file:** keeps concerns isolated, easy to unit-test, easy to
reuse from any future template that needs span defaults.

### Decision 6 — Mobile baseline is `col-span-12` always

**Choice:** every field's wrapper carries `col-span-12 md:col-span-<N>`.
Below the `md` breakpoint (768px) every field stacks vertically.

**Alternatives considered:**

- *Implicit via grid-cols-1*: rely on the fact that `grid-cols-1` makes
  every child take the only column. But Tailwind's `col-span-X` resolves
  to `grid-column: span X / span X`, which only takes effect when the
  grid HAS that many columns. Without the explicit `col-span-12` baseline,
  some classes could behave unexpectedly with grid template overrides.
- *Use `col-span-full` baseline*: equivalent semantically (`full` →
  `1 / -1`). Both work; `col-span-12` is more explicit and matches the
  `md:col-span-N` form.

**Why `col-span-12` baseline:** explicit and consistent with the desktop
classes. Reads as "by default, span the whole grid; on `md`+ shrink to
N columns".

### Decision 7 — Auto-expand applies per CONTAINER, not per row

**Choice:** the auto-expand algorithm is invoked once per container (the
form, OR each `widget.group`, OR each `<hlm-tabs-content>` panel). It walks
the container's fields in order, tracks the row accumulator, and at the end
expands the last field if the final row is incomplete. The expansion is
applied to the LAST FIELD OF THE CONTAINER, regardless of which row it's in.

**Alternatives considered:**

- *Per-row*: detect every incomplete row (not just the last), expand the
  last field of each row. More aggressive, but makes designer intent
  unpredictable (if I deliberately want a gap, I can't have it).
- *Container-then-row hybrid*: only expand if the LAST row of the
  container is incomplete (current decision), AND only expand the LAST
  FIELD of that row. Same as the chosen decision.

**Why per-container, last-field:** the algorithm is single-pass and the
designer's intent is preserved everywhere except the final row. If the
form ends with `[6, 6, 4]`, the layout is `(6, 6) | (4 → 12)` — the first
row is intentional, the second row was a gap.

## Risks / Trade-offs

- **The default span table is opinionated** → some designers will disagree
  with specific defaults (e.g. "a `boolean` should be 4, not 3"). 
  **Mitigation**: `widget.span` is the escape hatch. Per-property override
  costs one YAML line. Module-wide overrides are out of scope for this
  SPEC; if a real preference pattern emerges, a follow-up adds module- or
  BC-level config.
- **The auto-expand can surprise** → a designer who deliberately wants a
  gap on the last row will get an expanded field instead.
  **Mitigation**: declare `widget.span: <intended-value>` on the last
  field explicitly. If many designers report this surprise, we add a
  schema flag (e.g. `front.gridAutoExpand: false`) in a follow-up.
- **The grid wrapper is identical in dialog and view modes** → in dialog,
  the user might see narrower fields than expected if the modal is small.
  **Mitigation**: the modal `max-width` in `dialog-frame.eta` already caps
  the viewport. If the dialog is too narrow for `md:` to kick in, the
  mobile baseline (`col-span-12`) applies and every field stacks. That's
  visually correct.
- **`widget.span` validation lives in `aurora-json-schema`** → the CLI
  itself doesn't pre-validate the value range; it just trusts the YAML
  loader. **Mitigation**: add a runtime guard in `getDefaultSpan` /
  `resolveFieldSpan` that clamps out-of-range values to `[1, 12]` and
  emits a warning. Schema-level validation is the canonical path; the
  guard is defense-in-depth.
- **Test coverage for the algorithm matters** → easy to introduce a
  regression in auto-expand (off-by-one in row accumulator, last-field
  detection inside groups/tabs). **Mitigation**: dedicated test fixture
  matrix for the algorithm, multiple containers, edge cases (1 field,
  2 fields equal span, 3 fields with overflow on row 2, etc.).

## Migration Plan

This is a template-only change with TWO generated modules in production
(`tag` and `account` in dialog mode):

1. **Implementation phase** (`/opsx:apply spec-14-form-field-width-system`):
   - Create `src/generator/domain/property-width.ts` with
     `getDefaultSpan(property)` and `resolveFieldSpan(property)`.
   - Extend `PropertyWidget` in `src/generator/domain/model.ts` with
     `span?: number`.
   - Rewrite the width-calculation block of
     `src/templates/codegen/partials/form/form-body.eta` to:
     - emit the uniform grid wrapper class on every container,
     - call `resolveFieldSpan` per field,
     - run the auto-expand pass per container,
     - emit `col-span-12 md:col-span-<N>` on each field.
   - Remove `SPAN_TABLE`, `pickGridMode`, `lengthToProportion`,
     `gridClasses`, `formGridClass`, `tab.gridClass`, and
     `calculateFieldColSpan` from the template.

2. **Validation phase**:
   - Run unit tests on `property-width.ts` (one per row of the default
     table + edge cases for `varchar` `maxLength` boundaries).
   - Run unit tests on the auto-expand algorithm (single pass, single
     field, 2 fields fitting, 2 fields overflowing, 3 fields with
     mid-row wrap, last field already at 12).
   - Regenerate `tag` and `account` modules. Visually verify in the
     running frontend that:
     - `tag` (1 varchar field) renders with the field at 100% of the
       dialog width.
     - `account` (multiple fields, dialog mode) renders with 12-col
       grid, no mid-row gaps, `varchar(64)` fields at half-row.
     - SPEC-12 tabs (if any module declares them) still render
       correctly with per-tab auto-expand.

3. **Rollback**: revert the change set; `form-body.eta` returns to the
   tier system. Both `tag` and `account` regenerate to the previous
   layout. No data migration, no runtime contract changes.

4. **Schema update (`aurora-json-schema`)** — add `span` as integer 1–12
   inside the `widget` object definition. Done in a parallel PR; can land
   before, with, or after the CLI change. If the schema is not updated,
   YAMLs declaring `widget.span` still work (the CLI loader passes the
   value through), but the schema validator won't catch typos or
   out-of-range values.

## Open Questions

- **Should the auto-expand cap respect `widget.span` even when the field
  would otherwise be expanded?** Current decision: yes — auto-expand
  applies to the resolved span. If a designer declares
  `widget.span: 4` on the last field and the row has acc=4, the field
  expands from 4 to 8. If the designer wants a hard 4, they can declare
  the previous field's span to balance. We accept this as the
  trade-off; if real surprise emerges, add `widget.spanFixed: true` in a
  follow-up.
- **Validation of `widget.span` at codegen time, even if schema also
  validates**: defense-in-depth (clamp + warning) or trust schema?
  **Recommendation**: clamp + warning in `resolveFieldSpan`. Cheap,
  prevents weird outputs if schema validation is bypassed (e.g.
  custom YAML loader, pre-schema-update YAMLs).
- **Should grid relations (`grid-select-element`,
  `grid-select-multiple-elements`) ever take less than span 12?** Today
  they always render as full because they include their own data table.
  If a designer wants a small grid in half a row, we'd need different
  styling on the grid relation partial. **Out of scope** for this SPEC;
  if needed, designer overrides via `widget.span: 6` and the grid
  relation partial deals with the cramped layout.
