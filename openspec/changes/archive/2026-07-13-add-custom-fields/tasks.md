<!--
TDD IS ACTIVE for this change (Complex tier, Framework mode, hand-written code).
Follow superpowers:test-driven-development (red → green → refactor): write the
FAILING test first, see it fail, THEN the implementation. EXEMPT from this rule:
tasks that only touch `aurora-catalyst-cli`-generated output in the consumer repo
(they carry no `[TEST]`/`[IMPL]` split) — that code is tested at the `.eta`
TEMPLATE level in Group 1 (Framework mode), never re-tested on the regenerable
artifact per HR-CODEGEN-001 / the project's CLI-scaffold-vs-codegen convention.

Test runners (scope each run to the touched file/module — never the whole suite):
  - Generator (`aurora-catalyst-cli` repo): pnpm --filter @aurorajs.dev/catalyst-cli test -- <template test file>
  - Backend  (`aurora-catalyst` repo):       pnpm --filter aurora-back test -- <file under test>
  - Frontend (`aurora-catalyst` repo):       pnpm --filter aurora-front test -- <file under test>

Gates (fresh context, before commit/PR, mandated by proposal.md Impact + design.md D5):
  - /security-review — REQUIRED before Group 9 (final review). Surface: new global
    permission `customField.manage`, IAM wiring, permission inheritance in
    read/write of values and in search/filter fusion, cross-BC bridge resolution.
  - judgment-day — REQUIRED (Complex tier, dual blind review) after the security
    review, before /opsx:archive.
  - /business-rules:promote — REQUIRED after /opsx:archive, to crystallize
    BR-TOOLS-CUSTOM-FIELD-001/002/003 from the candidates declared in proposal.md.
-->

## 1. Generator (`aurora-catalyst-cli`) — `hasCustomFields` flag + emission (Framework mode, template-level TDD)

Repo: `/Users/carlos/Projects/aurora/aurora-catalyst-cli`. Resolves design.md D2. Templates are tested
as golden/snapshot fixtures — never on the emitted artifact in the consumer repo (design.md D5).

