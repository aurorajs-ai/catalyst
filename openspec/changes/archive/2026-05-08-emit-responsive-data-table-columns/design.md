## Context

The consumer-side `<au-data-table>` already implements a triple-lock layout strategy that collapses gracefully on narrow viewports:

- `frontend/src/@aurora/components/data-table/types.ts` defines `DataTableColumnDef<T>` with a top-level `sticky?: 'left' | 'right'` (line 68), `TANSTACK_DEFAULT_MIN_SIZE = 20` (line 81), and `isElasticColumn` / `isRigidColumn` helpers (lines 94, 106) that distinguish column behaviour: rigid columns lock `width = size`; elastic columns lock `width = max(content, minSize)` and absorb the remaining space.
- `data-table.component.ts` (lines 193-271) consumes those helpers to compute `tableMinWidth = Σ(minSize for elastic, size for rigid)` and decide whether to apply `table-layout: fixed`.

The sticky API on `actions` / `select` runtime columns plus the rigid/elastic distinction across data columns are the contract the consumer side already speaks. The codegen does not. Today the emitted `<mod>.columns.ts` produces:

- Scalar non-boolean columns with no `size` and no `minSize`. TanStack injects its defaults (`size: 150`, `minSize: 20`), so every emitted column reads as **elastic with no minimum** (`isElasticColumn` returns false because `minSize === 20`, then the heuristic falls through and the column behaves as the unspecified default). Net effect: column widths jitter between pages, and there is no anchor for sticky offset accumulation.
- A `cell: (info) => \`${info.getValue<string>()}\`` template that renders `null` and `undefined` values as the literal string `"null"` / `"undefined"`. The FK case at spec line 1482 already mandates the `?? ''` fallback; the scalar case was never tightened.

The two `actions` / `select` columns are not emitted by `<mod>.columns.ts` — they are runtime-composed inside `<mod>-list.component.ts` (lines 455-477) before being passed to `usePaginatedDataTable`. They carry `size: 50` / `size: 40` already, but no `sticky` flag, so they scroll horizontally with the body.

## Goals / Non-Goals

**Goals:**

- Codegen emits a deterministic `size` (rigid columns) or `size + minSize` (elastic columns) pair for every scalar and FK column based on a single closed heuristic table indexed by YAML property type.
- Codegen emits `sticky: 'left'` on the runtime `actions` and `select` columns inside `<mod>-list.component.ts`.
- Codegen emits the `?? ''` nullish fallback in scalar non-boolean cell renderers, matching the FK requirement already on the books.
- The heuristic lives in a single helper module that templates call through `it.filters.*`, so the table is the canonical source of truth (not duplicated across templates).
- All seven `iam/*` modules regenerate cleanly. The diff is purely additive on existing column shapes — no `.origin` review noise unless the column has been hand-modified.

**Non-Goals:**

- Reactive recomputation of sticky offsets when the user toggles column visibility. The visual offset accumulation lives in `<au-data-table>` and already responds to `table.getVisibleLeafColumns()`, but it has not been load-tested with `<au-column-toggle>`. Any divergence is a follow-up against the consumer-side component, not the codegen.
- Storybook story matrix (few/many/narrow). Adjacent work; tracked separately under the `catalyst-component-story-composer` skill backlog.
- Truncation policy in `<th>` for sort-button decoration. The consumer-side component already clips `<th>` overflow; if the policy needs to extend to truncating the label itself, that is a `<au-data-table>` concern.
- `BooleanCell` size override for inverted semantics (`isDeleted`, `isLocked`). The boolean default of `size: 100` is wide enough for the icon + label; consumers who want a tighter layout edit the column definition by hand and accept `.origin` review.
- Backwards-compatibility shims for projects that have hand-tuned the existing column definitions. The codegen regenerates the column file in full; users who diverge from the generated baseline need to own that divergence (the project does not preserve hand edits inside generated `<mod>.columns.ts`).

## Decisions

### Decision 1 — Heuristic table lives in `src/generator/domain/column-width.ts`

Single source of truth. Templates do not embed the table inline because (a) the same logic is needed by the FK relation column path and the scalar property path, and (b) the table will likely grow (e.g. when `text` long-form types or `decimal` arrive). A helper module keeps the table editable in one place.

