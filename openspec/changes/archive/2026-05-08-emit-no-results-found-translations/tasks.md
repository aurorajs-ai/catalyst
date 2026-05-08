## 1. Code-writer helper update — `generateFrontTranslations`

- [x] 1.1 Open `src/generator/engine/code-writer/code-writer.ts` and locate the `generateFrontTranslations` method (around line 844).
- [x] 1.2 Add a module-level constant just outside the class (alongside `sortObjectByKeys`): `NO_RESULTS_FOUND_DEFAULTS: Record<string, (plural: string) => string>` mapping `'en'` to ``(p) => `No ${p} found.`(`` and `'es'` to ``(p) => `No se encontraron ${p}.``.
- [x] 1.3 Inside the method, after the existing `<Singular>DetailsDescription` block (around line 899) and before `translationObject[modKebab] = sortObjectByKeys(...)`, add:
  - Compute `pluralLower = this.moduleNames.replaceAll('-', ' ')` (mirrors the `singularLower` derivation already in this method).
  - Compute `noResultsKey = \`No${pluralPascal}Found\`` (reuse the existing `pluralPascal` already in scope).
  - Resolve the default function: `const defaultFn = NO_RESULTS_FOUND_DEFAULTS[langCode] ?? NO_RESULTS_FOUND_DEFAULTS.en;`
  - Idempotent write: `if (moduleTranslations[noResultsKey] === undefined) { moduleTranslations[noResultsKey] = defaultFn(pluralLower); }`
- [x] 1.4 Verify the rest of the method is unchanged — no reordering of existing blocks, no shape change to the method signature, no new dependencies imported.

## 2. Tests

- [x] 2.1 Add a unit-style test for `generateFrontTranslations` under `test/generator/engine/code-writer/code-writer-translations.test.ts` (mirror the sandbox pattern used by `code-writer-icons.test.ts`). Cases: new module → key seeded with English default; new module → key seeded with Spanish default; existing key not overwritten; kebab-case `moduleNames` → space-separated in message; unknown langCode → English fallback.
- [x] 2.2 Confirm the test sandbox writes to `<srcDir>/../i18n/<bc>/<lang>.json` (matching the `DASHBOARD_TRANSLATIONS` constant). Pre-seed the file with an existing module sub-object to exercise the idempotent path.

## 3. Documentation

- [x] 3.1 Update `CLAUDE.md` under "Frontend module emission matrix" or alongside the existing "Sidebar icon registration" subsection: document that `No<PluralPascal>Found` is now seeded automatically by the front-translation handler with language-aware defaults for `en` and `es`, and that the value is idempotent (no overwrite on regen).

## 4. Migration in aurora-catalyst (consumer)

- [x] 4.1 Run `aurora load front module -n iam/<mod>` (via `dev.js + ts-node` from this CLI) for each of the 5 missing modules: `account`, `permission`, `role`, `tenant`, `user`. Each invocation re-runs `generateFrontTranslations(en)` and `generateFrontTranslations(es)` and seeds the missing key.
- [x] 4.2 Inspect `frontend/public/i18n/iam/en.json` and `iam/es.json`: confirm each of the 5 modules now has a `No<PluralPascal>Found` entry; confirm `tag` (`NoTagsFound`) and `bounded-context` (`NoBoundedContextsFound`) entries are unchanged (idempotent).
- [ ] 4.3 Visual smoke-test in the running frontend: filter each of the 5 list views to zero results and confirm the empty-state message is the human phrase (e.g. "No roles found." in EN, "No se encontraron roles." in ES) rather than the raw `iam.role.NoRolesFound` translation key.
