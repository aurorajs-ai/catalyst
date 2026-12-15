---
name: catalyst-automation
description: >
  How a bounded context ADOPTS the two engines of the `automation` BC: the configurable state machine
  (states, transitions, authorized roles, history for a consuming entity) and the rules engine
  (client-edited rules authored as decision tables: conditions on fields the consumer resolves,
  actions the consumer implements, optional `MOVE_TO_STATE`). Both are consumed through ports
  registered at boot, never by importing `automation` code. Trigger: whenever an entity needs a
  LIFECYCLE or STATE MACHINE (statuses, transitions, who may run them, history) editable without a
  deploy, or needs RULES (conditions and actions, "reglas", decision tables, priorities, typed
  parameters, options) the client configures — EVEN IF the user does not name the `automation` BC.
  Also fires on `automationSaveRulesEngineDefinition`, `rules-engine-definition`,
  `automation.rulesEngineDefinition.update`, `AUTOMATION_STATE_MACHINE_REGISTRAR`,
  `AUTOMATION_STATE_MACHINE_TRANSITIONER`, `AUTOMATION_STATE_MACHINE_READER`,
  `AUTOMATION_RULES_ENGINE_REGISTRAR`, `AUTOMATION_RULES_ENGINE_EVALUATOR`, `MOVE_TO_STATE`,
  `registerEntity`, `registerOperator`, `stateMachines`, the machine key
  `entityType` + `field`, a `readOnly` state relation (`stateId`) to
  `automation/state-machine-state`, and paths under `@app/automation/`, `@bridges/automation/` or
  `blueprint/automation/`. Does NOT cover the domain description (`blueprint/automation/CONTEXT.md`), the
  business rules (`blueprint/automation/business-rules/`), the generic cross-BC port mechanics
  (`catalyst-cross-bounded-context-ports`), nor the `tools` capabilities such as key-value or
  custom-fields (`catalyst-tools`).
license: MIT
metadata:
  author: aurora
  version: '1.3'
---

## When to Use

- An aggregate needs states, allowed transitions, role-gated transitions and history that the client
  edits with no deploy → **state-machine**.
- A client must configure "when X holds, do Y" for an entity, with priorities, typed action
  parameters and an optional state move → **rules-engine**, authored as decision tables.
- You are wiring a registration provider, calling `transition` / `evaluate`, or debugging why a rule
  did not see an effect: a rule never sees the effect of an action of the same `evaluate` call.

Read `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` first for the port and
adapter mechanics: this skill only adds what is specific to `automation`.

| You need…                                                        | Engine            | You provide                                  | You call                                      |
| ---------------------------------------------------------------- | ----------------- | -------------------------------------------- | --------------------------------------------- |
| A lifecycle for your aggregate, with history and role-gated moves | **state-machine** | Declaration of entity, categories, minimum states | `register` at boot, `enter` on create, `transition` per change |
| Client-configurable rules over your aggregate                     | **rules-engine**  | Fields (resolvers), actions (handlers), custom operators | `registerEntity` at boot, `evaluate` when your process decides |
| Rules that also move the item between states                      | both              | A `stateMachines` binding per state field in the rules registration | Nothing extra: `MOVE_TO_STATE` uses the machine's ports |

Both engines are ensured and consumed the same way: the **catalog lives in tables** the client edits,
the **implementation lives in your code**, and a **code** (a field code, an action code, a state code)
is the only link between them.

## What does NOT belong here

| Belongs elsewhere                                        | Where                                              |
| -------------------------------------------------------- | -------------------------------------------------- |
| What each `automation` module is and its domain rules    | `blueprint/automation/CONTEXT.md`                     |
| Business rules (`BR-AUTOMATION-*`)                       | `blueprint/automation/business-rules/`                |
| Why a port, where the adapter lives, the antipatterns    | `catalyst-cross-bounded-context-ports`             |
| Key-value, procedures, migrations, custom-fields         | `catalyst-tools`                                   |

---

## state-machine — a configurable lifecycle for a consuming entity

A state machine gives an aggregate states and transitions that live in tables the client edits with
no deploy. The consumer declares its entity, categories and minimum states in code; the machine
validates every transition, authorizes it by role and records a history row. Six modules in `automation`
(`state-machine-machine`, `-category`, `-state`, `-transition`, `-transition-role` pivot, `-history`)
carry the data and the admin screens; you consume it through three ports in
`backend/src/@bridges/automation/state-machine/ports/`, provided globally by `BridgesModule`.

### What belongs in the machine, and what does not

