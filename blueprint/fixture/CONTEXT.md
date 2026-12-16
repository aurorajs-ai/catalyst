# Fixture

## Purpose

This bounded context exists only to prove Aurora Catalyst framework capabilities end to end. It
carries **no business logic** — it is not a domain a real installation would ever ship, and no
other bounded context may depend on it. Today it is the live proof of the `hasCustomFields`
capability (write path, required semantics, filtering, boot registration, and the generated
frontend form/list wiring), of the `automation` configurable state machine (boot registration, entry,
manual and automatic transitions, role authorization, history, category filter) and of the
`automation` rules engine (boot registration, operators, priority order, cumulative evaluation,
failure isolation, `MOVE_TO_STATE`, typed fields and action parameters, the options query), covered by `backend/test/acceptance/fixture/`.

## Modules

| Module | Responsibility |
|--------|----------------|
| custom-field-parent | `i18nStrategy: table` aggregate with `hasCustomFields: true`. Proves the table-strategy i18n path (the `common/country` module is the pilot) alongside custom fields, and hosts `children` through the `grid-elements-manager` widget. |
| stateful-item | Aggregate adopting the `automation` state machine and rules engine with no business logic: `code`, a nullable `channel` and a `readOnly` `stateId` relation to `automation/state-machine-state`. A boot provider (`@app/fixture/shared/services/fixture-state-machine.registration.ts`) registers its machine; the create handler enters it and the `transition` operation (`additionalApis`) moves it, both through the `AUTOMATION_STATE_MACHINE_TRANSITIONER` token inside one transaction. A second boot provider (`@app/fixture/shared/services/fixture-rules-engine.registration.ts`) registers it in the rules engine through `AUTOMATION_RULES_ENGINE_REGISTRAR`. Two `readOnly` columns, `quantity` and `photo`, are written only by the `resolve` operation (`additionalApis`, GraphQL multipart and REST multipart): it validates a positive whole quantity and a JPEG, PNG or WebP file of at most 10 MB by its bytes, stores the photo as private through `STORAGE_ACCOUNT_FILE_MANAGER`, and in one transaction moves the item to `READY` through the transitioner port and saves both fields; a failure deletes the stored photo. It is the server side of the mobile reference process (`mobile/`). Every read of the item returns `photo.url` signed through `STORAGE_ACCOUNT_SIGNED_URL`, never the stored unsigned reference. |
| custom-field-child | Non-i18n aggregate with `hasCustomFields: true`, edited both directly and through the parent's embedded grid (`front.embedSupport: true`, `front.detailMode: dialog`). Proves the plain (no-i18n) path. |
| small-catalog-item | Target aggregate (`code`, `name`, `front.displayField: '{code} - {name}'`) seeded with 12 rows at boot. The relation hosts point at it from the `select` and `multiple-select` widgets, which render every row. |
| large-catalog-item | Same shape as `small-catalog-item`, seeded with 600 rows, so the search, async and grid widgets have more than one page to browse. |
| relation-host-view | Host with one field per relation widget in the default `view` detail mode: `select`, `multiple-select`, `search-select`, `multiple-search-select`, `async-search-select`, `async-multiple-search-select`, `grid-select-element` and `grid-select-multiple-elements`, each backed by a many-to-one FK or a many-to-many pivot (`relation-host-view-*-item`). The grid-multiple pivot keeps `get`, `createBatch` and `delete` on GraphQL only (REST excluded), because that widget reads and writes the pivot rows itself; every other operation is excluded. The pivot columns declare `avoidConstraint: true`, so no FK exists and deleting a host or a catalog row leaves its pivot rows in place. Host rows are never seeded. |
| relation-host-dialog | Same fields in `front.detailMode: dialog` (`dialogWidth: lg`), minus `grid-select-multiple-elements`, which the generator rejects in a dialog. Three pivots (`relation-host-dialog-*-item`). |

## Key facts

- **No business rules.** This BC has no `business-rules/` catalog and none is expected — there is
  no domain invariant to crystallize, only framework mechanics to demonstrate.
- **Nothing depends on it.** No other bounded context's YAML, code, or business rule may reference
  any `fixture/*` module. If a real dependency ever appears,
  that is a sign the entity has stopped being a fixture and belongs in a real BC instead.
