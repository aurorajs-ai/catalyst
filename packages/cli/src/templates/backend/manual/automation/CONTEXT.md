# Automation

## Purpose

Workflow capabilities offered to every other bounded context: a configurable state machine and a generic rules engine, two engines of the same workflow capability.

## Modules

| Module | Responsibility |
|--------|----------------|
| state-machine-machine | One row per consuming entity (`entityType`, unique) and the scope that owns its categories, states, transitions and history. Created only by the consumer's boot registration; the client edits the `label` and can neither create nor delete a machine. |
| state-machine-category | Consumer-owned category codes per machine (for example `ENTRY`, `ERROR`), scoped to one machine so two machines may each declare their own. Created only by registration; the client edits `label` and `sort` and cannot create or delete a category. |
| state-machine-state | A machine's states: `code` and `machineId` fixed at creation, `name`, `color`, `sort` and category. Exactly one state per machine is initial (`isInitial`); `isMinimum` (`readOnly`, written only by registration) marks states the consumer's code depends on. |
| state-machine-transition | Allowed edges (from state, to state, `isAutomatic`), unique per edge and mode, with the authorized roles as a many-to-many to `iam/role` through the pivot `state-machine-transition-role` (declared inside this module's YAML). |
| state-machine-history | Append-only row per entry and per transition: machine, item, from state (null on entry), to state, account (null when automatic), mode and instant. Only read operations are exposed. |
| rules-engine-entity | One row per consuming entity (`entityType`, unique): the scope that owns its fields, action types and rules. Created only by the consumer's boot registration; the client edits the `label` and can neither create nor delete an entity. |
| rules-engine-field | Comparable fields of one entity (`code` unique within the entity), the catalog a condition picks from. Created only by registration, where each code is bound to its resolver and declares its `valueType` (`TEXT`, `NUMBER`, `OPTIONS`, `REFERENCE` or `BOOLEAN`, `readOnly`, rewritten on boot when the code changes); the client edits `label` only. |
| rules-engine-operator | Global catalog of comparison operators (`EXISTS`, `NOT_EXISTS`, `EQUALS`, `NOT_EQUALS`, `IN`, `NOT_IN` and any a consumer registers), with `valueKind` (`NONE`, `SINGLE` or `LIST`, `readOnly`) and `valueTypes` (the field value types the operator accepts, `readOnly`, rewritten on boot when the declaration changes). Created only by registration; the client edits `label` only. |
| rules-engine-action-type | Action types of one entity (`code` unique within the entity), including `MOVE_TO_STATE` when the entity opted in. Created only by registration, where each code is bound to its handler; `parameters` (jsonb, `readOnly`, `NULL` when the action takes none) holds the declaration of its typed parameters (code, label, type, required), never foreign ids, and follows the code on every boot; the client edits `label` only. |
| rules-engine-definition | A decision table of one entity (fixed at creation): `name`, `sort` (position among the definitions of its entity) and its columns and rows. Written only through the save, reorder and delete operations; deleting it deletes its columns, rows, cells and generated rules in one transaction. |
| rules-engine-definition-column | A condition column (field, operator and an optional list of `allowedValues`) or an action column (action type) of a definition; `kind` is fixed at creation and `sort` is the column order. Written only through the save operation. |
| rules-engine-definition-row | A row of a definition: `isActive`, `isStopsEvaluation` (the rule it generates ends the evaluation when it matches) and `sort`. Each row generates exactly one rule. Written only through the save and row-reorder operations. |
| rules-engine-definition-cell | The value of one row in one column, unique per (row, column): `value` for a condition column, `parameters` (codes only) for an action column. An absent cell means any value (condition) or no action. Written only through the save operation. |
| rules-engine-rule | A rule of one entity generated from one row: the definition's `name`, a derived numeric `priority`, the row's `isActive` and `isStopsEvaluation`, and the links `definitionId` and `definitionRowId` (unique). Read-only through the API; no admin screen. |
| rules-engine-condition | A condition of a generated rule: field, operator and a value, one per present condition cell. Read-only through the API; no admin screen. |
| rules-engine-action | An action of a generated rule: action type, `parameters` and `sort` (the position of its column among the action columns), one per present action cell. Read-only through the API; no admin screen. |

## State machine capability

A consuming entity gets a lifecycle whose states and transitions live in editable tables. The
consumer declares its entity, categories and minimum states in code; the client edits everything
else without a deploy. The machine only answers "is this edge allowed for this caller" and records
it: retry counting, scheduling, notices and concurrency on the consumer's row stay in the consumer.

- **Ports** (tokens exported by `BridgesModule`, adapters in `@bridges/automation/state-machine/`):
  `AUTOMATION_STATE_MACHINE_REGISTRAR` (`register`), `AUTOMATION_STATE_MACHINE_TRANSITIONER` (`enter`,
  `transition`) and `AUTOMATION_STATE_MACHINE_READER` (`findStateByCode`). A consumer never imports
  `automation` application code.
- **Registration.** On every boot the machine, each declared category and each declared minimum
  state are found by code and created when missing; an existing row is never updated, so client
  edits survive. The initial configuration (other states, transitions, transition roles) is seeded
  only on the boot that creates the machine, in one transaction. A malformed declaration (not
  exactly one initial state, duplicate codes, unknown category or state code) fails boot naming the
  entry and writes nothing. A minimum state added to the declaration later is created not initial.
- **Guards** live in the generated handlers of each module, so the admin screens and the ports
  share them: a state's category and a transition's two states belong to the row's own machine; a
  minimum state cannot be deleted or change category (name and color stay editable); marking a state
  initial clears the previous initial in the same transaction, and the initial state can be neither
  unflagged nor deleted.
- **Transitions.** A transition runs only when the row (from, to, mode) exists. A manual one needs
  an account holding one of the row's roles; a manual row with no roles runs for nobody
  (fail-closed). An automatic one ignores roles and records no account. The consumer passes its
  STORED state as `from`, so a stale request is rejected when that edge does not exist. A
  non-initial state with no incoming transition is unreachable: there is no "reserved" flag.
- **Consumer contract.** The consumer stores its state as a `stateId` relation to
  `automation/state-machine-state` declared `readOnly: true`, sets it through `enter` on create and
  moves it only through `transition`, inside the same transaction as the history row. Filtering a
  listing by category is a query DSL relation predicate,
  `where: { state: { category: { code: { in: [...] } } } }`; no category-specific filter code exists.
- **Live example.** `cliter/fixture/stateful-item` exercises the whole capability, covered by
  `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts`.

## Rules engine capability

A consuming entity gets rules that the client authors as decision tables, without a deploy. They accumulate: every matching rule runs, until one flagged to stop ends the evaluation. The consumer declares in code what is comparable (fields) and what can be done
(actions). The engine knows no concrete field or action:
the only action it provides is `MOVE_TO_STATE`, and only for an entity that opts in. It persists no
result and keeps no log.

- **Ports** (tokens exported by `BridgesModule`, adapters in `@bridges/automation/rules-engine/`):
  `AUTOMATION_RULES_ENGINE_REGISTRAR` (`registerEntity`, `registerOperator`) and
  `AUTOMATION_RULES_ENGINE_EVALUATOR` (`evaluate`). A consumer never imports `automation`
  application code. The evaluation core is `automationRulesEngineRun` in `@app/automation/shared`,
  free of Nest and of the database.
- **Registration.** On every boot the entity, each declared field and each declared action type are
  found by code and created when missing. For an existing field or action type only the metadata the
  code owns (the field's `valueType`, the action type's `parameters`) is rewritten, and only when it
  differs from the declaration; a label is never touched and no row is ever deleted, so a client
  label survives and a code the declaration dropped stays in the catalog with its last metadata.
  The four built-in operators go through the same `registerOperator` path any consumer uses. An
  empty or duplicated code, a missing or unknown value type, an options type without a resolver (or
  any other type with one), a duplicated parameter code, or a consumer action using the reserved
  `MOVE_TO_STATE`, fails boot naming the entity and the entry before any write; registering the same
  `entityType` or operator code twice in one process fails boot.
- **Typed vocabulary.** A field declares a `valueType`; an action declares `parameters`, each with a
  code (unique within the action), a label, a type (the value types except `BOOLEAN`, plus `MULTILINE_TEXT`, a text whose line breaks are part of the value, and `EMAIL_LIST`) and a required
  flag. A field or parameter of type `OPTIONS` or `REFERENCE` declares an options resolver, which
  answers `{ code, label }` pairs for a search text or for a list of codes; the other types declare
  none. Values and parameters store codes, never foreign ids. The resolver lives in the in-memory
  registry; the catalog stores only the types, so a client can render one control per parameter
  without reading code.
- **Options query.** `automationGetOptionsRulesEngineEntity` (GraphQL) and
  `POST automation/rules-engine-entity/get-options` (REST), behind `automation.rulesEngineEntity.get`,
  return the options of one field, or of one parameter of one action type, of an entity: at most 50
  `{ code, label }` pairs, filtered by a search text or resolved from stored codes. The target is
  looked up in the entity's catalog, then in the running registration, then by type; a code that is
  foreign, unknown, not registered in the running process, or of a type without options is rejected
  with a translated error. `MOVE_TO_STATE`'s `stateCode` offers the states of the entity's machine.
  Nothing in the catalog or in a resolver is a foreign aggregate id.
- **Decision tables.** Four modules hold a table: a definition (one entity, a name and a position),
  its columns (condition or action), its rows and the cells where a row meets a column. Saving a
  definition makes the persisted rules equal to its rows: one rule per row (`definitionId`,
  `definitionRowId`), one condition per present condition cell, one action per present action cell
  in column order. A row carries `isActive` and `isStopsEvaluation`, both copied to its rule. A free
  rule is a one-row definition. Three operations write them, each in one transaction:
  `automationSaveRulesEngineDefinition` (the whole definition, client-generated ids, rejected as a
  whole), `automationReorderRulesEngineDefinition` (the complete ordered list of the definitions of
  an entity) and `automationReorderRulesEngineDefinitionRow` (the complete ordered list of the rows
  of a definition), plus the delete of a definition (`automationDeleteRulesEngineDefinitionById`), which cascades. They are the only door to
  rules, conditions and actions: those three modules expose reads and no screen, and their frontend
  is never regenerated.
- **Priority.** The priority of every generated rule is derived from the position of its definition
  among those of the entity and the position of its row inside it, renumbered for the whole entity in
  steps of 10 by every save, delete and reorder: all rows of the first definition run before any row
  of the second, and interleaving is expressed by another definition placed where it must run. Rules
  of another entity are never touched.
- **Permissions.** Structure (the name, the columns, the order of the definitions, creating and
  deleting a definition) needs `automation.rulesEngineDefinition.update`; rows (their cells, active
  flag, stop flag and order) need `automation.rulesEngineDefinitionRow.update`. A save is accepted only when the
  account holds the permission of every part it changes; deleting a column also deletes its cells
  under the structure permission alone. A caller without a valid token gets 401.
- **Admin panel.** The client composes the decision tables in a hand-written panel, not in
  generated screens: a list page (`rules-engine-definition/features/rules-engine-definition-panel.page.ts`)
  reads and orders the definitions of one entity, and a detail page
  (`rules-engine-definition/features/rules-engine-definition-detail.page.ts`) composes one
  definition: its structure (name, condition columns, then action columns) apart from its rows,
  saved with one Save. The four definition modules have no generated frontend.
- **Evaluation.** `evaluate(entityType, item, options)` reads the active rules of the entity on every
  call and processes them one at a time by ascending `priority`, ties by creation order (`rowId`).
  A rule matches when every condition holds (no conditions: always); its actions run one at a time by
  ascending `sort`, then `rowId`, before the next rule is looked at. An inactive rule is neither
  evaluated nor reported. The run is a single pass: a rule is never evaluated twice and an action
  never triggers a new evaluation. Every matching rule runs, except those after the first matching
  rule flagged `isStopsEvaluation`: that rule runs its actions, whether they succeed, fail or are
  absent, and then the call ends, across definitions. A flagged rule that does not match (or is
  inactive) stops nothing. The result carries `stoppedAtRuleId` (`null` when no rule stopped it) and
  omits the rules after the stop. Every call runs the actions of every matching rule it reaches again.
- **Facts.** A field's resolver runs at most once while no action runs. After every rule that ran at
  least one action, successful or not, the memoized facts are cleared, so a later rule resolves them
  again and sees the persisted effect. A field an action can change must therefore be resolved from
  persisted state with the `options` the engine passes, not from the in-memory item. A resolver that
  throws marks its conditions as errors and their rules do not match. Operators: a fact exists when
  it is neither null, undefined, an empty string nor an empty array; `EQUALS` compares the text form
  of a string, number or boolean exactly; `NOT_EQUALS` holds exactly when `EQUALS` does not.
- **Failure isolation.** Each action runs in its own savepoint of the evaluation transaction. An
  action that throws is rolled back alone, reported as failed with its message, and the remaining
  actions and the rules the evaluation reaches still run; a failure never cancels a stop. A code the catalog holds but the running code no longer registers is
  reported as an error naming it (a condition makes its rule not match; an action fails). Evaluating
  an `entityType` nobody registered throws.
- **Consumer contract.** The consumer registers at boot, calls `evaluate` when its own process
  decides, passing its transaction when it has one (without one, the engine opens its own), and logs
  the returned result if it needs a trace. An action handler succeeds by returning (optionally an
  output object) and fails by throwing.
- **`MOVE_TO_STATE`.** Opted in by declaring `stateMachine` (`readStateId`, `writeStateId`) in the
  registration. The action declares one required `OPTIONS` parameter, `stateCode`, and reads it from its parameters, moves the item through the state
  machine as an automatic transition from the item's stored state with no account, and has the
  consumer write its own `stateId` in the same savepoint as the history row. An item already in the
  target state succeeds with no history row; an unknown state or a rejected transition fails the
  action. Two moves in one evaluation each start from the state the previous one left.
- **Guards** run when a definition is saved, on its columns and cells, before any write: a column's
  field, operator and action type exist and belong to the entity of the definition; a column's
  operator declares its field's value type in `valueTypes`; a condition cell
  carries a value exactly when its operator takes one; a value matches its field's type (a `BOOLEAN`
  value is `true` or `false`) and allowed values; an action cell carries every required parameter, no unknown one, and each value matches its
  declared type (options and references are checked by code through the consumer's resolver).
  Rejections are translated errors.
- **Action context.** An action receives `entityType`, `item`, `parameters` (its row's jsonb, `{}`
  when it has none), `options` (the repository options of its own savepoint) and `facts`. Recipients,
  amounts and references are read from `parameters`; the engine resolves nothing else for the action.
- **Side effects.** An irreversible external effect (an e-mail, a call to SAP) is emitted after the
  evaluation's transaction commits, as an event, never inside an action: a savepoint cannot undo it
  and the consumer's transaction may still roll back. State-changing actions stay synchronous.
- **Live example.** `cliter/fixture/stateful-item` registers the `TEXT` fields `CODE` and `CHANNEL`,
  the `OPTIONS` field `STATE`, the actions `FORWARD` (`recipients`, an `EMAIL_LIST`), `HOLD` (`days`, a
  `NUMBER`), `ASSOCIATE_PARTNER` (`partnerCode`, a `REFERENCE`) and `FAIL`, and `MOVE_TO_STATE`, covered by
  `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts`, which authors every rule as a
  decision table.

## Dependencies

- **Uses**: `iam` (the `role` aggregate, through the declarative pivot `state-machine-transition-role` only: a generated cross-BC relation, no behavioral port and no import of `iam` code). The rules engine's `MOVE_TO_STATE` uses the state machine of this same bounded context through its reader and transitioner ports.
- **Used by**: `fixture` (`stateful-item`); any bounded context that adopts a configurable lifecycle or the rules engine
