# Archive Memo — add-front-display-field

**Archived:** 2026-05-06
**Schema:** spec-driven
**Tasks:** 22/23 (1 deferred — see below)

## Summary

Sub-change **A** of the three-way split derived from the `pivot-and-displayfield-emission-strategy` umbrella design. Introduces `front.displayField` (single field, default `'name'`) and `front.templateDisplayField` (interpolation template) schema attributes, updates the JSON schema cross-repo, adds domain helpers, wires the list-component delete toast and FK column accessor to honor `displayField`, and adds `front.displayField: email` to `iam/account.aurora.yaml`. After this change ships, `iam/account` no longer fails TS2339 on `?.name` references.

Pivots (`permission-role`, `role-account`, `tenant-account`) still fail TS2339 on `.id` accessors — those resolve in sub-change **B** (skip pivot frontend emission). The `grid-select-multiple-elements` widget remains deferred — that resolves in sub-change **C** (manager-pattern emission).

## Verification status

| Concern | Status | Evidence |
|---|---|---|
| `front.displayField` declared in JSON schema | ✓ | `aurora-1.4.json::frontDefinition` registers both new attributes |
| `front.displayField` declared in TS model | ✓ | `ModuleDefinitionSchema['front']` declares `displayField?` and `templateDisplayField?` |
| Domain helpers exist + tested | ✓ | `display-field.ts` with `getDisplayFieldRef` + `getTemplateDisplayFieldExpr`; 15 unit tests passing |
| Helpers wired to `it.filters.*` | ✓ | Re-exported from `property-filters.ts` (namespace import in template-engine.ts:14) |
| Cross-schema helper `getTargetDisplayField` | ✓ | Added to `cross-schema-resolver.ts` |
| List template delete toast uses displayField | ✓ | `account-list.component.ts:191` reads `accountToDelete()?.email` |
| Columns template FK accessor uses target's displayField | ✓ | Templates regen byte-equivalent for FKs to `name`-having targets |
| Non-account aggregates byte-equivalent regen | ✓ | 6 modules (tag, bounded-context, permission, tenant, role, user) produced 0 `[FILE OVERWRITE]` log lines |
| `iam/account` regen produces `?.email` | ✓ | Verified |
| `tsc -p tsconfig.app.json` clean for account refs | ✓ | Account-related TS2339 errors resolved. 4 remaining errors all pivot-`.id` Class 5. |

## Scope reduction taken mid-flight

The original design supported `templateDisplayField` composite rendering (e.g. `'{code} - {name}'`) in BOTH the list template (Angular HTML binding) and the columns template (TS cell renderer). This change ships **single-field rendering only** in both contexts:

- **Angular HTML bindings** (delete toast in list template) cannot host JS template-string syntax (`\`${row.code} - ${row.name}\``). Composite rendering would require emitting Angular-expression-friendly concat (`row?.code + ' - ' + row?.name`), which is doable but extra complexity. Deferred.
- **TS cell renderers** (columns template) CAN host backtick template-string syntax, but the FK info-access pattern through `(info) => ...` would require richer codegen logic. Deferred.

The `templateDisplayField` schema attribute IS registered in both the YAML JSON schema and the TS model. Schemas can declare it without breaking. The codegen ignores it for now (silently). A follow-up change can extend the emitters when a real use case appears.

## Eta parser gotcha encountered

The columns template edit added a `<%_ %>` block with an inline JS comment:

```
// Resolve the target aggregate's `displayField` (default 'name') via cross-schema lookup.
```

This combination of backtick + apostrophe inside an Eta `<%_` block confused the Eta parser, producing `EtaParser Error: Bad template syntax. Unexpected token '>'`. The fix was to rewrite the comment without backticks and apostrophes.

Lesson for future template authors: per the SPEC-12 archive, Eta `<%_` blocks should not contain backtick-quoted identifiers next to apostrophe-quoted strings in JS comments. The list template at line 20 has a similar pattern (`'mode='embed''` inside a backtick-quoted reference) but it appears in a slightly different context that does not trip the parser. The rule is conservative: avoid the combination in commentary.

## Tasks left intentionally incomplete

| Task | Reason |
|---|---|
| 2.3 — `aurora-json-schema` PR coordination | Cross-repo workflow is the maintainer's call. The required JSON edit is documented; the maintainer commits / PRs / merges via their own process. The CLI codegen does NOT depend on the `aurora-json-schema` repo at runtime — only IDE / editor schema validation does. |

## Pointers for future work

- **Sub-change B**: `skip-pivot-frontend-emission`. Resolves the remaining 4 TS2339 errors (`permissionRole.id` × 2, `roleAccount.id` × 2). Detection rule: m2m-derived pivots skip frontend list/detail/form/columns emission. Manual orphan cleanup via `[ORPHAN PIVOT FILES]` warning.
- **Sub-change C**: `grid-multi-manager-pattern-emission`. Re-enables the `grid-select-multiple-elements` widget with the manager pattern (form receives signals from shell-instantiated `useRelationshipPivot`, emits link/unlink events). Currently the widget is filtered out (deferred per `fix-codegen-template-emission-bugs`).
- **Composite display rendering follow-up**: If a real use case appears for composite labels in delete toasts or FK column cells, extend the emitters. The schema attribute and helper are already in place.
- **Umbrella change**: `pivot-and-displayfield-emission-strategy` (still in `openspec/changes/`, not archived). Holds the unifying architectural rule (pivots are derived membership) for cross-reference. Archive it eventually with a "superseded by A+B+C" memo once all three sub-changes have shipped.
