## Why

The `tools` custom-fields capability is half built: the admin side (groups, definitions, options, entity registry) works, but no entity can capture, read or filter a value. `hasCustomFields` only emits a satellite table and a resolver stub that returns `[]`; there is no write path, no frontend wiring, and the validation port `IToolsCustomFieldDefinitionReader` has zero consumers since the IamTag pilot was reverted. The owner decided on 2026-09-18 to finish it inside ACME so the invoice (T-165) can be its first real consumer.

## What Changes

- **Write path, embedded in the parent's generated `create` and `updateById`.** The create and update-by-id inputs of a `hasCustomFields` module gain `customFieldValues: [<Bc><Module>CustomFieldValueInput!]` (`{ definitionId: ID!, value: JSON }`). The generated handler opens one transaction, persists the parent and upserts the values in it.
- **One generated validation point per module**, driven by `IToolsCustomFieldDefinitionReader` and failing closed. An unknown, inactive or unassociated definition is rejected. Each value is routed to its typed column with type guards (NUMBER rounded to `scale`; SELECT/MULTISELECT ids must belong to the definition's active options).
- **Required-field semantics.** Create rejects any missing required definition. Update is a per-definition upsert: `value: null` deletes the row, unsubmitted definitions are left alone, and the required check runs on the resulting state.
- **Bulk operations reject values.** Generated `createBatch` and `upsert` of a `hasCustomFields` module reject with 400 any item that carries a non-empty `customFieldValues`. They run no required check; the programmatic path is T-164.
- **Read path.** **BREAKING (generated SDL):** the resolver stub template is removed. `customFieldValues` becomes an ordinary eager-loaded relation, and its SDL type becomes nullable, `[<Aggregate>CustomFieldValue]`, like every other generated relation.
- **Filtering** relies on the existing relation-key-in-`where` translation, with no new backend filter code.
- **Boot registration.** The generator emits a per-module boot provider that registers the entity type through `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR`.
- **Frontend generation for `hasCustomFields`:**
  - The form and the form-embed (a child edited inside its parent's grid) render `<au-custom-field-capture-form>` next to the static form.
  - Save is gated on both forms being valid, and the payload carries `customFieldValues`.
  - The list wires the existing custom-field columns, filter resolver and search columns into `usePaginatedDataTable`.
- **Catalog access through a port.** A new abstract `CustomFieldCatalogService` port (with its own local types) lives in `@aurora/components/custom-field-capture-form/`. The existing fetcher logic becomes its adapter in the `tools` domain, bound in `app/aurora.provider.ts`. The packager's existing provider swap strips that binding from the scaffold. Generated code injects the port only.
- **Capture-form JSDoc reversed.** The component's JSDoc now says an invalid custom field DOES block saving the host.
- **Fixture bounded context `blueprint/fixture/`:**
  - `custom-field-parent`: `i18nStrategy: table`, `hasCustomFields`, one-to-many child shown with the `grid-elements-manager` widget.
  - `custom-field-child`: `hasCustomFields`, no i18n.
  - Generated back and front, with a `CONTEXT.md` that says the BC exists only to prove framework capabilities.
- **E2E test** in `backend/test/acceptance/fixture/`. For both the parent and the child it covers: define, save, read, update (null clears), required rejection, invalid-value rejection, filter, and bulk rejection.
- **Docs:**
  - `blueprint/tools/CONTEXT.md` gains the custom-field modules and the capability.
  - The `catalyst-tools` skill gains a custom-fields section, and the skill registry is regenerated.
  - `AURORA-CATALYST-BRIEF.md` no longer says value capture is inactive.

## Capabilities

### New Capabilities

- `custom-field-value-frontend`: generated frontend behavior for a `hasCustomFields` entity. Covers form capture, gating Save on validity, the form-embed inside a parent grid, list columns and filters, and the catalog port with its tools-side adapter and scaffold swap.

### Modified Capabilities

- `custom-field-value-generation`: the write path embedded in create/update-by-id, transactional persistence, fail-closed validation, create/update required semantics, bulk-operation rejection, a real eager-loaded read with nullable SDL, and boot registration of the entity type. The requirement "required validated on submit, not atomic with the parent's create" is replaced.
- `custom-field-search`: filtering the generated list by a custom-field value works end to end through the relation-key EXISTS translation, including the paginated count.
- `custom-fields`: every `hasCustomFields` module registers itself at boot, so its entity type appears in the group's selector with no hand-written seeder.

## Business rules affected

- `BR-TOOLS-CUSTOM-FIELD-001` — **mantiene**. A value refers to a definition by id. Its immutable `key` and group ownership are untouched.
- `BR-TOOLS-CUSTOM-FIELD-004` — **mantiene**. The write path resolves definitions through the reader's array-contains, fail-closed association. That rule is the gate that rejects a definition from a group not associated with the entity.
- `BR-TOOLS-CUSTOM-FIELD-005` — **mantiene**. Option membership is checked by option id, never by `code`.

Nuevas:

- en `tools/custom-field` — Obligatoriedad de los campos personalizados al guardar la entidad: en alta falta de un requerido rechaza la operación completa; en edición se evalúa el estado resultante (persistidos ∪ enviados) y `value: null` borra el valor.

## Harness rules applicable

- `HR-CODEGEN-001` — COMPLY. The fixture's generated files are regenerated through the CLI and edited in place when needed. `@aurora` edits (the port and the JSDoc) are ordinary maintained infrastructure.
- `HR-MODULES-001` — COMPLY. The fixture module files are the generated ones. The boot registration provider is spread through the module's generated provider list; no parallel module is created.
- `HR-BRIDGES-002` — COMPLY. The generated consumer code reaches `tools` only by injecting the platform-capability tokens `TOOLS_CUSTOM_FIELD_DEFINITION_READER` and `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR`. `definitionId` stays a soft reference, with no cross-BC Drizzle relation.
- `HR-BARRELS-002` — COMPLY. Consumers import the ports from the `@bridges/tools/custom-field*` consumption barrels, never from the `adapters/` sub-barrels.
- `HR-BARRELS-004` — COMPLY. New fixture files follow the existing generated barrel structure.
- `HR-PORTS-001` — COMPLY. The tools-coupled catalog query stays in the `tools` domain as an adapter. `@aurora` only gains the abstract `CustomFieldCatalogService` port and its local types, bound in `app/aurora.provider.ts`.
- `HR-ARTIFACTS-001` — COMPLY. The change edits `scripts/packager/frontend/application.mjs` (the scaffold provider swap) and sources mirrored into `packages/cli/src/templates/**`. The mirrors are tracked WITH a drift gate, and they are regenerated in this change so that gate stays green.
- `HR-PERSISTENCE-001` — COMPLY. The parent's update keeps `Obj.diffAtomic`. Values are written as whole-row upserts or deletes, never as a diff of a jsonb/array column.
- `HR-ACL-001` — COMPLY. The generated code uses `@api/graphql` and port types directly, with no `as unknown as` cast.
- `HR-FLOWS-001` — COMPLY. No hand-written protocol flow is added; the write path lives in the generated create/update-by-id handlers.
- `HR-MODES-001` — COMPLY. Framework mode: the generator is fixed, rather than a per-entity workaround.

### Owner-approved architectural artifacts

- **Fixture bounded context `blueprint/fixture/`** (consent recorded 2026-09-21). It exists only to prove framework capabilities end to end and has no business logic. Removing it means deleting the BC and adding a drop migration.
- **Catalog port and adapter, plus the packager swap** (consent recorded 2026-09-21):
  - Pieces: the `CustomFieldCatalogService` port in `@aurora`, its `tools`-domain adapter, the binding in `aurora.provider.ts`, and the extension of the scaffold provider swap in `scripts/packager/frontend/application.mjs`.
  - Documentation: JSDoc on the port and the custom-fields section of the `catalyst-tools` skill.

## Impact

- **Generator (`packages/cli`):**
  - GraphQL SDL, REST DTOs, and the create, update-by-id, createBatch and upsert handler templates.
  - A new value repository and validation service template, and the boot registration provider template.
  - The stub resolver template is removed.
  - Frontend form, form-embed, list, GraphQL document and resolver templates, plus excluded-file handling and tests (`pnpm cli:test`).
- **Backend:**
  - The generated `fixture` BC (`@app/fixture`, `@api/fixture`).
  - Registration in `@config/drizzle/aurora-drizzle-schema.ts` and a drizzle-kit migration for the fixture tables.
  - The e2e test in `backend/test/acceptance/fixture/`.
- **Frontend:**
  - `@aurora/components/custom-field-capture-form/`: the port and the JSDoc.
  - The `tools` domain: the adapter, which replaces `custom-field-catalog.fetcher.ts` and its spec.
  - `app/aurora.provider.ts`.
  - The generated `fixture` app tree: two admin menu entries and their permissions.
- **Tooling:** `scripts/packager/frontend/application.mjs` (binding swap) and its packager test. The mirrors under `packages/cli/src/templates/{frontend/application,monorepo/docs}` are regenerated.
- **Docs:** `blueprint/tools/CONTEXT.md`, `blueprint/fixture/CONTEXT.md`, `backend/.claude/skills/catalyst-tools/SKILL.md`, `.claude/skills/REGISTRY.md` and `docs/AURORA-CATALYST-BRIEF.md`.
- **Public API:** the generated create/update-by-id inputs of opted-in modules gain a field. For opted-in modules, the output `customFieldValues` becomes nullable.
- **Out of scope:** the programmatic write port (T-164), the ENCRYPTED type (T-179), and installing `tools` into a new app (T-170).
