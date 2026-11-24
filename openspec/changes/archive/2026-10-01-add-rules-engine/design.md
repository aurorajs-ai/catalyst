## Context

See proposal.md (Why) for the motivation and specs/ for the behavior contract. Facts the approach
depends on, measured on branch `task/T-134` on 2026-10-01:

- `automation` exists (T-224) and hosts the state machine: five YAMLs in `blueprint/automation/`,
  the generated `@api/automation/automation.module.ts` (which registers and exports the three
  state-machine adapters, zero-leak variant), `@bridges/automation/state-machine/{ports,adapters}`,
  three bridge entries in `@bridges/providers/automation-state-machine-*.bridge.ts`, and the
  frontend domain `frontend/src/app/domains/admin/apps/automation/`.
- The state-machine ports the engine needs: `IAutomationStateMachineTransitioner.transition(entityType,
  itemId, fromStateId, toStateId, isAutomatic, account, options)` and
  `IAutomationStateMachineReader.findStateByCode(entityType, code)`. The consumer passes its
  STORED `stateId` as `fromStateId` and writes its own `stateId` after the port accepts
  (BR-AUTOMATION-STATE-MACHINE-007).
- The registrar precedent (`AutomationStateMachineRegistrarAdapter`) writes through the generated
  create SERVICES inside one `DRIZZLE_CONNECTION.transaction`, finds rows by code, creates the
  missing ones and injects no update service.
- A catalog-style module with no public create already generates correctly:
  `state-machine-machine` excludes `create` on the `api` and `ui` layers only, keeping the
  application create service the registrar needs, and excludes its delete files.
- `DrizzleDatabaseLike.transaction` exists on both the database and a transaction handle
  (`packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.ts`);
  on a transaction handle Drizzle opens a SAVEPOINT.
- The fixture BC already proves the state machine on `fixture/stateful-item` (`code`, `stateId`),
  with its machine registered by `@app/fixture/shared/services/fixture-state-machine.registration.ts`.
  The automatic edges `RECEIVED → READY`, `READY → SENT`, `READY → ERROR` and `ERROR → READY` exist;
  `RECEIVED → SENT` does not.
- No email-send port exists; only the SMTP transport in `backend/src/@aurora/modules/mailer`.
- The packager strips `@bridges/automation` and removes the three state-machine bridges and tokens
  from `bridges.module.ts` (`scripts/packager/backend/application.mjs:296-339`).
- YAML has no cascade-delete option (`aurora-json-schema/aurora-2.0.json` has only
  `avoidConstraint`).

## Goals / Non-Goals

**Goals:**

- A consumer adopts the engine with one boot registration and one `evaluate` call per moment its
  process decides; it never imports `automation` application code.
- Every invariant that can be checked on save is checked on save, in the generated handler that
  owns the write; what can only be known at evaluation is reported in the result, never skipped.
- A deterministic evaluation: the same configuration and the same facts always run the same
  actions in the same order.

**Non-Goals (each with its future entry point):**

- **Concrete invoice fields and actions** — T-135 registers them through the same port.
- **Supplier belongs to the invoice's legal entity** — T-136, one more field resolver.
- **Hold N days** — T-137, one more action.
- **Forward the PDF by email** — T-138. It needs an email-send port that does not exist; the
  destination resolver of this change gives it the addresses.
- **Visual admin panel** (filtered dropdowns, drag to reorder) — T-139; Phase 1 uses the generated
  screens (PRD F16).
- **Chaining and advanced actions** (an action re-triggering evaluation, re-evaluating a rule
  already evaluated in the run when a later action changes its facts) — T-140. Default today:
  single pass, no re-trigger (D6, D7). An action's effect on LATER rules of the same run is not
  chaining and is in scope (D6).
- **Wiring the invoice** — T-141.
- **Approval flows** — a future, separate approval module in `automation`, plugged into the
  machine through a named guard (for example an optional `guardCode` on a transition). Not built.
