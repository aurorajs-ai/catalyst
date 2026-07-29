# Archive memo — `enforce-required-many-to-many-relationships`

## Root cause

The `nullable: false` flag on a `many-to-many` relationship property in the YAML expressed a business rule — "the relationship cannot be empty" — but was only half-enforced. The form side already applied it (`Validators.required` + `arrayMinLengthValidator(1)`, documented in CLAUDE.md "M2M write contract"); the backend side did not validate the minimum. Worse, the generated SDL marked the navigation field as non-null (`[Target]!`), causing queries to fail with `Cannot return null for non-nullable field` (navigation hydrates only when the constraint includes the relation; create/update re-reads with empty constraint → `null`). This change completes the backend enforcement and fixes the SDL contract so `nullable: false` is a declarative end-to-end rule.

## What shipped

- **SDL fix (CLI template)**: Relationship navigation fields (the object list `[Target]`) for `many-to-many` and `one-to-many` relations now always emit a nullable list (`[Target]`, never `[Target]!`), regardless of the property's `nullable` flag. The write-side input `<singular>Ids: [ID!]<%= !prop.nullable ? '!' : '' %>` and the denormalized read-side field remain unchanged — they correctly track nullability.
- **FieldSchema sibling entry (CLI)**: When a property is `many-to-many` + `nullable: false`, the generated `*.field-schema.ts` now emits, in addition to the existing `relation` entry, a scalar sibling entry: `{ name: '<singular>Ids', type: 'array', nullable: false, rules: { minLength: 1, translationKey: '<bc-kebab>.error.<moduleCamel><FieldPascal>Required' } }` — where `<moduleCamel>` is the module name in camelCase (production precedent; avoids BC-name duplication already present in `<bc-kebab>`).
- **Runtime validation (aurora-core-back companion, PR #1)**: `ArrayTypeHandler.validate` now enforces `rules.minLength` and throws a structured error `{ message, translation }` transporting the `translationKey` received via `options.rules`. `sanitize-record.function.ts` preserves these structured errors alongside plain strings from other handlers in the `BadRequestException` (backward-compatible; other handlers unchanged). Consumers using `link:` require a `pnpm build` + backend restart.
- **i18n seeding (CLI)**: `generateFrontTranslations` now seeds `translationObject.error['<moduleCamel><FieldPascal>Required']` with language defaults (en: `The <entity> must have at least one <singular> assigned.`, es: `El/La <entity> debe tener al menos un <singular> asignado.`), idempotent like `NoXxxFound` — hand-edited values survive regeneration.
- **Judgment Day refinements (F1–F4)**: Fixed frontend translation extraction to honor `.translation` inside structured error array entries (F1); corrected SDL indentation regression in template comments (F2); renamed translation keys from `<AggregateName>` to `<moduleCamel>` format for clarity and precedent alignment (F3); added explicit error-throwing for missing owner context and missing translation keys (F4a–b–c).

## Regen guidance for consumers

Modules regenerated after this change receive the new SDL/FieldSchema automatically. Hand-written interim guards (if any) surface as `.origin` pairs — accept them. The invariant now lives in the FieldSchema entry; the interim guard semantics are superseded.

## Follow-up: equipment cleanup (completed separately, 2026-07-17)

The proposal noted "Fuera de alcance": equipment manual guards cleanup. This has **already been completed** in the consumer repo aurora-catalyst: equipment was regenerated with the new `nullable: false` semantics, interim hand-guards removed via `catalyst origin accept`, and handler specs adapted (9/9 passing). BR-PROD-EQUIPMENT-001 updated.

**Verified behavior deltas**: absent `processIds` on create is now rejected at the GraphQL non-null input layer (not a handler 400). Explicit `null` on update is now rejected by the nullable-false FieldSchema entry, where the interim guard previously allowed it.

## Frontend coordination piece (aurora-catalyst consumer)

The GraphQL error extractor (`normalizeErrorMessage` in `frontend/src/@aurora/modules/graphql/graphql.ts`) now honors `.translation` inside structured entries of an array `originalError.message`, required for the toast to translate. This was shipped separately in that repo; no changes needed here.

## Pending coordination

Active changes `add-i18n-embedded-codegen` and `add-i18n-table-codegen` edit the same two templates (`codegen/backend/@api` graphql and `@app` field-schema) but in different conditional branches — no logic conflict, but coordinate the rebase over main.

## Status

Implemented and merged to `main` via PR #15. Implementation complete: CLI 1751 tests passing (2 net new, F4a–c), core-back array handler 48 passing (F4b), aurora-catalyst frontend graphql suite 54 passing (F1). Archived on 2026-07-17 after verifying all artifacts complete and implementation verified in fresh context.
