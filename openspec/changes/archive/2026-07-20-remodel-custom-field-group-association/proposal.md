## Why

Associating a custom-field group to the entities that consume it currently requires a
separate CRUD screen ("Asociaciones grupo-entidad", module `tools/custom-field-group-entity`).
An administrator has to leave the group form, open a second module, and create one pivot row
per entity. This is friction for what should be a single field on the group's own form.

Beyond the UX, the pivot is a schema defect under the project's own array-vs-relationship
doctrine (`catalyst-schema`): its `entityType` column is a **string discriminator** holding the
consuming aggregate's `aggregateName` (e.g. `'IamTag'`), **not** a foreign key to an aggregate
with its own identity. A value that references nothing is a category-1 "value array without
identity" (like `iam/account.tags` or `tools/webhook.events`) — the correct model is a value
array on the group, not a pivot table. The pivot overshoots the criterion it should follow.

## What Changes

- **Data model**: add an `entityTypes` value array (`varchar[]`, nullable, GIN index) to
  `blueprint/tools/custom-field-group.aurora.yaml`. Each value is a consuming aggregate's
  `aggregateName`. This replaces the `custom_field_group_entity` pivot as the source of truth
  for group↔entity associations.
- **Form UX**: the group form (`/tools/custom-field-group/new` and edit) gains a
  multiple-select control to pick the associated entities, fed by a **curated catalog** of
  custom-field-enabled entities (`{ value: aggregateName, label: humanName }`).
- **Curated catalog as a self-registering `tools/custom-field-entity` table** (AMENDED
  2026-07-19 — originally a `tools` BC **key-value** entry, superseded because being
  custom-field-capable is a CODE property, not runtime config): a new standard module,
  `ToolsCustomFieldEntity` (`entityType`, `label`, `isActive`), with its own admin screen.
  Consuming BCs self-register through a cross-BC write port
  (`IToolsCustomFieldEntityRegistrar`) on boot — `iam/tag` is the pilot
  (`{ entityType: 'IamTag', label: 'Tags' }`). Registration only ensures the row exists and
  refreshes its label; it never writes `isActive`, so an operator's manual deactivation via the
  admin screen survives every reboot. The frontend reads the table (filtered `isActive: true`)
  to populate the multiple-select options.
- **Read path**: the group-resolution path (backend `@bridges/tools/custom-field`
  reader adapter and frontend `fetchCustomFieldCatalog`) switches from a pivot lookup on
  `custom_field_group_entity.entity_type` to an **array-contains** query on
  `custom_field_group.entity_types` (`WHERE_OPERATOR.CONTAINS` → Postgres `@>`).
- **Data migration**: a one-shot data migration (tools BC **migrations** capability) aggregates
  the existing pivot rows into per-group `entity_types` arrays before the pivot is dropped.
- **BREAKING** — **Retirement**: the `custom-field-group-entity` module is removed entirely —
  its YAML, generated backend + frontend modules, navigation entry, i18n keys, permission
  seeds, and its Drizzle table (`tools_custom_field_group_entity`, dropped via drizzle-kit
  after the data migration has run).
- **Codegen gap flagged (not silently hand-coded)**: the CLI can emit a working scalar-array
  multiple-select control, but it cannot (a) declare a static curated `{value,label}` catalog in
  YAML, nor (b) feed the control's `Option[]` input from the generated shell for a
  no-relationship array. The catalog wiring is therefore a documented `.origin`-reconciled
  hand-edit for this change, and the two gaps are recorded as a briefing for
  `aurora-catalyst-cli`.

## Capabilities

### New Capabilities

_None._ The behavior lives within the existing `custom-fields` capability.

### Modified Capabilities

- `custom-fields`: the requirement "El grupo de campos personalizados es una sección visual y
  una unidad de reutilización" changes its association **mechanism** from the
  `custom_field_group_entity` M2M to the `entity_types` value array on the group (the reuse
  behavior itself is preserved). A new requirement is ADDED for administering the association
  from the group form via a curated, runtime-editable catalog.

## Business rules affected

- **BR-TOOLS-CUSTOM-FIELD-001** (`tools/custom-field-definition` — key inmutable) — `mantiene`.
  The association mechanism does not touch definition-key immutability.
- **BR-TOOLS-CUSTOM-FIELD-002** (`iam/tag` — value rounding to scale) — `mantiene`. Value
  persistence is unaffected.