- **"On entering state X, run actions"** — a future event the machine emits and the engine
  listens to, so the machine still knows nothing about the engine and no cycle appears. Not built.
- **Multi-valued tag attributes** (for example "issues") — they are facts a resolver returns; no
  special operator semantics are added (D6).
- **An execution log table** — the log belongs to the consumer (PRD F14).
- **Shipping `automation` in scaffolds** — the packager keeps stripping it.

## Decisions

### D1 — Place: new modules in `automation`, next to the state machine (owner, 2026-09-30)

The engine is a second engine of the workflow capability that `automation` hosts. Two separate
engines with one thin integration point, as in Jira Automation, Odoo `base.automation` and Camunda
BPMN→DMN: the engine calls the machine through `AUTOMATION_STATE_MACHINE_TRANSITIONER` and
`AUTOMATION_STATE_MACHINE_READER`; the machine knows nothing about the engine.

- *Rejected: `tools`* — a catch-all for unrelated platform capabilities.
- *Rejected: an isolated `rules-engine` BC* — it would split one workflow capability in two BCs
  and turn the move-to-state call into a cross-BC dependency for no gain.
- *Rejected: `@aurora` or `core-back`* — no YAML means no generated screens (AC4).

### D2 — No npm library; hand-rolled evaluator with three borrowed designs (owner, 2026-09-30)

Evaluated and rejected: xstate and robot3 (state machines, not rule engines); json-rules-engine
(does not execute actions, has no `exists`, runs same-priority rules in parallel);
@gorules/zen-engine (native binary, JDM graph model); json-logic-engine (expressions only). None
covers editable tables, per-context registration of actions, or per-row state. A small hand-rolled
evaluator fits a narrow domain (Fowler). Designs copied, not code:

- **Fact / operator / almanac (json-rules-engine).** A fact is a registered field resolver, an
  operator is a registered comparison, and the run keeps an almanac that memoizes each fact, so it
  is resolved once even when several rules read it; the almanac is cleared after every rule that
  acted, so later rules see the effects (D6).
- **DMN hit policy COLLECT in RULE ORDER** names the cumulative semantics: every matching rule
  fires, rule by rule in ascending priority, ties broken by `rowId`, never in parallel (D6).
- **Definition by name, implementation in a registry (XState).** Tables hold codes; code holds
  the implementations in an in-memory registry keyed by those codes (D4).

### D3 — Ten generated modules, catalog included (owner, 2026-10-01)

The registry is also dumped into catalog tables at boot, so the generated screens show dropdowns
backed by foreign keys and a mistyped code is rejected on save, not discovered at evaluation.

All modules: `boundedContextName: automation`, `hasOAuth: true`, `hasTenant: false`,
`hasAuditing: true`, mandatory `id` / `rowId` / timestamps. "Usual aggregates" means `count`,
`getRaw`, `max`, `min`, `sum`, `updateAndIncrement`.

