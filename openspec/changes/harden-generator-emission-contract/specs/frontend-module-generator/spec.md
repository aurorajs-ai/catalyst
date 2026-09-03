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

A relation column SHALL be emitted with `searchable` and `filterable` only when the target aggregate's `displayField` resolves to a text-shaped column (`varchar`, `text`, `char`, or a masked-on-read text clone). The search box always builds an `iLike` predicate and the generic column-filter UI defaults to `contains`, and Postgres has no `iLike` operator against a non-text column: issuing the paginate query the search box builds for `access-token.columns.ts`'s `refreshToken.id` column — `where: { refreshToken: { id: { iLike: '%a%' } } }` — raises `operator does not exist: uuid ~~* unknown` (Postgres `42883`) against the real database. That column's target `displayField` is a `uuid` because `mask-oauth-token-columns` moved `refresh-token`'s `front.displayField` off its now-masked `token`, which is the common way a relation ends up labelled by an `id`.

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
