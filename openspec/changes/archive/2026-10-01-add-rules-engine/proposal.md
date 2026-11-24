## Why

PRD ACME F8 asks for a configurable, cumulative rules engine: evaluate an item against rules the
client edits, run every action whose conditions hold, in a numeric priority order, and re-run them
after a manual correction. The owner decided (2026-09-18) that it is a product capability, not a
portal feature: another client must add fields, operators and actions without touching the core.
No bounded context under `blueprint/` has one today, and the invoice wiring (T-135, T-141) and the
first concrete actions (T-136..T-138) are blocked on it (T-134).

## What Changes

- Ten new modules in the EXISTING `automation` bounded context, next to the state machine,
  generated from YAML by the catalyst CLI (backend + admin frontend), all prefixed `rules-engine-`:
  - Catalog, created only by boot registration, read-only from the UI except the label:
    `rules-engine-entity`, `rules-engine-field`, `rules-engine-operator`,
    `rules-engine-action-type`.
  - Configuration, client-editable: `rules-engine-rule` (entity, name, numeric priority,
    active flag), `rules-engine-condition` (rule, field, operator, value),
    `rules-engine-action` (rule, action type, `parameters` jsonb, execution order).
  - Mail destinations, client-editable: `rules-engine-mailbox` (name, email),
    `rules-engine-destination-code` (code, name) and the many-to-many pivot
    `rules-engine-destination-code-mailbox` (m2m canon).
- Two platform-capability ports in supplier territory, `@bridges/automation/rules-engine/`:
  - **Registrar** — a consumer declares at boot its `entityType`, its comparable fields (each with
    a code-side resolver) and its actions (each with an async handler), and may opt in to the
    built-in "move to state X" action by binding its state column. Operators are registered
    through the same port. Every registration fills an in-memory registry and ensures the catalog
    rows: missing rows are created, existing rows are never updated or deleted.
  - **Evaluator** — `evaluate(entityType, item, options)` runs every active rule of the entity
    with the DMN COLLECT / RULE ORDER semantics, rule by rule (ascending priority, ties by `rowId`,
    never in parallel): each rule's conditions are evaluated and, if it matches, its actions run
    before the next rule, so later rules see the effects of earlier ones (PRD F8: supplier
    association before the rules that depend on the supplier). It returns one result per rule,
    condition and action, in run order, for the consumer to log (PRD F14).
- The engine ships the four PRD operators (`EXISTS`, `NOT_EXISTS`, `EQUALS`, `NOT_EQUALS`)
  through the same operator registry any consumer uses; adding one never touches the evaluator.
- Facts are memoized during the run and cleared after every rule that ran an action, so a later
  rule resolves them again. The run is a single pass: no rule is re-evaluated and no action
  re-triggers evaluation (chaining stays T-140). A failing action is caught, rolled back
  to its own savepoint, reported in its result, and the remaining actions still run. A catalog
  code that is no longer registered in code yields an explicit error result, never a silent skip.
- Built into `automation`: the generic `MOVE_TO_STATE` action, which moves the item through
  `AUTOMATION_STATE_MACHINE_TRANSITIONER` / `AUTOMATION_STATE_MACHINE_READER`, and a destination
  resolver over the mailbox and destination-code tables that any action can call by code or by the
  value of a field of the item.
- Save-time guards in the generated handlers: a condition only uses fields of its rule's entity
  and carries a value exactly when its operator requires one; an action only uses action types of
  its rule's entity. Deleting a rule deletes its conditions and actions.
- The `fixture` bounded context proves the whole capability on `fixture/stateful-item`: field
  registration, a nullable `channel` column for the exists and destination cases, a `STATE` field read from
  the persisted item to prove that a later rule sees an earlier rule's move, a destination
  action, a deliberately failing action, and `MOVE_TO_STATE` against the item's own machine.
- Documentation: `blueprint/automation/CONTEXT.md` and `blueprint/fixture/CONTEXT.md`.

## Capabilities