| Module | Key fields | Indexes | Excluded operations (besides the usual aggregates) |
| --- | --- | --- | --- |
| `rules-engine-entity` | `entityType` varchar(128) `createOnly`, `label` | `entityType` unique | `create` (api, ui), `createBatch`, `delete`, `deleteById`, `update`, `upsert` |
| `rules-engine-field` | `entityId` `createOnly`, `code` varchar(64) `createOnly`, `label` | unique (`entityId`, `code`) | same as entity |
| `rules-engine-operator` | `code` varchar(64) `createOnly`, `label`, `requiresValue` `readOnly` | `code` unique | same as entity |
| `rules-engine-action-type` | `entityId` `createOnly`, `code` varchar(64) `createOnly`, `label` | unique (`entityId`, `code`) | same as entity |
| `rules-engine-rule` | `entityId` `createOnly`, `name` varchar(128), `priority` int unsigned, `isActive` (default true), `conditions` and `actions` one-to-many (`grid-elements-manager`) | `entityId` | `createBatch`, `delete`, `update`, `upsert` |
| `rules-engine-condition` | `ruleId` `createOnly`, `fieldId`, `operatorId`, `value` varchar(255) nullable | `ruleId` | `createBatch`, `delete`, `update`, `upsert` |
| `rules-engine-action` | `ruleId` `createOnly`, `actionTypeId`, `parameters` jsonb nullable, `sort` smallint unsigned (default 0) | `ruleId` | `createBatch`, `delete`, `update`, `upsert` |
| `rules-engine-mailbox` | `name` varchar(128), `email` varchar(128) | `email` unique | — |
| `rules-engine-destination-code` | `code` varchar(64), `name` varchar(128), `mailboxes` many-to-many (`grid-select-multiple-elements`) | `code` unique | — |
| `rules-engine-destination-code-mailbox` | pivot `rulesEngineDestinationCodeId` + `mailboxId` (the generator derives the inverse side as `<singularName>Id`, like `roleId`), composite PK, `avoidConstraint: true` | — | pivot canon exclusions |

- The four catalog modules mirror `state-machine-machine`: the application create service stays
  (the registrar needs it), the public create and every delete disappear, and the client edits only
  the label through `updateById`. `requiresValue` is `readOnly`: only registration writes it.
- `rules-engine-condition` and `rules-engine-action` are `front.embedSupport: true` with
  `front.detailMode: dialog`, edited from the rule's detail through `grid-elements-manager`, the
  `fixture/custom-field-parent` precedent.
- `parameters` is opaque, action-owned configuration (the `dashboard/layout-item.config`
  precedent): the engine stores it and hands it to the action without reading it. It holds codes
  (a state code, a destination code, a field code), never foreign aggregate ids; the YAML
  description states this, as the jsonb rule of `catalyst-schema` requires.
  The generator excludes jsonb from forms by design, so the action form (and its embed twin)
  carries a hand-written JSON textarea in `/* #region AI customizations */` blocks: pretty-printed
  text, empty text is NULL, invalid JSON blocks the save. A regen leaves a `.origin` to reconcile.
- The pivot follows the m2m canon of `blueprint/iam/role.aurora.yaml` (declared inside the
  destination-code YAML). A deleted mailbox leaves an orphan pivot row that resolves to nothing.
- Bulk writes are excluded on the three guarded modules so no path bypasses the guards (D11).
- Every index name is checked against the 63-character limit at authoring time; any longer one
  gets an explicit `indexName`.
- Generated permissions arrive with `roleIds: []`; granting them is manual by project convention.

### D4 — Two ports in supplier territory (platform-capability variant)

`automation` is a platform-capability BC publishing one consumer-agnostic contract parameterized
by `entityType`, so the ports live in `@bridges/automation/rules-engine/` (open-host variant,
HR-BRIDGES-002), named on the supplier. Zero-leak: the adapters are registered and exported by
`AutomationModule`; `@bridges/providers/automation-rules-engine-{registrar,evaluator}.bridge.ts`
map the tokens with `useExisting`; `bridges.module.ts` registers the bridges and exports
`AUTOMATION_RULES_ENGINE_REGISTRAR` and `AUTOMATION_RULES_ENGINE_EVALUATOR`.

