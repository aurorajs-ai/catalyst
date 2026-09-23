---
name: catalyst-langs
description: >
  Teaches the complete language mechanism of Aurora Catalyst: the single-source-of-truth port
  `CoreGetLangsService`/`CoreGetFallbackLangService`, its two swappable adapters (JSON in `@aurora`,
  table `CommonLang` in `@app/common`), the `@config/lang/lang.providers.ts` composition point that
  wires them, the panel-vs-data split governed by `environment.lang` (`base`/`fallback`/`langs`),
  `LangService.panel` as the single intersection point, and the two data-i18n strategies (embedded
  jsonb vs companion table). Trigger: idiomas, lang, i18n de datos, traducciones, CommonLang,
  environment.lang, coreGetLangs, adaptador de idiomas, selector de idioma, switcher, langProviderBindings,
  translatedLocales, labelI18n, `isActive` de un idioma, añadir un idioma nuevo, cambiar el idioma
  principal del panel — EVEN IF the user only says "el switcher no muestra tal idioma" or "cómo
  añado alemán". Also fires when touching `backend/src/@config/lang/`, `backend/src/@aurora/modules/lang/`,
  `backend/src/@app/common/lang/`, `frontend/src/@aurora/modules/lang/`,
  `frontend/src/environments/environment.type.ts`, or `frontend/src/app/transloco-lang.factory.ts`.
  Does NOT cover generic Transloco wiring (scopes, lazy loading, wrapper-vs-leaf translation) — see
  `transloco-i18n` for that; does NOT cover the CLI codegen for `<campo>_i18n` columns itself (only
  the convention it must follow) — that lives in the CLI (`packages/cli/`), a separate mode
  boundary (see the Solution-mode rule in the root `CLAUDE.md`), not a separate repo.
license: MIT
metadata:
  author: aurora
  version: '1.0'
  auto_invoke: >
    Reading or editing anything under the lang mechanism (composition point, adapters, LangService,
    environment.lang, Transloco config derived from it); deciding where a new language's metadata or
    activation belongs; reasoning about `isActive` vs `environment.lang.langs`; designing a new
    i18n-of-data aggregate (embedded vs table strategy).
  triggers:
    - idiomas
    - i18n de datos
    - traducciones
    - CommonLang
    - environment.lang
    - coreGetLangs
    - adaptador de idiomas
    - selector de idioma
    - switcher
    - langProviderBindings
    - translatedLocales
    - labelI18n
    - añadir idioma
    - alemán
---

## The model in one sentence

`coreGetLangs` (a GraphQL query backed by the abstract port `CoreGetLangsService`) is the ONLY
runtime source of truth for the language catalog; everything else — the frontend panel, data
translations — either **activates** a subset of it (`environment.lang`) or **describes** it
(catalog metadata). Never introduce a second catalog.

## 1. Port + two adapters + composition point (backend)

`CoreGetLangsService` / `CoreGetFallbackLangService` are abstract classes (DI tokens) from
`@aurorajs.dev/core-back` — framework, not this repo. Two concrete adapters implement them:

| Adapter | Lives in | Backs data with |
| --- | --- | --- |
| `CoreGetLangsFromJsonService` / `CoreGetFallbackLangFromJsonService` | `backend/src/@aurora/modules/lang/` | hardcoded array `coreLangs` in `core-langs.ts` |
| `CommonGetLangsFromTableService` / `CommonGetFallbackLangFromTableService` | `backend/src/@app/common/lang/infrastructure/` | Drizzle-backed `CommonLang` table (generated BC `common`) |

Both adapters serve the **exact same shape** (`CoreLang[]`: `id`, `name`, `iso6392`, `iso6393`,
`ietf`, `customCode`, `dir`, `sort`, `isActive`) and cache under the **same key** (`common/langs`
via `CACHE_MANAGER`) — a consumer of `coreGetLangs` cannot tell which adapter answered.

**The swap is one file, edited explicitly** — `backend/src/@config/lang/lang.providers.ts`
(`langProviderBindings: Provider[]`). `SharedModule` only spreads that array; it holds NO
`useClass` for either token. This is the same composition-point pattern as
`@config/storage-account/storage-account.providers.ts` — read
`backend/.claude/skills/catalyst-provider-composition/SKILL.md` for the full doctrine (why not an
env var, why `@config` and not `@bridges`, the barrel-isolation invariant). Key points specific to
lang:

- **No env var, no ternary, no dynamic import.** Provider choice is a project decision made in code
  and reviewed in a diff — flipping it is a PR, not a runtime flag.
