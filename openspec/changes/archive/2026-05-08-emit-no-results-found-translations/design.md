## Context

`generateFrontTranslations(properties, langCode)` (in `src/generator/engine/code-writer/code-writer.ts`, lines 844-904) is the codegen seam that maintains `frontend/public/i18n/<bc>/<lang>.json` per module. It is invoked twice per module regen — once with `'en'`, once with `'es'`. The current logic is uniform across languages: every default value is the English form (e.g. `'Fill in the user information.'` is written into `iam/es.json` even on the Spanish call). The downstream pattern is "developer translates post-emit" — the codegen's job is to seed keys, not to provide native translations.

Two existing keys are already in `frontend/public/i18n/iam/<lang>.json`:

- `iam.tag.NoTagsFound` — "No tags found." / "No se encontraron tags." (origin unclear; likely committed before the helper existed)
- `iam.bounded-context.NoBoundedContextsFound` — "No bounded contexts found." / "No se encontraron bounded contexts." (manually patched on 2026-05-08 after the visible bug surfaced in production)

Five modules are missing the key today: `account`, `permission`, `role`, `tenant`, `user`. Their list-component templates correctly bind `[emptyMessage]="t('iam.<mod>.No<Plural>Found')"` (per the existing list-component template), but Transloco resolves the missing key to its raw text, so an empty list renders "iam.role.NoRolesFound" instead of a human message.

## Goals / Non-Goals

**Goals:**

- Every emitted module has its `No<PluralPascal>Found` translation key seeded in `iam/<en|es>.json` on first regen, with a usable default in both languages.
- The default is **language-aware** (English form for `en`, Spanish form for `es`) so the empty list reads naturally in production without post-emit translation work — even though the codegen does not enforce ongoing translation accuracy.
- The implementation is a minimal extension of the existing `generateFrontTranslations` helper — no new template, no new code-writer method, no new call sites.
- The solution is forward-compatible: adding a new language (e.g. `fr`) requires one entry in a single map.

**Non-Goals:**

- Localizing other handler-emitted defaults (`<Singular>DetailsDescription`, `<PropertyName>` placeholders, etc.). Those stay English-only because translating them piecemeal would create inconsistency; if Aurora later wants full per-language defaults, that is a broader change with its own design.
- Pluralization rules beyond simple lower-case substitution. English and Spanish both work with `pluralLower` (e.g., `'tags'`, `'roles'`); languages with grammatical gender or complex plural classes are out of scope.
- Detecting and back-filling the existing `NoTagsFound` and `NoBoundedContextsFound` entries. They already have hand-translated values; the idempotent default-only behaviour leaves them untouched.
- Validating that every list-component references the key. The convention is already established; enforcing it would require a template scan that this change does not introduce.

## Decisions

### Decision 1 — Language-aware default via small dispatch map

The helper currently does not branch on `langCode` for value content (only for the file path). The natural extension is a small dispatch:

```ts
const NO_RESULTS_FOUND_DEFAULTS: Record<string, (plural: string) => string> = {
  en: (plural) => `No ${plural} found.`,
  es: (plural) => `No se encontraron ${plural}.`,
};

const noResultsKey = `No${pluralPascal}Found`;
if (moduleTranslations[noResultsKey] === undefined) {
  const defaultFn =
    NO_RESULTS_FOUND_DEFAULTS[langCode] ?? NO_RESULTS_FOUND_DEFAULTS.en;
  moduleTranslations[noResultsKey] = defaultFn(pluralLower);
}
```

`pluralLower = this.moduleNames.replaceAll('-', ' ')` matches the existing `singularLower` pattern at line 888.

**Alternative considered:** keep English-only defaults for consistency with `<Singular>DetailsDescription`. Rejected — `<Singular>DetailsDescription` is shown inside the form/detail card where the developer is already in a "translate this stuff" mindset; an English string in Spanish for an empty-list message is more visible, more frequent, and surfaces in user-facing flows where a non-native string degrades trust.

**Alternative considered:** introduce a generic `localized-defaults.ts` helper file that handles per-language lookup for all keys. Rejected — premature; only one key needs localization right now. If/when a second key needs the same treatment, the dispatch map can be extracted with no behaviour change.