```ts
interface IAutomationRulesEngineRegistrar {
  registerEntity<TItem extends AutomationRulesEngineItem>(
    declaration: AutomationRulesEngineEntityDeclaration<TItem>,
  ): Promise<void>;
  registerOperator(declaration: AutomationRulesEngineOperatorDeclaration): Promise<void>;
}

interface IAutomationRulesEngineEvaluator {
  evaluate<TItem extends AutomationRulesEngineItem>(
    entityType: string,
    item: TItem,
    options: RepositoryOptions,
  ): Promise<AutomationRulesEngineEvaluationResult>;
}

type AutomationRulesEngineItem = { id: string };

interface AutomationRulesEngineEntityDeclaration<TItem> {
  entityType: string;                       // same string as the item's state machine, if any
  label: string;
  fields: {
    code: string;
    label: string;
    resolve(item: TItem, options: RepositoryOptions): unknown | Promise<unknown>;
  }[];
  actions: {
    code: string;                           // MOVE_TO_STATE is reserved
    label: string;
    execute(context: AutomationRulesEngineActionContext<TItem>):
      Promise<Record<string, unknown> | void>;   // return = succeeded (+ output); throw = failed
  }[];
  stateMachine?: {                          // opts in to MOVE_TO_STATE
    readStateId(item: TItem): string;
    writeStateId(itemId: string, stateId: string, options: RepositoryOptions): Promise<void>;
  };
}

interface AutomationRulesEngineOperatorDeclaration {
  code: string;
  label: string;
  requiresValue: boolean;
  evaluate(fact: unknown, value: string | null): boolean;
}

interface AutomationRulesEngineActionContext<TItem> {
  entityType: string;
  item: TItem;
  parameters: Record<string, unknown>;      // the row's jsonb, {} when null
  options: RepositoryOptions;               // carries the action's savepoint
  facts: { get(fieldCode: string): Promise<unknown> };   // the run's almanac
  destinations: {
    findByCode(code: string): Promise<AutomationRulesEngineDestinationSnapshot | null>;
    findByField(fieldCode: string): Promise<AutomationRulesEngineDestinationSnapshot | null>;
  };
}
// destination snapshot: { code, name, mailboxes: { id, name, email }[] }

interface AutomationRulesEngineEvaluationResult {
  entityType: string;
  itemId: string;
  rules: {
    ruleId: string; ruleName: string; priority: number; isMatched: boolean;
    conditions: {
      conditionId: string; fieldCode: string; operatorCode: string; value: string | null;
      fact?: unknown; outcome: 'held' | 'not-held' | 'error'; error?: AutomationRulesEngineError;
    }[];
    actions: {                              // empty when the rule did not match
      actionId: string; actionTypeCode: string; sort: number;
      parameters: Record<string, unknown>;
      status: 'succeeded' | 'failed';
      output?: Record<string, unknown>; error?: AutomationRulesEngineError;
    }[];
  }[];
}
// error: { code: 'FIELD_NOT_REGISTERED' | 'OPERATOR_NOT_REGISTERED' | 'ACTION_TYPE_NOT_REGISTERED'
//               | 'FACT_RESOLUTION_FAILED' | 'ACTION_FAILED', message: string }
```

The declaration carries functions: the definition-by-name / implementation-in-registry split of
D2. An action handler returns to succeed and throws to fail, the simplest contract for its author;
the engine maps both into the result. `options` is the `RepositoryOptions` of `@aurorajs.dev/core-back`.

### D5 — Registration: ensure-only catalog plus an in-memory registry

`registerEntity` and `registerOperator` each:

1. **Validate** the declaration before any write: non-empty codes, unique field and action codes
   within the entity, no consumer action coded `MOVE_TO_STATE`, and no second registration of the
   same `entityType` or operator code in the process. A malformed declaration fails the boot naming
   the entity and the entry — the error is born in the consumer's code and must be seen there.
2. **Ensure the catalog** in one `DRIZZLE_CONNECTION.transaction`, through the generated create
   SERVICES (not handlers: `requiresValue` is `readOnly`, which handler sanitization rejects, and
   the public create is excluded): find the entity by `entityType`, its fields and action types by
   code, the operator by code; create what is missing; never update or delete. When the
   declaration has `stateMachine`, the `MOVE_TO_STATE` action type is ensured for that entity.
   Same semantics as the state-machine registrar (BR-AUTOMATION-STATE-MACHINE-005), minus the
   seed-once part: the engine seeds no rules.
