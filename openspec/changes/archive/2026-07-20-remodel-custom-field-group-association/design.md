## Context

The `tools` BC ships a custom-fields capability. A `custom_field_group` is both a visual
section on a consuming entity's form and the reuse unit for its definitions: associate a group
to N entities and its definitions become available to all of them without duplication.

Today that association is a separate M2M module, `tools/custom-field-group-entity`, with a pivot
table `tools_custom_field_group_entity` whose `entity_type` column holds a **string
discriminator** — the consuming aggregate's `aggregateName` (`'IamTag'`, `'IamAccount'`, …), not
a foreign key to a real aggregate. Administering associations means leaving the group form and
using a dedicated CRUD screen ("Asociaciones grupo-entidad").

Two problems: (1) UX friction — a second module for what should be one field; (2) the pivot
violates the project's own `catalyst-schema` array-vs-relationship doctrine. A pivot is justified
only when each value references an aggregate with its own identity; here the value references
**nothing** (a string label). Category-1 "value arrays without identity" (like `iam/account.tags`
or `tools/webhook.events`) are the correct model.

Current resolution touchpoints (grounded):

- Backend cross-BC reader — `@bridges/tools/custom-field/adapters/tools-custom-field-definition-reader.adapter.ts`
  (`resolveDefinition` filters the pivot by `{ groupId, entityType }`; `listRequiredDefinitions`
  fans out `entityType → groupIds → definitions`).
- Frontend — `custom-field-definition/data-access/custom-field-catalog.fetcher.ts`
  (`fetchCustomFieldCatalog(entityType)` composes three standard `getX` queries; query 1 filters
  the pivot by `where: { entityType: { eq } }`).
- Consumer pilot — `iam/tag` (`IAM_TAG_ENTITY_TYPE = 'IamTag'`).

## Goals / Non-Goals

**Goals:**

- Model the association as an `entity_types` value array on `custom_field_group` (GIN).
- Let administrators manage associations from the group form via a multiple-select fed by a
  curated, runtime-editable catalog.
- Switch the backend and frontend read paths to array-contains resolution.
- Migrate existing pivot data into the arrays, then retire the pivot module completely.

**Non-Goals:**

- Changing definition/option/value behavior (BR-TOOLS-CUSTOM-FIELD-001/002/003 unaffected).
- Changing permission inheritance for custom-field values.
- Closing the CLI codegen gaps in this change — they are flagged as a briefing for
  `aurora-catalyst-cli`, not implemented here.
- Building a reusable frontend read composable for the entity catalog (a targeted fetcher
  suffices — D5, amended from an original key-value read to a `tools/custom-field-entity` read,
  the non-goal itself is unchanged).

## Decisions

### D1 — Store the association as `entity_types: varchar[]` on the group (category-1 value array)

New field on `blueprint/tools/custom-field-group.aurora.yaml`:

```yaml
- name: entityTypes
  type: array
  arrayOptions:
    type: varchar
  nullable: true
  index: index
  indexUsing: GIN
  widget:
    type: multiple-search-select
  description: |
    Category-1 value array WITHOUT identity (catalyst-schema doctrine): each value is the
    aggregateName of a consuming entity (BC-prefixed PascalCase, e.g. 'IamTag'), a string
    discriminator that references NO aggregate table — so a pivot would overshoot the criterion.
    Source of truth for group↔entity associations (replaces the custom_field_group_entity M2M).
    Sync semantics: replaced atomically on write (never index-diffed); resolution is fail-closed
    (NULL/empty = associated to nothing). GIN-indexed for array-contains (@>) filtering.
```

The existing hand-modeled `translatedLocales` field in this YAML's git history proves the exact
array grammar, and `tools_custom_field_group` already carries a `varchar[]` column
(`translated_locales`), so the DDL shape is precedented on this very table.

Alternatives considered: keep the pivot (rejected — schema defect + UX friction);
`arrayOptions.type: enum` + `enumOptions` (rejected — a fixed YAML enum is not runtime-editable
and gives no `{value,label}` catalog, defeating the "enable without redeploy" goal).

### D2 — Array-contains operator, fail-closed, do NOT copy the tenantIds NULL branch

