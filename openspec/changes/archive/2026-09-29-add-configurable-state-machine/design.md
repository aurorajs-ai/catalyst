## Context

See proposal.md (Why) for the motivation and specs/ for the behavior contract. Constraints that
shape the approach:

- `tools` already publishes platform-capability ports consumed by token through the global
  `BridgesModule` (zero-leak variant: adapters registered and exported by `ToolsModule`). The
  closest precedent is the custom-field engine: per-entity configuration plus consumer
  self-registration through `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR`
  (`backend/src/@bridges/tools/custom-field-entity/ports/tools-custom-field-entity-registrar.port.ts`).
- Every bounded context shares one Postgres database behind one Drizzle engine; cross-BC relations
  are declared only through generated field-schemas (E1) and the generated `crossBcRelations`
  block of `backend/src/@config/drizzle/aurora-drizzle-schema.ts` (E2) — HR-BRIDGES-002.
- Deletes are physical (`executeDelete` issues `DELETE`); `deletedAt` is an unused legacy column.
- The authenticated account reaches handlers as `handlerMeta.currentAccount`
  (`AuthenticatedAccount`, `backend/src/@aurora/modules/authentication/domain/ports/account-loader.port.ts`),
  carrying `roles: { id, name, ... }[]`.
- The `tools` BC is stripped from the `catalyst new` scaffold (`scripts/packager/backend/application.mjs:40`,
  `:220`) and is not offered by `catalyst add` (`packages/cli/src/generator/domain/config.ts:444`).
  This change keeps that as is.

## Goals / Non-Goals

**Goals:**

- A data model whose invariants are enforced where each write is born (the generated handlers of
  each module), so the admin screens and the ports share one set of guards.
- Three ports that a consumer injects by token, with no knowledge of `tools` internals.
- A consumer contract small enough that adopting the machine is: one YAML relation, one boot
  registration, one call in create, one call per transition.

**Non-Goals:**

- Installing the machine in scaffolded applications (T-170 territory).
- Scheduling, retry counting or any consumer job logic — the machine only answers "is this edge
  allowed for this caller" and records it.
- Concurrency control on the consumer row (see Risks).
- A category filter widget in the generated list UI; the design proves the filter at the API.

## Decisions

### D1 — Six generated modules in `tools`

Location and module set were decided with the owner in `/opsx:explore`: new modules inside the
existing `tools` BC, generated from YAML (`blueprint/tools/state-machine-*.aurora.yaml`), with admin
CRUD screens. `blueprint/tools/CONTEXT.md` purpose changes to "cross-cutting platform capabilities".
Rejected in explore: a new BC, `@aurora`, `core-back`; the `auditing` BC for history (it stores
generic CRUD diffs, no from/to vocabulary).

Module shape (all `hasOAuth: true`, `hasTenant: false`, `hasAuditing: true`, mandatory `id` /
`rowId` / timestamps):

| Module | Key fields | Indexes | Excluded operations (besides the usual aggregates) |
| --- | --- | --- | --- |
| `state-machine-machine` | `entityType` varchar(128), `label` | `entityType` unique | `create`, `createBatch`, `delete`, `deleteById`, `update`, `upsert` |
| `state-machine-category` | `machineId`, `code` varchar(64), `label`, `sort` | unique (`machineId`, `code`) | `create`, `createBatch`, `delete`, `deleteById`, `update`, `upsert` |
| `state-machine-state` | `machineId` (`createOnly`), `categoryId`, `code` varchar(64) (`createOnly`), `name`, `color` (`color-picker` widget), `isInitial`, `isMinimum` (`readOnly`), `sort` | unique (`machineId`, `code`) | `createBatch`, `delete`, `update`, `upsert` |
| `state-machine-transition` | `machineId` (`createOnly`), `fromStateId`, `toStateId`, `isAutomatic`, `roles` (m2m) | unique (`fromStateId`, `toStateId`, `isAutomatic`) via `indexFields` | `createBatch`, `delete`, `update`, `upsert` |
| `state-machine-transition-role` | pivot `transitionId` + `roleId` (composite PK, `avoidConstraint: true`) | — | pivot canon exclusions |
| `state-machine-history` | `machineId`, `itemId`, `fromStateId` (nullable), `toStateId`, `accountId` (nullable, no FK), `isAutomatic`, `createdAt` | `itemId`, `machineId` | every write operation |

