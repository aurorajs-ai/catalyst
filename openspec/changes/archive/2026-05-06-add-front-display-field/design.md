## Context

The list-component template currently emits `{{ t('DeleteConfirmation', { name: <modCamel>ToDelete()?.name }) }}` for every aggregate, hardcoding `name` as the display field. The columns template emits FK column entries with `accessorKey: '<rel>.name'` and a cell that reads `target.name`. Aggregates without a `name` field — `iam/account` uses `email`/`username` — fail TS2339 on these references.

Two new YAML schema attributes resolve this:

- `front.displayField`: a single property name that holds the aggregate's display label. Default `'name'` keeps every existing schema working.
- `front.templateDisplayField`: a string-interpolation template using `{fieldName}` placeholders for composite labels (e.g. `'{code} - {name}'`). Default falls back to `displayField` (no template — just the named property's value).

This sub-change is the first of three derived from the umbrella `pivot-and-displayfield-emission-strategy`. Sub-changes B (pivot emission skip) and C (manager-pattern rewrite) are independent — each can be implemented and shipped separately. The umbrella's full design is preserved at `openspec/changes/pivot-and-displayfield-emission-strategy/design.md` for the broader architectural rationale.

## Goals / Non-Goals

**Goals:**

- Resolve TS2339 errors caused by hardcoded `name` references for `iam/account` (and any other aggregate without a `name` field).
- Establish the schema vocabulary (`front.displayField`, `front.templateDisplayField`) that B and C will consume.
- Update the JSON schema (`aurora-json-schema/aurora-1.4.json`) cross-repo so editors recognize the attributes.
- Preserve byte-equivalence for any aggregate that has a `name` property and does not declare the new attributes.

**Non-Goals:**

- Pivot emission policy. Pivots remain broken (TS2339 on `.id`) until sub-change B.
- Manager-pattern emission for `grid-select-multiple-elements`. The widget remains deferred (stub) until sub-change C.
- Schema validation that fails the codegen if `displayField` is missing on an aggregate without `name`. Default-to-`name` + TypeScript's compile-time check is enough.
- New i18n keys / placeholders. The translation key for the delete confirmation (`DeleteConfirmation`) does not change — only the value passed for `name` does.

## Decisions

### Decision 1 — Two attributes, separated by intent

`displayField` and `templateDisplayField` are two distinct attributes:

- `displayField` answers "which single field stores the label?". Used as a leaf data accessor.
- `templateDisplayField` answers "how do we render the label when one field isn't enough?". Used for presentation only.

When `templateDisplayField` is unset, the codegen renders display labels via `displayField` directly (no template — just the named property's value). When it IS set, the template is interpolated at codegen time.

**Why over alternative (single attribute supporting both)**: mixing concerns into one attribute (e.g., "if value contains `{`, treat as template") creates ambiguity for property names that legitimately contain braces. The two-attribute split is explicit and unambiguous.

### Decision 2 — Template interpolation grammar: strict JS identifiers only

The interpolation regex is `/\{([a-zA-Z_$][a-zA-Z0-9_$]*)\}/g`. Only valid JS identifier names inside braces are recognized. Anything else (literal braces, non-identifier names, escape sequences) is emitted as literal text without modification.

**Examples:**

| Template | Resolved (with `<row>` as the row reference) |
|---|---|
| `'{code} - {name}'` | `${row.code} - ${row.name}` |
| `'Plan: {planId}'` | `Plan: ${row.planId}` |
| `'{not.a.field}'` | `{not.a.field}` (literal — `.` not a valid identifier char) |
| `'{}{name}'` | `{}${row.name}` (empty braces literal) |
| `'literal text'` | `literal text` (no interpolation) |

**Why over alternative (escape syntax for literal braces)**: defer until a real use case needs it. Strict + skip-non-matches is enough for now.

### Decision 3 — Default `'name'` keeps existing schemas byte-equivalent

When `front.displayField` is unset, the codegen resolves it to `'name'`. The list-component delete toast emits `?.name`, the FK column accessor emits `<rel>.name`, and the FK cell reads `target.name` — exactly as before this change.

The only new emission shape arrives when an aggregate explicitly declares `front.displayField` (or `front.templateDisplayField`). This minimizes regen drift across the canary set.

**Why over alternative (no default — require explicit declaration)**: would force every existing schema to add the attribute, generating noise diffs across the project. The default-to-`'name'` keeps the migration surgical.

### Decision 4 — No fail-fast validation

If a developer forgets to declare `front.displayField` on an aggregate without a `name` property, the codegen emits code that references `<row>?.name` (the default). TypeScript reports TS2339 at compile time, which the developer already runs (`tsc -p tsconfig.app.json` or `ng build`). Adding a codegen-level validation pass would duplicate the check.

The TS error message ("Property 'name' does not exist on type 'IamAccount'") is clear enough for a developer to understand the fix: declare `front.displayField: 'email'` (or whichever field) in the YAML.

**Why over alternative (codegen pre-validates and fails)**: redundant. TypeScript already does this and the message is informative.

## Risks / Trade-offs

- **[Risk] Cross-repo coordination on `aurora-json-schema`.** The JSON schema lives in a separate repo. The maintainer needs to commit / PR / merge the change there. → Mitigation: tasks include the exact JSON snippet to insert with the line number for the `frontDefinition` boundary. The maintainer copy-pastes.

- **[Risk] An aggregate's `displayField` references a property that doesn't exist (typo).** Codegen emits `<row>?.<typo>` → TS2339 at compile. → Mitigation: TypeScript catches it. Documented in Decision 4.

- **[Risk] FK columns to aggregates that DON'T have a `displayField` declared but DO have a `name` field continue working unchanged.** No regression. → Verified by Decision 3 default.

- **[Trade-off] Strict interpolation grammar may surprise users who expect richer templating.** Users wanting `{a.b}` (nested) or `{?optionalField}` would silently get literal text. → Mitigation: documented in Decision 2.

- **[Trade-off] Two attributes vs one.** Two attributes mean two YAML lines to declare for composite labels. Explicit is better than implicit; the cost is minor.

## Migration Plan

1. Update `aurora-json-schema/aurora-1.4.json` (cross-repo) to register both attributes under `frontDefinition`.
2. Add domain helpers `getDisplayFieldRef(schema)` and `getTemplateDisplayFieldExpr(schema, rowExpr)` to `src/generator/domain/property-filters.ts` (or a new helper module). Wire to `it.filters.*` template binding.
3. Add unit tests covering: default-to-`'name'`, explicit `displayField`, template with multi-field, template with literal text, template with invalid-identifier braces.
4. Update list-component template's delete toast to use the resolved `displayField` reference.
5. Update columns template's FK auto-include to use the target's `displayField` for accessor + cell, honoring `templateDisplayField` for the label.
6. Update `aurora-catalyst/blueprint/iam/account.aurora.yaml` to declare `front.displayField: email` (or `username` — owner picks).
7. Audit other aggregates without `name` in blueprint/iam/ — none exist beyond `account` per preflight, so nothing else to update.
8. Rebuild CLI; regen `iam/account` and confirm `account-list.component.ts` reads `?.email` in the delete toast and FK columns to account read `account.email`.
9. Regen `iam/{tag, bounded-context, permission, tenant, role, user}` and confirm byte-equivalent output (no diff).
10. Run `pnpm exec tsc --noEmit -p tsconfig.app.json` in `aurora-catalyst/frontend`. Expected: `account`-related TS2339 errors resolved; pivots still fail (sub-change B).

**Rollback**: revert the modified template files in CLI; revert `account.aurora.yaml`; revert `aurora-1.4.json`.

## Open Questions

- Does `iam/account` use `email` or `username` for display? Both are present in the YAML. Owner chooses during apply. (Suggestion: `email` — typically the unique business identifier.)
- Should the FK column header label use `templateDisplayField` for COMPOSITE displays even when `displayField` alone would render? E.g., for `iam/permission` (which might declare `code + name`), should every FK column header to a permission show `'{code} - {name}'`? Probably yes — the template's purpose is composite display rendering wherever the label appears. Verify during columns-template implementation.