### Decision 2 — Place the new block after `<Singular>DetailsDescription`

The helper currently writes keys in this order: per-property names, `Title`, `<Singular>`, `<Singular>Details`, `<Singular>DetailsDescription`. The final result is sorted alphabetically by `sortObjectByKeys` (line 901-902), so insertion order in code is irrelevant to the on-disk file. Placing the new block at the end is clearer for future readers — the chain reads as a list of "list-page concerns" + "detail-page concerns" + "empty-state concern".

### Decision 3 — Idempotent default-only writes (matches existing precedent)

The existing helper checks `if (moduleTranslations[key] === undefined)` before every write. The new block does the same. Net effect:

- New module → key seeded with the language-aware default
- Existing module without the key → key seeded with the language-aware default
- Existing module with the key (manually edited or previously seeded) → unchanged

This means the migration step is just "regenerate every module", and the 2 modules that already have the key keep their hand-translated values verbatim.

### Decision 4 — Use `pluralLower` derived from `moduleNames`

`this.moduleNames` is the kebab-case plural form (e.g. `'bounded-contexts'`, `'tags'`, `'users'`). Replacing `'-'` with space gives `'bounded contexts'`, `'tags'`, `'users'` — suitable for both English and Spanish messages. The existing `singularLower` derivation at line 888 (`modKebab.replaceAll('-', ' ')`) is the precedent.

The English form `No bounded contexts found.` matches the existing hand-translated value for `bounded-context` exactly. The Spanish form `No se encontraron bounded contexts.` also matches the existing value. So our language-aware defaults align with the values already accepted in `iam/<lang>.json` for `bounded-context`.

For `tag`, the existing `iam/en.json` reads `"No tags found."` and `iam/es.json` reads `"No se encontraron tags."`. Both match our defaults exactly. So if we ever cleared and re-ran the codegen, the resulting JSON would be byte-identical to today's hand-translated state.

## Risks / Trade-offs

- **[Risk] Spanish "No se encontraron <plural>." may be grammatically awkward for some plural lower forms.** For example, `Permissions` plural is `permissions` → "No se encontraron permissions." (would prefer "No se encontraron permisos."). Mitigation: this is the same shape the developer already uses for the existing `bounded-context` and `tag` entries — accepted convention. The developer is free to manually edit the value post-seed; the codegen will not overwrite it.

- **[Risk] Future languages without a dispatch entry fall back to English silently.** No warning, no error. Mitigation: acceptable because (a) Aurora only supports `en` and `es` today, (b) adding a language is a deliberate developer action that includes adding the dispatch entry, (c) the fallback keeps the codegen total — no broken regen if a typo'd langCode slips through.

- **[Trade-off] Two languages hardcoded in the helper.** The list lives in the same file as the helper. Acceptable because it is currently scoped (1 key × 2 languages = 2 entries) and matches the project's preference for "one helper, one file" over preemptive abstraction. If/when a second key needs localization, refactor to a separate `localized-defaults.ts` module.

- **[Trade-off] Plural lower derivation is heuristic (kebab → space).** Works for English/Spanish; will not work for languages where the plural form differs morphologically from the kebab-case identifier (e.g., German "Aktivitäten" vs identifier "activities"). Out of scope; if needed later, the schema can carry an explicit `plurals: { en, es, de }` map.

## Migration Plan

1. Land the codegen change in a single commit on `aurora-catalyst-cli`.
2. In `aurora-catalyst`:
   - Run `aurora load front module -n iam/<each-of-five>` for `account`, `permission`, `role`, `tenant`, `user`. Each invocation re-runs `generateFrontTranslations(en)` and `generateFrontTranslations(es)`, seeding `No<Plural>Found` in `iam/en.json` and `iam/es.json`.
   - Verify the 5 entries appear in both JSON files with the correct default phrases.
   - Existing entries for `tag` and `bounded-context` remain unchanged (idempotent).
3. Visual check in the running frontend: load each of the 5 modules and confirm the empty-state message is the human phrase, not the raw translation key.
4. Rollback: revert the codegen commit; the JSON entries persist (no auto-cleanup), but they are harmless — the templates still consume the key, so the empty state still renders correctly.