- Bulk writes are excluded wherever a guard exists, so the guards live only in `create`,
  `updateById` and `deleteById` — a bulk path would otherwise bypass them.
- `isMinimum` is `readOnly`: only the registrar writes it. `code` and `machineId` are `createOnly`
  for every state; the "code/category immutable" rule of minimum states then reduces to a category
  guard.
- `roles` follows the m2m canon (`permissions` in `blueprint/iam/role.aurora.yaml`): relationship +
  `grid-select-multiple-elements` + pivot. Not a `uuid[]`: nobody validates array elements, and one
  NULL inside a `uuid[]` nulls the whole GraphQL object (known incident). The pivot's `roleId` →
  `iam/role` is a cross-BC declarative relation (E1/E2), the first `tools` → `iam` dependency; it
  is persistence-only, no behavioral port.
- History `accountId` carries no FK and no relation: history must survive an account's deletion,
  and it is written only by the port. History `fromStateId`/`toStateId` keep their FK: a state
  that appears in history cannot be deleted. Retiring such a state is done by removing its incoming
  transitions, which makes it unreachable (same mechanism as the reserved state, D5).
- `color` gets no server-side format validation: no incident asks for it, and the widget already
  constrains input.

### D2 — Guards in the generated handlers, where the write is born

Each invariant is enforced in the generated handler of the module that owns the write, raising a
translated `BadRequestException` (`tools.error.stateMachine*` in `backend/src/i18n/{en,es}/tools.json`):

- State `create`/`updateById`: category belongs to the state's machine; a minimum state's category
  cannot change; setting `isInitial: true` clears the previous initial of the machine in the same
  transaction (the handler opens it and passes it through `repositoryOptions.transaction`); setting
  `isInitial: false` on the current initial is rejected.
- State `deleteById`: rejects a minimum state and the initial state.
- Transition `create`/`updateById`: `fromStateId` and `toStateId` belong to the transition's
  machine. Uniqueness comes from the database index.

The initial-state switch is the only coherent reading of "exactly one": a reject-only rule would
deadlock (unflag first leaves zero, flag first leaves two). Rule IDs: the new
BR-TOOLS-STATE-MACHINE rules declared in the proposal.

### D3 — Ports in supplier territory (platform-capability variant)

`backend/src/@bridges/tools/state-machine/` holds `ports/` (interfaces, DTOs, tokens, barrel),
`adapters/` (sub-barrel) and a module barrel exporting ports only (HR-BARRELS-002). Naming anchors
on the supplier (`IToolsStateMachine*`, `TOOLS_STATE_MACHINE_*`). Adapters are registered and
exported by `tools.module.ts`; `@bridges/providers/tools-state-machine-*.bridge.ts` map tokens with
`useExisting`; `bridges.module.ts` registers the bridges and exports the tokens.

```ts
interface IToolsStateMachineRegistrar {
  register(declaration: ToolsStateMachineDeclaration): Promise<void>;
}
interface IToolsStateMachineTransitioner {
  enter(entityType: string, itemId: string, account: AuthenticatedAccount | null,
        options: RepositoryOptions): Promise<ToolsStateMachineStateSnapshot>;
  transition(entityType: string, itemId: string, fromStateId: string, toStateId: string,
             isAutomatic: boolean, account: AuthenticatedAccount | null,
             options: RepositoryOptions): Promise<ToolsStateMachineStateSnapshot>;
}
interface IToolsStateMachineReader {
  findStateByCode(entityType: string, code: string): Promise<ToolsStateMachineStateSnapshot | null>;
}
// snapshot: { id, code, name, color, categoryCode, isInitial }
```

