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
| stateful-item | Aggregate adopting the `automation` state machine and rules engine with no business logic: `code`, a nullable `channel` and a `readOnly` `stateId` relation to `automation/state-machine-state`. A boot provider (`@app/fixture/shared/services/fixture-state-machine.registration.ts`) registers its machine; the create handler enters it and the `transition` operation (`additionalApis`) moves it, both through the `AUTOMATION_STATE_MACHINE_TRANSITIONER` token inside one transaction. A second boot provider (`@app/fixture/shared/services/fixture-rules-engine.registration.ts`) registers it in the rules engine through `AUTOMATION_RULES_ENGINE_REGISTRAR`. |
| custom-field-child | Non-i18n aggregate with `hasCustomFields: true`, edited both directly and through the parent's embedded grid (`front.embedSupport: true`, `front.detailMode: dialog`). Proves the plain (no-i18n) path. |

## Key facts

- **No business rules.** This BC has no `business-rules/` catalog and none is expected — there is
  no domain invariant to crystallize, only framework mechanics to demonstrate.
- **Nothing depends on it.** No other bounded context's YAML, code, or business rule may reference
  `fixture/custom-field-parent`, `fixture/custom-field-child` or `fixture/stateful-item`. If a real dependency ever appears,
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
- **UI footprint.** Generation adds three admin menu entries (Custom Field Parents, Custom Field
  Children, Stateful Items) and their permissions, exactly like any other generated module — nothing hand-wired.
- **Removal.** Deleting this bounded context means: delete `blueprint/fixture/`, the generated
  `backend/src/@app/fixture/` and `backend/src/@api/fixture/` trees, the generated
  `frontend/.../apps/fixture/` tree, `backend/test/acceptance/fixture/`, the two entries in
  `backend/src/@config/drizzle/aurora-drizzle-schema.ts`, the `FixtureModule` import in
  `backend/src/app.module.ts`, and add a drizzle-kit migration that drops the six fixture tables
  (`fixture_custom_field_parent`, its `_i18n` companion, `fixture_custom_field_child`, the two
  `*_custom_field_value` satellite tables, and `fixture_stateful_item`). Removing `stateful-item`
  also means deleting `backend/src/@app/fixture/shared/` (the registration provider), its
  `FixtureStateMachineRegistration` and `FixtureRulesEngineRegistration` entries in
  `fixture.module.ts`, its two entries in `aurora-drizzle-schema.ts` (`fixtureStatefulItem` and the
  `CROSS_BC_INVENTORY` pin), `state-machine-capability.e2e-spec.ts` and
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
