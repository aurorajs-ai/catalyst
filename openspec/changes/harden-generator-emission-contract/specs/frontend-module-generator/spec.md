## ADDED Requirements

### Requirement: A template partial never emits a character that terminates the literal it renders into

No emission template or partial SHALL output a character sequence that terminates the host literal its output lands inside — in particular, a partial rendered into an Angular component's `template: \`…\`` SHALL NOT emit a bare backtick, a `${` interpolation opener, or an unescaped backslash, in generated code OR in a comment. `boolean-field.eta` currently emits an HTML comment containing two literal backticks; the first one closes the component's template literal, so the emitted `*-form.component.ts` is a `SyntaxError` and generation aborts with exit 1 mid-run, leaving everything queued after the crash point silently un-regenerated. Measured on 2026-09-02: `catalyst generate front module --force` failed for both `o-auth/access-token` and `o-auth/refresh-token`, each of which declares a `boolean` property, and their form components had to be written by hand.

The pin for this requirement SHALL assert that the emitted file PARSES, not that it lacks a specific character — an assertion on the backtick alone would pass a template that emits `${` instead, and the failure class is the terminated host literal, not one punctuation mark. The convention SHALL also be recorded in the `eta-templating` skill beside its existing rule for quotes inside `//` comments in Eta JS blocks: that rule governs the template's own source, this one governs what the template outputs into a host literal, and a reader who learns only one will write the other bug.

#### Scenario: A module with a boolean property emits a parsing form component

- **GIVEN** an aggregate declaring a `boolean` property
- **WHEN** the frontend module codegen runs
- **THEN** generation completes with exit code 0
- **AND** the emitted `*-form.component.ts` parses as valid TypeScript

#### Scenario: A module without a boolean property is unaffected

- **GIVEN** an aggregate declaring no `boolean` property
- **WHEN** the frontend module codegen runs
- **THEN** the emitted `*-form.component.ts` parses as valid TypeScript

#### Scenario: The whole queued emission completes

- **GIVEN** an aggregate declaring a `boolean` property
- **WHEN** the frontend module codegen runs
- **THEN** every file the run was going to emit after the form component is emitted

### Requirement: A relation column over a non-text target is emitted neither searchable nor filterable

A relation column SHALL be emitted with `searchable` and `filterable` only when the target aggregate's `displayField` resolves to a text-shaped column — `varchar`, `text`, `char`, `enum` (the Drizzle mapping emits a Postgres `varchar` for it, so `iLike` works exactly as on any other varchar), or a masked-on-read text clone (`secret`, `password`). The search box always builds an `iLike` predicate and the generic column-filter UI defaults to `contains`, and Postgres has no `iLike` operator against a non-text column: issuing the paginate query the search box builds for `access-token.columns.ts`'s `refreshToken.id` column — `where: { refreshToken: { id: { iLike: '%a%' } } }` — raises `operator does not exist: uuid ~~* unknown` (Postgres `42883`) against the real database. That column's target `displayField` is a `uuid` because `mask-oauth-token-columns` moved `refresh-token`'s `front.displayField` off its now-masked `token`, which is the common way a relation ends up labelled by an `id`.

The three relation branches — FK owner, HasOne navigation, and many-to-many — emit both flags unconditionally today and SHALL all apply the same rule. Nothing else about the column changes: it SHALL still be emitted, labelled, `exportable`, and `sortable` wherever it is today. The target's declared type is already resolved per relation by the template's display-field lookup, so no new schema vocabulary is required and `aurora-2.0.json` is untouched. The embedded-i18n branch is out of scope: its search column is a derived text column by construction.

#### Scenario: A relation labelled by a uuid drops both flags

- **GIVEN** an aggregate with a relation whose target `displayField` resolves to a `uuid` column
- **WHEN** the frontend module codegen runs
- **THEN** that relation's column in `<module>.columns.ts` declares neither `searchable` nor `filterable`
- **AND** it is still emitted, still labelled, and still `exportable`

#### Scenario: A relation labelled by a varchar keeps both flags

- **GIVEN** an aggregate with a relation whose target `displayField` resolves to a `varchar` column
- **WHEN** the frontend module codegen runs
- **THEN** that relation's column declares `searchable: true` and `filterable: true`

#### Scenario: The rule applies to every relation branch

- **GIVEN** an aggregate declaring a many-to-one, a HasOne and a many-to-many relation, each labelled by a non-text column
- **WHEN** the frontend module codegen runs
- **THEN** none of the three emitted columns declares `searchable` or `filterable`

## MODIFIED Requirements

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

The block is placed in the helper after the existing `<Singular>DetailsDescription` block. The helper SHALL NOT re-sort the module sub-object: keys are mutated in place, add-if-missing, so the existing order is preserved and a genuinely new key is appended at the end — exactly where a hand edit would put it. The previous `sortObjectByKeys` step is REMOVED: a file whose keys were not already alphabetical (the common case — keys are appended as modules are added, not maintained sorted by hand) differed from disk on EVERY run even when the module's own key was already present, logging a spurious mutation forever and destroying the signal the patch counter exists to give.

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
- **AND** the existing key ORDER is preserved — the sub-object is not re-sorted, and `NoTagsFound` lands at the end

#### Scenario: a second run over an unsorted file writes nothing

- **GIVEN** `frontend/public/i18n/iam/en.json` whose keys are NOT in alphabetical order and already contains every key this module seeds
- **WHEN** the codegen runs `generateFrontTranslations(properties, 'en')` for that module
- **THEN** the file is left byte-identical
- **AND** no in-place mutation is logged or counted for it
