## Why

The configurable state machine (T-133) lives in the `tools` bounded context, next to key-value,
migrations and procedures. On 2026-09-30, while exploring T-134 (generic rules engine), the owner
decided to group the state machine and the rules engine in a new bounded context `automation`: two
engines of one workflow capability. Moving it now costs the least: its only consumer is
`fixture/stateful-item`, and T-141 has not adopted it on the invoice yet.

## What Changes

A behavior-preserving move of the six state-machine modules from `tools` to a new `automation`
bounded context. The machine validates, authorizes and records exactly as before; only names and
locations change.

- **New BC `automation`** (owner-approved artifact, 2026-09-30): `blueprint/automation/` with its
  `CONTEXT.md` and the five state-machine YAMLs (the sixth module, the transition-role pivot, is
  declared inside the transition YAML), `backend/src/@app/automation/`,
  `backend/src/@api/automation/`, `backend/src/@bridges/automation/state-machine/`, and
  `frontend/src/app/domains/admin/apps/automation/`.
- **`tools` loses the six modules**: YAMLs, locks, backend and frontend code, seed permissions,
  navigation, routes, icons, i18n keys, relations, and the `CONTEXT.md` sections.
- **BREAKING (public surface)**: every name carrying the BC prefix moves from `tools` to
  `automation`:
  - tables `tools_state_machine_*` → `automation_state_machine_*`, **renamed** so the rows are
    kept;
  - permissions `tools.stateMachine*.*` → `automation.stateMachine*.*` (36 permissions);
  - GraphQL types and operations `ToolsStateMachine*` / `tools*StateMachine*` →
    `AutomationStateMachine*` / `automation*StateMachine*`;
  - REST paths `/tools/state-machine-*` → `/automation/state-machine-*`;
  - frontend routes `/tools/state-machine-*` → `/automation/state-machine-*`;
  - error keys `tools.error.stateMachine*` → `automation.error.stateMachine*`, backend and
    frontend.
- **BREAKING (cross-BC contract)**: the three ports move from `@bridges/tools/state-machine` to
  `@bridges/automation/state-machine`, and their tokens, interfaces and DTOs are renamed
  (`TOOLS_STATE_MACHINE_*` → `AUTOMATION_STATE_MACHINE_*`, `IToolsStateMachine*` →
  `IAutomationStateMachine*`). `fixture/stateful-item` is re-pointed to the new relation and
  tokens.
- **Permission purge**: a `--custom` migration deletes the 36 `tools.stateMachine*` permissions
  and their role links. The seeder creates the `automation` ones at boot.
- **Three manual steps of a new BC**: the i18n keys of relation columns, `perBcSchemas` and
  `CROSS_BC_INVENTORY` in the drizzle-schema spec, and the packager strip of the new BC.
- **Business rules**: `blueprint/tools/business-rules/state-machine.md` moves to
  `blueprint/automation/business-rules/state-machine.md`, with its frontmatter and its
  `Implementa`/`Tests` paths updated.
- **Documentation**: `blueprint/tools/CONTEXT.md`, `blueprint/fixture/CONTEXT.md`, the `catalyst-tools`
  skill and the two state-machine specs point to `automation`.

## Capabilities

### New Capabilities

None. The `automation` bounded context is a new home, not new behavior. Its placement is
specified as a requirement of the existing `state-machine` capability.

### Modified Capabilities

- `state-machine`: the machine is owned by the `automation` bounded context. Its tables,
  permissions, API names, routes and registration port change prefix, and its configuration and
  history survive the move.
- `state-machine-consumer`: a consumer relates its `stateId` to `automation/state-machine-state`
  and injects the `automation` port tokens.

## Business rules affected

The seven rules keep their meaning and move with their aggregates. No rule is derogated and none is
created, so the change needs no `/business-rules:promote`. Design decision D7 gives them new ids with
the same numbers.