Resolution switches to the Aurora Query DSL `WHERE_OPERATOR.CONTAINS` (`'contains'`), which
`DrizzleCriteria` maps to Drizzle `arrayContains` (Postgres `@>`) and auto-wraps a scalar RHS to
a single-element array:

```ts
where: { entityTypes: { contains: entityType } } // -> entity_types @> ARRAY[entityType]
```

Gotcha (grounded in `report-tenant.scoper.ts`): **GIN indexes do not cover NULLs**. The
`tenantIds` precedent adds an explicit `(col IS NULL OR col && $bind)` branch because a NULL
`tenantIds` means "visible to all tenants". Our semantics are the **opposite**: a NULL/empty
`entity_types` means "associated to nothing" (fail-closed), exactly matching the old pivot's
absence-of-row. Therefore we deliberately **do not** add an `IS NULL OR` branch — plain
`contains` already yields the correct behavior (NULL/empty rows never match). This is a derived
invariant declared as a new business rule in the proposal.

The field stays `nullable: true` (per the schema doctrine and existing precedent). Correctness
does not depend on `NOT NULL DEFAULT '{}'`, because `contains` treats NULL and `{}` identically
(no match) — the fail-closed semantics we want.

### D3 — Atomic `entityTypes` write in the update handler (Obj.diff arrays are index-diffed)

`@app/tools/custom-field-group/application/update/tools-update-custom-field-group-by-id.handler.ts`
exists as a hand-written handler (despite `update` being in `excludedOperations`) and uses
`Obj.diff(payload, current)`. `Obj.diff` diffs arrays **by index**, producing a sparse array of
only the changed positions (verified in core-back `obj.ts` / `obj.spec.ts`). Writing that sparse
result to a GIN `varchar[]` corrupts the column.

The handler already solves this exact class of problem for `labelI18n` (a jsonb map pulled out of
the diff and persisted verbatim). `entityTypes` MUST follow the same escape hatch: detect
`'entityTypes' in payload`, pull it out of the `Obj.diff` result, and persist the incoming array
whole. This is the atomic-override pattern referenced by the spec's third ADDED scenario.

`ToolsCustomFieldI18nService.assertActiveLocales` is orthogonal (validates locale maps) — no
change there.

### D4 — Form widget: use the CLI-supported `multiple-search-select`, hand-wire the catalog (gap)

Grounded in the CLI templates: a scalar `type: array` field with `widget.type ∈ {search-select,
multiple-search-select, async-search-select, async-multiple-search-select}` triggers the
`hasScalarArrayRelFields` path, which emits a real control — `input<Option[]>([])` plus
`<au-multiple-search-select [options]=... >` bound directly (no `toOptions` pipe), with a
`string[]` form control seeded from the raw array. So declaring `widget: { type:
multiple-search-select }` (D1) makes the CLI emit a working multiple-select **control**.

Two codegen gaps remain (flagged, not fixed here):

