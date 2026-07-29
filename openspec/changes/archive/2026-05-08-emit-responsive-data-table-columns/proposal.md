## Why

Generated `<mod>.columns.ts` and `<mod>-list.component.ts` files do not produce a layout that holds up on narrow viewports or when datasets paginate. Three concrete symptoms surface today: (1) the `actions` and `select` columns scroll horizontally with the rest of the body, losing the user's anchor on every row; (2) any horizontal scroll drags the critical leftmost columns out of view; (3) the table width fluctuates between pages because rigid columns (boolean, enum, number, date, uuid) carry no `size` and elastic columns (string, email, url, FK label) carry no `minSize`. The consumer-side `<au-data-table>` already supports the contract that solves all three (top-level `sticky: 'left' | 'right'`, `TANSTACK_DEFAULT_MIN_SIZE = 20` threshold, rigid-vs-elastic detection); the codegen has not been updated to emit it. There is also a pre-existing visual bug: scalar non-boolean cells render `null` values as the literal string `"null"` because the template emits `${info.getValue<string>()}` without a nullish fallback (the FK case at spec line 1482 already has the correct pattern).

## What Changes

- `<mod>.columns.ts` template emits a `size` (rigid) or `size + minSize` (elastic) pair for every scalar and FK column, derived from the property's Aurora `PropertyType` via a closed heuristic table (boolean → 100, date/timestamp → 140, enum → 120, numeric int/bigint/smallint/decimal/float → 100, id → 280, varchar/char ≤100 → 200/120, varchar/char > 100 → 300/160, text → 300/160, password → 200/120, FK label → 220/140; default unmatched → elastic 200/120).
- `<mod>.columns.ts` template emits `cell: (info) => \`${info.getValue<string>() ?? ''}\`` for all scalar non-boolean columns, matching the FK case already specified at spec line 1482. Closes a pre-existing bug that renders `"null"` for nullable fields.
- `<mod>-list.component.ts` template emits `sticky: 'left'` on the runtime-composed `actions` (size 50) and `select` (size 40) columns so they remain anchored under horizontal scroll.
- New helper module under `src/generator/domain/` that maps YAML property type → `{ size, minSize? }`, reachable from the template via `it.filters.<name>` (consistent with `display-field.ts`).

## Capabilities

### New Capabilities

_None._ All changes belong to the existing `frontend-module-generator` capability.

### Modified Capabilities

- `frontend-module-generator`: Adds requirements for column-width emission and `actions`/`select` sticky pinning; tightens the existing scalar cell rendering requirement to mandate the `?? ''` nullish fallback (the FK requirement at spec line 1482 is generalized to all scalar non-boolean columns).

## Impact

- **Templates touched**: `src/templates/codegen/frontend/module/__module_name__/__module_name__.columns.ts.eta`, `src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta`.
- **Generator helper added**: `src/generator/domain/column-width.ts` (new file) exposing `getColumnSizingForProperty(property, isFkLabel?)`. Wired through `src/generator/domain/filters.ts` (or equivalent registration site) so templates can call `it.filters.getColumnSizingForProperty(...)`.
- **Regeneration footprint**: All 7 list-component + columns pairs across `iam/` (tag, user, role, bounded-context, account, tenant, permission) regenerate with new `size`/`minSize`/`sticky` entries on next codegen run. Generated files are deterministic — no `.origin` review noise unless the user has hand-modified the column definitions in place.
- **Out of scope** (deferred to follow-up changes): reactive recomputation of sticky offsets on column-visibility toggle; Storybook story matrix for narrow/wide/few/many; truncation in TH for sort-button decoration; `BooleanCell` size override for inverted semantics.
- **No breaking change** for consumers of generated files. The new column properties (`size`, `minSize`, `sticky`) are additive on the existing `DataTableColumnDef<T>` shape that `<au-data-table>` already accepts.