- [x] 1.1 [TEST] Add a fixture aggregate with `hasCustomFields: true` and write a FAILING golden-snapshot test asserting the generator emits a dedicated `<bc>-drizzle-<module>-custom-field-value.schema.ts` sibling file (id/rowId/`<module>Id` hard FK/`definitionId` uuid soft ref with NO `.references()`/typed value columns `value_text`/`value_number`/`value_date`/`value_boolean`/`value_option_id`/`value_option_ids uuid[]`/timestamps/**UNIQUE(`<module>Id`,`definitionId`)** enforcing one value row per (parent,definition)/indexes on `<module>Id`, `definitionId`, and option columns). See it fail.
- [x] 1.2 [IMPL] Add `hasCustomFields?: boolean` to the aggregate schema type (mirrors `hasOAuth`/`hasTenant`/`hasAuditing`, top-level, NOT under `front.*`) and implement the `.eta` partial gated on `it.schema.hasCustomFields`, sibling to the parent module's Drizzle schema template. Green.
- [x] 1.3 [TEST] Extend the golden test (red): the `customFieldValues` one-to-many Drizzle relation (+ inverse on the value table) and the per-BC relation whitelist entry are emitted so the DSL default-deny validator accepts `where: { customFieldValues: { ... } }`.
- [x] 1.4 [IMPL] Emit the relation + whitelist entries in the relevant `.eta` templates. Green.
- [x] 1.5 [TEST] Extend the golden test (red): the GraphQL `customFieldValues` field + resolver stub + the FieldSchema `relation` entry (so `@Format`/`@ApplySchema` recurse into it) are emitted for the opted-in module.
- [x] 1.6 [IMPL] Emit the GraphQL field, resolver, and FieldSchema relation entry. Green.
- [x] 1.7 [TEST] Add a non-breaking regression fixture (flag absent and flag explicitly `false`) asserting the emitted output is byte-identical to the pre-change baseline for that aggregate (locks the "no flag → no change" contract from the spec).
- [x] 1.8 Refactor pass over the new `.eta` partials and golden tests (naming, dedupe with the parent schema template) with the full golden suite green throughout.
- [x] 1.9 Bump `@aurorajs.dev/catalyst-cli`'s version and changelog per the CLI repo's own release convention — this is the prerequisite the consumer repo (Group 5) depends on to opt in.
- [x] 1.10 [SDL GAP] Emit the GraphQL SDL for hasCustomFields (customFieldValues field + value type on the parent .graphql, and the get/submit op signatures) so the emitted resolver classes compile and regen is idempotent; update the Group 1 golden test to assert SDL emission. Unblocks frontend 6.11.

## 2. BC `tools` — custom-field metadata aggregates (schema-first generation)

Resolves the `custom-fields` capability (spec `custom-fields/spec.md`). No hand-written logic yet —
schema authoring + CLI generation, per HR-MODES-001 Framework mode.

- [x] 2.1 Author `blueprint/tools/custom-field-group.aurora.yaml`, `custom-field-definition.aurora.yaml`, `custom-field-option.aurora.yaml`, and the M2M `custom-field-group-entity.aurora.yaml`, per `catalyst-schema` conventions: `key`/`code` (immutable machine identifier), `label_i18n` (jsonb map), `search_text` (plain text, no `_i18n` suffix), `translated_locales` (array), `type` enum (`text`/`number`/`date`/`boolean`/`select`/`multiselect`) + `scale`/`required`/`searchable`/`filterable` on the definition, `groupId` required FK on the definition, `definitionId` FK on the option.
- [x] 2.2 `catalyst generate back module --name=tools/<module>` for all four aggregates and `catalyst generate front module --name=tools/<module>` for the "Custom fields" admin subsection; reconcile any `.origin` files produced.
- [x] 2.3 On the four aggregates' controllers/resolvers, replace ONLY the **write** operations' `@Auth('tools.<module>.<op>')` (create/update/delete/reorder) with the single global `@Auth('customField.manage')`. **Leave `get`/`paginate` (reads) on a standard authenticated guard WITHOUT `customField.manage`** so non-admin consumers can read definitions to render their own forms/columns (spec `custom-fields`: "La LECTURA de definiciones/grupos/opciones no requiere `customField.manage`"). Deliberate deviation from the default per-operation convention; editable generated file, HR-CODEGEN-001 COMPLY — mark with the "manually maintained, re-apply after regen" comment. Register `customField.manage` in `tools.seed.ts`'s permission catalog (role assignment stays the manual IAM-panel flow).
- [x] 2.4 (non-TDD — generated validation, verify only) Confirm the generated FieldSchema validation already rejects: creating a definition without `groupId` (required FK) and creating a definition with a `type` outside the supported enum, per the two spec scenarios. No hand-written code expected here.

## 3. BC `tools` — hand-written domain rules on top of the generated scaffolding (TDD)

Resolves BR-TOOLS-CUSTOM-FIELD-001 (key immutability) and the i18n-of-data convention (design D3).

- [x] 3.1 [TEST] Write a FAILING handler spec: updating a `custom_field_group`/`definition`/`option` with a new `key`/`code` value is rejected (key stays immutable after creation); updating only `label_i18n` succeeds and leaves `key` untouched.
- [x] 3.2 [IMPL] Strip/reject `key`/`code` from the update payload in `ToolsUpdateCustomFieldGroupHandler`/`...DefinitionHandler`/`...OptionHandler`. Green.
- [x] 3.3 [TEST] Write a FAILING spec: creating/updating a group/definition/option with a `label_i18n` locale key NOT in the active lang list is rejected; `translated_locales` is computed and persisted as the set of locales actually present in `label_i18n`.
- [x] 3.4 [IMPL] Inject `CoreGetLangsService` (`backend/src/@aurora/modules/lang/`, framework abstraction — inject directly, the cross-BC port pattern does NOT apply here per design D3) into the create/update handlers of group/definition/option; validate `label_i18n` keys against `coreLangs` active locales; compute + persist `translated_locales`. Green.
- [x] 3.5 [TEST] Write a FAILING spec: creating/updating a `custom_field_option` recomputes `search_text` by concatenating the plain text of every locale present in `label_i18n`.
- [x] 3.6 [IMPL] Compute `search_text` in `ToolsCreateCustomFieldOptionHandler`/`ToolsUpdateCustomFieldOptionHandler`. Green.
- [x] 3.7 [TEST] Write a FAILING spec: reading a `label` in a locale absent from `translated_locales` falls back to an available locale instead of returning an empty string.
- [x] 3.8 [IMPL] Implement the fallback resolution (read-path service/resolver). Green.
- [x] 3.9 [TEST] Write a FAILING e2e spec (REST + GraphQL, per `catalyst-backend-testing`'s `dPermissions.all` seed pattern): an account without `customField.manage` is rejected creating/editing/deleting any of the four resources; an account with it succeeds; AND an authenticated account WITHOUT `customField.manage` CAN `get`/`paginate` (read) definitions/groups/options — reads are not gated by manage (F2).
- [x] 3.10 [IMPL] Fix the `@Auth` wiring from task 2.3 if the e2e spec surfaces a gap. Green.

## 4. Cross-BC read port — `ICustomFieldDefinitionReader` (zero-leak, resolves design.md D1)

- [x] 4.1 Select the pilot aggregate/BC for the `hasCustomFields` opt-in (criteria: already-generated CRUD module with list + detail, no conflicting existing relation named `customFieldValues`); record the choice in the PR description. This fixes `<consumer-bc>` for the port's location below.
- [x] 4.2 [TEST] Write a FAILING adapter spec: `ToolsCustomFieldDefinitionReaderAdapter` maps the tools-internal find-by-id read output into the consumer-shaped DTO (`id`, `key`, `type`, `scale`, `required`, `searchable`, `filterable`, `labelI18n`) using canonical `@api/graphql` types (no `as unknown as`, HR-ACL-001); a missing or soft-deleted definition raises the same not-found style as `IIamClientReader`.
- [x] 4.3 [IMPL] Define `ICustomFieldDefinitionReader` + the `CUSTOM_FIELD_DEFINITION_READER` token under `@bridges/<consumer-bc>/custom-field/ports/` (consumer's outward face, per Anti-Corruption Layer). Green (compiles against the spec's fake).
- [x] 4.4 [IMPL] Implement `ToolsCustomFieldDefinitionReaderAdapter` under `@bridges/tools/custom-field/adapters/`, injecting the `tools` internal find-by-id service intra-BC. Green (spec from 4.2 passes).
- [x] 4.5 Wire the zero-leak variant: register + export ONLY the adapter in `ToolsModule`; map the token via `useExisting` in `BridgesModule`; add the `@bridges/tools/custom-field/index.ts` and `@bridges/<consumer-bc>/custom-field/index.ts` sub-barrels (HR-BRIDGES-001 / HR-BARRELS-002 COMPLY).
- [x] 4.6 [TEST] Write a FAILING spec: resolving a `definitionId` whose `custom_field_group` is NOT associated (via `custom_field_group_entity`) to the pilot entity is rejected/not-found, even if the definition itself exists.
- [x] 4.7 [IMPL] Extend the adapter's resolution to check the group-entity association before returning the DTO. Green.

## 5. Value table + first-class relation on the pilot aggregate (consumes Groups 1 and 4)

Resolves `custom-field-value-generation` (spec). Tasks 5.1–5.3 touch only generated output — no TDD
(exempt per HR-CODEGEN-001 / Framework-mode template testing in Group 1). Tasks 5.4+ are hand-written
value-routing/rounding/permission logic — TDD applies.

- [x] 5.1 In this repo, bump/link the `@aurorajs.dev/catalyst-cli` version released in task 1.9 so `catalyst generate` here picks up the `hasCustomFields` emission.
- [x] 5.2 Set `hasCustomFields: true` on the pilot aggregate's `*.aurora.yaml` (task 4.1); run `catalyst generate back module --name=<pilot-bc>/<pilot-module>`; reconcile any `.origin` files.
- [x] 5.3 Smoke-verify the generated output: the `customFieldValues` relation is queryable with `where: { customFieldValues: { ... } }` and loadable with `relations: { customFieldValues: true }` (per the spec scenario "Activar el flag genera la relación customFieldValues"); a sibling aggregate that did NOT opt in shows zero diff.
- [x] 5.4 [TEST] Write a FAILING spec: persisting a value for a `text`/`boolean`/`date`/`select`/`multiselect` definition routes it into the matching typed column (`value_text`/`value_boolean`/`value_date`/`value_option_id`/`value_option_ids`) and leaves every other value column `null` on that row.
- [x] 5.5 [IMPL] Implement value-column routing in the pilot's create/update-custom-field-value handler(s), resolving `type`/`scale`/`required` via `ICustomFieldDefinitionReader` (Group 4). Green.
- [x] 5.6 [TEST] Write a FAILING spec (BR-TOOLS-CUSTOM-FIELD-002): a numeric value `100/3` for a `scale: 2` definition persists `33.33`; `10.5` for `scale: 2` persists `10.50` unchanged. Mind the decimal-handler gotcha — `@ApplySchema` validates digits of `toString()` without rounding; round BEFORE calling `main()`.
- [x] 5.7 [IMPL] Round `value_number` to the resolved `scale` before persisting. Green.
- [x] 5.8 [TEST] Write a FAILING spec: persisting a value row with a non-existent parent id fails on the real FK constraint; soft-deleting the parent makes its values inaccessible through the standard aggregate queries (same as any other relation).
- [x] 5.9 [IMPL] Fix/confirm the FK + soft-delete cascade behavior (expected to already hold via the generated relation + standard `deletedAt` policy; add a handler-level guard only if the spec exposes a real gap). Green.
- [x] 5.10 [TEST] Write a FAILING e2e spec (BR-TOOLS-CUSTOM-FIELD-003, `dPermissions.all` seed pattern): an account without read permission on the pilot entity cannot read its custom field values; an account without edit permission cannot write them; an account WITH edit permission on the parent can write values with no additional permission required.
- [x] 5.11 [IMPL] Confirm/wire that `customFieldValues` sits behind the exact same `@Auth` guard as the parent entity — no separate ACL (expected to hold via the generated relation resolver; fix only if 5.10 finds a gap). Green.
- [x] 5.12 [TEST] Write a FAILING spec: persisting a value against an unknown or deactivated `definitionId` fails explicitly (raises), never silently defaulting.
- [x] 5.13 [IMPL] Surface the port's not-found resolution as an explicit rejection in the value-write path. Green.
- [x] 5.14 [TEST] Write a FAILING spec (F3, design D6): submitting an entity's custom-field values while leaving a `required` definition (of an associated group) null/absent is rejected; omitting a `required: false` definition is accepted. Enforced at the value-submission boundary, NOT inside the parent's generated create handler.
- [x] 5.15 [IMPL] Enforce `required` at value submission — resolve the required definitions for the entity's associated groups (via `ICustomFieldDefinitionReader`) and reject a submission missing any. Green.
- [x] 5.16 [TEST] Write a FAILING spec (F5, design D6 lifecycle): soft-deleting a definition with persisted values retains the values (never destroyed) and stops them surfacing; disassociating a group from the entity retains that entity's values for the group's definitions and stops surfacing them, re-surfacing on re-association.
- [x] 5.17 [IMPL] Implement retain-and-hide on definition soft-delete and on `custom_field_group_entity` removal (never cascade-delete values). Green.

## 6. Frontend — permission-aware synthetic-column extension point

Resolves `custom-field-search` + `frontend-query-dsl-builders` (spec). Path:
`frontend/src/@aurora/components/data-table/lib/`. Builders stay in `@aurora`, importing nothing
from `@app` (HR-PORTS-001) — the permission-scoped definition list enters via `input()`/a port.

- [x] 6.1 [TEST] Write a FAILING spec: `buildSearchWhere`, given a synthetic text custom-field column, emits `{ customFieldValues: { and: [{ definitionId: { eq } }, { value_text: { iLike } }] } }` in the general-search `or`; existing plain/relation column output is unchanged (explicit regression assertion).
- [x] 6.2 [IMPL] Extend `buildSearchWhere` with the synthetic-column extension point. Green.
- [x] 6.3 [TEST] Write a FAILING spec: `buildFilterWhere` emits `{ customFieldValues: { and: [{ definitionId: { eq } }, { value_option_id: { eq | in } }] } }` for a `select` column filter, and `{ value_option_ids: { contains | overlap } }` for `multiselect`; existing behavior for plain/relation columns unchanged.
- [x] 6.4 [IMPL] Extend `buildFilterWhere` symmetrically. Green.
- [x] 6.5 [TEST] Write a FAILING spec: general search on a `select`/`multiselect` synthetic column resolves the term to `optionId`s **client-side** (against the loaded option catalog, active locale) and emits `{ value_option_id: { in: [...] } }` / `{ value_option_ids: { overlap: [...] } }` under `customFieldValues` — NEVER a `value → option` cross-BC join and never the option `code`. Assert no option-relation key appears in the emitted `where` (F1).
- [x] 6.6 [IMPL] Implement the select/multiselect general-search client-side resolution (term → `optionId`s via the loaded catalog) feeding `value_option_id in` / `value_option_ids overlap`. Green.
- [x] 6.7 [TEST] Write a FAILING spec: a `definitionId` whose `custom_field_group` is not in the permission-scoped/entity-scoped list produces NO synthetic column — it is silently omitted from both search and filter, never reaches `where`.
- [x] 6.8 [IMPL] Implement the runtime column-fusion function (static generated columns + dynamic definitions supplied via `input()`/port), filtering by the permission-and-entity-scoped definition list. Green.
- [x] 6.9 [TEST] Write a FAILING spec: every synthetic custom-field column produced by the fusion function has `sortable: false` (never `true`) — locks the "no v1 ordering" spec requirement so UI never offers a capability the backend rejects.
- [x] 6.10 [IMPL] Hardcode `sortable: false` in the column-fusion builder for synthetic columns. Green.
- [x] 6.11 Wire the pilot aggregate's list component to the fusion point: fetch the permission-scoped, entity-scoped definitions for the pilot module (via the admin GraphQL API from Group 2/3), merge with the static generated columns, and pass through `filterableColumns`/`exportableColumns`/`toggleableColumns` as **functions** per `catalyst-data-table-management` (reactive `label()` under `*transloco`).

## 7. i18n copy (UI strings, not data i18n)

- [x] 7.1 Add `en`/`es` transloco UI-string translations for the "Custom fields" admin subsection (labels, empty states, validation errors) — mechanical, no TDD (pure copy, not logic). Do not conflate with `label_i18n` (data i18n, already covered by Group 3).

## 8. Security review (fresh context, MUST run before Group 9)

- [x] 8.1 Run `/security-review` in a FRESH context over the complete diff of `add-custom-fields`. Surface: the new global permission `customField.manage` and its IAM wiring (task 2.3/3.9), permission inheritance in read/write of custom field values (task 5.10/5.11) and in the search/filter fusion (task 6.7/6.8), and the cross-BC bridge's group-entity association check (task 4.6/4.7). Fix every confirmed finding before proceeding.

## 9. judgment-day — dual blind review (fresh context, Complex tier)

- [x] 9.1 Run `judgment-day` in a FRESH context over the full implementation (backend `tools` BC, pilot aggregate, cross-BC bridge, frontend builders, generator templates). Fix confirmed findings from both reviewers; re-run until clean.

## 10. Close-out

- [x] 10.1 Run `/opsx:archive` for `add-custom-fields` (moves the change into `openspec/changes/archive/`, promotes the delta specs into `openspec/specs/`).
- [x] 10.2 Run `/business-rules:promote` to crystallize BR-TOOLS-CUSTOM-FIELD-001 (key immutability), BR-TOOLS-CUSTOM-FIELD-002 (scale rounding), and BR-TOOLS-CUSTOM-FIELD-003 (permission inheritance, no per-field ACL) from the proposal's candidates into the `tools` business-rules catalog (`blueprint/tools/business-rules/`).
- [ ] 10.3 (Optional) Add `@rule BR-TOOLS-CUSTOM-FIELD-00N` JSDoc citations in the handlers that implement key immutability (task 3.2), scale rounding (task 5.7), and permission inheritance (task 5.11).