- **Default for new projects**: JSON adapter (no BC common required). **This repo dogfoods the
  table adapter** once the swap task lands (`openspec/changes/centralize-langs/tasks.md` group 4) —
  check the CURRENT content of `lang.providers.ts` before assuming which one is wired; do not infer
  it from this skill.
- **Table-empty guard**: `CommonGetLangsFromTableService` throws an explicit, actionable error
  ("run the common bounded context seed") if `common_lang` is empty — no silent fallback to JSON,
  which would mask a broken seed.
- **Barrel-cycle gotcha**: if importing `lang.providers.ts` closes a cycle with `SharedModule`
  (`@aurora` barrel), import DEEP to the leaf file (e.g. `@aurora/modules/lang/core-langs`), not the
  barrel — this is the same metatype-crash gotcha already documented in `@config` for other BCs.
- Real file to read first: `backend/src/@config/lang/lang.providers.ts` — its header comment IS the
  swap recipe.

## 2. Seed preserves UUIDs — never regenerate them

`backend/src/@app/common/shared/services/common-lang.seeder.ts` inserts the 5 languages from
`coreLangs` into `CommonLang` with their **exact ids** (`94c893c1-...` for `de`, etc.). This is not
cosmetic: `IamUser.langId` already references these UUIDs in production **without a physical FK**
(app-level reference, not `.references()`). Changing a seeded id silently orphans every user who
had that language selected.

- Idempotent via **find-then-create** per row (not a DB `upsert`) — `lang.aurora.yaml` excludes the
  `upsert` operation, so `CommonLangSeeder` calls `findLangByIdHandler` first and only creates on
  `NotFoundException`. An existing row is NEVER touched or re-created on subsequent boots.
- `core-langs.ts` is NOT deleted once the table exists — it stays as the JSON adapter's data AND as
  the seed's canonical source (`CommonLangSeeder` imports `coreLangs` directly).
