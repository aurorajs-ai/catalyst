# Archive Memo — pivot-and-displayfield-emission-strategy (UMBRELLA — SUPERSEDED)

**Archived:** 2026-05-07
**Schema:** spec-driven
**Status:** Superseded — implementation lives in sub-changes A, B, and C.

## Why this exists

This umbrella change captured the unifying architectural rule across three intertwined codegen concerns that surfaced together when generating richer schemas in `aurora-catalyst`:

1. Aggregates without a `name` field (e.g. `iam/account` uses `email`).
2. Pivot aggregates auto-derived from m2m relationships (composite keys, no `id`).
3. The `grid-select-multiple-elements` widget deferred from `fix-codegen-template-emission-bugs` (manager pattern requires shell-level orchestration).

The umbrella's design.md establishes the dogmatic rule: **in Aurora, pivots are NEVER first-class frontend subjects.** Their UI representation is the widget on the m2m field declared in one or both parent aggregates. This rule unifies all three concerns and provides the semantic foundation for the three sub-changes.

After exploring scope (~80-120 tasks) and risk (~3-5 sessions), the umbrella was split into three independent sub-changes that each ship and archive separately. Each sub-change closes one slice of the problem; together they implement the umbrella's design.

## Supersession map

| Concern | Sub-change | Archived | Status |
|---|---|---|---|
| Aggregates without `name` (`front.displayField` + `front.templateDisplayField`) | `add-front-display-field` | 2026-05-06 | ✓ |
| Pivot aggregates skip frontend list/detail/form/columns/index/resolvers | `skip-pivot-frontend-emission` | 2026-05-06 | ✓ |
| `grid-select-multiple-elements` re-enabled with manager pattern | `grid-multi-manager-pattern-emission` | 2026-05-07 | ✓ |

All three sub-changes' archive memos are at `openspec/changes/archive/<date>-<name>/archive-memo.md`. Their delta specs synced into the main `frontend-module-generator/spec.md` piecewise.

## Why archive with `--skip-specs`

The umbrella's `specs/frontend-module-generator/spec.md` declares 6 ADDED + 2 MODIFIED requirements that overlap heavily with what A, B, and C already synced. Re-applying the umbrella's specs would either duplicate requirements (if names collide) or fail validation (if the MODIFIED requirements no longer match the post-A/B/C state). The umbrella's specs are preserved here as historical record, NOT as a delta to apply.

Archive command used: `openspec archive pivot-and-displayfield-emission-strategy -y --skip-specs`.

## What the umbrella's design.md still adds

Even though implementation lives in A/B/C, the umbrella's `design.md` is the canonical statement of the **unifying architectural rule**. Future contributors touching pivot or `front.displayField` semantics SHOULD read it before redesigning. Specifically:

- The "pivots are NEVER first-class" rule is structural in Aurora, not a configurable choice.
- The `grid-select-multiple-elements` widget renders WHERE the YAML declares it (inside the form), per the user's correction during exploration. Earlier proposals to render it OUTSIDE the form (in detail shell as a `<section>`) were rejected as inconsistent with the rule "the widget is the representation".
- Membership for grid-multi widgets does NOT live in the form's FormGroup. Each link/unlink is an instant API call.

These principles are the load-bearing guidance for any future change in this area.

## Pointers for future work

- The `aurora-grid-select-element` runtime selector still uses the legacy `aurora-` prefix (vs `au-` for the multi variant). Prefix consistency is a runtime refactor (`aurora-catalyst` repo), separate change.
- Composite display rendering in Angular bindings (the `templateDisplayField` schema attribute) is registered but the codegen ignores it for v1. Extend the emitters when a real use case appears.
- The `<rel>Manager` bundle pattern (single object aggregating all 10 ports per grid-multi widget) remains an option if multiple grid-multi widgets per form become common. Out of scope for v1; the explicit ports are acceptable for 1-2 widgets per form.