### New Capabilities

- `rules-engine`: configuration model (catalog, rules, conditions, actions, mailboxes,
  destination codes), registration of entities, fields, actions and operators, the cumulative
  evaluation and its result contract, failure isolation, the built-in `MOVE_TO_STATE` action and
  the destination resolver.
- `rules-engine-consumer`: how a consuming entity adopts the engine — boot registration, calling
  `evaluate` and logging its result, opting in to `MOVE_TO_STATE`, and the `fixture` proof.

### Modified Capabilities

None. The engine consumes the `state-machine` ports as any consumer does; their requirements do
not change. `cross-bc-ports` already defines the platform-capability variant these ports follow.

## Business rules affected

### Existentes

- mantiene BR-AUTOMATION-STATE-MACHINE-003 — la acción `MOVE_TO_STATE` solo mueve el elemento si existe la transición automática desde su estado guardado; si no existe, la acción falla con el rechazo del puerto.
- mantiene BR-AUTOMATION-STATE-MACHINE-004 — el historial de la transición se escribe en el mismo punto de guardado que el cambio de `stateId` del consumidor.
- mantiene BR-AUTOMATION-STATE-MACHINE-007 — el motor no escribe el `stateId`: lo escribe el propio consumidor a través del enlace que declara al inscribirse, después de que el puerto acepte la transición.

### Nuevas

- BR-AUTOMATION-RULES-ENGINE en `automation/rules-engine` — La evaluación es acumulativa (COLLECT / RULE ORDER): se ejecutan las acciones de todas las reglas activas que se cumplen, por prioridad numérica ascendente y, a igual prioridad, por `rowId`; nunca en paralelo.
- BR-AUTOMATION-RULES-ENGINE en `automation/rules-engine` — Una regla se cumple cuando se cumplen todas sus condiciones y una regla sin condiciones se cumple siempre; las reglas se procesan una a una: se evalúan sus condiciones y, si se cumple, se ejecutan sus acciones antes de pasar a la siguiente regla, de modo que una regla posterior ve los efectos de las anteriores y el orden de prioridad es semántico.
- BR-AUTOMATION-RULES-ENGINE en `automation/rules-engine` — Cada hecho se memoriza durante la evaluación y la memoria se vacía tras cada regla que ejecutó al menos una acción, haya fallado o no; un hecho resuelto de nuevo tras una acción fallida ve el estado anterior a ella, porque su punto de guardado se deshizo.
- BR-AUTOMATION-RULES-ENGINE en `automation/rules-engine` — Una acción que falla queda registrada como fallida en su resultado, deshace solo su propio punto de guardado y no impide ejecutar ni registrar las demás acciones de la evaluación.
- BR-AUTOMATION-RULES-ENGINE en `automation/rules-engine` — Un campo, operador o tipo de acción que existe en el catálogo pero no está inscrito en el código produce un resultado de error explícito en la evaluación, nunca un salto silencioso.
- BR-AUTOMATION-RULES-ENGINE en `automation/rules-engine` — El registro asegura en cada arranque la entidad, sus campos, sus tipos de acción y los operadores: crea lo que falta y no actualiza ni elimina lo existente; el cliente no crea ni elimina filas del catálogo.
- BR-AUTOMATION-RULES-ENGINE en `automation/rules-engine` — Una condición solo usa campos de la entidad de su regla y lleva valor si y solo si su operador lo exige; una acción solo usa tipos de acción de la entidad de su regla.
- BR-AUTOMATION-RULES-ENGINE en `automation/rules-engine` — Re-evaluar un elemento vuelve a ejecutar las acciones de todas las reglas que se cumplen; el motor no guarda historial (el registro es del consumidor); la evaluación es de una sola pasada: una acción no vuelve a disparar la evaluación y una regla ya evaluada no se vuelve a evaluar aunque una acción posterior cambie sus hechos.
- BR-AUTOMATION-RULES-ENGINE en `automation/rules-engine` — La acción pasar a estado X usa una transición automática de la máquina de estados y no hace nada si el elemento ya está en X.
- BR-AUTOMATION-RULES-ENGINE en `automation/rules-engine` — Un código de destino se resuelve a sus buzones, y una acción puede resolverlo por un código fijo o por el valor de un campo del elemento; un código inexistente se resuelve a nada.