- **Gap A** — there is no YAML/`widget` grammar to declare a static curated `{value,label}`
  catalog (`aurora-2.0.json`'s `widgetDefinition` is `additionalProperties: false`).
- **Gap B** — the generated detail/list shell only feeds `Option[]` inputs for fields with a
  `relationship`; a no-relationship scalar array's `Option[]` input is never populated, so the
  control renders empty unless hand-wired.

Consequently, the curated catalog is wired by hand in the group shell/form (an `.origin`-reconciled
edit under HR-CODEGEN-001): a data-access fetcher reads the `tools/custom-field-entity` registry
(D5 AMENDED) and maps it to `Option[]`, passed into the form's `entityTypes` input.
`grid-select-multiple-elements` is not an option — it hard-requires a real target aggregate +
pivot (precisely what we remove) and renders outside the form.

### D5 — Curated catalog as a self-registering `tools/custom-field-entity` table (AMENDED)

> **AMENDMENT (2026-07-19, user-approved).** The original D5 below shipped and worked
> (`tools.customField.entityCatalog` key-value entry, seeded via `TOOLS_KEY_VALUE_SEEDER`,
> read by a frontend fetcher). It is superseded by this revision. Kept verbatim underneath
> for history — do NOT re-implement it.

**Why the key-value model was wrong.** Being custom-field-capable is a **CODE property**, not
runtime configuration: a consumer only shows up as a valid `entityTypes` choice because its
values table and its `get-custom-field-values` / `submit-custom-field-values` endpoints were
generated and wired (see `iam/tag`'s pair of handlers, both hard-coding `entityType: 'IamTag'`).
Nothing about "is this entity custom-field-capable" changes at runtime without a deploy — so
key-value's headline benefit ("editable without redeploy") was illusory here. Worse, the catalog
was a **hand-maintained seed**: a developer wiring a new consumer had to remember to also add an
entry to `tools.seed.ts`'s `keyValues` array, with nothing enforcing that the two stay in sync —
exactly the kind of drift the array-vs-relationship doctrine (D1) exists to prevent for the
group↔entity association itself. The fix applies the same principle one level up: model
"which entities are custom-field-capable" as a **real aggregate with its own identity**
(`ToolsCustomFieldEntity`), not a hand-curated config blob.

**New model.** A dedicated, standard, generated module —
`blueprint/tools/custom-field-entity.aurora.yaml` (`id`, `rowId`, `entityType` varchar(128) unique
not null, `label` varchar(128) nullable, `isActive` boolean default true, timestamps) — replaces
the key-value entry. It is a full module (back + front) with its own admin table, deliberately:
the user wants the registry to be inspectable/manageable as a first-class screen, not a hidden
side effect of a key-value row.

**Self-registration, not hand-maintained seeding.** Instead of a human adding a row to a seed
array, each consuming BC registers ITSELF at boot through a cross-BC write port —
`IToolsCustomFieldEntityRegistrar` (`@bridges/tools/custom-field-entity/ports/`, zero-leak
variant, mirrors `IIamBoundedContextSeeder`/`IIamPermissionSeeder`). `iam/tag` is the pilot
consumer: `IamTagCustomFieldEntitySeeder` (`@app/iam/tag/infrastructure/services/`,
`OnApplicationBootstrap`, registered as a provider in `IamModule`) calls
`registrar.register('IamTag', 'Tags')` on every boot. This makes registration a property of the
CODE that wires the consumer (the seeder lives next to the handlers that hard-code
`entityType: 'IamTag'`), not a fact a human has to remember to also declare elsewhere.

**Registration semantics — ENSURE EXISTENCE, NEVER OWN `isActive`.** This is the load-bearing
rule of the whole amendment:

1. Find the row by `entityType`.
2. **Missing** → create `{ entityType, label, isActive: true }`.
3. **Present** → update `label` ONLY if it changed. **Never write `isActive`.**

`isActive` is operator-owned: a human deactivating an entity in the `custom-field-entity` admin
screen (e.g. to temporarily hide it from the group form's selector without touching code) MUST
see that choice survive every reboot of the registering BC. If registration blindly upserted the
full row (including `isActive: true`) on every boot, a manual deactivation would silently
self-heal back to active on the next restart — the same class of bug the `TOOLS_KEY_VALUE_SEEDER`
precedent already solved by excluding `value` from `conflictUpdateFields`, just expressed as
explicit branching logic instead of a DB-level conflict-field exclusion (this port has no bulk
upsert primitive to hang an exclusion list off of — it is a single find-then-branch call, closer
to `CommonLangSeeder`'s idempotent find-or-create than to a `seedAll`).

**Frontend read path.** `custom-field-entity-catalog.fetcher.ts` keeps its exported function name
(`fetchCustomFieldEntityCatalogOptions(): Observable<Option[]>` — the group form/detail consumes
it unchanged) but now runs the generated `toolsGetCustomFieldEntities` query
(`CUSTOM_FIELD_ENTITY_LIST_CONFIG`) filtered `isActive: { eq: true }`, mapping
`{ entityType, label }` rows to `{ value: entityType, label: label ?? entityType }`. Still a
targeted fetcher, not a new platform abstraction (Non-Goal unchanged).

The backend read path is unaffected by this amendment — it still does **not** consult the
catalog; it resolves groups purely by array-contains on `entity_types` (D2). The registry is a
frontend UX affordance (the choices offered in the form); the backend stores whatever
`aggregateName` strings the form submits, exactly as before.

---

<details>
<summary>Original D5 (superseded — kept for history, do not re-implement)</summary>

The catalog is one key-value entry in the `tools` BC (e.g. key `tools.customField.entityCatalog`,
type `ARRAY` or `OBJECT`) holding `[{ value, label }, …]`. It is seeded at boot via
`TOOLS_KEY_VALUE_SEEDER`, mirroring `gap-finder.seeder.ts`: add a `keyValues` export to
`@app/tools/tools.seed.ts` and inject the seeder in `@api/tools/tools.seeder.ts` with
`conflictUpdateFields` excluding `value` (so operator edits survive reboots). Note the tools
seeder does **not** wire `TOOLS_KEY_VALUE_SEEDER` today — this change adds that wiring.

Frontend read path: there is **no** existing reusable frontend key-value read composable (only
the key-value CRUD module's own data-access). We add a small targeted fetcher under
`custom-field-definition/data-access` that runs the standard generated `toolsFindKeyValue` (or
`toolsGetKeyValues`) query for the catalog key and parses the ARRAY value into `Option[]`. This is
a targeted read, not a new platform abstraction (Non-Goal).

The backend read path does **not** consult the catalog — it resolves groups purely by
array-contains on `entity_types`. The catalog is a frontend UX affordance (the choices offered);
the backend stores whatever `aggregateName` strings the form submits.

</details>

### D6 — Migration split: drizzle-kit for DDL, tools-BC migrations for data (do not conflate)

Two distinct mechanisms (per `catalyst-tools`):

- **Schema DDL → drizzle-kit** (`pnpm --filter aurora-back db:generate --name <x>`): (1) add
  `entity_types varchar[]` + GIN index on `tools_custom_field_group`; (2) later `DROP TABLE
  tools_custom_field_group_entity`. Two separate drizzle migrations, the DROP sequenced last.
- **Data backfill → tools-BC migrations capability** (flat
  `backend/src/database/migrations/<NNN>_<slug>.sql`, next is `0002_...`): aggregate pivot rows
  into arrays, gated by the tools migration lifecycle (seed at boot → activate → `run-scripts`):

  ```sql
  -- @up
  UPDATE tools_custom_field_group g
  SET entity_types = sub.arr
  FROM (
    SELECT group_id, array_agg(entity_type) AS arr
    FROM tools_custom_field_group_entity
    WHERE deleted_at IS NULL
    GROUP BY group_id
  ) sub
  WHERE g.id = sub.group_id;
  -- @down
  UPDATE tools_custom_field_group SET entity_types = NULL;
  ```

  Keep `CREATE INDEX CONCURRENTLY` out of any batched migration (breaks the run-scripts
  transaction) — the GIN index goes through drizzle-kit, not the data migration.

Ordering is load-bearing: add column+index (drizzle) → run data backfill (tools) → switch read
paths → verify the pilot (tag) → DROP pivot table (drizzle). Dropping before backfill would lose
the associations.

### D7 — Retirement scope (grounded inventory)

Delete: `blueprint/tools/custom-field-group-entity.aurora.yaml` + its `.locks/{back,front}` files;
`@app/tools/custom-field-group-entity/` and `@api/tools/custom-field-group-entity/` trees;
`frontend/.../tools/custom-field-group-entity/` tree. Edit (deregister/clean): `@app/tools/index.ts`,
`@app/tools/tools.relations.ts`, `@api/tools/tools.module.ts`, `@app/tools/tools.seed.ts` (remove
the `customFieldGroupEntity` permission region), `frontend tools.routes.ts`, `tools.navigation.ts`,
`i18n/tools/{es,en}.json` (module block + `navigation.CustomFieldGroupEntities`). Regenerate the
GraphQL type barrels (`backend @api/graphql.ts`, `frontend aurora.types.ts`). Update the pivot
rows in `backend/test/acceptance/tools/custom-field-permissions.e2e-spec.ts`. The global
`customField.manage` permission stays (governs the surviving aggregates).

### D8 — Regen triage for `custom-field-group` (embedded i18n + CUSTOM handlers)

`custom-field-group` uses `i18nStrategy: embedded` with hand-written CUSTOM handlers (code
immutability for `code`/BR-TOOLS-CUSTOM-FIELD-001, `assertActiveLocales`, atomic `labelI18n`),
preserved by **rejecting `.origin`** on every regen. Adding `entityTypes` requires a regen, so the
triage is: **reject** the backend `.origin` for the create/update handlers (keep the hand-written
i18n + immutability + the new atomic `entityTypes` override), **accept** the frontend form/detail
regen (then re-apply the hand-wired catalog per D4). The new atomic `entityTypes` handling (D3)
lands inside the rejected/preserved update handler.

### D9 — Test strategy and runner

Backend (`pnpm --filter aurora-back test`), TDD active for hand-written logic:

- Update handler: a failing spec asserting `entityTypes` is persisted verbatim (atomic override,
  not index-diffed) before the implementation.
- Reader adapter: specs for `resolveDefinition` / `listRequiredDefinitions` using array-contains,
  including the fail-closed case (NULL/empty `entity_types` resolves to nothing).
- e2e lives under `backend/test/acceptance/tools/` (project convention).

Frontend (`pnpm --filter aurora-front test`): the form control + catalog-fetcher mapping. The
CLI-generated form scaffold itself is not unit-tested over the regenerable output (Framework-mode
concern); the hand-wired catalog binding is.

## Risks / Trade-offs

- **[Sparse-array corruption via Obj.diff]** → D3 atomic override + a red-first test that fails if
  `entityTypes` goes through `Obj.diff`.
- **[GIN NULL blind spot / copying the wrong tenantIds branch]** → D2: fail-closed semantics need
  plain `contains`; explicitly do NOT add the `IS NULL OR` branch.
- **[Data loss if pivot dropped before backfill]** → D6 strict ordering; DROP is the last step,
  after the pilot verifies resolution against the arrays.
- **[Codegen gap silently hand-coded]** → D4/D5: gaps are documented and briefed to
  `aurora-catalyst-cli`; the hand-wiring is an explicit `.origin`-reconciled edit, not a shadow
  module (HR-CODEGEN-001 / HR-MODULES-001).
- **[Frontend read has no established pattern for a curated catalog]** → D5 (amended): a targeted
  fetcher, not a new abstraction; revisit a shared composable only if a second consumer appears.
- **[Registration drift / a consumer forgets to register]** → D5 (amended): registration is
  code-colocated with the consumer's custom-field handlers (the `iam/tag` seeder sits next to the
  `entityType: 'IamTag'`-hardcoding handlers), not a separately-remembered seed row. A consumer
  that never registers simply never appears as a form choice — fail-closed, same posture as the
  backend's array-contains resolution.
- **[Boot registration accidentally reactivates an operator-deactivated entity]** → D5 (amended):
  `IToolsCustomFieldEntityRegistrar.register` NEVER writes `isActive` on an existing row —
  enforced by the adapter's unit tests (called twice → single row; a deactivated row stays
  deactivated across repeated boots).

## Migration Plan

1. Add `entityTypes` to the group YAML; regen with the D8 triage.
2. drizzle-kit migration: add `entity_types` column + GIN index.
3. ~~Seed the catalog key-value; wire `TOOLS_KEY_VALUE_SEEDER` in the tools seeder.~~ **AMENDED**:
   generate the `tools/custom-field-entity` module (back + front); add its drizzle table; add the
   `IToolsCustomFieldEntityRegistrar` cross-BC write port + adapter (zero-leak, registered in
   `ToolsModule`) + bridge entry in `BridgesModule`; wire `IamTagCustomFieldEntitySeeder` in
   `IamModule` to register `{ entityType: 'IamTag', label: 'Tags' }` on boot.
4. Switch backend + frontend read paths to array-contains.
5. Wire the form multiple-select + catalog fetcher (fetcher now reads
   `tools/custom-field-entity`, not key-value — D5 amended).
6. tools-BC data migration: backfill arrays from the pivot; activate + run-scripts.
7. Verify the `iam/tag` pilot end-to-end against the arrays.
8. Retire the pivot module (code + nav + i18n + permissions + tests).
9. drizzle-kit migration: DROP `tools_custom_field_group_entity`.

**Rollback**: the tools data migration ships a `-- @down` (nulls the arrays); the DROP is the
point of no return, so it runs only after the pilot verification in step 7 passes.

## Open Questions — resolved during apply

- Catalog key-value **type**/**key name**: superseded by the D5 amendment — the catalog is no
  longer a key-value entry. See D5 (amended) above for the `ToolsCustomFieldEntity` shape
  (`entityType` unique varchar(128), `label` nullable varchar(128), `isActive` boolean
  default true) and the registration lifecycle semantics.
