## ADDED Requirements

### Requirement: Empty-list translation key seeded by `generateFrontTranslations`

The `generateFrontTranslations(properties, langCode)` helper SHALL seed a `No<PluralPascal>Found` key inside `frontend/public/i18n/<bcKebab>/<langCode>.json`'s module sub-object on every invocation, applying an idempotent default-only policy: write the key only when it is currently `undefined` in the existing JSON. Existing values (manually edited or previously seeded) are NOT overwritten.

The seeded default value is **language-aware**:

| `langCode` | Default value |
|---|---|
| `en` | `No <pluralLower> found.` |
| `es` | `No se encontraron <pluralLower>.` |
| Any other / fallback | `No <pluralLower> found.` (English form) |

`pluralLower` is derived from `this.moduleNames` (kebab-case plural form) by replacing `-` with space — same precedent as `singularLower` already used for `<Singular>DetailsDescription`.

`pluralPascal` is `toPascalCase(this.moduleNames)` — same precedent as `Title`.

The block is placed in the helper after the existing `<Singular>DetailsDescription` block and before the final `sortObjectByKeys` step. Insertion order is irrelevant to the on-disk file because the helper sorts the module sub-object alphabetically before writing.

#### Scenario: new module gains the key on first emission (English)

- **WHEN** the codegen runs `generateFrontTranslations(properties, 'en')` for module `iam/role` (with `moduleNames: 'roles'`) for the first time
- **THEN** `frontend/public/i18n/iam/en.json` contains `"role"` → `"NoRolesFound": "No roles found."`

#### Scenario: new module gains the key on first emission (Spanish)

- **WHEN** the codegen runs `generateFrontTranslations(properties, 'es')` for module `iam/role` (with `moduleNames: 'roles'`) for the first time
- **THEN** `frontend/public/i18n/iam/es.json` contains `"role"` → `"NoRolesFound": "No se encontraron roles."`

#### Scenario: kebab-case plural becomes space-separated in the message

- **WHEN** the codegen runs `generateFrontTranslations(properties, 'en')` for module `iam/bounded-context` (with `moduleNames: 'bounded-contexts'`)
- **THEN** the seeded value is `"No bounded contexts found."` (the dash in `bounded-contexts` is replaced with a space)
- **AND** the key is `"NoBoundedContextsFound"` (plural Pascal form, no dash)

#### Scenario: existing key is not overwritten

- **GIVEN** `frontend/public/i18n/iam/en.json` already contains `"role"` → `"NoRolesFound": "Custom message."`
- **WHEN** the codegen runs `generateFrontTranslations(properties, 'en')` for `iam/role`
- **THEN** the existing value `"Custom message."` is preserved verbatim
- **AND** no new write occurs for that key

#### Scenario: unknown langCode falls back to English form

- **WHEN** the codegen runs `generateFrontTranslations(properties, 'fr')` for module `iam/tag` (no `'fr'` entry in the language dispatch)
- **THEN** the seeded value is the English form `"No tags found."`
- **AND** no error is thrown — the helper completes normally

#### Scenario: regen of a module that already has other translations preserves them

- **GIVEN** `frontend/public/i18n/iam/en.json` already contains the `"tag"` sub-object with `Title`, `Tag`, `TagDetails`, `TagDetailsDescription`, `Name`, `RowId`, but NOT `NoTagsFound`
- **WHEN** the codegen runs `generateFrontTranslations(properties, 'en')` for `iam/tag`
- **THEN** the existing keys are unchanged
- **AND** the new key `NoTagsFound` is added with default `"No tags found."`
- **AND** the entire `"tag"` sub-object is sorted alphabetically by `sortObjectByKeys` after the merge
