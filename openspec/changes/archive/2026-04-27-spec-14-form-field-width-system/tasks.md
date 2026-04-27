## 1. Domain helper for span resolution

- [x] 1.1 Create `src/generator/domain/property-width.ts` with `getDefaultSpan(property: Property): number`. Implemented per the type-based default table; relational widgets (grid → 12, async-search → 6, select/multiple-select → 4) take precedence over the underlying primitive type.
- [x] 1.2 Add `resolveFieldSpan(property: Property): number` in the same file. Returns `widget.span` if present and in range; clamps out-of-range to `[1, 12]` with a `console.warn`; falls back to `getDefaultSpan` otherwise.
- [x] 1.3 Extend `PropertyWidget` in `src/generator/domain/model.ts` with `span?: number`. JSDoc documents the SPEC-14 origin and the clamp at codegen time.
- [x] 1.4 Wire `property-width` into the template binding. Imported in `template-engine.ts`, exposed under `it.width` alongside `it.filters`, `it.pickModel`, etc.
- [x] 1.5 Unit-test `getDefaultSpan`: 16 cases covering every type row + varchar `maxLength` boundaries (30, 31, 80, 81, undefined) + widget overrides.
- [x] 1.6 Unit-test `resolveFieldSpan`: explicit-in-range, fallback-to-default, fallback-when-widget-without-span, clamp-above (99 → 12), clamp-below (0 → 1).

## 2. Auto-expand algorithm

- [x] 2.1 `applyAutoExpand(spans)` implemented in `property-width.ts`. Single pass with row accumulator, wraps on overflow, expands the last field of an incomplete final row.
- [x] 2.2 Unit-tests cover empty, [4]→[12], [12]→[12], [4,4]→[4,8], [6,6]→[6,6], [6,6,4]→[6,6,12], [6,6,12]→[6,6,12], [4,4,4]→[4,4,4], [6,6,6,6]→[6,6,6,6], [3,3,3]→[3,3,6], [4,4,4,4]→[4,4,4,12], [6,6,3]→[6,6,12], [8,6]→[8,12] (overflow wrap).
- [x] 2.3 Single-field edge case covered (`expands a single field with span < 12 to 12`) — auto-expand subsumes the prior `containerSize === 1` short-circuit.

## 3. `form-body.eta` rewrite

- [x] 3.1 Removed `SPAN_TABLE`, `pickGridMode`, `lengthToProportion`, `gridClasses`, `formGridClass`, the `tab.gridMode`/`tab.gridClass` derivation, and `calculateFieldColSpan` from `form-body.eta`. Verified via `rg`: only the JSDoc reference in `property-width.ts` remains.
- [x] 3.2 Replaced the grid wrapper class with the constant `FORM_GRID_CLASS = 'grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-5'` emitted on the outer `<form>` (non-tabs) and on the per-tab inner `<div>` (tabs).
- [x] 3.3 `fieldCtx(property, colSpan)` now takes the precomputed `colSpan` string directly. Dropped `overrideGridMode` and `containerSize`; auto-expand replaces the `containerSize === 1` short-circuit.
- [x] 3.4 Non-tabs branch uses `buildFieldEntries(fields)` per group, which calls `it.width.resolveFieldSpan` then `it.width.applyAutoExpand` and formats `'col-span-12 md:col-span-' + N`. Each entry passes its `colSpan` to the dispatch include.
- [x] 3.5 Tabs branch applies the same `buildFieldEntries` per group inside each `<hlm-tabs-content>` panel — each tab/group is its own auto-expand container.
- [x] 3.6 Field wrappers receive `col-span-12 md:col-span-<N>` (mobile baseline + desktop span). No new backtick+apostrophe combinations in comments; the SPEC-10 warn string still uses string concatenation.
- [x] 3.7 Per-type partials (12 files under `partials/fields/` and `partials/relationships/`) all consume `it.colSpan` via `class="<%= it.colSpan %>"` without parsing. Verified via `rg`. The new format propagates without touching any of them.

## 4. Per-type partial spot-check

- [x] 4.1 Spot-check confirmed all 12 per-type partials under `partials/fields/` and `partials/relationships/` consume `it.colSpan` via `class="<%= it.colSpan %>"` (or `class="<%= it.colSpan %> pt-5"` for boolean) — none parse the value. The new `col-span-12 md:col-span-<N>` propagates without changes.
- [x] 4.2 `grid-select-element.eta` and `grid-select-multiple-elements.eta` use `class="<%= it.colSpan %>"` directly. With `getDefaultSpan` returning 12 for both, the emitted class is `col-span-12 md:col-span-12` — equivalent to full-width on every breakpoint.

## 5. Smoke / regression validation

- [ ] 5.1 Regenerate the canary `tag` module (single varchar(64), dialog mode). Expect: `<form class="grid grid-cols-1 md:grid-cols-12 ...">` with the single `<hlm-field class="col-span-12 md:col-span-12">` (auto-expanded from default 6). _(Pending manual run.)_
- [ ] 5.2 Regenerate the canary `account` module. Expect per-field spans matching the default table; no mid-row gaps; dialog modal CSS controls rendered width. _(Pending manual run.)_
- [ ] 5.3 Add a fixture YAML to the test suite covering boolean / varchar(20) / varchar(64) / enum (3 opts) / date — assert per-field expanded spans match the table. _(Deferred — algorithm coverage already in unit tests; integration fixture is nice-to-have.)_
- [ ] 5.4 Run the generated canary in the running frontend and verify visual layout in dialog + mobile. _(Pending manual smoke.)_
- [ ] 5.5 Verify per-tab auto-expand if any module uses `widget.tab`. _(No tabs today; covered by unit tests of `applyAutoExpand`.)_

## 6. JSON schema follow-up (parallel, optional for codegen)

- [x] 6.1 `aurora-json-schema/aurora-1.4.json` updated: `widget.span` added as `{ "type": "integer", "minimum": 1, "maximum": 12, "description": "..." }` next to `widget.group`. JSON validated as parseable.
