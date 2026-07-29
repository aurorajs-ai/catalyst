# Archive Memo: resolve-i18n-relation-display-columns

**Archived:** 2026-07-24

## What Modules Will See On Regeneration

After this change is archived, modules regenerated through the catalyst CLI will observe the following updates:

### Frontend Module Emission

1. **Relation Columns to Embedded-i18n Targets** (`*.columns.ts`)
   - Foreign-key (many-to-one) and one-to-one (HasOne/BelongsTo) columns to targets whose display-field is an embedded-i18n property now resolve the display value via the shared runtime helper `resolveI18nValue`
   - Instead of `accessorFn: (row) => row.<rel>?.<name> ?? ''`, columns now use `accessorFn: (row) => resolveI18nValue(row.<rel>?.<i18nName> as Record<string, string> | undefined, translator?.getActiveLang(), row.<rel>?.translatedLocales)`
   - Column `id` changes from `'<rel>.<name>'` to `'<rel>.<searchTextName>'` (e.g., `'section.labelI18nSearchText'`) to reflect the physical backend search-text column
   - All other attributes (`sortable`, `relation`, `label`, sizing) remain unchanged
   - Columns to non-embedded targets (table-strategy or plain scalar) are **byte-identical** to pre-change

2. **Many-to-Many Relation Columns to Embedded-i18n Targets** (`*.columns.ts`)
   - Many-to-many list columns to embedded-i18n targets now use `resolveI18nValue` for each row
   - Instead of `(row.<rel> ?? []).map((x) => x?.<name>).filter(Boolean).join(', ')`, the column uses `(row.<rel> ?? []).map((x) => resolveI18nValue(x?.<i18nName> as Record<string, string> | undefined, translator?.getActiveLang(), x?.translatedLocales)).filter(Boolean).join(', ')`
   - Column `id` changes from `'<rel>.<name>'` to `'<rel>.<searchTextName>'`
   - Explicit `header`, `relation` hint, `searchable`/`filterable`/`exportable: true`, and NO `sortable` remain unchanged
   - Many-to-many columns to non-embedded targets are **byte-identical**

3. **Own Embedded-i18n Column Refactoring** (`*.columns.ts`)
   - Own aggregate's embedded-i18n columns now also use the shared `resolveI18nValue` helper
   - **Per-field closures are eliminated entirely** (`resolve<Field>` patterns are gone)
   - The import of `environment` from `environments/environment` is **removed** (the helper handles the base-language fallback internally)
   - The import of `resolveI18nValue` from `@aurora` is added whenever any own or relation embedded-i18n column is emitted
   - Column logic otherwise unchanged: `accessorFn` applies the same locale fallback chain, sorting and filtering still work against `searchTextName` columns

4. **GraphQL Relation Subselection** (`*.graphql.ts`)
   - Subselections of relations to embedded-i18n targets now include `translatedLocales` alongside the `<i18nName>` map
   - This provides the third link in the resolver's fallback chain: `activeLang` → base language → `translatedLocales[0]` → empty string
   - Subselections to non-embedded targets remain **byte-identical**

### Runtime Contract Changes

1. **New Dependency: `resolveI18nValue` in Consumer**
   - The `aurora-catalyst` consumeders must expose `resolveI18nValue` in their `@aurora` library before regenerating modules with this change
   - Hand-authored helper signature: `resolveI18nValue(map: Record<string, string> | undefined, activeLang: string | undefined, translatedLocales?: string[]): string`
   - Path: `frontend/src/@aurora/lib/resolve-i18n-value.ts`, re-exported by the `@aurora` barrel
   - The helper applies the fallback chain: `map[activeLang] ?? map[environment.lang.base] ?? map[translatedLocales?.[0]] ?? ''` (with `undefined activeLang` resolved to `environment.lang.base` internally)
   - **Already present** in the `aurora-catalyst` checkout with the exact signature — verified during 5.1

2. **Signature Post-Review** (code-review hallmark #8, applied in 4.4)
   - `activeLang: string | undefined` — the call site emits `translator?.getActiveLang()` (without falling back to `environment.lang.base`)
   - The helper itself owns the base-language fallback, simplifying call sites and eliminating redundant imports

### Consumer Verification Results

1. **Cross-Repo Tasks (5.1–5.4) Completed:**
   - `resolveI18nValue` helper created with TDD: 9 tests passing
   - CLI rebuilt (`pnpm build` OK) — the linked catalyst in `aurora-catalyst` runs from `dist/`
   - Modules regenerated with `--force --no-review`: `tools/custom-field-definition`, `tools/custom-field-group`, `tools/custom-field-option`
   - Zero `.origin` files pending after regen — all columns reconciled automatically
   - Frontend build verified: `npx ng build` passing

2. **Bug Fix Discovered During Regen:**
   - The regeneration of `tools/custom-field-option.columns.ts` revealed a pre-existing bug in `custom-field-option.graphql.ts`
   - The GraphQL query was requesting `definition { labelI18N, searchText }` — non-existent fields (casing error and wrong column name)
   - Correct fields: `definition { labelI18n, labelI18nSearchText }` (per the actual schema of the target `custom-field-definition`)
   - This was the **first pass through `getTargetDisplayFieldInfo`** logic in the query builder, exposing the oversight
   - Bug-fix applied during regen; no separate commit required (within the scope of understanding relation display-field mechanics)

### Preventive-Contract Character

This change implements **preventive infrastructure** for a cross-schema scenario that is not yet used by production YAML in the consumeders:

- No real aggregate in `aurora-catalyst` or `aurora-core-back` currently declares a many-to-one/one-to-one/many-to-many FK to an aggregate whose `front.displayField` is an embedded-i18n property (e.g., `{ code: '...', country: table-strategy }`).
- The pilot fixtures used in testing (`iam/section`, `iam/widget-with-i18n-relations`) are CLI-internal codegen test data, not consumeders' business entities.
- The change ensures that **when** such a relation is later declared in a real schema, the codegen will emit correct columns and GraphQL fragments without manual workarounds.
- This closes the gap identified in follow-up D7 of the `emit-embedded-i18n-locale-validation` change (archived 2026-06-15).

### Spec Changes

This change **adds** requirements to two main specs:

- `openspec/specs/data-i18n-embedded-codegen/spec.md` — Requirement for `translatedLocales` inclusion in relation GraphQL subselections
- `openspec/specs/frontend-module-generator/spec.md` — Requirements for `getTargetDisplayFieldInfo`, shared `resolveI18nValue` helper, and relation column emission (FK, HasOne, many-to-many)

All delta specs have been merged into the main specs as part of the archive process.

### Testing and Validation

- CLI test suite: **1994 tests passing** after all 9 code-review findings were applied (effort: high, 2026-07-24)
- Code quality gate: `/code-review` CONFIRMED all findings and applied fixes before archive
- No regressions: existing modules (without embedded-i18n relations) produce **byte-identical** output
- OpenSpec validation: `openspec validate --strict` passing
