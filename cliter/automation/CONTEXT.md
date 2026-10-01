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
| rules-engine-field | Comparable fields of one entity (`code` unique within the entity), the catalog a condition picks from. Created only by registration, where each code is bound to its resolver; the client edits `label` only. |
| rules-engine-operator | Global catalog of comparison operators (`EXISTS`, `NOT_EXISTS`, `EQUALS`, `NOT_EQUALS` and any a consumer registers), with `requiresValue` (`readOnly`). Created only by registration; the client edits `label` only. |
| rules-engine-action-type | Action types of one entity (`code` unique within the entity), including `MOVE_TO_STATE` when the entity opted in. Created only by registration, where each code is bound to its handler; the client edits `label` only. |
| rules-engine-mailbox | A name and a unique email. Plain configuration the client administers without a deploy. |
| rules-engine-destination-code | A unique `code` and a name, grouped with mailboxes through a many-to-many relation. Plain configuration the client administers. |
| rules-engine-destination-code-mailbox | The pivot of that relation, declared inside the destination code's YAML. A mailbox deleted from its own screen leaves an orphan pivot row that resolves to nothing. |
| rules-engine-rule | A rule of one entity: `name`, numeric `priority`, `isActive`. The entity is fixed at creation; deleting a rule deletes its conditions and actions in the same transaction. |
| rules-engine-condition | A rule's condition: field, operator and a value. The field belongs to the entity of the rule; the value is required exactly when the operator takes one. Enforced by the create and update-by-id handlers. |
| rules-engine-action | A rule's action: action type, `parameters` (an opaque JSON object the engine never reads) and `sort`. The action type belongs to the entity of the rule, enforced by the handlers. |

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

A consuming entity gets cumulative rules whose conditions, actions and mail destinations live in
editable tables. The consumer declares in code what is comparable (fields) and what can be done
(actions); the client edits the rules without a deploy. The engine knows no concrete field or action:
the only action it provides is `MOVE_TO_STATE`, and only for an entity that opts in. It persists no
result and keeps no log.

- **Ports** (tokens exported by `BridgesModule`, adapters in `@bridges/automation/rules-engine/`):
  `AUTOMATION_RULES_ENGINE_REGISTRAR` (`registerEntity`, `registerOperator`) and
  `AUTOMATION_RULES_ENGINE_EVALUATOR` (`evaluate`). A consumer never imports `automation`
  application code. The evaluation core is `automationRulesEngineRun` in `@app/automation/shared`,
  free of Nest and of the database.
- **Registration.** On every boot the entity, each declared field and each declared action type are
  found by code and created when missing; an existing row is never updated or deleted, so a client
  label survives and a code the declaration dropped stays in the catalog. The four built-in
  operators go through the same `registerOperator` path any consumer uses. An empty or duplicated
  code, or a consumer action using the reserved `MOVE_TO_STATE`, fails boot naming the entity and
  the entry before any write; registering the same `entityType` or operator code twice in one process
  fails boot.
- **Evaluation.** `evaluate(entityType, item, options)` reads the active rules of the entity on every
  call and processes them one at a time by ascending `priority`, ties by creation order (`rowId`).
  A rule matches when every condition holds (no conditions: always); its actions run one at a time by
  ascending `sort`, then `rowId`, before the next rule is looked at. An inactive rule is neither
  evaluated nor reported. The run is a single pass: a rule is never evaluated twice and an action
  never triggers a new evaluation. Every call runs the actions of every matching rule again.
- **Facts.** A field's resolver runs at most once while no action runs. After every rule that ran at
  least one action, successful or not, the memoized facts are cleared, so a later rule resolves them
  again and sees the persisted effect. A field an action can change must therefore be resolved from
  persisted state with the `options` the engine passes, not from the in-memory item. A resolver that
  throws marks its conditions as errors and their rules do not match. Operators: a fact exists when
  it is neither null, undefined, an empty string nor an empty array; `EQUALS` compares the text form
  of a string, number or boolean exactly; `NOT_EQUALS` holds exactly when `EQUALS` does not.
- **Failure isolation.** Each action runs in its own savepoint of the evaluation transaction. An
  action that throws is rolled back alone, reported as failed with its message, and the remaining
  actions and rules still run. A code the catalog holds but the running code no longer registers is
  reported as an error naming it (a condition makes its rule not match; an action fails). Evaluating
  an `entityType` nobody registered throws.
- **Consumer contract.** The consumer registers at boot, calls `evaluate` when its own process
  decides, passing its transaction when it has one (without one, the engine opens its own), and logs
  the returned result if it needs a trace. An action handler succeeds by returning (optionally an
  output object) and fails by throwing.
- **`MOVE_TO_STATE`.** Opted in by declaring `stateMachine` (`readStateId`, `writeStateId`) in the
  registration. The action reads `stateCode` from its parameters, moves the item through the state
  machine as an automatic transition from the item's stored state with no account, and has the
  consumer write its own `stateId` in the same savepoint as the history row. An item already in the
  target state succeeds with no history row; an unknown state or a rejected transition fails the
  action. Two moves in one evaluation each start from the state the previous one left.
- **Destinations.** Every action receives a resolver: `findByCode(code)` returns the code and its
  distinct mailboxes, `findByField(fieldCode)` uses the text form of the memoized fact as the code;
  both return nothing when the code does not exist or the fact does not exist.
- **Guards** live in the generated handlers, so the admin screens and the API share them: a
  condition's field and an action's type belong to the entity of the rule, and a condition carries a
  value exactly when its operator takes one. Rejections are translated errors raised before any write.
- **Live example.** `cliter/fixture/stateful-item` registers fields `CODE`, `CHANNEL` and `STATE`,
  the actions `RECORD_DESTINATIONS` and `FAIL` and `MOVE_TO_STATE`, covered by
  `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts`.

## Dependencies

- **Uses**: `iam` (the `role` aggregate, through the declarative pivot `state-machine-transition-role` only: a generated cross-BC relation, no behavioral port and no import of `iam` code). The rules engine's `MOVE_TO_STATE` uses the state machine of this same bounded context through its reader and transitioner ports.
- **Used by**: `fixture` (`stateful-item`); any bounded context that adopts a configurable lifecycle or the rules engine
