# Automation

## Purpose

Workflow capabilities offered to every other bounded context. Today it hosts the configurable state machine; the generic rules engine (T-134) will join it as a second engine of the same workflow capability.

## Modules

| Module | Responsibility |
|--------|----------------|
| state-machine-machine | One row per consuming entity (`entityType`, unique) and the scope that owns its categories, states, transitions and history. Created only by the consumer's boot registration; the client edits the `label` and can neither create nor delete a machine. |
| state-machine-category | Consumer-owned category codes per machine (for example `ENTRY`, `ERROR`), scoped to one machine so two machines may each declare their own. Created only by registration; the client edits `label` and `sort` and cannot create or delete a category. |
| state-machine-state | A machine's states: `code` and `machineId` fixed at creation, `name`, `color`, `sort` and category. Exactly one state per machine is initial (`isInitial`); `isMinimum` (`readOnly`, written only by registration) marks states the consumer's code depends on. |
| state-machine-transition | Allowed edges (from state, to state, `isAutomatic`), unique per edge and mode, with the authorized roles as a many-to-many to `iam/role` through the pivot `state-machine-transition-role` (declared inside this module's YAML). |
| state-machine-history | Append-only row per entry and per transition: machine, item, from state (null on entry), to state, account (null when automatic), mode and instant. Only read operations are exposed. |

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

## Dependencies

- **Uses**: `iam` (the `role` aggregate, through the declarative pivot `state-machine-transition-role` only: a generated cross-BC relation, no behavioral port and no import of `iam` code)
- **Used by**: `fixture` (`stateful-item`); any bounded context that adopts a configurable lifecycle