3. **Fill the registry**, an in-memory singleton of `AutomationModule`, with the implementations
   keyed by code: per entity its field resolvers, its action handlers and, when bound, the
   `MOVE_TO_STATE` handler built from the state binding (D9); globally the operators.

Because catalog rows are never deleted, a row can outlive its code (D8). The four PRD operators are
registered at bootstrap by an `automation` boot provider through `AUTOMATION_RULES_ENGINE_REGISTRAR`,
the same path a consumer uses for a new operator (AC2).

- *Rejected: registry only, codes typed as free text in the rule tables* — the owner's choice was
  the catalog: a typo is rejected by a foreign key on save instead of failing at evaluation.
- *Rejected: refreshing labels on boot* — a client-edited label would be overwritten.

### D6 — Evaluation: rule by rule in RULE ORDER, almanac refreshed after a rule acts (owner, 2026-10-01)

`evaluate(entityType, item, options)`:

1. Throw when no registration declared `entityType` in this process (a consumer bug, seen where it
   is born).
2. Load the entity's active rules with their conditions (field, operator) and actions (action
   type), ordered by `priority` ascending, then `rowId` ascending; actions by `sort`, then `rowId`.
   Configuration is read on every call, so an edit applies to the next evaluation (no cache).
3. **For each rule, in that order:** evaluate every one of its conditions (no short-circuit, so the
   result reports each one). A condition resolves its fact through the run's almanac: the resolver
   is called on the first read and its value or its error is memoized. A rule matches when all its
   conditions hold; a rule with no conditions always matches (the DMN "any" input). OR is two
   rules. If the rule matches, run its actions one at a time, each in its own savepoint (D7),
   before moving to the next rule.
4. **Invalidate the almanac** (clear every memoized fact) after every rule that ran at least one
   action, whether it succeeded or failed. The next rule resolves its facts again. An action whose
   type is not registered (D8) is reported but never runs, so a rule whose actions are all
   unregistered does not invalidate: nothing it did can have changed a fact.
5. Return the result of D4, rules in the order they ran. Nothing is persisted by the engine.

Consequences, stated plainly:

- **Priority order is semantic, not cosmetic.** A rule's result depends on the effects of the
  actions of the rules before it. This is how PRD F8's "supplier association runs before the rules
  that depend on the supplier" is met in phase 1: give the association rule a lower priority
  number. No chaining is needed for it.
- **Single pass, not chaining.** A rule already evaluated is never evaluated again in the run, even
  if a later action changes its facts, and an action never triggers an evaluation (no-loop, D7).
  Re-running earlier rules on changed facts is T-140.
- **A failed action is invisible.** Its savepoint was rolled back, so the fresh resolution after
  the invalidation reads the state before that action. That is the expected behavior: later rules
  only see effects that persisted.