`AuthenticatedAccount` is imported from the `@aurora/modules/authentication/domain/ports`
sub-barrel (never the root barrel, HR-MODGRAPH-001). `options` carries the consumer's
`transaction`; every write inside the adapter passes it through `handlerMeta.repositoryOptions`.

### D4 — Registration: ensure versus seed-once

`register` does two things in one call, decided with the owner:

1. **Ensure on every boot** — machine, categories and minimum states are a CODE property (code
   reasons on categories and targets minimum states), so each boot finds each by code and creates
   the missing ones, never updating an existing row. Same semantics as
   `TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR`, except that no field is refreshed: label, name, color and
   sort are client-owned once the row exists. A minimum state created on a later boot is created
   with `isInitial: false`, so the one-initial invariant holds.
2. **Seed once** — `initialConfiguration` (other states, transitions, transition roles) is default
   data: seeded only when the machine did not exist before the call, all writes in one Drizzle
   transaction (`DRIZZLE_CONNECTION.transaction`, precedent
   `backend/src/@app/fiscal/shared/services/fiscal-catalog.seeder.ts`), so a failure leaves the
   machine absent and the next boot retries. After that the client owns the data.

The declaration is validated before any write (one initial across minimum and initial states,
unique codes, known category and state codes); a malformed declaration fails boot naming the
entry — the error is born in the consumer's code and must be seen there. Every registrar write
goes through the generated application create SERVICES, not the handlers: `isMinimum` is
`readOnly`, which handler sanitization rejects, and the machine and category API create is
excluded (see Open Questions).

### D5 — Reserved state without a flag

AC#4 needs a state that exists while nothing activates it. The transition port rejects any edge
without a row, and `enter` only resolves the initial state, so a non-initial state with no incoming
transition is unreachable by construction. No `isReserved` flag (owner agreed): a flag would be a
second, redundant way to say "unreachable" that could contradict the transition table.

### D6 — Transition algorithm

`transition` resolves the machine by `entityType`, loads the row (`fromStateId`, `toStateId`,
`isAutomatic`) with its roles, and:

- no row → reject (`stateMachineManualTransitionNotFound` / `stateMachineAutomaticTransitionNotFound`,
  one key per mode; the params carry the state names, read only on this rejection path);
- manual: reject unless `account` is present and `account.roles` intersects the row's roles; an
  empty role set intersects nothing (fail-closed, BR-TOOLS-CUSTOM-FIELD-004 criterion);
- automatic: skip roles, record `accountId: null`;
- write the history row in `options.transaction`; return the target state snapshot.