> Los identificadores definitivos los asigna `/business-rules:promote` tras `/opsx:archive`,
> creando el scaffold en `blueprint/automation/business-rules/rules-engine.md` con estado `proposed`.

## Harness rules applicable

- **HR-BRIDGES-002 — COMPLY**. The two ports, their DTOs and adapters live under
  `@bridges/automation/rules-engine/`, and their bridge entries live in `@bridges/providers/`. The
  fixture reaches `automation` only by token. No new cross-BC persistence relation is declared:
  every rules-engine relation is intra-`automation`.
- **HR-BARRELS-002 — COMPLY**. `@bridges/automation/rules-engine/index.ts` exports ports, DTOs and
  tokens only; adapters live in the `adapters/` sub-barrel, imported only by the bridge entries
  and `automation.module.ts`.
- **HR-BARRELS-004 — COMPLY** (informational). New assets are imported through module barrels
  and public sub-barrels with explicit `/index.js` specifiers; `@app/automation/shared/` follows
  the two-barrel layout.
- **HR-CODEGEN-001 — COMPLY**. The guards and the rule cascade are added by editing the generated
  handlers in place; regenerations are reconciled file by file through `.origin`.
- **HR-MODULES-001 — COMPLY**. Adapters and engine services are registered in the generated
  `automation.module.ts`, and the fixture registration in `fixture.module.ts`. No parallel module.
- **HR-FLOWS-001 — COMPLY**. No protocol flow is added; the engine is reached through ports, not
  through hand-written endpoints.
- **HR-PERSISTENCE-001 — COMPLY**. The guarded update-by-id handlers keep the generated
  `Obj.diffAtomic` delta, so the `parameters` jsonb column is always written whole.
- **HR-ACL-001 — COMPLY**. Adapters map generated models to hand-written port DTOs; no
  `as unknown as` double cast.
- **HR-ARTIFACTS-001 — COMPLY**. The packager strips the two new bridge entries and tokens the way
  it strips the state-machine ones, and the mirror is regenerated and passes the drift gate.

## Impact

- **YAML**: nine new `blueprint/automation/rules-engine-*.aurora.yaml` (the pivot is declared inside
  the destination-code YAML); `blueprint/fixture/stateful-item.aurora.yaml` gains a nullable
  `channel`.
- **Backend generated**: `@app/automation/rules-engine-*`, `@api/automation/rules-engine-*`,
  `automation.relations.ts`, `automation.seed.ts` permission blocks, `@api/graphql.ts`, the
  regenerated `fixture/stateful-item`, and drizzle-kit migrations.
- **Backend hand-written**: `@bridges/automation/rules-engine/{ports,adapters}`; two bridge
  entries; `bridges.module.ts` and `automation.module.ts` wiring; the engine services and pure
  functions under `@app/automation/shared/`; guards in the condition, action and rule handlers;
  `automation.error.rulesEngine*` keys in `backend/src/i18n/{en,es}/automation.json`; the fixture
  registration provider.
- **Frontend generated**: admin screens for the nine non-pivot modules (no create entry point on
  the four catalog screens), navigation, icons and i18n, including the frontend error keys.
- **Tooling**: `scripts/packager/backend/application.mjs` and the packager mirror.
- **Not shipped to scaffolds**: `automation` stays stripped by the packager, as today.
- **Out of scope** (each with its entry point in design.md): the invoice fields and actions
  (T-135), supplier-belongs-to-legal-entity (T-136), hold N days (T-137), forward the PDF by email
  (T-138), the visual admin panel (T-139), chaining and advanced actions (T-140), wiring the
  invoice (T-141), approval flows, and "on entering state X run actions".