- **Resolvers must read persisted state to see effects.** Invalidation only re-calls the resolver.
  A field whose value an action can change in the same run must be resolved from the database
  through the `options` the engine passes (they carry the run's transaction), not from the
  in-memory `item`, which the engine never mutates. The consumer spec states this contract.
- **Cost.** Memoization still saves calls between rules that do not act; a rule that acts costs
  one extra resolution per fact read afterwards. Clearing everything, rather than tracking which
  facts an action touched, keeps the engine ignorant of what actions do.

- *Rejected: two phases (match every rule on one fact snapshot, then act)* — deterministic, but a
  later rule could never see an earlier action's effect, so the supplier-association ordering of
  PRD F8 would wait for T-140.
- *Rejected: invalidate only after a successful action* — it makes the rule depend on each
  action's outcome for no gain: after a rollback the fresh resolution reads the restored state, so
  clearing costs one extra resolution and never shows a wrong value.

**Operator semantics** (the four built-ins, written as plain functions):

- `EXISTS`: the fact is not `null`, `undefined`, `''` or an empty array. `NOT_EXISTS`: its
  negation. Both take no value.
- `EQUALS`: the fact is a string, number or boolean and `String(fact) === value`. Exact text match:
  no trimming, no case folding, `5.0` differs from `5`. Any other fact never equals.
  `NOT_EQUALS`: the negation of `EQUALS`, so a missing fact is "not equal" (PRD example
  "«operador» ≠ 5").

### D7 — Failure isolation and transactions; no loops

- The run uses `options.transaction` when the consumer passes one, else it opens its own
  `DRIZZLE_CONNECTION.transaction` for the run.
- Each action runs in `transaction.transaction(...)`, a savepoint. A throw rolls back to that
  savepoint only, is recorded as `failed` with `ACTION_FAILED` and the message, and the run
  continues with the next action of the same rule and then the later rules. Without the savepoint a
  failed SQL statement would abort the whole Postgres transaction and every later action with it.
  Already executed actions keep their effects and their results (AC6).
- A failed fact resolution is memoized as an error until the next invalidation (D6): every
  condition reading it reports `FACT_RESOLUTION_FAILED` and its rule does not match; other rules
  are unaffected.
- **No loops (Jira default, Drools `no-loop`).** An action never triggers an evaluation, and the
  engine exposes nothing that would let it; the run is a single pass over the rules (D6). Re-evaluation is always the consumer calling
  `evaluate` again, and every call re-runs every matching action (AC5): idempotency, when an action
  needs it, is that action's own concern.

### D8 — Unregistered codes are explicit results

A condition whose field or operator code is in the catalog but not in the registry reports
`FIELD_NOT_REGISTERED` / `OPERATOR_NOT_REGISTERED`, naming the code, and its rule does not match.
An action whose type is not registered reports `failed` with `ACTION_TYPE_NOT_REGISTERED`, and the
other actions still run. No silent skip: the consumer logs exactly what did not happen and why.

### D9 — `MOVE_TO_STATE` is owned by `automation`

A generic action of the engine, valid for any entity that has a machine: it knows the machine,
never the consumer. A consumer opts in explicitly by declaring `stateMachine` (golden rule 1: a
machine on the entity does not imply the action). Implemented by an `automation` service that
injects `AUTOMATION_STATE_MACHINE_READER` and `AUTOMATION_STATE_MACHINE_TRANSITIONER`.

- Parameters `{ stateCode: string }`, a state CODE (stable, `createOnly`), never an id.
- The run keeps the item's current state id, initialized from `readStateId(item)` and updated
  after each successful move, so a second `MOVE_TO_STATE` in the same run starts where the first
  left.
- Resolve the target with `findStateByCode(entityType, stateCode)`; `null` fails the action.
- Target equal to the current state: succeed with `{ isUnchanged: true }` and call nothing, so a
  re-evaluation does not report a spurious failure for an item already where the rule wants it.
- Otherwise call `transition(entityType, item.id, currentStateId, target.id, true, null,
  { transaction: savepoint })` — automatic, no account: the engine acts as the system — then
  `writeStateId(item.id, target.id, { transaction: savepoint })`. History and `stateId` share the
  savepoint, so they commit or roll back together. A rejection (no automatic edge,
  BR-AUTOMATION-STATE-MACHINE-003) fails the action.
- Output: `{ fromStateId, toStateId, toStateCode }`.

### D10 — Destination resolver

An `automation` service reads `rules-engine-destination-code` by `code` with its `mailboxes`
relation and returns `{ code, name, mailboxes }` (distinct by mailbox id, ordered by mailbox
`rowId`), or `null` when the code does not exist. `findByField(fieldCode)` reads the fact through
the run's almanac (refreshed per D6) and resolves `String(fact)` as the code; a fact that does not exist (D6) resolves
to `null`. Exposed to actions through the action context only: no third token until a consumer
outside an action needs it. The code match is exact text, the same rule as `EQUALS`.

### D11 — Guards in the generated handlers, where the write is born

Raised as translated `BadRequestException` (`automation.error.rulesEngine*` in
`backend/src/i18n/{en,es}/automation.json`, mirrored in the frontend i18n for the error pipeline):

- Condition `create` / `updateById`: the field's entity is the rule's entity; a value is present
  when the operator's `requiresValue` is true and absent when it is false (empty string counts as
  absent).