The consumer passes its STORED `stateId` as `fromStateId`, so a stale queued job is rejected for
free: an automatic `Error → Ready` retry for an invoice a user already sent finds no
`Sent → Ready` row (PRD F12 example; retry counting and scheduling stay in the consumer's job).

### D7 — Consumer contract and category filtering

- The consumer YAML declares `stateId` (`type: id`, `nullable: false`, `readOnly: true`) with a
  many-to-one relationship to `ToolsStateMachineState` (`modulePath: tools/state-machine-state`,
  field `state`). `readOnly` removes the key from every generated input and makes `@ApplySchema`
  reject it — the generic update cannot move the state, fixed where it is born, with no guard in
  the machine. Applying this to the purchase invoice is T-141.
- The consumer's create handler opens a transaction, calls `enter`, and passes the returned id as
  `stateId` to the create service after sanitization. Its transition operation (a YAML
  `additionalApis` mutation, HR-FLOWS-001) opens a transaction, reads the stored `stateId`, calls
  `transition`, and writes the new `stateId` through the update service.
- Filtering by category is the query DSL relation predicate
  `where: { state: { category: { code: { in: [...] } } } }`: a cross-BC hop (consumer → state,
  generated `crossBcRelations` entry) then an intra-BC hop (state → category, generated
  `tools.relations.ts`). Category codes are scoped per machine, and a consumer's items only point
  at its own machine's states, so the code alone is unambiguous.

### D8 — Fixture proof

`blueprint/fixture/stateful-item.aurora.yaml` (`FixtureStatefulItem`: `code`, `stateId`) with one
`additionalApis` mutation `fixture/stateful-item/transition`. A boot provider
`backend/src/@app/fixture/shared/services/fixture-state-machine.registration.ts`, registered in the
generated `fixture.module.ts`, declares categories `ENTRY`, `READY`, `SENT`, `ERROR`, `ARCHIVED`,
`WAITING`; minimum states `RECEIVED` (initial), `READY`, `SENT`, `ERROR`, `ARCHIVED`; and an
initial configuration with `PENDING_APPROVAL` (category `WAITING`, no incoming transition), manual
and automatic `ERROR → READY`, and the other edges the tests need. Initial transitions ship with no
roles (fail-closed); the acceptance test assigns a role through the pivot before the manual case.

### D9 — Test strategy

Runner: `pnpm --filter aurora-back test` for the declared command. Scoped runs use
`npx vitest run <path>` from `backend/` — `pnpm --filter aurora-back test -- <path>` does not scope
(it runs the whole suite). Acceptance: `pnpm --filter aurora-back test:e2e` scoped the same way
with `--config ./vitest.config.e2e.ts`.

- TDD, test first, for every hand-written unit: state/transition handler guards (co-located
  `.spec.ts`, mocking services, `EventEmitter2` provided), the three adapters (mocked generated
  services and a structural transaction double, as `FiscalCatalogSeeder`'s spec does), the
  declaration validator, the fixture create and transition handlers.
- No TDD on `@aurora-catalyst-generated` output; behavior the generator owns is proven by the
  acceptance test, not by unit tests over regenerable files.
- Acceptance `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts` against a real
  database: registration and idempotent reboot, entry history, manual accepted/rejected, automatic
  without account, unreachable `PENDING_APPROVAL`, minimum-state delete rejected, category filter
  with count, and `stateId` rejected by the generic update.
- Every new test must fail if the logic it covers is broken (no assertion on the mock itself).

## Risks / Trade-offs

- [Two concurrent transitions for one item both read the same stored state] → Both pass the
  port and the later consumer update wins. The machine cannot see the consumer row; ordering is the
  consumer's job (conditional update on the stored `stateId`, or a row lock). Recorded here, no code
  until a consumer hits it.
- [Regenerating one module rewrites `tools.seed.ts`, the navigation and icons files from a partial
  view, with no `.origin`] → Generate all tools modules in one pass and check `git status` for
  those three files after every generate; revert anything not caused by this change.
- [A used state can never be deleted (history FK)] → Accepted; retire it by removing its incoming
  transitions.
- [Role deletion leaves a pivot row pointing nowhere (`avoidConstraint: true`)] → Fail-closed: an
  unknown role id intersects no account.
- [`CROSS_BC_INVENTORY` in `aurora-drizzle-schema.spec.ts` pins the cross-BC count] → Update the
  pinned entries in the same task that regenerates the relation; a red spec is the intended signal.
- [`tools` gains its first persistence dependency on `iam`] → Declarative only (E1/E2);
  `blueprint/tools/CONTEXT.md` Dependencies records it.

## Migration Plan

Additive only. Drizzle-kit generates the table migrations from the generated `*.schema.ts`
(`pnpm --filter aurora-back db:generate`); `DrizzleMigrationsRunner` applies them at boot. No
existing table changes except the new `fixture_stateful_item`. Rollback: revert the PR and add a
drop migration for the new tables.

## Open Questions

- Whether `excludedOperations: [create, ...]` also removes the application-layer create service of
  `state-machine-machine`, `state-machine-category` and `state-machine-history`, which the adapters
  need. Measured at generation time: if it does, keep the operation and exclude only its `@api`
  resolver/controller files through `excludedFiles`. The API surface is the same either way.
- Whether a two-hop relation predicate compiles in one EXISTS chain including the count; the
  acceptance test measures it before any consumer relies on it.
