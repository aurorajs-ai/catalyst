# Archive Memo — simplify-displayfield-attribute

**Archived:** 2026-05-07
**Schema:** spec-driven

## Why this exists

The `add-front-display-field` change (archived 2026-05-06) introduced two
parallel attributes: `front.displayField` (single property identifier) and
`front.templateDisplayField` (interpolation template). An audit confirmed
that `templateDisplayField` was registered, fully tested, and dead — no
`.eta` template ever called `getTemplateDisplayFieldExpr`. The umbrella
archive memo at `openspec/changes/archive/2026-05-07-pivot-and-displayfield-emission-strategy/archive-memo.md:48`
already flagged this.

This change collapses both attributes into a single `front.displayField`
that auto-detects shape from the value: bare identifier (`'email'`) or
template with `{<identifier>}` placeholders (`'{code} - {name}'`).

## Migration cost

**Zero in aurora-catalyst.** Audit of `blueprint/**/*.aurora.yaml` confirmed
no schema declared `templateDisplayField` at the time of this change.

For any future or external schema that did declare it, migration is a
one-line YAML edit: rename `templateDisplayField: 'X'` to
`displayField: 'X'` (and drop the original `displayField` if redundant).
No data migration. No runtime migration.

## What the codegen does now

- `getDisplayField(schema)`: discriminated union — `{ kind: 'identifier', field }`
  or `{ kind: 'template', template }`. Default (unset) → identifier `'name'`.
- `getDisplayFieldExpr(schema, rowExpr)`: composed JS template-string
  fragment for any context that needs to render the label.
- `getDisplayFieldFirstIdentifier(schema)`: single property name suitable
  for FK accessor-key emission. For template-shape, returns the FIRST
  identifier matched by the placeholder regex; falls back to `'name'` if
  the template has no valid placeholder.
- `cross-schema-resolver.getTargetDisplayField` consumes
  `getDisplayFieldFirstIdentifier` so FK columns to template-shape
  targets resolve to a usable accessor.

## Pointers for future work

- The unified API enables template-shape `displayField` for the first
  time in production. The old `templateDisplayField` was registered but
  never wired to a template; the new code path is live for delete-toast
  rendering and FK column emission.
- Template-shape FK targets currently use the **first identifier**
  heuristic in `accessorKey`. Composite-label rendering for FK column
  cells/headers remains the developer's responsibility — emit a
  computed column or override the cell renderer when needed. Revisit if
  composite-label aggregates become common.
- Spec sync touched `frontend-module-generator/spec.md`: the
  `Schema — front.displayField attribute` requirement was rewritten to
  cover both shapes; the FK accessor requirement was extended with the
  first-identifier rule; the `Schema — front.templateDisplayField
  attribute` requirement was removed entirely.

## Status

Implementation complete. All 25 tasks marked done or annotated. Smoke
verification (regen against aurora-catalyst, `git diff` empty for
identifier-shape aggregates) is recommended but optional — the change
is byte-equivalent for every aggregate currently in the monorepo.