- Action `create` / `updateById`: the action type's entity is the rule's entity.
- Rule `deleteById`: deletes the rule's conditions and actions, then the rule, in one transaction.
  YAML has no cascade option, and without this the generated delete fails on the foreign keys of
  its own children.

The update handlers keep the generated `Obj.diffAtomic` delta (HR-PERSISTENCE-001), so
`parameters` is always written whole. Rule IDs: the new BR-AUTOMATION-RULES-ENGINE rules declared
in the proposal.

- *Rejected: validating `parameters` against each action on save* — no incident asks for it; a
  bad parameter fails its action at evaluation and the result says why.

### D12 — Code placement

| What | Where |
| --- | --- |
| Ports, DTOs, tokens | `@bridges/automation/rules-engine/ports/` (module barrel exports ports only, HR-BARRELS-002) |
| Registrar and evaluator adapters, declaration validator | `@bridges/automation/rules-engine/adapters/` (sub-barrel) |
| In-memory registry, destination resolver, `MOVE_TO_STATE` service, built-in operator boot provider | `@app/automation/shared/services/` |
| Built-in operators, the pure run function (ordering, rule-by-rule loop, almanac with invalidation, an injected savepoint runner) | `@app/automation/shared/functions/` |
| Fixture registration | `@app/fixture/shared/services/fixture-rules-engine.registration.ts` |

`@app/automation/shared/` keeps the two-barrel layout. The registry, services and boot provider
are registered (not exported) in `automation.module.ts`; the adapters are registered and exported.
The pure run function holds the algorithm so it is unit-tested without Nest or a database.

### D13 — Fixture proof

`fixture/stateful-item` gains a nullable `channel` varchar(64): a free value the fixture reads as a
destination code, absent on some items to prove `EXISTS` / `NOT_EXISTS`. A boot provider registers
`FixtureStatefulItem` with:

- fields `CODE` (`item.code`), `CHANNEL` (`item.channel`) and `STATE` (the code of the item's
  persisted state, read through the stateful-item find service with the `state` relation and the
  given options — the resolver that proves a later rule sees an earlier `MOVE_TO_STATE`);
- action `RECORD_DESTINATIONS`: parameters `{ destinationCode }` or `{ destinationField }`,
  resolves through the context and returns `{ emails }`; throws when nothing resolves;
- action `FAIL`: always throws, to prove isolation;
- `stateMachine`: reads `item.stateId`; writes through the generated stateful-item update service
  inside the given options, as the fixture's transition handler already does.

The acceptance test seeds rules, mailboxes and destination codes through the services, resolves
`AUTOMATION_RULES_ENGINE_EVALUATOR` from the application and calls `evaluate` the way a consumer
would. No new fixture endpoint: the fixture has nothing to log, so a mutation returning the result
would be surface with no consumer.

### D14 — Test strategy

Runner: `pnpm --filter aurora-back test` (declared command). Scoped: `npx vitest run <path>` from
`backend/` (`pnpm --filter aurora-back test -- <path>` does not scope). Acceptance:
`npx vitest run --config ./vitest.config.e2e.ts <path>` from `backend/`.

- TDD, test first, for every hand-written unit: the declaration validator; the registry; the four
  operators; the pure run function (ordering and tie-break, rule-by-rule execution, every condition
  evaluated, memoization while no rule acts, invalidation after an acting rule including a failed
  action, no re-evaluation of an earlier rule, no-condition rule, failure isolation, unregistered
  codes, result in run order); the
  registrar adapter (ensure-only with mocked services and a structural transaction double, the
  `FiscalCatalogSeeder` / state-machine registrar precedent); the evaluator adapter (own versus
  consumer transaction, a savepoint per action, unregistered entity throws); the `MOVE_TO_STATE`
  service; the destination resolver; the condition, action and rule handler guards (co-located,
  `EventEmitter2` provided); the fixture registration provider.