- `BR-AUTOMATION-STATE-MACHINE-001` — mantiene (formerly `BR-TOOLS-STATE-MACHINE-001`; re-identified and relocated to `blueprint/automation/business-rules/` by D7)
- `BR-AUTOMATION-STATE-MACHINE-002` — mantiene (formerly `BR-TOOLS-STATE-MACHINE-002`; re-identified and relocated to `blueprint/automation/business-rules/` by D7)
- `BR-AUTOMATION-STATE-MACHINE-003` — mantiene (formerly `BR-TOOLS-STATE-MACHINE-003`; re-identified and relocated to `blueprint/automation/business-rules/` by D7)
- `BR-AUTOMATION-STATE-MACHINE-004` — mantiene (formerly `BR-TOOLS-STATE-MACHINE-004`; re-identified and relocated to `blueprint/automation/business-rules/` by D7)
- `BR-AUTOMATION-STATE-MACHINE-005` — mantiene (formerly `BR-TOOLS-STATE-MACHINE-005`; re-identified and relocated to `blueprint/automation/business-rules/` by D7)
- `BR-AUTOMATION-STATE-MACHINE-006` — mantiene (formerly `BR-TOOLS-STATE-MACHINE-006`; re-identified and relocated to `blueprint/automation/business-rules/` by D7)
- `BR-AUTOMATION-STATE-MACHINE-007` — mantiene (formerly `BR-TOOLS-STATE-MACHINE-007`; re-identified and relocated to `blueprint/automation/business-rules/` by D7)
- `BR-TOOLS-CUSTOM-FIELD-004` — mantiene (cited by the transition-authorization requirement; stays
  in `tools`)

## Harness rules applicable

- `HR-BRIDGES-002` COMPLY — the ports, adapters and bridge providers move from `@bridges/tools/` to
  `@bridges/automation/` and stay in supplier territory (open-host variant: `automation` is a
  platform-capability BC exactly as `tools` was). Both cross-BC persistence relations stay declared
  in `crossBcRelations`: `automation` transition → `iam` role, and `fixture` stateful item →
  `automation` state.
- `HR-MODULES-001` COMPLY — `@api/automation/automation.module.ts` is the generated composition
  root of a real new BC, not a shadow of `tools`. `ToolsModule` keeps no state-machine code.
- `HR-CODEGEN-001` COMPLY — the modules are regenerated under `automation`. Hand edits carried from
  `tools` are reconciled file by file, never by accepting `.origin` over a directory.
- `HR-BARRELS-002` COMPLY — the `@bridges/automation/state-machine` barrel exposes the contracts,
  and the adapters stay in their `adapters/` sub-barrel.
- `HR-BARRELS-004` COMPLY — consumers import through the port and module barrels, with explicit
  `/index.js` specifiers.
- `HR-PERSISTENCE-001` COMPLY — the guard handlers move unchanged, so their deltas still come from
  `Obj.diffAtomic`.
- `HR-FLOWS-001` COMPLY — no protocol flow is added. The fixture `transition` operation stays a
  generated `additionalApis` with one handler.
- `HR-ACL-001` COMPLY — renaming adds no `as unknown as` cast. The adapters keep mapping to their
  own DTOs.
- `HR-ARTIFACTS-001` COMPLY — the packager mirror is regenerated and committed, and it passes the
  drift gate.

## Impact

- **Backend**: 118 files under `@app/tools/state-machine-*` (107 generated, 11 hand-written), 114
  under `@api/tools/state-machine-*`, 20 under `@bridges/tools/state-machine/`, 3 bridge
  providers, the `tools-state-machine-bad-request` shared function, `tools.module.ts`,
  `tools.seed.ts`, `tools.relations.ts`, the `@app/tools` barrel, `bridges.module.ts`,
  `app.module.ts`, `@config/drizzle/aurora-drizzle-schema.ts` and `aurora-field-schemas.ts` with
  their specs, and `i18n/{en,es}/tools.json`. The `fixture` side: its module, the registration
  provider, the create and transition handlers, the DTO, the GraphQL schema and the field schema.
- **Database**: two new drizzle migrations, one that renames six tables and one `--custom` that
  purges the permissions. On the development database the move keeps 1 machine, 6 categories, 6
  states and 6 transitions, and the purge removes 36 permissions and 36 role links.
- **Frontend**: 63 files under `apps/tools/state-machine-*`, `tools.routes.ts`,
  `tools.navigation.ts`, `tools-icons.providers.ts`, `public/i18n/tools/{en,es}.json`, the
  navigation i18n, `aurora.types.ts`, and the `fixture/stateful-item` screens.
- **Tests**: 13 unit specs and 1 acceptance suite
  (`test/acceptance/fixture/state-machine-capability.e2e-spec.ts`) move or are re-pointed. None
  changes an assertion.
- **Tooling**: `scripts/packager/backend/application.mjs` and its import test, and the packager
  mirror under `packages/cli/src/templates/`.
- **Operations**: after the purge, roles hold no `automation.stateMachine*` permission until
  someone grants them (design decision D6).