The helper signature:

```ts
export interface ColumnSizing {
  size: number;
  minSize?: number;
}

export function getColumnSizingForProperty(
  property: AuroraProperty,
  options?: { isFkLabel?: boolean },
): ColumnSizing;
```

When `options.isFkLabel === true`, the helper returns the FK-label sizing (`{ size: 220, minSize: 140 }`) regardless of the `property.type` (which would otherwise be the FK's underlying `uuid`). When false (default), it dispatches by `property.type` per the table.

For `varchar` and `char` types the helper inspects `property.maxLength ?? property.length` (the same precedence already used by `src/generator/domain/property-width.ts::getDefaultSpan` for SPEC-14 form spans). Threshold: `> 100` → long-form (`{ size: 300, minSize: 160 }`); else → short-form (`{ size: 200, minSize: 120 }`). When both `maxLength` and `length` are absent, default to short-form.

`text` is unconditionally long-form; length attributes are not inspected because Aurora's `text` columns are not bounded.

`password` columns are rarely surfaced in list views, but if they slip through the existing `isAllowProperty` filter the helper returns elastic short-form (200/120) — same as a generic short string.

Email and URI specialization is **not** implemented at this iteration. Aurora's YAML schema does not carry a `format` discriminator, and inferring email/URI semantics from the property name (e.g. substring match `email` / `url`) is too fragile — it would mis-fire on names like `urlPattern` or `userEmailHash`. Generic varchar sizing (200/120 short, 300/160 long) covers the common cases acceptably; if a future YAML attribute introduces a format hint, the helper can be extended without changing call sites.

The default branch (any unmatched `PropertyType`) returns elastic short-form (200/120) rather than throwing. Unmatched types are typically filtered out before reaching column emission (`array`, `blob*`, `json`, `jsonb`, `relationship`), but a defensive default keeps the helper total and avoids generator crashes on unfamiliar schemas.

**Alternative considered:** inline the table in the `.eta` template. Rejected because `<mod>.columns.ts.eta` already approaches its readability ceiling; embedding 10+ branches of a switch on `property.type` would push it over. Helper-in-generator is consistent with `display-field.ts`, which encapsulates the parallel concern of resolving FK display-field expressions.

### Decision 2 — Helper exposed to templates via `it.filters.getColumnSizingForProperty`

Consistent with `display-field.ts` exposing `getDisplayField` / `getDisplayFieldExpr` / `getDisplayFieldFirstIdentifier` through `it.filters.*`. The `filters` namespace is the established touch point for "values derived from the schema that templates need to read".

The wiring lives in whichever module currently registers the `display-field` helpers (most likely `src/generator/runtime/template-context.ts` or `src/generator/domain/filters.ts` — verified during implementation, not pinned here). Adding the new function follows the same registration shape as the existing entries.

**Alternative considered:** expose under a new `it.sizing.*` namespace. Rejected — premature taxonomy. One helper does not justify a new namespace; if the count grows past two or three width-related helpers, the namespace can be split later without breaking templates.

### Decision 3 — `sticky: 'left'` emitted unconditionally on `actions` and `select`

The two runtime columns are always present, always leftmost, always benefit from sticky. There is no schema flag or configuration to turn this off because there is no use case that wants `actions` to scroll with the body. Emitting unconditionally avoids a hidden footgun (a flag nobody flips that breaks the layout when accidentally toggled).

If the rare consumer wants those columns non-sticky, they edit the generated list-component directly and accept the `.origin` review on next regen.

**Alternative considered:** introduce a `front.stickyActions: boolean` schema flag. Rejected — the briefing closes this decision (`actions + select ambas a la izquierda`) and adding a flag for a single use case is exactly the kind of speculative configuration the project rules push back on.

### Decision 4 — Scalar `?? ''` fallback applied uniformly, not gated

The current scalar cell template emits `${info.getValue<string>()}` without fallback. The FK case (spec line 1482) already has `?? ''`. There is no reason to keep the asymmetry — a `null` value renders as `"null"` regardless of whether the column is FK or scalar. The fix is one extra `?? ''` per emitted cell, byte-for-byte, no schema gating.

`BooleanCell` columns are not affected — they render via `flexRenderComponent`, not via the string-coercion cell, so the fallback is irrelevant there.

### Decision 5 — Heuristic table values are tuned per the briefing, not negotiable in this change

The briefing fixed concrete numbers (boolean → 100, uuid → 280, etc.) based on visual inspection of `iam/*` rendered with sort-buttons and headers in narrow viewports. Reopening the values inside this change would invalidate the verification work already done. If a value turns out to be wrong in practice (e.g. boolean should be 90 instead of 100), the fix is a one-line edit to `column-width.ts` shipped as a follow-up — no spec change needed because the numbers are not part of the requirement (the requirement is "rigid/elastic distinction is emitted per type", not "boolean is exactly 100").

For the same reason the `length > 100` string threshold is fixed at the helper level, not exposed via schema.

## Risks / Trade-offs

- **[Risk] String length detection depends on YAML `maxLength` / `length` attributes.** Some schemas may not declare either for short strings (relying on the default). Mitigation: the helper defaults absent length attributes to short-form sizing (200/120), which is the conservative choice. Schemas that need wider columns either declare `maxLength > 100` (or `length > 100`) or the consumer edits the column file by hand.

- **[Risk] Email/URL get generic varchar sizing instead of bespoke widths.** Aurora's YAML has no `format` discriminator and name-based heuristics are fragile, so the helper does not specialize. Net effect: an `email` field will get `200/120` instead of an idealized `240/140`, and a `url` field will get `200/120` (or `300/160` if `maxLength > 100`) instead of `280/160`. The visual difference is minor and only matters on narrow viewports — acceptable trade-off for a deterministic, non-fragile heuristic.

- **[Risk] Toggling column visibility could leave sticky offsets stale.** The consumer-side `<au-data-table>` recomputes offsets from `table.getVisibleLeafColumns()` on each render, so the risk is theoretical, but it has not been load-tested with `<au-column-toggle>` against a sticky column. Mitigation: explicitly out of scope for this change; will be verified visually during the regeneration of `iam/*` and any divergence opens a follow-up against the consumer component.

- **[Trade-off] Hard-coded numbers in the helper vs schema-driven widths.** The briefing closed this trade-off in favour of hard-coded numbers tuned to the existing `iam/*` aggregates. The cost: a project with substantially different aggregate shapes (e.g. very long enum names) would need to override per-column. The benefit: zero schema noise for the 95% case; aggregates inherit a deterministic, visually-tuned default with no per-property configuration.

- **[Trade-off] Regenerating `iam/*` mass-rewrites 14 files.** Acceptable because (a) all changes are additive on existing column entries — git diff is small per file, (b) the project already accepts mass-regeneration as the cost of the "codegen as canonical source" model, (c) the seven affected modules are all internal IAM bounded-context aggregates with no external consumers of their column definitions.

- **[Risk] `BooleanCell` columns currently emit no `size`. After this change they emit `size: 100`.** Any consumer that hand-tuned the column to a different width will see the regenerated value override their edit. Mitigation: the regression is loud (visible width change in the rendered table); recovery is one git revert; the change is documented in the archive memo.

## Migration Plan

1. Land the helper module + template changes in a single commit (no flag, no two-phase rollout — the codegen is internally versioned).
2. Run `aurora generate` (or the project's regen entry point) against `aurora-catalyst/blueprint/iam/*.aurora.yaml`. Verify the diff on each `<mod>.columns.ts` and `<mod>-list.component.ts`:
   - Every scalar and FK column gained a `size` (and optionally `minSize`).
   - Every scalar non-boolean column's `cell` now ends in `?? ''}\``.
   - `actions` and `select` columns in `<mod>-list.component.ts` gained `sticky: 'left'`.
3. Visual verification on at least one wide-table aggregate (e.g. `iam/permission` with FK + boolean + multiple strings) and one narrow aggregate (e.g. `iam/tag`). Acceptance criteria:
   - Narrow viewport: `actions` + `select` remain anchored left; horizontal scroll moves only data columns.
   - Pagination: column widths stable across pages.
   - Null cell values render as empty, not `"null"`.
4. No rollback strategy beyond git revert. The change is a codegen update; reverting reissues the previous templates and the regenerated files revert on next codegen run.