- **Rules-engine declaration.** Fields `CODE` and `CHANNEL` (`TEXT`; `CHANNEL` is the nullable
  column, so `EXISTS` and `NOT_EXISTS` have something to tell apart) and `STATE` (`OPTIONS`: the code
  of the persisted state, read through the options the engine passes, with the states the fixture
  machine is seeded with as options). Actions, shaped like the PRD ones and free of side effects, each
  returning its parameters as output: `FORWARD` (required `EMAIL_LIST` parameter `recipients`),
  `HOLD` (required `NUMBER` parameter `days`) and `ASSOCIATE_PARTNER` (required `REFERENCE` parameter
  `partnerCode`, searched in a constant list of five fake partners kept in the registration file: no
  aggregate for them); `FAIL` (always throws) and the built-in `MOVE_TO_STATE`. No fixture code calls
  `evaluate`: the acceptance suite is the consumer.
- **UI footprint.** Generation adds seven admin menu entries (Custom Field Parents, Custom Field
  Children, Stateful Items, Small Catalog, Large Catalog, Relation Hosts (view) and (dialog)) and their permissions, exactly like any other generated module — nothing hand-wired.
- **Removal.** Deleting this bounded context means: delete `blueprint/fixture/`, the generated
  `backend/src/@app/fixture/` and `backend/src/@api/fixture/` trees, the generated
  `frontend/.../apps/fixture/` tree, `backend/test/acceptance/fixture/`, every fixture entry in
  `backend/src/project.composition.ts` (the `FixtureModule` import, the `fixtureSchema` /
  `fixtureRelations` spread and the `Fixture*FieldSchema` entries) and in
  `frontend/src/app/project.composition.ts`, the fixture entries of the backend specs
  `aurora-drizzle-schema.spec.ts` (import and `perBcSchemas`) and `aurora-field-schemas.spec.ts`
  (expected counts), and add a drizzle-kit migration that drops the seventeen fixture tables
  (`fixture_custom_field_parent`, its `_i18n` companion, `fixture_custom_field_child`, the two
  `*_custom_field_value` satellite tables, `fixture_stateful_item`, the two catalogs
  `fixture_small_catalog_item` and `fixture_large_catalog_item`, the two hosts
  `fixture_relation_host_view` and `fixture_relation_host_dialog`, and their seven
  `fixture_relation_host_*_item` pivots). The catalogs are filled by
  `backend/src/@app/fixture/shared/services/fixture-catalog.seeder.ts` (one empty-table gate per
  catalog, one transaction), registered in `fixture.module.ts`; delete it with `shared/`. Removing `stateful-item`
  also means deleting `backend/src/@app/fixture/shared/` (the registration provider), its
  `FixtureStateMachineRegistration` and `FixtureRulesEngineRegistration` entries in
  `fixture.module.ts`, its `fixtureStatefulItem` cross-BC relation in `backend/src/project.composition.ts`,
  its `CROSS_BC_INVENTORY` pin in `aurora-drizzle-schema.spec.ts`, `state-machine-capability.e2e-spec.ts` and
  `rules-engine-capability.e2e-spec.ts`. The `FixtureStatefulItem` machine, its categories, states,
  transitions and history rows stay in the `automation` tables, because registration writes them there:
  delete them by hand (history first, since it references the states). The `FixtureStatefulItem`
  rules-engine entity, its fields and action types stay in the `automation` tables for the same
  reason, and so do the rules, conditions and actions configured on them: delete the rules'
  conditions and actions first, then the rules, then the catalog rows.

## Dependencies

- **Uses**: `tools` (custom-field definition/registration ports, consumed the same way any other
  `hasCustomFields` consumer does — through `TOOLS_CUSTOM_FIELD_DEFINITION_READER` and
  `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR`, never a direct import) and `automation` (the state machine
  through `AUTOMATION_STATE_MACHINE_REGISTRAR` and `AUTOMATION_STATE_MACHINE_TRANSITIONER`, the rules
  engine through `AUTOMATION_RULES_ENGINE_REGISTRAR`, plus a generated cross-BC relation from
  `stateful-item.stateId` to `automation/state-machine-state`).
- **Used by**: nothing. If you are about to add a dependency FROM another BC TO `fixture`, stop —
  that is the wrong direction; copy the pattern you need instead of depending on the fixture.
