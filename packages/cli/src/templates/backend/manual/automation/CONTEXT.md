# Automation

## Purpose

Workflow capabilities offered to every other bounded context: a configurable state machine and a generic rules engine, two engines of the same workflow capability.

## Modules

| Module | Responsibility |
|--------|----------------|
| state-machine-machine | One row per consuming entity and state field (`entityType` + `field`, unique together; BR-AUTOMATION-STATE-MACHINE-009) and the scope that owns its categories, states, transitions and history. An entity may have several, one per field. Rows come from the consumer's boot registration, never from the client (BR-AUTOMATION-STATE-MACHINE-006); the screen edits the `label`. |
| state-machine-category | Consumer-owned category codes per machine (for example `ENTRY`, `ERROR`), scoped to one machine so two machines may each declare their own. Rows come from registration (BR-AUTOMATION-STATE-MACHINE-006); the screen edits `label` and `sort`. |
| state-machine-state | A machine's states: `code` and `machineId` fixed at creation, `nameI18n` (the name per language of the panel; embedded jsonb with the derived `translatedLocales` and `nameI18nSearchText`), `color`, `sort` and category. `isInitial` marks the initial state (BR-AUTOMATION-STATE-MACHINE-002); `isMinimum` (`readOnly`, written only by registration) marks states the consumer's code depends on (BR-AUTOMATION-STATE-MACHINE-001). |
| state-machine-transition | Allowed edges (from state, to state, `isAutomatic`) with the authorized roles as a many-to-many to `iam/role` through the pivot `state-machine-transition-role` (declared inside this module's YAML). Edge ownership: BR-AUTOMATION-STATE-MACHINE-006; execution and roles: BR-AUTOMATION-STATE-MACHINE-003. |
| state-machine-history | Append-only row per entry and per transition: machine, item, from state (null on entry), to state, account (null when automatic), mode and instant. Only read operations are exposed (BR-AUTOMATION-STATE-MACHINE-004). |
| rules-engine-entity | One row per consuming entity (`entityType`): the scope that owns its fields, action types and rules. Rows come from the consumer's boot registration, not from the client (BR-AUTOMATION-RULES-ENGINE-024); the screen edits the `label`. |
| rules-engine-field | Comparable fields of one entity (`code`), the catalog a condition picks from. Created by registration, where each code is bound to its resolver and declares its `valueType` (`TEXT`, `NUMBER`, `OPTIONS`, `REFERENCE` or `BOOLEAN`) and whether it is a line field (`isLine`, BR-AUTOMATION-RULES-ENGINE-018); both are `readOnly` and rewritten on boot when the declaration changes (BR-AUTOMATION-RULES-ENGINE-024). The screen edits `label` only. |
| rules-engine-operator | Global catalog of comparison operators (`EXISTS`, `NOT_EXISTS`, `EQUALS`, `NOT_EQUALS`, `IN`, `NOT_IN` and any a consumer registers), with `valueKind` (`NONE`, `SINGLE` or `LIST`) and `valueTypes` (the field value types the operator accepts), both `readOnly` and rewritten on boot (BR-AUTOMATION-RULES-ENGINE-024). The screen edits `label` only. |
| rules-engine-action-type | Action types of one entity (`code`), including `MOVE_TO_STATE` when the entity opted in. Created by registration, where each code is bound to its handler; `parameters` (jsonb, `readOnly`, `NULL` when the action takes none) holds the declaration of its typed parameters (code, label, type, required) and follows the code on every boot (BR-AUTOMATION-RULES-ENGINE-024). The screen edits `label` only. |
| rules-engine-definition | A decision table of one entity (fixed at creation): `name`, `sort` (position among the definitions of its entity) and its columns and rows. Written only through the save, reorder and delete operations; the delete cascades to its columns, rows, cells and generated rules (BR-AUTOMATION-RULES-ENGINE-013). |
| rules-engine-definition-column | A condition column (field, operator and an optional list of `allowedValues`) or an action column (action type) of a definition; `kind` is fixed at creation and `sort` is the column order. Written only through the save operation. |
| rules-engine-definition-row | A row of a definition: `isActive`, `isStopsEvaluation` (BR-AUTOMATION-RULES-ENGINE-028) and `sort`. Each row generates one rule (BR-AUTOMATION-RULES-ENGINE-021). Written only through the save and row-reorder operations. |
| rules-engine-definition-cell | The value of one row in one column: `value` or `values` for a condition column, `parameters` (codes only) for an action column. An absent cell means any value (condition) or no action (BR-AUTOMATION-RULES-ENGINE-021). Written only through the save operation. |
| rules-engine-rule | A rule of one entity generated from one row: the definition's `name`, a derived numeric `priority` (BR-AUTOMATION-RULES-ENGINE-014), the row's `isActive` and `isStopsEvaluation`, and the links `definitionId` and `definitionRowId`. Read-only through the API; no admin screen. |
| rules-engine-condition | A condition of a generated rule: field, operator and a value, one per present condition cell. Read-only through the API; no admin screen. |
| rules-engine-action | An action of a generated rule: action type, `parameters` and `sort` (the position of its column among the action columns), one per present action cell. Read-only through the API; no admin screen. |
| rules-engine-decision | Append-only record of every `evaluate` call, written by the engine inside the evaluation's transaction: entity, consumer item (`itemId`, soft reference), account, `contentHash` of the active rules loaded, `stoppedAtRuleId`, the `facts` resolved in the step and a frozen `rules` snapshot (every evaluated rule with its conditions and actions). Only read operations are exposed, and the only permissions of the module are `automation.rulesEngineDecision.access` and `get`; migration `0007_delete_automation_rules_engine_decision_write_permissions` deletes the old `create`, `update`, `upsert` and `delete` rows from existing databases. Kept after the item is deleted. No admin screen. |

## State machine capability

A consuming entity gets a lifecycle whose states and transitions live in editable tables. The
consumer declares its entity, categories and minimum states in code; the client edits everything
else without a deploy. The machine only answers "is this edge allowed for this caller" and records
it: retry counting, scheduling, notices and concurrency on the consumer's row stay in the consumer.

- **Ports** (tokens exported by `BridgesModule`, adapters in `@bridges/automation/state-machine/`):
  `AUTOMATION_STATE_MACHINE_REGISTRAR` (`register`), `AUTOMATION_STATE_MACHINE_TRANSITIONER` (`enter`,
  `transition`) and `AUTOMATION_STATE_MACHINE_READER` (`findStateByCode`). A consumer never imports
  `automation` application code.
- **Machine identity.** A machine is identified by `entityType` + `field`, where `field` is the
  column of the consuming entity that stores that machine's state. The registrar, the reader and the
  transitioner all receive `field`, and the consumer always declares it: there is no default. One
  entity can register two machines on different fields, and a transition in one does not change the
  other: BR-AUTOMATION-STATE-MACHINE-009.
- **Registration.** `register` runs on every boot and seeds the initial configuration only on the
  boot that creates the machine: BR-AUTOMATION-STATE-MACHINE-010 (idempotence, the malformed
  declaration that fails boot) and BR-AUTOMATION-STATE-MACHINE-002 (the initial state).
- **State names.** A state name is stored per language (`nameI18n`) and is editable per language on
  the state screen, for the states the client creates as well as the declared ones. The declaration
  carries each declared name in every product language; seeding is insert-only, so a name the client
  edited is never overwritten, and the migration gave existing rows their languages. Readers resolve
  the name with the panel language; the transitioner error resolves it with the fallback language of
  the system, then the state `code`. Rule: BR-AUTOMATION-STATE-MACHINE-008, which extends
  BR-AUTOMATION-STATE-MACHINE-003 and BR-AUTOMATION-STATE-MACHINE-005 (superseded by
  BR-AUTOMATION-STATE-MACHINE-010).
- **Guards** live in the generated handlers of each module, so the admin screens and the ports
  share them: BR-AUTOMATION-STATE-MACHINE-001 (minimum states), BR-AUTOMATION-STATE-MACHINE-002
  (initial state) and BR-AUTOMATION-STATE-MACHINE-006 (machine ownership).
- **Transitions.** Execution, roles and the fail-closed manual mode: BR-AUTOMATION-STATE-MACHINE-003.
  The consumer passes its STORED state as `from`, so a stale request is rejected when that edge does
  not exist. A non-initial state with no incoming transition is unreachable: there is no "reserved"
  flag.
- **Consumer contract.** The consumer stores each machine's state in the column it declares as the
  machine's `field` (`stateId` in the current consumers), a relation to
  `automation/state-machine-state` declared `readOnly: true` (BR-AUTOMATION-STATE-MACHINE-011), sets
  it through `enter` on create and moves it only through `transition`, inside the same transaction as
  the history row (BR-AUTOMATION-STATE-MACHINE-004). Filtering a listing by category is a query DSL
  relation predicate, `where: { state: { category: { code: { in: [...] } } } }`; no category-specific
  filter code exists.
- **Adopting it.** The step-by-step guide is the backend skill `catalyst-automation`
  (`backend/.claude/skills/catalyst-automation/SKILL.md`).

## Rules engine capability

A consuming entity gets rules that the client authors as decision tables, without a deploy. The
consumer declares in code what is comparable (fields) and what can be done (actions). The engine
knows no concrete field or action: the only action it provides is `MOVE_TO_STATE`, and only for an
entity that opts in (BR-AUTOMATION-RULES-ENGINE-009). It records every evaluation as one decision
row (`rules-engine-decision`). Matching rules accumulate, a flagged row ends the collection of
rules (BR-AUTOMATION-RULES-ENGINE-027), and their actions are applied afterwards.

- **Ports** (tokens exported by `BridgesModule`, adapters in `@bridges/automation/rules-engine/`):
  `AUTOMATION_RULES_ENGINE_REGISTRAR` (`registerEntity`, `registerOperator`) and
  `AUTOMATION_RULES_ENGINE_EVALUATOR` (`evaluate`). A consumer never imports `automation`
  application code. The evaluation core is `automationRulesEngineRun` in `@app/automation/shared`,
  free of Nest and of the database.
- **Registration.** What `registerEntity` and `registerOperator` write, rewrite and never touch, and
  the declarations that fail boot before any write: BR-AUTOMATION-RULES-ENGINE-024. The six built-in
  operators go through the same `registerOperator` path any consumer uses
  (`automation-rules-engine-built-in-operators.registration.ts`).
- **Typed vocabulary.** A field declares a `valueType`; an action declares `parameters`, each with a
  code, a label, a type (the value types except `BOOLEAN`, plus
  `MULTILINE_TEXT`, a text whose line breaks are part of the value, and `EMAIL_LIST`) and a required
  flag. A field or parameter of type `OPTIONS` or `REFERENCE` declares an options resolver, which
  answers `{ code, label }` pairs for a search text or for a list of codes; the other types declare
  none. Values and parameters store codes (BR-AUTOMATION-RULES-ENGINE-029). The resolver lives in the
  in-memory registry; the catalog stores only the types, so a client can render one control per
  parameter without reading code.
- **Options query.** `automationGetOptionsRulesEngineEntity` (GraphQL) and
  `POST automation/rules-engine-entity/get-options` (REST) return the options of one field, or of one
  parameter of one action type, of an entity: at most 50 `{ code, label }` pairs, filtered by a search
  text or resolved from stored codes. The target is looked up in the entity's catalog, then in the
  running registration, then by type. `MOVE_TO_STATE`'s `stateCode` offers the states of every machine
  bound to the entity, as `field:code` labelled `<machine label>: <state name>`.
- **Decision tables.** Four modules hold a table: a definition (one entity, a name, an optional multiline description and a position; the description is documentation only and is not copied to the generated rules),
  its columns (condition or action), its rows and the cells where a row meets a column. What saving
  writes and how rows become rules, conditions and actions: BR-AUTOMATION-RULES-ENGINE-021,
  BR-AUTOMATION-RULES-ENGINE-013 and BR-AUTOMATION-RULES-ENGINE-028. Three operations write them, each
  in one transaction: `automationSaveRulesEngineDefinition` (the whole definition, client-generated
  ids, rejected as a whole), `automationReorderRulesEngineDefinition` (the complete ordered list of the
  definitions of an entity) and `automationReorderRulesEngineDefinitionRow` (the complete ordered list
  of the rows of a definition), plus the delete of a definition
  (`automationDeleteRulesEngineDefinitionById`). The rules, conditions and actions modules expose reads
  and no screen, and their frontend is never regenerated.
- **Priority.** Derived from the position of the definition and of the row, renumbered for the whole
  entity by every save, delete and reorder: BR-AUTOMATION-RULES-ENGINE-014.
- **Permissions.** Structure and rows are authorized apart: BR-AUTOMATION-RULES-ENGINE-016.
- **Admin panel.** The client composes the decision tables in a hand-written panel, not in
  generated screens: a list page (`rules-engine-definition/features/rules-engine-definition-panel.page.ts`)
  reads and orders the definitions of one entity, and a detail page
  (`rules-engine-definition/features/rules-engine-definition-detail.page.ts`) composes one
  definition: its structure (name, condition columns, then action columns) apart from its rows,
  saved with one Save. The four definition modules have no generated frontend.
- **Evaluation.** `evaluate(entityType, item, options)` reads the active rules of the entity on every
  call and is one step with two phases: COLLECT evaluates the rules by priority against a frozen view
  of the facts and runs no action, then APPLY runs the actions of the collected rules in order. No
  condition sees the effect of an action of the same call; a later step is another `evaluate` call.
  Order, matching, stop and single pass are BR-AUTOMATION-RULES-ENGINE-027,
  BR-AUTOMATION-RULES-ENGINE-032 and BR-AUTOMATION-RULES-ENGINE-034. An action may declare the action
  types that exclude it (`excludes`, BR-AUTOMATION-RULES-ENGINE-033): when one of them is collected in the same call it does not run
  and is reported `excluded`; the engine infers no exclusion. The result carries
  `stoppedAtRuleId` (`null` when no rule stopped it).
- **Facts.** Resolved facts are memoized for the whole step and never cleared or
  refreshed within it (BR-AUTOMATION-RULES-ENGINE-032); line fields: BR-AUTOMATION-RULES-ENGINE-018; `IN` and `NOT_IN`:
  BR-AUTOMATION-RULES-ENGINE-019. A field an action can change must be resolved from persisted state
  with the `options` the engine passes, not from the in-memory item: that is what a later step sees.
- **Failure isolation.** Each action runs in its own savepoint of the evaluation transaction
  (BR-AUTOMATION-RULES-ENGINE-004); a code the catalog holds but the running code no longer registers
  is reported as an error (BR-AUTOMATION-RULES-ENGINE-005).
- **Consumer contract.** The consumer registers at boot, calls `evaluate` when its own process
  decides, passing its transaction when it has one (without one, the engine opens its own) and the
  account that caused the evaluation; it writes no record of its own, because the engine records every
  evaluation and the consumer reads it by entity and item. An action handler succeeds by returning (optionally an
  output object) and fails by throwing.
- **`MOVE_TO_STATE`.** Opted in by declaring `stateMachines` in the registration: one binding
  (`field`, `readStateId`, `writeStateId`) per state field, so an entity with two machines binds both.
  The action declares one required `OPTIONS` parameter, `stateCode`, whose value is `field:code`
  (split on the first `:`); the field picks the machine and the consumer writes that column in the
  same savepoint as the history row. Behavior: BR-AUTOMATION-RULES-ENGINE-031.
- **Guards** run when a definition is saved, on its columns and cells, before any write:
  BR-AUTOMATION-RULES-ENGINE-023, BR-AUTOMATION-RULES-ENGINE-026 and
  BR-AUTOMATION-RULES-ENGINE-029. Rejections are translated errors.
- **Action context.** An action receives `entityType`, `item`, `parameters` (its row's jsonb, `{}`
  when it has none), `options` (the repository options of its own savepoint) and `facts`. Recipients,
  amounts and references are read from `parameters`; the engine resolves nothing else for the action.
- **Side effects.** An irreversible external effect (an e-mail, a call to an external system) is
  emitted after the evaluation's transaction commits, as an event, never inside an action: a
  savepoint cannot undo it and the consumer's transaction may still roll back. State-changing actions
  stay synchronous.
- **Adopting it.** The step-by-step guide is the backend skill `catalyst-automation`
  (`backend/.claude/skills/catalyst-automation/SKILL.md`).

## Dependencies

- **Uses**: `iam` (the `role` aggregate, through the declarative pivot `state-machine-transition-role` only: a generated cross-BC relation, no behavioral port and no import of `iam` code). The rules engine's `MOVE_TO_STATE` uses the state machine of this same bounded context through its reader and transitioner ports.
- **Used by**: any bounded context that adopts a configurable lifecycle or the rules engine, through the ports of `BridgesModule`.
