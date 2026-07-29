# Archive Memo — fix-codegen-template-emission-bugs

**Archived:** 2026-05-06
**Schema:** spec-driven

## Summary

Surgical fix change covering four classes of pre-existing template emission bugs surfaced when generating richer schemas (view-mode + relational, pivot aggregates, grid-multi widgets). The change closes Classes 1, 3, 4 with template fixes and converts Class 2 into an explicit deferral to SPEC-19 after preflight investigation revealed the runtime `<au-grid-select-multiple-elements>` requires the SPEC-10 manager-pattern orchestration (`useRelationshipPivot<TLinked, TCandidate, TPivot>`), not a surgical selector swap. Class 5 (pivots without `id`/`name`) is out of scope, deferred to a follow-up change that can also bundle SPEC-19 since both touch how m2m / pivot aggregates are emitted.

## Migration Note (task 8.1)

### Canary modules and class coverage

| Module | Class | Validated outcome |
|---|---|---|
| `iam/account` | Class 3 (target-type imports in view-mode + relational) | `account-list.component.ts:36` imports `type IamTenant` ✓ |
| `iam/permission-role` (auto-derived) | Class 1 (NgIcon import gating) | `permission-role-detail.component.ts` zero `NgIcon` references ✓ |
| `iam/role-account` (auto-derived) | Class 1 | `role-account-detail.component.ts` zero `NgIcon` references ✓ |
| `iam/role` | Class 2 deferral + Class 4 regression-fix | `role-form.component.ts` zero references to `grid-select-multiple-elements`, `GridSelectMultipleElementsComponent`, `permissionColumns`, `DataTableColumnDef` ✓ |

`tsc --noEmit -p tsconfig.app.json` from `aurora-catalyst/frontend` returns ONLY the 4 expected Class 5 errors (`permissionRole.id` × 2, `roleAccount.id` × 2). Classes 1, 2 (deferred), 3, 4 all clean.

### Deferred Class 5 (pivots + `front.displayField`) — follow-up change

The list-component template assumes every aggregate has `name` (used in `DeleteConfirmation` toast) and `id` (used in `onEdit` route navigation and `onConfirmDelete` mutation). Pivot aggregates (`IamPermissionRole`, `IamRoleAccount`) have composite keys (`permissionId + roleId`, `roleId + accountId`) — no single `id`. Aggregates like `IamAccount` don't have a `name` field (likely use `email` for display).

Recommendation for the follow-up change: bundle Class 5 with the SPEC-19 manager-pattern rewrite. Both concerns touch how m2m / pivot aggregates are emitted by codegen:

1. **Pivots as derived membership (vs first-class aggregates).** SPEC-19's `useRelationshipPivot` treats m2m as join-table operations, not as a `string[]` field on the parent. Pivot aggregates may not need their own list/detail/form views at all — they're managed via the parent's manager widget. If we adopt that model, Class 5 evaporates for pivots (they no longer get a list-component template).
2. **`front.displayField` schema attribute.** For aggregates without `name` (e.g. `account` uses `email`), introduce a YAML field like `front.displayField: email`. The list-component template emits `<%= modCamel %>ToDelete()?.[displayField]` instead of `?.name`. Same for FK label rendering (CLAUDE.md SPEC-17 already documents this as a future need: "aggregates without `name` or composite labels require manual override via `.origin` review until a future SPEC introduces `front.displayField`").

Suggested next-change name: `pivot-and-displayfield-emission-strategy` (or split into two if the pivot rewrite is large enough to warrant SPEC-19 standalone).

### Runtime-side inconsistency (out of scope)

`@aurora/components/grid-select-element/grid-select-element.component.ts` still registers `selector: 'aurora-grid-select-element'` (legacy `aurora-` prefix), while every other newly migrated component uses the `au-` prefix. This is a runtime refactor in `aurora-catalyst`, not a CLI change. Recommended cleanup: rename to `au-grid-select-element` after SPEC-19 lands, then update `partials/relationships/grid-select-element.eta` to match (1-character change). Tracking note only — not blocking anything.

## Region preservation note (task 8.2)

Developers who had a hand-edited body inside an `AURORA:FORM-FIELDS-START / AURORA:FORM-FIELDS-END` region referencing the legacy `<aurora-grid-select-multiple-elements>` element will see a `[REGION DROPPED]` warning on first regen after this change. The warning appears on the form-body partial because the widget is now filtered out of `isRenderableField`.

Recommended remediation:

1. Run `catalyst load front module -n <bc>/<mod> -f --noReview` and inspect the regen log for `[REGION DROPPED]`.
2. If the dropped region had custom content beyond the widget itself, recover it from `git log` on the previous version of the form file.
3. Hand-author the body in a `.origin.ts` review or in a side override file. The widget itself cannot be re-emitted until SPEC-19 lands — substitute with manual link/unlink UI, or remove the widget from the YAML temporarily.

The `[REGION DROPPED]` log line is always visible (red, not gated by `--verbose`) per the preservation regions contract — developers can't miss it.

## Tasks left intentionally incomplete

| Task | Reason |
|---|---|
| 7.6 — Manual UX smoke in browser | User-driven; requires running dev server. Not automatable from CLI. The user can validate by opening `iam/role` in the browser and confirming the form renders without the `permissionIds` widget. |

## Pointers for future work

- **List-component migration follow-up** (`migrate-list-template-to-paginated-data-table` change, still active in `openspec/changes/`): tasks 7.6, 9.1, 9.2 deferred there — those are now executable since the regen pipeline is unblocked. The user can complete them when convenient.
- **spec-12-form-tabs-and-detail-ordering** (still active, 27/31 tasks): the original blocker (canary regen failing because of broken list-template) is fixed. Tasks 7.x of that change are now executable.
- **Next architectural decision**: pivot emission strategy (Class 5) + SPEC-19 manager-pattern rewrite. Recommend `/opsx:propose pivot-and-displayfield-emission-strategy` (or `/opsx:explore` first if the design is unclear).