- If you add a 6th language to the catalog, add it to `coreLangs` (backend) — the seeder picks it
  up automatically. Give it a real UUID (don't leave it to a generator) since it may end up
  referenced the same way.

## 3. Panel vs data — the split that avoids introducing a 5th catalog

**Principle: "environment ACTIVATES, catalog DESCRIBES."** `environment.lang` (frontend, build-time)
decides WHICH languages the installation serves and in WHAT order; the catalog (backend, runtime)
only supplies metadata (name, flag/`image`, UUID) for languages the environment already picked.

`frontend/src/environments/environment.type.ts` documents three fields on `Environment['lang']`:

| Field | Governs | Read by |
| --- | --- | --- |
| `langs: string[]` | Universe of languages this installation serves (switcher + data-translation flags). Order in the array IS the panel order. Each entry MUST have a matching `public/i18n/<iso6392>.json`. | `LangService.panel`, Transloco `availableLangs`, D7 UX contract (per-language translation column) |
| `fallback: string` | Frontend default: Transloco `defaultLang`, missing-key fallback, pre-auth contexts (login). | `transloco-lang.factory.ts` → `defaultLang`/`fallbackLang` |
| `base: string` | Principal DATA language — the always-editable, non-deletable translation of an i18n-of-data record. Does NOT intervene in the panel. | Future data-i18n UI (D7); NEVER read by Transloco config |

`fallback` and `base` usually coincide but are distinct concepts — don't collapse them even when
their values match in every current environment file.

**`LangService.panel`** (`frontend/src/@aurora/modules/lang/lang.service.ts`) is the ONE place that
resolves `environment.lang.langs` against the catalog:

```ts
readonly panel = computed<CoreLang[]>(() => {
  const catalog = this._langs();
  return environment.lang.langs
    .map((iso6392) => catalog.find((lang) => lang.iso6392 === iso6392))
    .filter((lang): lang is CoreLang => lang !== undefined);
});
```

Rules encoded here — do not reimplement them in a consumer:

- Match is by `iso6392`, no gate on the catalog's `isActive` (a catalog entry marked `isActive:
  false` still shows up in the panel if `environment.lang.langs` lists it — the environment is the
  activation authority for the panel, not the catalog flag).
- **Order = position in the `langs` array**, NOT the catalog's `sort` field. Reordering the panel is
  an environment-file edit, never a database write.
- A language in `langs` with no matching catalog `iso6392` is silently omitted (no metadata to
  render it with) — this is intentional, not a bug to "fix" by adding a fallback label.
- Both the toolbar switcher (`site-header.ts`) and the Account form language selector
  (`account.resolvers.ts`) consume `panel` — never `LangService.active` (which is the OLD
  `isActive`-filtered list, now unused by these two consumers after this mechanism landed; see
  `LangService.active` JSDoc before reusing it).

`buildTranslocoLangConfig` (`frontend/src/app/transloco-lang.factory.ts`) is the pure function
`app.config.ts` calls to derive Transloco's `defaultLang`/`fallbackLang`/`availableLangs` from
`environment.lang` — no hardcoded `'es'` anywhere in `app.config.ts`.

### `isActive` — what it still means

With panel and data-translation management both governed by `environment.lang`, `isActive` on the
catalog is left with exactly one live consumer: **server-side validation of data locales**
(`CoreI18nEmbeddedService.assertActiveLocales` from `@aurorajs.dev/core-back` — rejects an i18n map
whose keys aren't active system languages; it reads the catalog through the same
`CoreGetLangsService` port). The
backend cannot read `environment.lang.langs` (it's a frontend build artifact), so this validation
still gates on the catalog flag. Its long-term role is an OPEN QUESTION
(`openspec/changes/centralize-langs/design.md`, "Open Questions" — candidates: enforce
`environment.lang.langs ⊆ active catalog` by convention, change the validation source, or retire the
flag). Don't "fix" a perceived inconsistency between `isActive` and `environment.lang.langs` without
reading that open question first — it's a known, deliberately unresolved gap, not an oversight.

## 4. Data-i18n strategies (high-level — codegen itself lives in the CLI, `packages/cli/`)

A YAML aggregate declares which business fields are translatable; the strategy is a choice at
aggregate level (not per-field):

| Strategy | Shape | When |
| --- | --- | --- |
| `embedded` (default) | jsonb map on the SAME row: `<field>_i18n` (locale → value) + `<field>_i18n_search_text` (concatenated plain text for `iLike` search across all locales) | Small aggregates, few translatable fields, no need to query/join per-locale rows |
| `table` | companion table `<aggregate>_i18n` (own `id`, `rowId`, FK to parent, `langId`, unique compound key, timestamps) | Larger aggregates, per-locale row lifecycle, `country` is the pilot |

**A `table`-i18n field also translates through a relation, when the client requests it.** For every
cardinality-one relation (many-to-one, or one-to-one with an owned FK column) whose TARGET is
`table`-i18n, the generated `find`/`find-by-id`/`get`/`paginate` read handlers add the target's
language-filtered companion load — but ONLY when the client's `query`/`constraint` already requests
that relation (`CoreAddI18nConstraintService.add(constraint, '<relation>.<companionLabel>',
contentLanguage)`, a dotted relation path). The matching service flattens the companion row onto
the related sub-record before `@Format` runs, so the target's own field-schema (masking included)
still applies. An inverse one-to-one (HasOne, no owned FK column) into a `table`-i18n target is NOT
covered — it has no physical column on this side to key the load from, so its list column keeps
ordinary sortable/searchable/filterable behaviour, same as any plain text relation column.

**A `table`-i18n field is searchable and sortable in the request language, on the aggregate's own
list and through a cardinality-one relation into it.** The client keeps using the name it reads
after the flatten — `name` on the aggregate's own list, `country.name` through a relation — it
never learns the companion table exists. `CoreAddI18nConstraintService.rewriteI18nFieldReferences`
(the companion operation to `add()`; same file) rewrites that reference into the companion
(`countryI18n.name` / `country.countryI18n.name`) in the SAME request language `add()` resolves,
before the statement reaches `DrizzleCriteria`. It runs on both `where` (own list and any relation
prefix, walking nested `and`/`or`/`not`) and top-level `order` (see the query DSL skill's "order —
dot-path rules" for the scoped to-many shape this produces, and the backend field-schema skill's
"Scoped to-many order" for the correlated-subquery execution path). The generated `find`/`get`/
`paginate` read handlers emit one call per case: the aggregate's own companion, and one per
covered relation into a `table`-i18n target.

Two failure modes are loud by design, not accidents to work around:

- **`Content-Language: *` cannot sort** by a `table`-i18n field. Search still matches any
  translation (no `langId` added), but a sort has no single displayed value to order by, so
  `CoreAddI18nConstraintService.rewriteI18nFieldReferences` rejects it with an error naming the
  field the client sent. No frontend list sends `*`.
- **Sorting through a relation needs the relation requested.** Search resolves its own language
  and works with or without `relations.<rel>`. Sort reuses the SAME relation node `add()` writes
  when the relation IS requested — without it, there is no scoped node to sort by, and
  `rewriteI18nFieldReferences` rejects the sort naming the field the client sent. The generated
  list columns always derive `relations` from the same column definitions that make the column
  sortable, so this case does not happen from the admin panel.

Because of this, the frontend list column over a `table`-i18n relation's display field is emitted
exactly like any other text relation column — `sortable`, `searchable`, `filterable`, no
display-only special case — since the value is reachable through the rewrite even though it has no
column of its own on the target's table.

**Caveat: `isNull` on a translated field matches a translation row whose value is null, not "no
translation in this language".** The flatten shows `null` for both cases, but `where: { name: {
isNull: true } }` rewrites to `countryI18n: { name: { isNull: true }, langId: { eq } } }`, which is
an EXISTS over rows that HAVE a translation row with a null value — a country with no `en`
translation row at all does not match. Accepted: no frontend builder emits `isNull` for a search or
filter box, only `iLike`.

Naming for `embedded` is generator-controlled, never a mechanical `snakeCase()` of the field name —
a lodash-style transform produces the bug `label_i_18_n` instead of `label_i18n`. This is a NAMING
CONTRACT, not an implementation detail to improvise: if you hand-write an embedded i18n field
outside CLI codegen, match this naming exactly.

`translatedLocales` (embedded) is the UNION of locales present in ANY translatable field of the row
— cheap, monotonic, answers "does this row have any translated content" (completeness per-field is
answered by that field's own `_search_text`, not by `translatedLocales`).

The four operations any embedded-strategy aggregate needs — `assertActiveLocales`,
`computeTranslatedLocales`, `computeSearchText`, `resolveLabel` — live in the framework service
`CoreI18nEmbeddedService` (`@aurorajs.dev/core-back`), which the generated create/update handlers
inject. There is no hand-written per-aggregate equivalent any more: the reference implementation this
section used to point at (`ToolsCustomFieldI18nService`) was retired once
`tools/custom-field-option`, its last consumer, converged to the framework service
(`align-custom-field-option-i18n`). Do NOT hand-roll a per-aggregate i18n service — declare
`isI18n` in the YAML and let the codegen wire the framework one.

**This mode boundary does NOT implement the codegen for either strategy** — that's the CLI's
(`packages/cli/`) job, briefed at `openspec/changes/centralize-langs/briefings/aurora-catalyst-cli.md`
(check whether that briefing exists yet; as of this change it may still be pending — `design.md`
D5/D6 is the authoritative source meanwhile). Do not propose adding CLI-codegen logic outside
`packages/cli/` — this is a Solution-vs-Framework mode boundary now (see root `CLAUDE.md`), not a
cross-repo one.

**UX contract for translation management** (D7 of `design.md`, implementation gated to the CLI):
listings of i18n-of-data modules get a "Translations" column with a per-language dropdown driven by
`environment.lang.langs` (not the catalog's active set), Edit/New per language, a highlighted icon
when a translation is missing, locked non-translatable fields when editing a non-base translation,
and application-level cascade delete (no DB constraint) of companion rows. Read `design.md` D7
before building or reviewing any translation-management UI — do not improvise the interaction
pattern.

## 5. Common mistakes to catch in review

1. **Reimplementing the panel intersection** in a component instead of consuming
   `LangService.panel`. There is exactly one place this logic belongs.
2. **Reading `LangService.active` for the switcher/selector.** That's the pre-`environment.lang`
   `isActive`-filtered list; both current panel consumers were migrated off it.
3. **Adding a language to `environment.lang.langs` without its `public/i18n/<iso6392>.json`.** The
   panel resolution doesn't catch this — it's a build-time developer responsibility, documented in
   `docs/langs/README.md`.
4. **Gating the panel on `isActive`.** The environment activates for the panel; `isActive` is a
   data-locale-validation concern only.
5. **Regenerating or reassigning a `CommonLang` seeded UUID.** Breaks `IamUser.langId` silently
   (no FK to fail loudly).
6. **Switching adapters via env var or ternary** in `lang.providers.ts`. That reopens a decided
   trade-off — see `catalyst-provider-composition`.
7. **Hand-rolling `<field>_i18n` column naming** with a generic camelCase/snakeCase utility — use
   the exact `<field>_i18n` / `<field>_i18n_search_text` convention (D5).

## Resources

- `openspec/changes/centralize-langs/design.md` — full design record (D1–D8), read for the "why"
  behind every decision above.
- `openspec/changes/centralize-langs/specs/lang-provider-selection/spec.md` and
  `specs/panel-lang-configuration/spec.md` — normative scenarios (Given/When/Then) for the
  composition point and the panel.
- `docs/langs/README.md` — human-facing developer guide to this same mechanism (how to add a
  language, how to swap adapters, day-to-day operations).
- `backend/.claude/skills/catalyst-provider-composition/SKILL.md` — the general composition-point
  pattern this mechanism instantiates.
- `frontend/.claude/skills/transloco-i18n/SKILL.md` — generic Transloco conventions (scopes, lazy
  loading) not specific to the lang catalog.
