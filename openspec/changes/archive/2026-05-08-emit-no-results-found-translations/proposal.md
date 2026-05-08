## Why

Every emitted list-component (`<mod>-list.component.ts`) consumes `t('<bcKebab>.<modKebab>.No<PluralPascal>Found')` as the `[emptyMessage]` of `<au-data-table>`. The translation is needed when the list is empty (zero results, filtered to nothing, or fresh module with no rows). Today the codegen `generateFrontTranslations` helper (`code-writer.ts:844`) seeds defaults for `Title`, `<Singular>`, `<Singular>Details`, and `<Singular>DetailsDescription`, but NOT the `No<PluralPascal>Found` key. As a result, 5 of the 7 IAM modules render the literal translation key (e.g. `iam.role.NoRolesFound`) instead of a human message when their list is empty — a visible bug in production. Only `tag` (codegen-emitted in an earlier era when this was hand-tuned) and `bounded-context` (manually patched on 2026-05-08) currently have the key in `iam/<lang>.json`. The fix is structural: add the key to the seed pass so every new and existing module gets it on next regen.

## What Changes

- **MODIFIED handler** `generateFrontTranslations` in `src/generator/engine/code-writer/code-writer.ts`: after the existing `<Singular>DetailsDescription` block, add a `No<PluralPascal>Found` block that follows the same idempotent-default pattern (only writes when `moduleTranslations[key] === undefined`). The default value is **language-aware**: `No <pluralLower> found.` for `en`, `No se encontraron <pluralLower>.` for `es`, with a fall-through (the English form) for any other langCode that gets added later.
- The plural lower form is derived from `this.moduleNames` by replacing `-` with space (same precedent as `singularLower` already in the helper for `<Singular>DetailsDescription`).
- No template changes — the work happens entirely inside the existing translation handler.
- No call-site changes — the existing `safeRun('generateFrontTranslations(en)', ...)` and `safeRun('generateFrontTranslations(es)', ...)` invocations from `front.handler.ts` already drive the helper for both languages on every module regen.

## Capabilities

### New Capabilities

_None._ All changes belong to the existing `frontend-module-generator` capability.

### Modified Capabilities

- `frontend-module-generator`: Adds a requirement for the empty-list translation key (`No<PluralPascal>Found`) seeded by the front-translation handler, with language-aware defaults for `en` and `es`.

## Impact

- **Modified file**: `src/generator/engine/code-writer/code-writer.ts` (only the `generateFrontTranslations` method body grows by ~6 lines).
- **No template changes.** No new files emitted.
- **Migration footprint** for `aurora-catalyst`: re-running front-module regen for the 5 missing IAM modules (`account`, `permission`, `role`, `tenant`, `user`) seeds the key in `frontend/public/i18n/iam/<en|es>.json`. The codegen is idempotent — existing keys are not overwritten, only `No<PluralPascal>Found` is added where missing.
- **No breaking change.** New default values can be edited freely post-emit (the codegen does not overwrite once the key exists).
- **Out of scope** (deferred):
  - Localizing other handler-emitted defaults (e.g. `<Singular>DetailsDescription` is currently English-only — that is a separate concern, not introduced by this change).
  - Adding a third or fourth language. The handler is written so the language dispatch is a small map; adding a new language is one entry, not a refactor.
  - Pluralization rules beyond simple "pluralLower" lookup (e.g., languages with grammatical gender or complex plurals — out of scope; English/Spanish do not need them here).
  - Test or assertion that every list-component template references `t('<bcKebab>.<modKebab>.No<PluralPascal>Found')` — already true today; no enforcement needed in this change.