- **BR-TOOLS-CUSTOM-FIELD-003** (`iam/tag` — inherited permissions, no field-level ACL) —
  `mantiene`. Permission inheritance for custom-field values is unaffected; only the
  association storage changes.

### Nuevas

- BR-TOOLS-CUSTOM-FIELD en `tools/custom-field-group` — La asociación grupo↔entidad se resuelve
  por array-contains sobre `entity_types` con semántica fail-closed (NULL o array vacío = grupo
  asociado a ninguna entidad; sólo aflora a las entidades cuyo `aggregateName` está contenido en
  el array).

## Harness rules applicable

- **HR-CODEGEN-001** (blocking) — COMPLY. All CLI-generated files touched (group module regen,
  update handler, form) are edited directly; `.origin` reconciles on the next regen. No shadow
  module is created to dodge the generated code.
- **HR-MODULES-001** (blocking) — COMPLY. No parallel/shadow module is introduced; the pivot
  module is removed and the `tools` module registration edited in place.
- **HR-FLOWS-001** (blocking) — COMPLY. No new hand-written flow is added; the read-path change
  stays inside the existing `@bridges/tools/custom-field` reader adapter.
- **HR-BRIDGES-001** (blocking) — COMPLY. The cross-BC read adapter stays under
  `@bridges/tools/custom-field/`; the new self-registration write port + adapter
  (`IToolsCustomFieldEntityRegistrar`) stays under `@bridges/tools/custom-field-entity/`
  (AMENDED — supersedes the key-value seeder wiring described in the original proposal).
- **HR-BARRELS-002** (blocking) — COMPLY. Consumption of the registration port goes through the
  module barrel (contracts) / adapter sub-barrel as published.
- **HR-BARRELS-001** (informational) — COMPLY. Imports resolve via public barrels, not deep paths.
- **HR-ACL-001** (blocking, content-blocked under `@app`/`@bridges`) — COMPLY. The new backend
  logic (reader adapter, update handler) uses the canonical `@api/graphql` types and the
  `QueryStatement` contract with no `as unknown as` double cast.
- **HR-MODES-001** (informational) — COMPLY. Changes stay targeted to the affected field and its
  read/write/UI path.

## Impact

- **Schema (source of truth)**: `blueprint/tools/custom-field-group.aurora.yaml` (new field);
  `blueprint/tools/custom-field-group-entity.aurora.yaml` + its lock files (deleted);
  `blueprint/tools/custom-field-entity.aurora.yaml` (AMENDED, new standard module).
- **Backend**: `@bridges/tools/custom-field/adapters/tools-custom-field-definition-reader.adapter.ts`
  (read-path switch), `@app/tools/custom-field-group/application/update` handler (atomic
  `entityTypes` write), `@app/tools/index.ts`, `@app/tools/tools.relations.ts`,
  `@api/tools/tools.module.ts` (deregister pivot), and the whole
  `@app/tools/custom-field-group-entity` + `@api/tools/custom-field-group-entity` trees (deleted).
  AMENDED: `@bridges/tools/custom-field-entity/` (new port + adapter), `@app/iam/tag/infrastructure/
  services/iam-tag-custom-field-entity.seeder.ts` (new pilot registration), `@api/iam/iam.module.ts`
  (wiring) — supersedes the original `@app/tools/tools.seed.ts` + `@api/tools/tools.seeder.ts`
  key-value catalog seed/wiring (reverted).
- **Frontend**: `custom-field-group` form + shell (multiple-select wiring),
  `custom-field-entity-catalog.fetcher.ts` under `custom-field-definition/data-access`
  (AMENDED — now reads `tools/custom-field-entity`, not key-value), `custom-field-catalog.fetcher.ts`
  (read-path switch), `tools.routes.ts` / `tools.navigation.ts` / `i18n/tools/*.json` (pivot
  removal), and the whole `tools/custom-field-group-entity` module tree (deleted).
- **Database**: drizzle-kit migration to add `entity_types` column + GIN index and later DROP
  `tools_custom_field_group_entity`; tools-BC data migration to backfill the arrays.
- **Cross-project**: two codegen gaps flagged for `aurora-catalyst-cli` (static curated
  `Option[]` catalog grammar; shell feeding the scalar-array `Option[]` input).
