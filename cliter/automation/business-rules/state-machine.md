---
bounded_contexts:
  - automation
aggregates:
  - automation/state-machine-machine
  - automation/state-machine-category
  - automation/state-machine-state
  - automation/state-machine-transition
  - automation/state-machine-transition-role
  - automation/state-machine-history
last_updated: 2026-09-30
keywords:
  - máquina de estados
  - state machine
  - estado inicial
  - initial state
  - estado mínimo
  - minimum state
  - transición
  - transition
  - historial de estados
  - state history
  - registro del consumidor
  - consumer registration
paths:
  - cliter/automation/state-machine-*.aurora.yaml
  - backend/src/@app/automation/state-machine-*/**
  - backend/src/@bridges/automation/state-machine/**
---

# Reglas de Máquina de Estados

> **Glosario**:
>
> - **máquina**: configuración del ciclo de vida de una entidad consumidora (`entityType` único); agrupa categorías, estados y transiciones.
> - **categoría**: código definido por el consumidor que agrupa estados; el cliente edita `label` y `sort`, no la crea ni la elimina.
> - **estado mínimo**: estado declarado por el consumidor en el registro; no se puede eliminar y su `code` y categoría son inmutables.
> - **transición**: arista (origen, destino, modo) usable de forma automática o manual; una arista con ambos modos son dos filas.
> - **puerto**: contrato del `@bridges/automation/state-machine/` (Registrar, Transitioner, Reader) por el que el consumidor usa la máquina.

---

---

## BR-AUTOMATION-STATE-MACHINE-001 — Un estado mínimo no se elimina y su `code` y su categoría son inmutables

| Campo     | Valor                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------ |
| Estado    | `active`                                                                                         |
| Severidad | `blocking`                                                                                       |
| Origen    | `openspec/changes/archive/2026-09-29-add-configurable-state-machine/proposal.md`; antes `BR-TOOLS-STATE-MACHINE-001`, movida a `automation` por T-224 |

### Enunciado

Un estado marcado `isMinimum` (declarado por el consumidor y asegurado en cada arranque) no se puede eliminar y no puede cambiar de categoría; su `name` y su `color` siguen siendo editables. El `code` de **todo** estado (mínimo o no) es `createOnly`: se fija al crear y ninguna operación de actualización lo reescribe. `isMinimum` es `readOnly`: solo lo escribe el registro, así que ningún cliente puede promover o degradar un estado. Los guards comparan con la fila persistida, de modo que un update que reenvía la misma categoría se acepta.

### Casos exhaustivos

| # | Estado | Operación                                        | Resultado                                                                                     |
| - | ------ | ------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| 1 | mínimo | eliminar                                         | `BadRequestException` traducida `automation.error.stateMachineMinimumNotDeletable`; la fila queda  |
| 2 | mínimo | actualizar con `categoryId` distinto del actual  | `BadRequestException` `automation.error.stateMachineMinimumCategoryImmutable`                      |
| 3 | mínimo | actualizar reenviando el mismo `categoryId`      | Procede (el guard compara con lo persistido)                                                  |
| 4 | mínimo | actualizar `name` y/o `color`                    | Procede                                                                                       |
| 5 | no mínimo | actualizar `categoryId` a otra categoría de su misma máquina | Procede                                                                           |
| 6 | no mínimo | eliminar (y no es el inicial)                 | Procede                                                                                       |
| 7 | cualquiera | actualizar `code`                             | El campo es `createOnly`: no forma parte de la entrada de update, así que no se puede reescribir |
| 8 | cualquiera | enviar `isMinimum` en create/update           | Rechazado por ser `readOnly` (solo el registro lo escribe)                                    |

### Asunciones a verificar

- **[VERIFICAR caso 7]**: la garantía de `code` inmutable descansa en `createOnly` de la YAML (`state-machine-state.aurora.yaml:60`) y en el DTO de update generado; no hay test que envíe un `code` a la actualización. El código no aporta un guard hand-written para él.
- **[VERIFICAR caso 8]**: `readOnly` de `isMinimum` está declarado (YAML:86, field-schema:75) pero ningún spec de este BC lo ejercita; el análogo probado es `stateId` (BR-AUTOMATION-STATE-MACHINE-007).

### Implementa

- `backend/src/@app/automation/state-machine-state/application/delete/automation-delete-state-machine-state-by-id.handler.ts:39` — rechaza eliminar un estado `isMinimum` antes de escribir.
- `backend/src/@app/automation/state-machine-state/application/update/automation-update-state-machine-state-by-id.handler.ts:57` — si `categoryId` cambia respecto al persistido y el estado es mínimo, rechaza (línea 58-64); si no es mínimo, exige que la categoría sea de su máquina (BR-006).
- `cliter/automation/state-machine-state.aurora.yaml:60` — `code` `createOnly`; `:86` — `isMinimum` `readOnly`.
- `backend/src/@app/automation/state-machine-state/domain/automation-state-machine-state.field-schema.ts:75` — `isMinimum` `readOnly` en el FieldSchema.
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-registrar.adapter.ts:125` — el registro escribe `isMinimum` a través del servicio de creación (no del handler, que rechazaría el campo `readOnly`).

### Tests

- `backend/src/@app/automation/state-machine-state/application/delete/automation-delete-state-machine-state-by-id.handler.spec.ts:56` — `'rejects deleting a minimum state and leaves it in place'`
- `backend/src/@app/automation/state-machine-state/application/delete/automation-delete-state-machine-state-by-id.handler.spec.ts:82` — `'deletes a plain state and returns it'`
- `backend/src/@app/automation/state-machine-state/application/update/automation-update-state-machine-state-by-id.handler.spec.ts:123` — `'rejects a category change on a minimum state, even inside its own machine'`
- `backend/src/@app/automation/state-machine-state/application/update/automation-update-state-machine-state-by-id.handler.spec.ts:138` — `'accepts an echoed, unchanged category on a minimum state'`
- `backend/src/@app/automation/state-machine-state/application/update/automation-update-state-machine-state-by-id.handler.spec.ts:155` — `'accepts a name and color change on a minimum state'`
- `backend/src/@app/automation/state-machine-state/application/update/automation-update-state-machine-state-by-id.handler.spec.ts:113` — `'accepts a category of the same machine on a non-minimum state'`
- `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts:318` — `'rejects deleting a minimum state with a translated error and keeps the row'`
- `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts:245` — `'flags exactly one initial state and marks the declared minimum states'`

### Reglas relacionadas

- **BR-AUTOMATION-STATE-MACHINE-002** — el estado inicial tampoco se elimina; un estado mínimo puede ser además el inicial.
- **BR-AUTOMATION-STATE-MACHINE-005** — el registro asegura los estados mínimos en cada arranque y nunca sobrescribe `name` ni `color`.
- **BR-AUTOMATION-STATE-MACHINE-006** — la categoría de un estado no mínimo debe ser de su misma máquina.

**Severidad `blocking`**: el código del consumidor depende de estos estados por `code` (`IAutomationStateMachineReader.findStateByCode`); borrarlos o moverlos de categoría rompe el filtrado por categoría y las transiciones del consumidor.

**Diferencias proposal vs. código**: (a) la propuesta dice que el `code` inmutable es propio de los mínimos; en el código el `code` es `createOnly` para TODOS los estados. (b) La inmutabilidad de categoría solo se aplica a los mínimos; un no mínimo sí puede cambiar de categoría dentro de su máquina. (c) `machineId` de todo estado también es `createOnly` (no se menciona en la propuesta).

## BR-AUTOMATION-STATE-MACHINE-002 — Cada máquina tiene exactamente un estado inicial

| Campo     | Valor                                                                            |
| --------- | -------------------------------------------------------------------------------- |
| Estado    | `active`                                                                         |
| Severidad | `blocking`                                                                       |
| Origen    | `openspec/changes/archive/2026-09-29-add-configurable-state-machine/proposal.md`; antes `BR-TOOLS-STATE-MACHINE-002`, movida a `automation` por T-224 |
| Efecto en | automation/state-machine-state — campo `isInitial`                                    |

### Enunciado

Cada máquina tiene exactamente un estado con `isInitial = true`. Marcar un estado como inicial (al crearlo o al actualizarlo) desmarca el anterior en la misma transacción, con el desmarcado primero; desmarcar el inicial actual o eliminarlo se rechaza, de modo que la única forma de mover la marca es marcar otro estado. El registro fija el inicial solo en el primer arranque y valida que la declaración del consumidor traiga exactamente uno.

### Diagrama de cascada

```
create/update de un estado con isInitial = true
  │
  ▼
¿ya era el inicial (update)?  ── sí ──▶ sin cambios
  │ no
  ▼
transacción única
  ├─ desmarcar el/los iniciales previos de la máquina (isInitial = false)
  └─ crear / actualizar el estado con isInitial = true
```

### Casos exhaustivos

| # | Operación                                                            | Resultado                                                                                              |
| - | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 1 | Crear estado con `isInitial: true`                                   | En UNA transacción: se desmarca el inicial previo y se crea el nuevo                                   |
| 2 | Crear estado con `isInitial: false`                                  | Se crea directamente, sin transacción ni cambio de inicial                                             |
| 3 | Actualizar un no inicial con `isInitial: true`                       | En UNA transacción: se desmarca el previo y se marca este                                              |
| 4 | Actualizar el inicial reenviando `isInitial: true`                   | Sin cambios sobre la marca                                                                              |
| 5 | Actualizar el inicial con `isInitial: false`                         | `BadRequestException` `automation.error.stateMachineInitialCannotBeUnflagged`                               |
| 6 | Actualizar un no inicial reenviando `isInitial: false`               | Procede                                                                                                 |
| 7 | Eliminar el estado inicial                                           | `BadRequestException` `automation.error.stateMachineInitialNotDeletable`; la fila queda                     |
| 8 | Fallo al desmarcar el inicial previo (crear/actualizar)              | La transacción se revierte: el nuevo estado no se crea / no se marca                                   |
| 9 | Declaración del consumidor con 0 o con más de un inicial             | `Error` plano al arrancar (`exactly one initial state is required`); no se escribe nada                |
| 10 | Arranque posterior con un estado mínimo añadido a la declaración    | Se crea NO inicial, aunque la declaración lo marque, porque la máquina ya tiene su inicial             |

### Implementa

- `backend/src/@app/automation/state-machine-state/application/create/automation-create-state-machine-state.handler.ts:60` — con `isInitial`, transacción única: desmarca los iniciales previos (66-78) y crea el nuevo (80); primero se desmarca porque marcar antes dejaría dos iniciales a mitad de escritura.
- `backend/src/@app/automation/state-machine-state/application/update/automation-update-state-machine-state-by-id.handler.ts:79` — rechaza desmarcar el inicial actual; `:84` `flagsAsInitial`; `:95-124` transacción que desmarca el previo y marca este.
- `backend/src/@app/automation/state-machine-state/application/delete/automation-delete-state-machine-state-by-id.handler.ts:47` — rechaza eliminar el inicial.
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-declaration.validator.ts:44` — la declaración debe traer exactamente un inicial.
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-registrar.adapter.ts:126` — `isInitial: isFirstBoot && Boolean(state.isInitial)`: el inicial solo se fija cuando la máquina no existía.
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.ts:41` — `enter` busca el inicial y rechaza con `stateMachineInitialStateMissing` si no hay.

### Tests

- `backend/src/@app/automation/state-machine-state/application/create/automation-create-state-machine-state.handler.spec.ts:101` — `'creates a non-initial state directly, with no transaction and no initial switch'`
- `backend/src/@app/automation/state-machine-state/application/create/automation-create-state-machine-state.handler.spec.ts:110` — `'clears the previous initial state and creates the new one inside ONE transaction'`
- `backend/src/@app/automation/state-machine-state/application/create/automation-create-state-machine-state.handler.spec.ts:137` — `'does not create the state when clearing the previous initial fails'`
- `backend/src/@app/automation/state-machine-state/application/update/automation-update-state-machine-state-by-id.handler.spec.ts:173` — `'clears the previous initial state and flags the new one inside ONE transaction'`
- `backend/src/@app/automation/state-machine-state/application/update/automation-update-state-machine-state-by-id.handler.spec.ts:192` — `'does not flag the new state when clearing the previous initial fails'`
- `backend/src/@app/automation/state-machine-state/application/update/automation-update-state-machine-state-by-id.handler.spec.ts:203` — `'leaves the current initial state alone when an update echoes isInitial true'`
- `backend/src/@app/automation/state-machine-state/application/update/automation-update-state-machine-state-by-id.handler.spec.ts:217` — `'rejects unflagging the current initial state'`
- `backend/src/@app/automation/state-machine-state/application/update/automation-update-state-machine-state-by-id.handler.spec.ts:232` — `'accepts an echoed isInitial false on a state that is not the initial one'`
- `backend/src/@app/automation/state-machine-state/application/delete/automation-delete-state-machine-state-by-id.handler.spec.ts:69` — `'rejects deleting the initial state and leaves it in place'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-declaration.validator.spec.ts:36` — `'rejects two initial states naming the machine'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-declaration.validator.spec.ts:45` — `'rejects a declaration with no initial state'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-registrar.adapter.spec.ts:213` — `'creates a minimum state added to the declaration NOT initial, leaving the current initial alone'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.spec.ts:148` — `'rejects when the machine has no initial state, writing nothing'`
- `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts:245` — `'flags exactly one initial state and marks the declared minimum states'`

### Reglas relacionadas

- **BR-AUTOMATION-STATE-MACHINE-001** — los estados mínimos tampoco se eliminan.
- **BR-AUTOMATION-STATE-MACHINE-005** — el registro fija el inicial solo en el primer arranque.
- **BR-AUTOMATION-STATE-MACHINE-004** — `enter` deja la fila de historial en el estado inicial.

**Severidad `blocking`**: sin inicial único, un elemento nuevo no tiene dónde entrar (`enter` falla) o entra en un estado ambiguo.

**Diferencia proposal vs. código**: coincide. Matiz: la exclusividad se sostiene en los handlers (no hay restricción única en base de datos) y el registro escribe por servicios, sin pasar por ellos; la validación de la declaración cubre ese camino.

## BR-AUTOMATION-STATE-MACHINE-003 — Una transición solo se ejecuta si existe su fila; la manual exige un rol autorizado (fail-closed)

| Campo     | Valor                                                                                       |
| --------- | ------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                    |
| Severidad | `blocking`                                                                                  |
| Origen    | `openspec/changes/archive/2026-09-29-add-configurable-state-machine/proposal.md`; antes `BR-TOOLS-STATE-MACHINE-003`, movida a `automation` por T-224 |
| Trigger en | fixture/stateful-item (consumidor de referencia)                                           |
| Efecto en | automation/state-machine-history — una fila por transición aceptada                              |

### Enunciado

El puerto `IAutomationStateMachineTransitioner.transition` solo ejecuta una transición si existe una fila (máquina, origen, destino, `isAutomatic`) exacta para el modo pedido. Una transición manual exige que la cuenta tenga al menos uno de los roles de la fila; sin cuenta o con una fila sin roles no la ejecuta nadie (fail-closed). Una automática no mira roles y no registra cuenta. El rechazo es una `BadRequestException` traducida lanzada antes de escribir el historial, con clave distinta por modo y con los nombres de los estados como parámetros.

### Casos exhaustivos

| # | Modo      | Fila (origen, destino, modo) | Roles de la cuenta vs. roles de la fila | Resultado                                                                                              |
| - | --------- | ---------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 1 | manual    | no existe                    | —                                       | `automation.error.stateMachineManualTransitionNotFound` (params `entityType`, `fromStateName`, `toStateName`); nada escrito |
| 2 | automática| no existe                    | —                                       | `automation.error.stateMachineAutomaticTransitionNotFound` (mismos params); nada escrito                     |
| 3 | manual    | existe                       | la cuenta no tiene ninguno              | `automation.error.stateMachineTransitionForbidden`; nada escrito                                             |
| 4 | manual    | existe, sin roles            | cualquiera                              | `automation.error.stateMachineTransitionForbidden` para todos (fail-closed)                                  |
| 5 | manual    | existe                       | sin cuenta (`null`)                     | `automation.error.stateMachineTransitionForbidden`                                                           |
| 6 | manual    | existe                       | la cuenta tiene al menos uno            | Procede; historial con `accountId` de la cuenta                                                        |
| 7 | automática| existe (con o sin roles)     | ignorados                               | Procede; historial con `accountId = null`                                                              |
| 8 | cualquiera| —                            | no hay máquina registrada para `entityType` | `automation.error.stateMachineNotRegistered`                                                            |
| 9 | manual y automática del mismo par | solo existe la de un modo | —                                 | Solo el modo con fila procede; el otro falla con su clave `...NotFound`                                 |
| 10 | petición obsoleta (el estado guardado ya no es el origen) | no hay fila desde el estado guardado | —          | Rechazada como caso 1/2 sin lógica extra: el consumidor pasa su estado ALMACENADO como origen         |
| 11 | vía API (GraphQL/REST) del consumidor | — | —                                       | Siempre modo manual con comprobación de roles, sea lo que sea que traiga el cuerpo; el modo automático solo lo pide código en proceso |

### Diagrama de cascada

```
transition(entityType, itemId, from, to, isAutomatic, account)
  │
  ▼
¿existe máquina? ── no ──▶ stateMachineNotRegistered
  │ sí
  ▼
¿fila (máquina, from, to, isAutomatic)? ── no ──▶ stateMachine{Manual|Automatic}TransitionNotFound
  │ sí
  ▼
¿manual? ── no ──▶ (salta roles)
  │ sí
  ▼
¿algún rol de la cuenta ∈ roles de la fila? ── no ──▶ stateMachineTransitionForbidden
  │ sí
  ▼
fila de historial (accountId = null si automática) ──▶ devuelve el estado destino
```

### Implementa

- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.ts:87` — busca la fila por máquina, origen, destino y modo, con la relación `roles`.
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.ts:101` — sin fila: clave por modo y nombres de los estados leídos solo en este camino de rechazo (`:159` `resolveStateName`, que cae al id si el estado no existe).
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.ts:118` — autorización manual: intersección de roles de la cuenta con los de la fila; sin cuenta o sin roles, la intersección es vacía (fail-closed).
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.ts:145` — `accountId: isAutomatic ? null : (account?.id ?? null)`.
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.ts:169` — `resolveMachineId`: `stateMachineNotRegistered`.
- `backend/src/@app/fixture/stateful-item/application/transition/fixture-transition-stateful-item.handler.ts:45` — el modo automático es un argumento final en proceso; el resolver y el controlador nunca lo pasan y `payload` no se lee para el modo (`:66` `options?.isAutomatic ?? false`).
- `backend/src/@app/fixture/stateful-item/application/transition/fixture-transition-stateful-item.handler.ts:65` — el origen es `statefulItem.stateId` (estado almacenado).
- `backend/src/i18n/en/automation.json:10-12` (y `es/automation.json`) — claves traducidas de los rechazos.

### Tests

- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.spec.ts:180` — `'rejects when no machine is registered for the entity type'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.spec.ts:194` — `it.each` `'rejects a missing $key edge with state names as params and writes no history'` (manual y automática)
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.spec.ts:235` — `'falls back to the state id when a state does not resolve to a row'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.spec.ts:247` — `'does not look up the state names on the happy path beyond the target state'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.spec.ts:255` — `'rejects a manual transition when the account holds none of the authorized roles'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.spec.ts:267` — `'rejects a manual transition with no roles for EVERYONE (fail-closed)'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.spec.ts:278` — `'rejects a manual transition requested with no account'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.spec.ts:289` — `'accepts a manual transition when the account holds one of the roles and records the account'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.spec.ts:310` — `'runs an automatic transition ignoring roles and records no account'`
- `backend/src/@app/fixture/stateful-item/application/transition/fixture-transition-stateful-item.handler.spec.ts:87` — `'requests an automatic transition only through the trailing in-process argument, with no account of its own'`
- `backend/src/@app/fixture/stateful-item/application/transition/fixture-transition-stateful-item.handler.spec.ts:95` — `'ignores an isAutomatic smuggled into the payload: the role-checked manual mode runs'`
- `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts:459` — `'is rejected for an account holding none of the roles, and changes nothing'`
- `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts:472` — `'is accepted for an account holding an authorized role and records that account'`
- `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts:485` — `'with no roles on the edge is rejected for everyone'`
- `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts:381` — `'runs ignoring roles and records no account'`
- `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts:501` — `'is rejected when the edge from the stored state does not exist'`
- `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts:516` — `'is unreachable in both modes but stays in the configuration'`

### Reglas relacionadas

- **BR-TOOLS-CUSTOM-FIELD-004** — mismo criterio fail-closed: una transición manual sin roles no la ejecuta nadie, igual que un grupo sin `entity_types` no aflora en ninguna entidad.
- **BR-AUTOMATION-STATE-MACHINE-004** — cada transición aceptada deja su fila de historial.
- **BR-AUTOMATION-STATE-MACHINE-007** — el estado almacenado solo cambia a través de este puerto.

**Severidad `blocking`**: es la barrera de autorización del ciclo de vida; romperla permite saltar aristas no configuradas o ejecutar acciones manuales sin rol.

**Diferencias proposal vs. código**: (a) la propuesta no dice que el modo automático es inalcanzable desde la API del consumidor: en el código, el resolver/controlador siempre corre modo manual con roles y el automático solo lo pide un llamador en proceso (argumento final, no el cuerpo). (b) Los errores de "no existe la fila" no son uno solo: hay una clave por modo (`stateMachineManualTransitionNotFound` / `stateMachineAutomaticTransitionNotFound`) con los nombres de los estados. (c) La YAML afirma que un rol borrado de `iam` deja una fila de pivote huérfana que no autoriza a nadie; no lo he verificado en código ni hay test que lo cubra, por eso no figura en los casos.

## BR-AUTOMATION-STATE-MACHINE-004 — Toda entrada y toda transición dejan una fila de historial solo de inserción, en la misma transacción que el cambio de estado

| Campo     | Valor                                                                                 |
| --------- | ------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                              |
| Severidad | `blocking`                                                                            |
| Origen    | `openspec/changes/archive/2026-09-29-add-configurable-state-machine/proposal.md`; antes `BR-TOOLS-STATE-MACHINE-004`, movida a `automation` por T-224 |
| Efecto en | automation/state-machine-history — filas nuevas; consumidor — su `stateId`                 |

### Enunciado

`enter` y `transition` escriben una fila en `state_machine_history` (máquina, elemento, estado origen —vacío en la entrada—, estado destino, cuenta, modo, instante `createdAt`) con las `RepositoryOptions` del consumidor, de modo que el historial y el cambio del `stateId` del consumidor confirman o revierten juntos. El historial es solo de inserción: su API solo expone lecturas (no hay create, update ni delete) y ningún código lo edita ni lo borra. Un estado que aparece en el historial no se puede eliminar (clave foránea).

### Casos exhaustivos

| # | Movimiento                                              | `fromStateId` | `accountId`        | `isAutomatic`         | Resultado                                              |
| - | ------------------------------------------------------- | ------------- | ------------------ | --------------------- | ------------------------------------------------------ |
| 1 | Entrada con cuenta                                      | `null`        | id de la cuenta    | `false`               | Fila + estado inicial devuelto                         |
| 2 | Entrada sin cuenta (sistema)                            | `null`        | `null`             | `true`                | Fila registrada como automática                        |
| 3 | Transición manual aceptada                              | estado origen | id de la cuenta    | `false`               | Fila con la cuenta                                      |
| 4 | Transición automática aceptada                          | estado origen | `null`             | `true`                | Fila sin cuenta                                         |
| 5 | Transición o entrada rechazada                          | —             | —                  | —                     | No se escribe fila (el rechazo ocurre antes)           |
| 6 | Rechazo o fallo posterior dentro de la transacción del consumidor | —   | —                  | —                     | La fila se revierte junto con el cambio de `stateId`   |
| 7 | Update/delete/create de historial por la API            | —             | —                  | —                     | No existen esas operaciones (excluidas en la YAML)     |
| 8 | Eliminar un estado referenciado por el historial        | —             | —                  | —                     | Bloqueado por la FK                                    |

### Asunciones a verificar

- **[VERIFICAR caso 6]**: el puerto pasa la transacción del consumidor a las lecturas y a la escritura del historial (probado con mocks), y los dos consumidores de referencia usan una única `db.transaction`; la reversión conjunta real contra Postgres no la ejercita ningún test (el e2e no fuerza un fallo entre el historial y el `UPDATE`).
- **[VERIFICAR caso 8]**: el bloqueo por FK viene de la YAML (`state-machine-history.aurora.yaml:47-68`, `toStateId` sin `avoidConstraint`) y de la migración; ningún test lo ejercita.

### Implementa

- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.ts:59` — fila de historial de `enter` (`fromStateId: null`, `isAutomatic: account === null`).
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.ts:138` — fila de historial de `transition`, escrita después de las comprobaciones.
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.ts:154` — `toHandlerMeta`: propaga `options` (la transacción del consumidor) a cada lectura y escritura.
- `backend/src/@app/fixture/stateful-item/application/create/fixture-create-stateful-item.handler.ts:49` — `enter` y `INSERT` del elemento en una transacción; `enter` va primero.
- `backend/src/@app/fixture/stateful-item/application/transition/fixture-transition-stateful-item.handler.ts:56` — `transition` y `UPDATE` del `stateId` en una transacción.
- `cliter/automation/state-machine-history.aurora.yaml:95-121` — `excludedOperations` y `excludedFiles`: solo lecturas.

### Tests

- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.spec.ts:100` — `'returns the initial state snapshot and writes a history row with an empty from state'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.spec.ts:126` — `'records an entry with no account as automatic'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.spec.ts:135` — `'rejects when no machine is registered for the entity type, writing nothing'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.spec.ts:159` — `'reads inside the consumer transaction too'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.spec.ts:321` — `'carries the consumer transaction on the transition lookup and the history write'`
- `backend/src/@app/fixture/stateful-item/application/create/fixture-create-stateful-item.handler.spec.ts:43` — `'enters the machine and persists the returned initial state as stateId, in one transaction'`
- `backend/src/@app/fixture/stateful-item/application/create/fixture-create-stateful-item.handler.spec.ts:61` — `'enters BEFORE writing the item, so a rejected entry leaves no row'`
- `backend/src/@app/fixture/stateful-item/application/create/fixture-create-stateful-item.handler.spec.ts:69` — `'forwards the current account to the entry, so the history records who created the item'`
- `backend/src/@app/fixture/stateful-item/application/transition/fixture-transition-stateful-item.handler.spec.ts:62` — `'writes the new stateId, in the same transaction, only after the port accepts'`
- `backend/src/@app/fixture/stateful-item/application/transition/fixture-transition-stateful-item.handler.spec.ts:75` — `'leaves the item untouched when the port rejects'`
- `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts:342` — `'creates an item at the initial state and records the entry in the history'`
- `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts:381` — `'runs ignoring roles and records no account'`
- `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts:472` — `'is accepted for an account holding an authorized role and records that account'`

### Reglas relacionadas

- **BR-AUTOMATION-STATE-MACHINE-003** — solo las transiciones aceptadas escriben historial.
- **BR-AUTOMATION-STATE-MACHINE-007** — el `stateId` del consumidor cambia en la misma transacción que esta fila.
- **BR-AUTOMATION-STATE-MACHINE-002** — la entrada parte del estado inicial.

**Severidad `blocking`**: el historial es el registro de auditoría del ciclo de vida; perder una fila, o dejarla sin el cambio de estado que la justifica, deja el sistema inconsistente.

**Diferencia proposal vs. código**: la propuesta lista `(cuenta null si automática)` para todos los casos; en el código una ENTRADA sin cuenta se registra como `isAutomatic = true`, y una entrada con cuenta como manual. La atomicidad con el consumidor depende de que este pase su transacción; el puerto no puede imponerla.

## BR-AUTOMATION-STATE-MACHINE-005 — El registro asegura en cada arranque la máquina, sus categorías y sus estados mínimos, y siembra la configuración inicial una sola vez

| Campo     | Valor                                                                            |
| --------- | -------------------------------------------------------------------------------- |
| Estado    | `active`                                                                         |
| Severidad | `blocking`                                                                       |
| Origen    | `openspec/changes/archive/2026-09-29-add-configurable-state-machine/proposal.md`; antes `BR-TOOLS-STATE-MACHINE-005`, movida a `automation` por T-224 |
| Efecto en | automation/state-machine-machine, -category, -state, -transition                      |

### Enunciado

`IAutomationStateMachineRegistrar.register` corre en una única transacción: en cada arranque crea la máquina, cada categoría y cada estado mínimo declarados si faltan (buscados por `entityType` / `code`) y nunca actualiza una fila existente, de modo que `label`, `name`, `color` y `sort` editados por el cliente sobreviven. Los estados y transiciones de `initialConfiguration` y la marca de inicial se escriben solo en el arranque que crea la máquina, para no resucitar lo que el cliente borró. Una declaración inconsistente falla con un `Error` plano antes de escribir nada.

### Casos exhaustivos

| # | Situación                                                                     | Resultado                                                                                     |
| - | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 1 | Primer arranque (la máquina no existe)                                        | En UNA transacción: máquina, categorías, mínimos (uno inicial), configuración inicial y transiciones con sus roles |
| 2 | Arranque posterior, todo lo declarado ya existe                               | No escribe nada                                                                               |
| 3 | Arranque posterior, un estado de `initialConfiguration` borrado por el cliente | No se recrea                                                                                  |
| 4 | Arranque posterior, el cliente renombró un estado mínimo                      | El nombre se conserva (no hay servicio de update en el registro)                              |
| 5 | Arranque posterior, categoría añadida a la declaración                        | Se crea                                                                                       |
| 6 | Arranque posterior, estado mínimo añadido a la declaración                    | Se crea como mínimo y NO inicial                                                              |
| 7 | Declaración con código de categoría o de estado duplicado                     | `Error` plano `Invalid state machine declaration for "<entityType>": ...`; nada escrito       |
| 8 | Declaración con estado de categoría desconocida, o transición con estado desconocido | Mismo `Error`; nada escrito                                                            |
| 9 | Declaración con 0 o >1 inicial                                                | Mismo `Error`; nada escrito                                                                   |
| 10 | Un fallo a mitad de escritura                                                | La transacción se revierte entera                                                             |

### Implementa

- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-registrar.adapter.ts:57` — `register`: valida y abre la transacción única (57).
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-registrar.adapter.ts:67` — `isFirstBoot`: la máquina se crea solo si no existe (72-77).
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-registrar.adapter.ts:91` — categorías: se salta la que ya existe; `:130` estados mínimos: idem.
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-registrar.adapter.ts:137` — `if (!isFirstBoot || !declaration.initialConfiguration) return;`: la configuración inicial solo en el primer arranque; `:140-152` transiciones con `roleIds`.
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-declaration.validator.ts:8` — validación pura previa a cualquier escritura.
- `backend/src/@app/fixture/shared/services/fixture-state-machine.registration.ts:63` — el consumidor de referencia registra en `onApplicationBootstrap`.

### Tests

- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-registrar.adapter.spec.ts:100` — `'creates the machine, categories, minimum states and initial configuration in ONE transaction'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-registrar.adapter.spec.ts:122` — `'wires the ids: categories point at the machine, states at machine and category, transitions at states'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-registrar.adapter.spec.ts:168` — `'writes parents before children (machine, categories, states, transitions)'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-registrar.adapter.spec.ts:207` — `'writes nothing when everything declared already exists, and does not reseed the client-deleted ON_HOLD'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-registrar.adapter.spec.ts:213` — `'creates a minimum state added to the declaration NOT initial, leaving the current initial alone'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-registrar.adapter.spec.ts:237` — `'creates a category added to the declaration'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-registrar.adapter.spec.ts:256` — `'rejects an invalid declaration naming the machine and writes nothing'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-declaration.validator.spec.ts:54` — `'rejects a state code declared twice, across minimum and configured states'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-declaration.validator.spec.ts:63` — `'rejects a category code declared twice'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-declaration.validator.spec.ts:72` — `'rejects a state that references an unknown category, naming the state'`
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-declaration.validator.spec.ts:81` — `'rejects a transition whose from state is unknown, naming the edge'`
- `backend/src/@app/fixture/shared/services/fixture-state-machine.registration.spec.ts:31` — `'registers the machine ONCE at bootstrap, through the registrar token'`
- `backend/src/@app/fixture/shared/services/fixture-state-machine.registration.spec.ts:40` — `'declares the categories, minimum states and initial state of the fixture machine'`
- `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts:233` — `'holds exactly the categories the consumer declared'`
- `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts:262` — `'re-registering on a later boot creates nothing and overwrites no client edit'`

### Reglas relacionadas

- **BR-AUTOMATION-STATE-MACHINE-001** — los estados mínimos que el registro asegura.
- **BR-AUTOMATION-STATE-MACHINE-002** — el inicial solo se fija en el primer arranque.
- **BR-AUTOMATION-STATE-MACHINE-006** — el registro es el único que crea máquinas y categorías.

**Severidad `blocking`**: sobrescribir la configuración editada por el cliente en cada arranque, o dejar la máquina a medio escribir, corrompe el ciclo de vida de todos los elementos del consumidor.

**Diferencias proposal vs. código**: coincide. Matices que la propuesta no recoge: (a) la validación previa de la declaración con `Error` plano (no traducido, a propósito: es un fallo del código del consumidor visible al arrancar); (b) un estado mínimo añadido después se crea no inicial; (c) el registro escribe por servicios, no por handlers, así que no pasa por los guards de BR-001/002/006 y las mismas garantías las da el validador.

## BR-AUTOMATION-STATE-MACHINE-006 — Los extremos de una transición y la categoría de un estado pertenecen a su máquina, y el cliente no crea ni elimina máquinas ni categorías

| Campo     | Valor                                                                            |
| --------- | -------------------------------------------------------------------------------- |
| Estado    | `active`                                                                         |
| Severidad | `blocking`                                                                       |
| Origen    | `openspec/changes/archive/2026-09-29-add-configurable-state-machine/proposal.md`; antes `BR-TOOLS-STATE-MACHINE-006`, movida a `automation` por T-224 |
| Efecto en | automation/state-machine-transition, automation/state-machine-state                        |

### Enunciado

El estado origen y el destino de una transición, y la categoría de un estado, deben pertenecer a la misma máquina que la fila que los referencia; un id inexistente se trata igual (rechazo traducido en lugar del error crudo de la FK). `machineId` es `createOnly` en categoría, estado y transición, y `entityType` lo es en la máquina, así que la máquina de una fila no cambia. El cliente no puede crear ni eliminar máquinas ni categorías: esas operaciones no existen en la API y solo el registro las crea. El cliente sí puede crear, editar y eliminar estados y transiciones.

### Casos exhaustivos

| # | Operación                                                              | Resultado                                                                                     |
| - | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 1 | Crear transición con origen y destino de su máquina                    | Procede                                                                                       |
| 2 | Crear transición con origen o destino de OTRA máquina                  | `BadRequestException` `automation.error.stateMachineTransitionStateForeign` (params `stateId`, `machineId`) |
| 3 | Crear transición con un estado inexistente                             | Mismo rechazo                                                                                 |
| 4 | Actualizar una transición a un extremo nuevo de otra máquina           | Mismo rechazo (se compara con la `machineId` persistida)                                      |
| 5 | Actualizar una transición a un extremo nuevo de su máquina             | Procede                                                                                       |
| 6 | Actualizar una transición sin tocar los extremos                       | No relee los estados; procede                                                                 |
| 7 | Crear estado con categoría de OTRA máquina o inexistente               | `BadRequestException` `automation.error.stateMachineCategoryForeign` (params `categoryId`, `machineId`) |
| 8 | Actualizar la categoría de un estado no mínimo a una de otra máquina   | Mismo rechazo                                                                                 |
| 9 | Crear máquina o categoría por la API                                   | La operación no existe (create excluido de YAML, resolver, controlador, DTO y handler)        |
| 10 | Eliminar máquina o categoría por la API                               | La operación no existe (delete excluido)                                                     |
| 11 | Editar `label`/`sort` de una categoría, `label` de una máquina        | Procede                                                                                       |

### Asunciones a verificar

- **[VERIFICAR casos 9 y 10]**: la ausencia de las operaciones se declara en `excludedOperations` / `excludedFiles` de las YAML y no hay test que pruebe que la API no las expone.

### Implementa

- `backend/src/@app/automation/state-machine-transition/application/create/automation-create-state-machine-transition.handler.ts:38` — comprueba los dos extremos contra `payload.machineId`; rechazo en `:42`.
- `backend/src/@app/automation/state-machine-transition/application/update/automation-update-state-machine-transition-by-id.handler.ts:52` — comprueba solo los extremos nuevos contra la `machineId` persistida; rechazo en `:62`.
- `backend/src/@app/automation/state-machine-state/application/create/automation-create-state-machine-state.handler.ts:50` — la categoría debe ser de la máquina del estado; rechazo en `:50`.
- `backend/src/@app/automation/state-machine-state/application/update/automation-update-state-machine-state-by-id.handler.ts:66` — misma comprobación al cambiar de categoría; rechazo en `:66`.
- `cliter/automation/state-machine-machine.aurora.yaml:34` y `:59-79` — `entityType` `createOnly`; create/delete excluidos.
- `cliter/automation/state-machine-category.aurora.yaml:33`, `:50` y `:80-100` — `machineId` y `code` `createOnly`; create/delete excluidos.
- `cliter/automation/state-machine-state.aurora.yaml:32` y `cliter/automation/state-machine-transition.aurora.yaml:33` — `machineId` `createOnly`.
- `backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-registrar.adapter.ts:76` y `:92` — únicos escritores de máquina y categoría.

### Tests

- `backend/src/@app/automation/state-machine-transition/application/create/automation-create-state-machine-transition.handler.spec.ts:67` — `'creates a transition whose two states belong to the transition machine'`
- `backend/src/@app/automation/state-machine-transition/application/create/automation-create-state-machine-transition.handler.spec.ts:73` — `'rejects a from state of another machine with the FULL translated-error body'`
- `backend/src/@app/automation/state-machine-transition/application/create/automation-create-state-machine-transition.handler.spec.ts:89` — `'rejects a to state of another machine'`
- `backend/src/@app/automation/state-machine-transition/application/create/automation-create-state-machine-transition.handler.spec.ts:104` — `'rejects a state that does not exist'`
- `backend/src/@app/automation/state-machine-transition/application/update/automation-update-state-machine-transition-by-id.handler.spec.ts:68` — `'accepts a new to state of the transition machine'`
- `backend/src/@app/automation/state-machine-transition/application/update/automation-update-state-machine-transition-by-id.handler.spec.ts:78` — `'rejects a new to state of another machine with the FULL translated-error body'`
- `backend/src/@app/automation/state-machine-transition/application/update/automation-update-state-machine-transition-by-id.handler.spec.ts:100` — `'rejects a new from state of another machine'`
- `backend/src/@app/automation/state-machine-transition/application/update/automation-update-state-machine-transition-by-id.handler.spec.ts:114` — `'does not look the states up when the payload leaves them unchanged'`
- `backend/src/@app/automation/state-machine-state/application/create/automation-create-state-machine-state.handler.spec.ts:73` — `'rejects a category of another machine with the FULL translated-error body'`
- `backend/src/@app/automation/state-machine-state/application/create/automation-create-state-machine-state.handler.spec.ts:93` — `'rejects a category that does not exist'`
- `backend/src/@app/automation/state-machine-state/application/update/automation-update-state-machine-state-by-id.handler.spec.ts:95` — `'rejects a category of another machine (non-minimum state)'`
- `backend/src/@app/automation/state-machine-state/application/update/automation-update-state-machine-state-by-id.handler.spec.ts:113` — `'accepts a category of the same machine on a non-minimum state'`

### Reglas relacionadas

- **BR-AUTOMATION-STATE-MACHINE-001** — la categoría de un estado mínimo ni siquiera puede cambiar dentro de su máquina.
- **BR-AUTOMATION-STATE-MACHINE-005** — el registro es el único que crea máquinas y categorías.
- **BR-AUTOMATION-STATE-MACHINE-003** — la búsqueda de la transición filtra por máquina.

**Severidad `blocking`**: una arista o categoría cruzada entre máquinas produce transiciones que el puerto resuelve mal y estados clasificados bajo una categoría ajena, sin que ninguna FK lo impida.

**Diferencias proposal vs. código**: (a) la propuesta dice "el cliente no crea ni elimina máquinas ni categorías"; en el código esto es la ausencia de la operación en la API (no un guard) y además `entityType`, `machineId` y `code` de categoría son `createOnly`, cosa que la propuesta no menciona. (b) En update, solo se valida el extremo/categoría que cambia. (c) El registro escribe por servicios y no pasa por estos guards; la coherencia de sus referencias la da el validador de la declaración (BR-005).

## BR-AUTOMATION-STATE-MACHINE-007 — El estado actual lo guarda el consumidor en un `stateId` de solo lectura que solo cambia a través del puerto

| Campo     | Valor                                                                            |
| --------- | -------------------------------------------------------------------------------- |
| Estado    | `active`                                                                         |
| Severidad | `blocking`                                                                       |
| Origen    | `openspec/changes/archive/2026-09-29-add-configurable-state-machine/proposal.md`; antes `BR-TOOLS-STATE-MACHINE-007`, movida a `automation` por T-224 |
| Trigger en | fixture/stateful-item (consumidor de referencia)                                |
| Efecto en | fixture/stateful-item — campo `stateId`                                          |

### Enunciado

Cada entidad consumidora guarda su estado actual en una columna `stateId` (relación cross-BC a `automation/state-machine-state`) declarada `readOnly: true` en su YAML: ninguna operación genérica de create o update puede escribirla y el intento se rechaza con 400. El valor lo fija solo el puerto: el handler de create lo obtiene de `enter` y la operación de transición de `transition`, siempre en la misma transacción que la fila de historial. La regla se cumple en el consumidor, no en `automation`: cada entidad que adopte la máquina debe declarar el campo así. La entidad `fixture/stateful-item` es la implementación de referencia.

### Casos exhaustivos

| # | Operación sobre el consumidor                                    | Resultado                                                                                     |
| - | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 1 | Crear con `stateId` en el cuerpo                                 | 400; no se crea nada                                                                          |
| 2 | Actualizar con `stateId` en el cuerpo                            | 400; el estado guardado no cambia                                                             |
| 3 | Crear sin `stateId`                                              | El handler llama a `enter` y persiste el estado inicial devuelto, en la misma transacción que el historial |
| 4 | Operación de transición aceptada por el puerto                   | `stateId` pasa al estado destino y se escribe la fila de historial, en una transacción        |
| 5 | Operación de transición rechazada por el puerto                  | El elemento no cambia y no hay historial (todo revertido)                                     |
| 6 | Elemento inexistente en la transición                            | `NotFoundException`                                                                            |

### Asunciones a verificar

- **[ASUNCIÓN]**: el mecanismo por el que el pipeline rechaza un campo `readOnly` (`@ApplySchema` sobre el FieldSchema) se ejerce solo por el e2e (`400`); no hay spec unitario en `fixture` ni en `automation` que lo pruebe.

### Implementa

- `cliter/fixture/stateful-item.aurora.yaml:31-45` — `stateId` `readOnly: true`, relación cross-BC sin FK.
- `backend/src/@app/fixture/stateful-item/domain/fixture-stateful-item.field-schema.ts:31` — `readOnly: true` en el FieldSchema del consumidor.
- `backend/src/@app/fixture/stateful-item/application/create/fixture-create-stateful-item.handler.ts:54` — `enter` y persistencia del `stateId` devuelto (`:61`) dentro de una transacción.
- `backend/src/@app/fixture/stateful-item/application/transition/fixture-transition-stateful-item.handler.ts:61` — `transition` y escritura del `stateId` por el servicio de update (`:71`), sin `@ApplySchema` porque `stateId` es `readOnly` y el pipeline lo rechazaría.

### Tests

- `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts:361` — `'rejects a create carrying stateId with a 400'`
- `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts:369` — `'rejects an update carrying stateId with a 400 and keeps the stored state'`
- `backend/test/acceptance/fixture/state-machine-capability.e2e-spec.ts:342` — `'creates an item at the initial state and records the entry in the history'`
- `backend/src/@app/fixture/stateful-item/application/create/fixture-create-stateful-item.handler.spec.ts:43` — `'enters the machine and persists the returned initial state as stateId, in one transaction'`
- `backend/src/@app/fixture/stateful-item/application/transition/fixture-transition-stateful-item.handler.spec.ts:62` — `'writes the new stateId, in the same transaction, only after the port accepts'`
- `backend/src/@app/fixture/stateful-item/application/transition/fixture-transition-stateful-item.handler.spec.ts:75` — `'leaves the item untouched when the port rejects'`

### Reglas relacionadas

- **BR-AUTOMATION-STATE-MACHINE-003** — el puerto de transición es la única vía de cambio.
- **BR-AUTOMATION-STATE-MACHINE-004** — el `stateId` y el historial cambian en la misma transacción.

**Severidad `blocking`**: si el `stateId` se pudiera escribir por la API genérica, se saltaría la validación de aristas, la autorización por rol y el historial.

**Diferencias proposal vs. código**: coincide. Matices: el update handler del consumidor no tiene guard propio; el rechazo lo hace `readOnly` en el pipeline; y la regla no la impone `automation` sino la declaración del consumidor, de ahí que no exista test ni guard en `automation` que fuerce a un consumidor nuevo a hacerlo.