| Belongs in the machine | Does NOT belong in it |
| ---------------------- | --------------------- |
| States (code, name, color, sort, category, initial and minimum flags) | Retry counting, backoff, scheduling: the consumer's job decides WHEN to request a transition |
| Transitions (from, to, automatic or manual) and their authorized roles | Notices or side effects on entering a state |
| One append-only history row per entry and per transition | Deciding whether a transition SHOULD happen: the consumer's process, or the rules engine's `MOVE_TO_STATE` |
| Guards: same-machine rows, minimum states, one initial state | Concurrency control on the consumer's row: two concurrent transitions both read the same stored state and the later update wins; ordering is the consumer's job |

### Machine identity: `entityType` + `field`

A machine is identified by the pair `entityType` + `field` (unique together). `field` is the name of
the column of YOUR entity that stores that machine's state (`stateId` in the fixture and the
portal). You always declare it, in the registration and in every port call: the framework infers no
default, so a call without it does not compile. One entity can register several machines on
different fields (say `stateId` and `reviewStateId`), each with its own states, edges and history,
and a transition in one never touches the other or its column (BR-AUTOMATION-STATE-MACHINE-009).
Registering a pair that exists reuses that machine silently.

### The consumer contract

1. **YAML.** Declare the state column (`stateId` in the current consumers; use the same name as the
   machine's `field`; `type: id`, `nullable: false`, `readOnly: true`) with a many-to-one
   relationship to `AutomationStateMachineState` (`modulePath: automation/state-machine-state`,
   `field: state`, `avoidConstraint: true`). `readOnly` removes the key from every generated input and
   makes `@ApplySchema` reject it, so no generic create or update can move the state.
2. **Register at boot.** A provider implementing `OnApplicationBootstrap`, listed in the consumer
   module's `providers`, injects `AUTOMATION_STATE_MACHINE_REGISTRAR` and calls
   `register(declaration)` with `entityType`, `field`, `label`, `categories`, `minimumStates` and an optional
   `initialConfiguration` (other states, transitions, `roleIds`). Entity, categories and minimum
   states are ensured on every boot and never updated; the initial configuration is seeded once, when
   the machine did not exist. Exactly one state across minimum and configured states is `isInitial`;
   a malformed declaration (a blank `field` included) fails boot and writes nothing.
3. **Enter on create.** The create handler opens a transaction, calls
   `AUTOMATION_STATE_MACHINE_TRANSITIONER.enter(entityType, field, itemId, account, options)`, and
   persists the returned state id in the `field` column (through the create SERVICE, which accepts
   `readOnly` fields).
4. **Transition per change.** A YAML `additionalApis` operation (one handler shared by its resolver
   and controller) reads the item's STORED state, calls `transition(entityType, field, itemId,
   fromStateId, toStateId, isAutomatic, account, options)` and writes the new state only after
   the port accepts. Pass the transaction in `options.transaction` (`handlerMeta.repositoryOptions`)
   so the history row and the state change commit or roll back together. Forward the current
   account with `@CurrentAccount()` for manual transitions. `isAutomatic` skips the role check, so
   it is an in-process argument chosen by the consumer's code, never read from the payload: API
   callers always run a manual transition with their account, and an `additionalApis` input must
   not accept it (`fixture-transition-stateful-item.handler.ts` takes it as a trailing `options`
   argument that its resolver and controller never pass).
5. **Filter by category** with the query DSL, no dedicated code:
   `where: { state: { category: { code: { in: [...] } } } }`.

`AUTOMATION_STATE_MACHINE_READER.findStateByCode(entityType, field, code)` resolves a state (id,
code, name, color, `categoryCode`, `isInitial`) of the machine of that `entityType` + `field`, or
`null`.

### Semantics to know

- A transition runs only when the row (from, to, mode) exists. Manual: the account must hold one of
  the row's roles, and a row with no roles runs for nobody (fail-closed). Automatic: roles are
  ignored and no account is recorded.
- A state that is not initial and has no incoming transition is unreachable: that is how a reserved
  state exists. There is no "reserved" flag.
- Minimum states cannot be deleted or change category; their name and color stay editable. The
  initial state can be neither unflagged nor deleted; marking another state initial moves the flag.
- Clients cannot create or delete machines or categories, and history exposes no write operation.
  Their YAML keeps the application create service (the registrar uses it) and excludes `create`
  from the `api` and `ui` layers, so the generator emits no public create endpoint, `/new` route,
  "new" button or create mutation:

  ```yaml
  excludedOperations:
    - operation: create
      layers:
        - api
        - ui
  ```
- A state that appears in history cannot be deleted (foreign key); retire it by removing its
  incoming transitions.
- The `automation` BC is stripped from `catalyst new` scaffolds, like `tools`, and is not offered by
  `catalyst add`, so the machine is not installable in a scaffolded application.

---

## rules-engine — client-edited rules over a consuming entity

The client configures rules (conditions plus actions) as decision tables (see "Decision
tables" below); one `evaluate` call collects the matching rules, ending at one flagged to stop, and then applies their actions; the consumer declares in code what is comparable (fields, each with a value type)
and what can be done (actions, each with typed parameters). The engine knows
no concrete field or action, and records every evaluation as a decision row. The only action it provides is
`MOVE_TO_STATE`, and only for an entity that opts in. Ports live in
`backend/src/@bridges/automation/rules-engine/ports/`, provided globally by `BridgesModule`; the
evaluation core is the pure function `automationRulesEngineRun` in
`backend/src/@app/automation/shared/functions/`.

### Register at boot — `AUTOMATION_RULES_ENGINE_REGISTRAR`

A provider implementing `OnApplicationBootstrap` calls `registerEntity(declaration)`:

```ts
await this.registrar.registerEntity<MyItem>({
  entityType: 'MyAggregate',       // same string as the item's state machines' entityType, if it has any
  label: 'My aggregates',
  fields: [
    { code: 'CODE', label: 'Code', valueType: 'TEXT', resolve: (item) => item.code },
    {
      code: 'STATE', label: 'State',
      valueType: 'OPTIONS',          // OPTIONS and REFERENCE require `options`; the other types forbid it
      options: ({ search, codes, limit }) => this.findStateOptions(search, codes, limit),
      // A field an action can change reads PERSISTED state through the run's options:
      resolve: (item, options) => this.readStateCode(item.id, options),
    },
  ],
  actions: [
    {
      code: 'HOLD', label: 'Hold',
      parameters: [{ code: 'days', label: 'Days', type: 'NUMBER', required: true }],
      execute: (context) => this.hold(context),   // reads context.parameters.days
    },
    {
      code: 'APPROVE', label: 'Approve',
      excludes: ['HOLD'],             // never runs when a HOLD is collected in the same step
      execute: (context) => this.approve(context),
    },
    {
      code: 'ASSOCIATE_PARTNER', label: 'Associate partner',
      parameters: [{
        code: 'partnerCode', label: 'Partner', type: 'REFERENCE', required: true,
        options: ({ search, codes, limit }) => this.findPartnerOptions(search, codes, limit),
      }],
      execute: (context) => this.associate(context),
    },
  ],
  stateMachines: [                 // optional: enables the built-in MOVE_TO_STATE, one binding per state field
    {
      field: 'stateId',            // same string as the machine's `field`; never inferred, unique in the list
      readStateId: (item) => item.stateId,
      writeStateId: (itemId, stateId, options) => this.writeStateId(itemId, stateId, options),
    },
  ],
});
```

- **Value types.** A field is `TEXT`, `NUMBER`, `OPTIONS`, `REFERENCE` or `BOOLEAN`; a parameter is
  `TEXT`, `MULTILINE_TEXT`, `NUMBER`, `OPTIONS`, `REFERENCE` or `EMAIL_LIST` (a non-empty array of
  distinct addresses): `BOOLEAN` is a field type only. `MULTILINE_TEXT` is a string like `TEXT` whose
  line breaks are part of the value (a mail body, a message); pick it over `TEXT` when the editor must
  offer a text area, and keep `TEXT` for one-line values such as a subject. It is a parameter type
  only: a field declared `MULTILINE_TEXT` fails the boot, and it takes no options resolver. A `BOOLEAN` field's resolver returns `true`, `false` or `null`,
  it takes no allowed values and no options resolver, and a condition cell on it stores `'true'` or
  `'false'` (the evaluator compares the text form of the fact). A value and a parameter store
  CODES, never foreign aggregate ids. `OPTIONS` and `REFERENCE` take an options resolver
  `({ search?, codes?, limit }) => Promise<{ code, label }[]>`: `search` filters by text, `codes`
  resolves stored codes to their labels. **A resolver returns only `{ code, label }`**: the engine
  maps whatever else you return away, because the resolver answers an authenticated query and
  nothing else of your data may leave through it. Return at most `limit` (50); the engine truncates
  too.
- **Line fields.** `isLine: true` declares a field that resolves to the list of positions of a
  document (invoice lines, say): `resolve` must return an array, and a condition on it holds when
  at least one position satisfies the operator (see "One call is one step"). `isLine` is read
  from the in-memory declaration and synced to the catalog by `registerEntity`.
- `resolve(item, options)` may be sync or async and returns the fact. `item` is only required to
  carry `id` (`AutomationRulesEngineItem`); the engine never mutates it.
- `execute(context)` succeeds by returning (optionally an output object) and fails by throwing.
- `excludes` (optional, on an action) lists the action type codes that exclude it: when any OTHER
  action of one of those types is collected in the same `evaluate` call, this action does not run
  and is reported `excluded` with `ACTION_EXCLUDED`, whatever the outcome of the excluding action
  (a failed `HOLD` still excludes the `APPROVE`). **The engine infers no exclusion**: only what you
  declare applies, and a consumer that declares none gets no exclusion. The boot rejects an entry
  that names the action itself, or a code that is neither an action the entity declares nor
  `MOVE_TO_STATE` of an entity with `stateMachines`.
- `stateMachines` opts in to `MOVE_TO_STATE`: one binding per state field, `field` unique across the
  list and the list never empty (omit it to opt out); both are rejected at boot. The consumer keeps
  owning its state columns: `writeStateId` persists the one of its `field` through the consumer's own
  service with the options it is given.
- **A BC may register several entities for the same aggregate**, each with its own `entityType` and
  its own rules table; only one of them carries `stateMachines`, and it is the one whose `entityType`
  is the state machines' (the `entityType` comment in the example above applies to that one). The
  others use their own distinct string, so two consumers never share a state-machine `entityType`,
  and declare only the actions that belong to their table. The consumer orders the tables by calling
  `evaluate` for each in turn: the engine does not know they are related, and rule priority is per
  entity. Example: the portal's purchase invoice registers a supplier-identification entity (no
  `stateMachines`, only `ASSOCIATE_TO_SUPPLIER`) evaluated first and a business entity (state machine
  and the other actions) evaluated after it
  (`backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/`, the two
  `*rules-engine.registration.ts` files).
- **Custom operators** go through
  `registerOperator({ code, label, valueKind, valueTypes, evaluate(fact, { value, values }) })`.
  `valueKind` is how many operands the operator takes: `NONE`, `SINGLE` (one `value`) or `LIST` (a
  list of `values`); the operand column its kind does not use is `null`. `valueTypes` is REQUIRED
  and never inferred: the non-empty list of field value types the operator accepts, which the admin
  panel uses to filter the operator list and the save to reject a mismatch. Operators are global,
  not per entity. The six built-ins use the same path: `EXISTS` and `NOT_EXISTS` (`NONE`),
  `EQUALS` and `NOT_EQUALS` (`SINGLE`), `IN` and `NOT_IN` (`LIST`); `EQUALS` and `NOT_EQUALS`
  declare `TEXT`, `NUMBER`, `OPTIONS`, `REFERENCE` and `BOOLEAN`, the other four the first four.
- Validated before any write: an empty or duplicated code, a missing or unknown value type, an operator
  with a missing, empty or unknown `valueTypes` list, an
  options type without a resolver (or any other type with one), a duplicated parameter code within an
  action, or a consumer action using the reserved `MOVE_TO_STATE`, fails boot naming the entity and
  the entry. The built-in `MOVE_TO_STATE` declares its own required `OPTIONS` parameter `stateCode`,
  whose options are the states of every machine bound by `stateMachines`; you declare nothing for it.

### Catalog in tables

`registerEntity` ensures, in one transaction, the entity, each field and each action type: found by
code and created when missing; `registerOperator` does the same for an operator. An existing row gets
only the metadata the code owns rewritten (`valueType` and `isLine` of the field, `parameters` of the
action type: type, label and required flag, no resolver; `valueKind` and `valueTypes` of the operator) and only when it
differs from the declaration; the **label is never written and no row is ever deleted**. The client edits only the `label` of those rows (they cannot create or delete them,
and the code-owned metadata is `readOnly` to them), so a label edit survives every boot and a code
the declaration later drops stays in the catalog with its last metadata. Resolvers, handlers and
operator functions live in an in-memory registry keyed by the same codes: tables name, code
implements.

### Options query

`automationGetOptionsRulesEngineEntity` (GraphQL) and `POST automation/rules-engine-entity/get-options`
(REST), behind `automation.rulesEngineEntity.get`, return up to 50 `{ code, label }` options of ONE
target of an entity: a field (`fieldCode`) or a parameter of an action type (`actionTypeCode` +
`parameterCode`), filtered by `search` or resolved from stored `codes`. A target that is not of the
entity, is not registered in the running process or has a type without options is a translated 400.
It is what a client uses to render a select and to show the label of a stored code.

### Decision tables — how rules are authored

A **definition** is a decision table of one entity: ordered **columns** (a condition column is a
field plus an operator and an optional list of allowed values; an action column is an action type),
ordered **rows** (an active flag and a stop flag) and **cells** (the value of a row in a column: for a condition
column `value` when the operator is `SINGLE`, `values` when it is `LIST`, neither when it is `NONE`;
`parameters` for an action column). Each row generates exactly ONE ordinary rule
(`definitionId` and the unique `definitionRowId` on the rule). An absent condition cell means "any
value" and produces no condition; a present action cell means the row runs that action. A row
flagged `isStopsEvaluation` (default `false`, a required boolean of the save input row) makes its
rule end the evaluation when it matches (see "One call is one step"). The row's `isActive` and
`isStopsEvaluation` are copied to its rule. The evaluator reads the generated rules and knows nothing
about definitions. A "free" rule is a one-row definition.

| Operation | GraphQL | REST | Permission (`@Auth`) | Input |
| --------- | ------- | ---- | -------------------- | ----- |
| Save | `automationSaveRulesEngineDefinition` | `POST automation/rules-engine-definition/save` | `automation.rulesEngineDefinition.update` or `automation.rulesEngineDefinitionRow.update`; the handler requires the one of every part the save changes | the whole definition: `id`, `entityId`, `name`, `columns[]`, `rows[]` (`id`, `isActive`, `isStopsEvaluation`, `cells[]`) |
| Reorder definitions | `automationReorderRulesEngineDefinition` | `POST automation/rules-engine-definition/reorder` | `automation.rulesEngineDefinition.update` | `{ entityId, definitionIds }` |
| Reorder rows | `automationReorderRulesEngineDefinitionRow` | `POST automation/rules-engine-definition-row/reorder` | `automation.rulesEngineDefinitionRow.update` | `{ definitionId, rowIds }` |
| Delete a definition | `automationDeleteRulesEngineDefinitionById` | `DELETE automation/rules-engine-definition/delete/:id` | `automation.rulesEngineDefinition.update` | `id` |

- **Save is a full replacement and one transaction.** The client generates every id (UUID), so one
  payload creates or updates; array order is the stored order (`sort`) of columns and rows; an id
  the payload no longer holds is deleted with its cells and its rule. `entityId` is fixed at
  creation and a change is rejected. The definition, columns, rows, cells, generated rules (their
  conditions and actions are deleted and recreated, the rule id is stable) and the renumbering of
  the entity commit or roll back together.
- **Validated before the first write**, with a translated 400: the field, operator or action type of
  a column exists and belongs to the entity; the column's operator declares its field's value type
  in `valueTypes`; allowed values only for a `TEXT`/`NUMBER` field with an
  operator that takes a value, and non-empty, non-blank and distinct; a cell refers to a column of
  its definition, once per row; a condition cell carries the operand its operator's `valueKind` asks for and no other
  (BR-AUTOMATION-RULES-ENGINE-017, the pure guard `assertAutomationRulesEngineCondition`), a number
  for a `NUMBER` field, `true` or `false` for a `BOOLEAN` field, one of its allowed values, an existing option code for `OPTIONS` or
  `REFERENCE`; an action cell carries every required parameter, no unknown one, and each value
  matches its type (`EMAIL_LIST` a non-empty list of distinct valid addresses, `OPTIONS` and
  `REFERENCE` an existing option code, checked through the resolver by code).
- **Two permissions, two parts.** Structure = the definition name, its columns (and allowed values),
  the order of the definitions, creating and deleting it; rows = rows, their active flag, stop flag and order,
  and their cells in the columns the save keeps. A save is accepted only when the account holds the
  permission of every part it changes, so a rows-only editor may fill cells and a structure-only
  editor may rename or add a column, and creating a definition that already carries rows needs both;
  deleting a column removes its cells under the structure permission alone. The check runs before
  any write. Both rejections are a `ForbiddenException` (REST HTTP 403; GraphQL `originalError`
  403): `@Auth` for an account holding neither permission, the save handler for a part the account
  may not change. They differ by message: the guard lists the permissions declared in `@Auth`, the
  handler lists only the missing parts. A caller with no valid token gets 401.
- **Priority is derived, never typed.** `priority = 10 × (position of the row among all rows of the
  entity ordered by (definition.sort, row.sort))`, renumbered for the whole entity by every save,
  delete and reorder, so rows of different definitions never interleave and no tie persists. To
  interleave, add another definition placed where it must run, named for why. Rules of other
  entities are never touched. A reorder must list exactly the current set: a missing, repeated or
  foreign id is rejected before any write.
- **One write door.** Nothing but these operations writes rules, conditions or actions: the three
  modules expose reads only (their write operations are excluded from the API in the YAML, so
  GraphQL answers `Cannot query field` and REST 404; the application services stay for the planner), and the pure planner
  `automationRulesEngineBuildWritePlan` plus the executor
  `AutomationRulesEngineWritePlanExecutorService` are the only code that calls their create, update
  and delete services. **Never regenerate the frontend of `rules-engine-rule`,
  `rules-engine-condition` or `rules-engine-action`**: the generator would only bring back read-only
  list screens, and none exists on purpose.
- **Re-apply after a regen of the definition modules**: the whole body of the save and both reorder
  handlers, their resolvers and controllers (payload types, `@Auth`, `@CurrentAccount()`, no
  `@ApplySchema`), the definition `deleteById` handler (cascade and renumber) and its `@Auth`
  (`.update`, not the generated `.delete`), and the hand-written save and reorder inputs in the module
  GraphQL files. The services of the write plan are imported by leaf path (see "Measured traps").
- **The admin panel is hand-written.** Two routed pages in
  `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/`: the list
  (`features/rules-engine-definition-panel.page.ts`, route `automation/rules-engine-definition`:
  entity, compact tables, definition and row drag) and the detail
  (`features/rules-engine-definition-detail.page.ts`, routes `…/new?entityId=` and `…/:id`: the
  structure apart from the rows, condition columns always before action columns, one Save). Its
  data access and the pure derivation (draft, payload, dirty parts, client checks mirroring the
  server) live in `data-access/`; the presentational components in `ui/`. **Never run `catalyst
  generate front` for the four definition modules**: it would emit list and detail screens that
  duplicate the panel. A regen of the automation navigation or routes drops the hand-added "Reglas"
  entry and the three panel routes: re-apply them.
- **Constraint for new actions: an irreversible external side effect (an e-mail, a call to SAP) must
  be emitted AFTER the evaluation's transaction commits, as an event, never inside the action.** A
  savepoint cannot undo it and the consumer's transaction may still roll back. Actions that change
  state (move to a state, associate, hold) stay synchronous inside the evaluation. Events and
  webhooks are the extension path for complex cases.

### Evaluate — `AUTOMATION_RULES_ENGINE_EVALUATOR`

```ts
const result = await this.evaluator.evaluate(entityType, item, options, { accountId });
```

- `options.transaction` present: the run joins the consumer's transaction. Absent: the engine opens its
  own. Either way every action runs in its own savepoint.
- The active rules are read on every call (no cache), so a client edit applies to the next evaluation.
- Evaluating an `entityType` nobody registered in this process throws.
- `accountId` (required `AutomationRulesEngineEvaluationContext`) is the account that caused the
  evaluation, `null` when the system acted; pass it explicitly, the engine infers none.
- The result is `{ entityType, itemId, facts, rules[], stoppedAtRuleId }`, rules in the order they were
  collected; `facts` maps each field code resolved in the step (by a condition or an action) to its
  value, absent when its resolution failed, `null` when it resolved to nothing; `stoppedAtRuleId` is the id of the matching flagged rule that ended the collection, `null`
  when it ran to the end. Each rule carries
  `definitionId`, `definitionRowId`, `isMatched`, its `conditions[]` (`outcome`: `held` | `not-held` |
  `error`; the fact of a condition is in `facts` by its field code) and its
  `actions[]` (`status`: `succeeded` | `failed` | `excluded`, `output`, `error`; `excluded` means the
  action never ran, it is not a failure). Error codes:
  `FIELD_NOT_REGISTERED`, `OPERATOR_NOT_REGISTERED`, `ACTION_TYPE_NOT_REGISTERED`,
  `FACT_RESOLUTION_FAILED`, `LINE_FACT_NOT_A_LIST`, `ACTION_FAILED`, `ACTION_EXCLUDED`.
- **The engine records every call** as one decision row (see "Decision record"); the consumer writes
  no log of the result.
- Every call runs the actions of every matching rule it reaches again; making an action idempotent is
  the action's concern.

### Decision record

Every `evaluate` call writes ONE row of `automation/rules-engine-decision`, with the run's options
(the consumer's transaction, or the engine's own; never an action savepoint), after the last action:
it commits or rolls back with the actions it describes. It is written always (no rule matched, no
active rule, an action deleted the item) and a failed insert fails the evaluation: nothing catches it.

- **Stores:** `entityId` (FK to the entity catalog), `itemId` (soft reference, no FK: the item may be
  deleted and its decisions stay), `accountId` (from the context, `avoidConstraint`), `contentHash`
  (SHA-256 of a canonical form of the active rules loaded: ids, evaluation order (rank), stop flag, condition
  field/operator/operands, action type/order/parameters; row ids of conditions and actions and the
  rule name do not count, so saving a definition again with the same content keeps it),
  `stoppedAtRuleId` (no relationship: the rule may be deleted later), `facts` (map field code to the
  value resolved in the step) and `rules` (frozen snapshot of every evaluated rule with its
  conditions, operands and outcomes and its actions with parameters, status, output and error;
  condition and action ids are absent because every save recreates them).
- **Does NOT store:** effects outside the database (an e-mail, a PDF forward) or their corrections.
  A decision says an action `succeeded` when its handler returned; what happened to that effect
  afterwards stays the consumer's to record.
- **Read only:** the generated queries (GraphQL and REST, permission `automation.rulesEngineDecision.get`);
  the API has no create, update or delete and the engine never edits a row. The module seeds only
  `automation.rulesEngineDecision.access` and `get`; migration
  `0007_delete_automation_rules_engine_decision_write_permissions` (activate it and call
  `run-scripts`) deletes the old `create|update|upsert|delete` rows from existing databases. Filter by entity and item
  (`where: { itemId: { eq } }`, `relations: { entity: true }`, order by `rowId`).
- **From a consumer:** declare a cross-BC navigation by `itemId` like `stateHistories`
  (`decisions: { many: automationRulesEngineDecision, from: id, to: itemId }` in the consumer package
  manifest, mirrored by a one-to-many `key: itemId`, `avoidConstraint: true` property in the consumer
  YAML) and read it through the item. A decision has no screen in `automation`.
- Facts can hold business data: never declare a secret as a rules field.

### The action context

| Member | What it is |
| ------ | ---------- |
| `entityType`, `item` | What is being evaluated |
| `parameters` | The action row's jsonb, `{}` when it has none. Holds the values of the parameters the action declared (a state code, a number, a list of e-mail addresses), codes and never foreign ids; the action reads its recipients, amounts and references here |
| `options` | `RepositoryOptions` of THIS action's savepoint: every write made through it rolls back alone when the action throws |
| `facts.get(fieldCode)` | Memoised on the first read of each field: a field a condition already read returns the value the conditions saw, never the write of an action of the same step; a field first read by an action resolves at that moment and sees the writes of the actions applied before it. Read the current persisted state of a field the conditions read through `options` |

### One call is one step: semantics and what a consumer must do because of them

- **One `evaluate` call is one step with two phases.** COLLECT: rules are evaluated by ascending
  `priority` (decision tables never persist a tie; the evaluator still breaks one by creation order,
  `rowId`) against one frozen view of the facts, and no action runs. A rule matches when every
  condition holds (no conditions: always). An inactive rule is neither evaluated nor reported.
  APPLY: the actions of the collected rules run one at a time, in rule order and then by ascending
  `sort` (then `rowId`), each in its own savepoint. Single pass: no rule is evaluated twice and no
  action triggers a new evaluation.
- **No condition sees the effect of an action of the same call.** A rule that matches on what another
  rule's action writes needs a LATER step: a second `evaluate` call, which reads the persisted
  effects of the first (the BPP portal does this: the identification table, then the business table).
- **A matching rule flagged `isStopsEvaluation` ends the collection.** It is collected as any
  matching rule, then no later rule is evaluated or reported in that `evaluate` call, whichever
  definition it belongs to; the rules collected before it and the flagged one still apply their
  actions. The stop depends on the match, never on the actions: it holds when an action failed, was
  excluded or when the rule has no actions. A flagged rule that does not match (a condition in
  `error` included) or is inactive stops nothing. The scope is one `evaluate` call: a consumer that
  evaluates several entities in turn decides itself whether to call the next one.
- A resolver runs at most once per call and the memo is never cleared. The engine does not refresh the
  `item`. **A field that an action can change MUST be resolved from persisted state through the
  `options` the resolver receives** (they carry the run's transaction), never from the in-memory
  `item`: within a step the value is frozen anyway, and persisted reads are what a LATER step sees.
- **Exclusion is decided on the collection, before the first action runs**: an action whose `excludes`
  names the type of another collected action is `excluded`, whether that action comes earlier or
  later and whatever its outcome. A rule cut by the stop excludes nothing. Two excluding types
  exclude each other (both removed).
- A resolver that throws marks its conditions as `error` and their rules do not match.
- Operators: a fact exists when it is not null, undefined, an empty string or an empty array;
  `EQUALS` compares the text form of a string, number or boolean exactly (no trimming, no case
  folding); `NOT_EQUALS` holds exactly when `EQUALS` does not; `IN` holds when the text form of the
  fact is one of the condition's `values`, `NOT_IN` when it is not.
- Line fields: the operator is evaluated per position and the condition holds when at least one
  position satisfies it. Each condition finds its own position (two conditions on the same field
  need not hold on the same one). No positions never holds, whatever the operator. A `null` inside
  the list is one position with no value. A line resolver that returns something other than a list
  marks the condition `error` with `LINE_FACT_NOT_A_LIST`.

### Failure isolation and unregistered codes

- An action that throws is rolled back alone (its savepoint), reported `failed` with `ACTION_FAILED`
  and its message; the remaining actions and the collected rules still run; a failure never cancels a stop. A savepoint cannot undo an effect
  outside the database: do an external effect last, or tolerate its writes being rolled back.
- A code the catalog holds but the running code no longer registers is reported, not hidden: a
  condition becomes `error` and its rule does not match; an action fails with
  `ACTION_TYPE_NOT_REGISTERED`.

### `MOVE_TO_STATE`

Opted in by `stateMachines` in the registration. The action reads `stateCode` from its `parameters`,
whose value is `field:code`, split on the FIRST `:` (a state code may hold one). The `field` picks the
binding and so the machine of `entityType` + `field`; a value with no `:`, an empty side or a field
that no binding declares fails the action. The options of the parameter list the states of every bound
machine, code `field:code`, label `<machine label>: <state name>`. The action moves the item as an
automatic transition (no account) from the state the run currently holds FOR THAT FIELD (the run keeps
one state per field), and calls that binding's `writeStateId` in the same savepoint as the history row. An item already in the target state
succeeds with no history row (`output.isUnchanged`); an unknown state or a rejected transition fails the
action. Two moves of the same field in one evaluation each start from the state the previous one left; moves of
different fields do not interfere. The machine
must have the needed automatic edge, so declare it in the state machine's configuration.

---

## Measured traps

- **A relation is not returned unless the query asks for it.** Relations are loaded only when the
  `relations` block names them (the evaluator adapter names `conditions` and `actions` of a rule for
  this reason).
- **A barrel import can close a cycle that breaks Nest DI at boot.** Inside `automation`, handlers
  import the `shared` barrel, so the state-code options service imports the state-machine services by
  their leaf path, and the write plan executor and the definition delete handler import services directly instead of the module barrels. Those leaf
  paths are deliberate: do not "tidy" them into barrels. The Nest error ("argument at index [N] is not
  available") looks like a missing provider even when it is registered.
- **Prove DI with an `AppModule` compile probe.** `tsc` and unit tests do not build the container.
  `Test.createTestingModule({ imports: [AppModule] }).compile()` (see `backend/test/app.e2e-spec.ts`)
  fails on an unregistered provider or a cycle. `app.init()` goes further: `DrizzleMigrationsRunner`
  runs migrate-on-boot in `onModuleInit` against the database in `.env`, shared across worktrees,
  and every registration runs. The e2e suites boot the app, so the user launches them.
- **The same rules-engine `entityType` (or operator code) cannot be registered twice in one
  process.** The second registration throws `... is already registered`. A spec that boots
  `AppModule` already holds the fixture's registrations; give a test-only entity its own
  `entityType` (the rules-engine e2e uses `E2eRulesEngineProbe`). The state-machine registrar does
  not throw: registering an existing `entityType` + `field` reuses that machine silently, so two
  consumers must never share the pair.

---

## Worked example — the fixture consumer

| Piece | File |
| ----- | ---- |
| YAML (`stateId` relation, `channel`) | `blueprint/fixture/stateful-item.module.yaml` |
| State machine registration | `backend/src/@app/fixture/shared/services/fixture-state-machine.registration.ts` |
| Rules engine registration (`TEXT` fields `CODE`, `CHANNEL`, `OPTIONS` field `STATE`; actions `FORWARD`, `HOLD`, `ASSOCIATE_PARTNER`, `FAIL`; `stateMachines` binding on `stateId`) | `backend/src/@app/fixture/shared/services/fixture-rules-engine.registration.ts` |
| Wiring in the consumer module | `backend/src/@api/fixture/fixture.module.ts` |
| `enter` on create / `transition` per change | `backend/src/@app/fixture/stateful-item/application/{create,transition}/` handlers |
| End to end (rules authored through the save API) | `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts`, `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts` |

The fixture's `STATE` field is the model for a field an action can change: it reads the stored state
through the find service with the given `options`, not `item.stateId`.

## Commands

```bash
# From backend/. Capability end to end (needs Postgres; app.init() migrates the shared database, the user launches it):
npx vitest run --config ./vitest.config.e2e.ts test/acceptance/fixture/rules-engine-capability.e2e-spec.ts
# Unit specs of the pure core (no Nest, no database):
npx vitest run src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts
```

## Resources

- **Cross-BC wiring**: `backend/.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`.
- **Domain doc**: `blueprint/automation/CONTEXT.md`.
- **Schemas**: `blueprint/automation/*.module.yaml`.
- **State-machine ports**: `backend/src/@bridges/automation/state-machine/ports/`, adapters in `.../adapters/`.
- **Rules-engine ports and result DTOs**: `backend/src/@bridges/automation/rules-engine/ports/`, adapters in `.../adapters/`.
- **Specs**: `openspec/specs/{state-machine,state-machine-consumer,rules-engine,rules-engine-consumer}/spec.md`.