- No TDD on `@aurora-catalyst-generated` output; generator-owned behavior is proven by the
  acceptance test.
- Acceptance `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts` against a real
  database covers the scenarios of specs/rules-engine-consumer plus reboot idempotency, the
  savepoint rollback of a failing action's write, and the save-time guards.
- Every new test must fail if the logic it covers breaks; no assertion on the mock itself.

### D15 — Documentation stays in the existing `CONTEXT.md`

`blueprint/automation/CONTEXT.md` gains the ten modules and a "Rules engine capability" section
(ports, registration, evaluation semantics, consumer contract, live example);
`blueprint/fixture/CONTEXT.md` gains the new proof and its removal steps. A dedicated `automation`
skill (deferred to this change by T-224 D8) is a new artifact under the Architectural Artifact
Gate and is NOT created here; it is recorded as a follow-up for the owner to decide.

## Risks / Trade-offs

- [Engine services inside `AutomationModule` inject the state-machine and registrar tokens that
  the global `BridgesModule` provides by `useExisting` over adapters `AutomationModule` exports] →
  No provider-level cycle, but it is the first same-BC token injection of this shape. Measured by
  the boot task; if Nest refuses it, alias the two state-machine tokens inside `AutomationModule`
  too, so the engine still depends only on the ports.
- [Priority order is semantic: reordering rules can change which later rules match] → Intended
  (D6); the result reports rules in run order so the consumer's log shows the cause.
- [A resolver that reads the in-memory item never sees an earlier action's effect] → Consumer
  contract (specs/rules-engine-consumer): resolve changeable facts from persisted state through the
  given options; the fixture `STATE` field proves it.
- [An earlier rule is not re-evaluated when a later action changes its facts] → Single pass by
  design; re-evaluation inside a run is T-140.
- [A savepoint cannot undo an effect outside the database (an email)] → An action with an external
  effect must do it last or tolerate the rollback of its own writes; T-138's concern.
- [Re-evaluation re-runs every action, including ones with external effects] → By design (AC5);
  idempotency is the action's concern.
- [A long action holds the consumer's transaction open] → Accepted for Phase 1 volumes; an action
  needing remote I/O can enqueue a job instead.
- [The embedded condition form lists the fields of every entity] → The guard rejects a foreign
  field on save; filtered dropdowns are T-139.
- [Two replicas booting together race the catalog unique indexes] → One boot fails on the unique
  violation and the restart finds the rows (same as the state-machine registrar).
- [Regenerating one `automation` module rewrites `automation.seed.ts`, the navigation and the icons
  from a partial view, with no `.origin`] → Generate the nine modules in sequence, then check the
  permission count and navigation entries, and revert anything not caused by this change.
- [Regenerating `fixture/stateful-item` with `--force` for `channel` proposes overwriting the
  create and transition handlers] → Reconcile file by file, adopting only the `channel` hunks.
- [Generated relation columns ship without their i18n keys (hidden step of a new module)] → Add
  the missing keys in the frontend i18n task.

## Migration Plan

Additive only. One drizzle-kit migration creates the ten `automation_rules_engine_*` tables
(`pnpm db:generate --name add-rules-engine-tables`), one adds `fixture_stateful_item.channel`. The
seeders create the new permissions with no role; grant them by hand. Rollback: revert the PR and
add a drop migration for the new tables and the column.

## Open Questions

- Whether the generated rule detail renders two `grid-elements-manager` grids (conditions and
  actions) cleanly. Measured at frontend generation; if not, conditions and actions are edited from
  their own screens, with no change to the backend or the specs.
