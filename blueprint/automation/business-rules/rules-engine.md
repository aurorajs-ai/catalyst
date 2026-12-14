---
bounded_contexts:
  - automation
aggregates:
  - automation/rules-engine-entity
  - automation/rules-engine-field
  - automation/rules-engine-operator
  - automation/rules-engine-action-type
  - automation/rules-engine-rule
  - automation/rules-engine-condition
  - automation/rules-engine-action
  - automation/rules-engine-mailbox
  - automation/rules-engine-destination-code
  - automation/rules-engine-destination-code-mailbox
last_updated: 2026-12-14
keywords:
  - motor de reglas
  - rules engine
  - regla
  - rule
  - condición
  - condition
  - acción
  - action
  - prioridad
  - priority
  - código de destino
  - destination code
  - buzón
  - mailbox
paths:
  - blueprint/automation/rules-engine-*.module.yaml
  - backend/src/@app/automation/rules-engine-*/**
  - backend/src/@app/automation/shared/**
  - backend/src/@bridges/automation/rules-engine/**
---

# Reglas del Motor de Reglas

> **Glosario**:
>
> - **entidad**: consumidor inscrito en el motor (`entityType` único); agrupa sus campos, sus tipos de acción y sus reglas.
> - **hecho**: valor de un campo del elemento, calculado por la función que el consumidor inscribe para ese campo.
> - **regla**: conjunto de condiciones y acciones con una prioridad numérica; se cumple cuando se cumplen todas sus condiciones.
> - **acción**: tipo de acción inscrito por el consumidor (o `MOVE_TO_STATE`) con sus parámetros; se ejecuta en su propio punto de guardado.
> - **código de destino**: código asociado a uno o varios buzones de correo.
> - **puerto**: contrato de `@bridges/automation/rules-engine/` (Registrar, Evaluator) por el que el consumidor usa el motor.

---

## BR-AUTOMATION-RULES-ENGINE-004 — Una acción que falla queda registrada como fallida en su resultado, deshace solo su propio punto de guardado y no impide ejecutar ni registrar las demás acciones de la evaluación.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-10-01-add-rules-engine/proposal.md`                |

### Enunciado

Cada acción se ejecuta dentro de su propio savepoint de la transacción de la evaluación. Si el manejador lanza, se deshace únicamente ese savepoint, la acción se informa como `failed` con `ACTION_FAILED` y el mensaje del error, y la evaluación continúa con las acciones restantes de la misma regla y de las reglas siguientes. Las acciones ya ejecutadas conservan sus efectos y su resultado; el fallo no se propaga al consumidor ni aborta su transacción.

### Casos exhaustivos

| # | Situación                                                                       | Resultado                                                                                                  |
| - | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 1 | Regla con acciones A, B, C y B lanza                                            | A `succeeded`; B `failed` (`ACTION_FAILED`, mensaje del error); C se ejecuta y se informa                  |
| 2 | Escrituras de A, B y C en el caso 1                                             | Persisten las de A y las de C; las de B se deshacen                                                        |
| 3 | La acción falla y hay reglas posteriores                                        | Las reglas posteriores se evalúan y ejecutan con normalidad                                                |
| 4 | La acción lanza algo que no es `Error`                                          | El mensaje es el JSON del valor lanzado                                                                    |
| 5 | La acción tiene éxito y devuelve un objeto                                      | `succeeded` con `output`; sin objeto, el resultado no lleva `output`                                       |
| 6 | La acción falla y el consumidor aportó su transacción                           | La transacción del consumidor sigue viva; solo se deshace el savepoint                                     |
| 7 | La transacción del consumidor revierte después de la evaluación                 | Ninguna escritura de ninguna acción persiste                                                               |
| 8 | Fallo de la acción `MOVE_TO_STATE` (estado inexistente o arista automática rechazada) | `failed`; el elemento no cambia de estado ni se escribe historial (el savepoint cubre ambas escrituras) |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:195` — ejecuta el manejador dentro de `runInSavepoint` en un `try`; el `catch` (`:208`) lo traduce a `failed` con `ACTION_FAILED` y sigue con la siguiente acción.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:65` — `messageOf`: mensaje del `Error` o JSON del valor lanzado.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:207` — el resultado `succeeded` incluye `output` solo si el manejador devolvió algo.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:134` — `runInSavepoint`: abre un savepoint anidado sobre la transacción de la evaluación y pasa sus opciones al manejador.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:53` — une la transacción del consumidor si la hay y, si no, abre una propia (`:59`).

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:386` — `'runs every action in its own savepoint and hands that savepoint to the handler as options'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:432` — `'reports a failing action as failed with its message and still runs the next ones, keeping earlier effects'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:465` — `'carries an output object back and omits the output when the handler returns nothing'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:137` — `'joins the consumer transaction when given, opening none of its own'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:201` — `'runs every action in its own savepoint of the run transaction and hands it over as options'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:231` — `'does not abort the run when an action throws: it is reported failed and the consumer transaction goes on'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1260` — `'rolls back only the failing action between two succeeding ones'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1316` — `'rolls back every write of the evaluation when the consumer transaction rolls back'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1508` — `'fails the action when the machine has no automatic edge and leaves the item alone'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-032** — la memoria de hechos no se vacía dentro de un paso: una acción fallida no cambia lo que la recogida ya leyó.
- **BR-AUTOMATION-RULES-ENGINE-005** — un tipo de acción no inscrito también se informa como `failed`, pero sin savepoint porque no se ejecuta nada.
- **BR-AUTOMATION-RULES-ENGINE-009** — `MOVE_TO_STATE` escribe historial y `stateId` en el savepoint de la acción, así que un fallo los deshace juntos.

**Severidad `blocking`**: un fallo que abortara la evaluación dejaría reglas sin ejecutar sin que el consumidor lo viera; uno que no deshiciera su savepoint dejaría escrituras parciales de una acción que figura como fallida.

## BR-AUTOMATION-RULES-ENGINE-005 — Un campo, operador o tipo de acción que existe en el catálogo pero no está inscrito en el código produce un resultado de error explícito en la evaluación, nunca un salto silencioso.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-10-01-add-rules-engine/proposal.md`                |

### Enunciado

El catálogo nunca borra lo que el código deja de inscribir (BR-011), así que una regla puede referirse a un campo, operador o tipo de acción sin implementación en el proceso. En ese caso la evaluación lo informa de forma explícita con un código y un mensaje que nombran el elemento: una condición queda en `error` (y su regla no se cumple) y una acción queda `failed` mientras las demás acciones siguen. Evaluar un `entityType` que ninguna inscripción declaró no produce resultado: lanza.

### Casos exhaustivos

| # | Situación                                                                          | Resultado                                                                                                            |
| - | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| 1 | Condición sobre un campo del catálogo no inscrito en el código                     | Condición `error` con `FIELD_NOT_REGISTERED` y el nombre del campo y de la entidad; la regla no se cumple             |
| 2 | Condición con un operador no inscrito                                              | Condición `error` con `OPERATOR_NOT_REGISTERED` y el código; no se resuelve el hecho; la regla no se cumple            |
| 3 | Campo y operador ambos no inscritos                                                | Se informa el campo (se comprueba primero)                                                                           |
| 4 | Acción de un tipo de acción no inscrito                                            | Acción `failed` con `ACTION_TYPE_NOT_REGISTERED` y el código; las demás acciones de la regla se ejecutan              |
| 5 | Acción `MOVE_TO_STATE` en una entidad cuya declaración no enlaza `stateMachines`   | Mismo caso que 4: se informa como tipo de acción no inscrito                                                         |
| 6 | Resolutor de un campo inscrito que lanza                                           | Condición `error` con `FACT_RESOLUTION_FAILED` (no es un código no inscrito, pero sigue el mismo principio de error explícito) |
| 7 | `evaluate` con un `entityType` que ninguna inscripción declaró                     | Lanza `Error` (`Rules engine entity "X" is not registered in this process`) sin abrir transacción ni cargar reglas  |
| 8 | Código no inscrito que una acción de la misma regla no usa                         | No afecta: solo se informa la condición o la acción que lo referencia                                                |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:131` — condición con campo no inscrito: `FIELD_NOT_REGISTERED`.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:138` — condición con operador no inscrito: `OPERATOR_NOT_REGISTERED`, antes de resolver el hecho.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:179` — acción con tipo no inscrito: `failed` con `ACTION_TYPE_NOT_REGISTERED` y `continue` con la siguiente.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:151` — resolutor que lanza: `FACT_RESOLUTION_FAILED`.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:47` — `entityType` no inscrito: lanza antes de cargar nada.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:121` — `MOVE_TO_STATE` solo existe como acción si la entidad enlazó `stateMachines`; si no, devuelve `undefined`.

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:524` — `'reports an unregistered field, names it, and does not match the rule'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:539` — `'reports an unregistered operator, names it, without resolving the fact'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:551` — `'reports an unregistered action type as failed, naming it, while the other actions still run'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:355` — `'marks every condition that reads a throwing resolver as an error, memoises the failure and leaves other rules alone'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:114` — `'throws, opening no transaction and loading no rule, when no registration declared the entityType'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:369` — `'reports a MOVE_TO_STATE row as an unregistered action type when the entity declares no state binding'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1424` — `'reports a condition on a dropped field as an error naming it, and the rule does not match'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1446` — `'reports an action of a dropped type as failed naming it while the others still run'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1471` — `'throws when no registration declared the entity type'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1383` — `'reports a throwing resolver as an error, does not match its rule and evaluates the rest'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-011** — el catálogo conserva los códigos que el código deja de declarar; de ahí que esta situación sea posible.
- **BR-AUTOMATION-RULES-ENGINE-032** — una condición en `error` impide que la regla se cumpla.
- **BR-AUTOMATION-RULES-ENGINE-004** — una acción `failed` no detiene las demás.

**Severidad `blocking`**: saltar en silencio una condición o una acción haría que una regla pareciera correcta mientras no hace lo que su configuración dice.

## BR-AUTOMATION-RULES-ENGINE-013 — Guardar una definición escribe la definición, sus columnas, sus filas, sus celdas y sus reglas generadas en una sola transacción, o no escribe nada.

| Campo     | Valor                                                                                       |
| --------- | ------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                    |
| Severidad | `blocking`                                                                                  |
| Origen    | `openspec/changes/archive/2026-10-08-add-rules-engine-decision-tables/proposal.md`          |
| Efecto en | automation/rules-engine-definition, -definition-column, -definition-row, -definition-cell, -rule, -condition, -action |

### Enunciado

El guardado recibe el estado completo deseado de una definición y escribe la definición, sus columnas, sus filas, sus celdas, las reglas generadas con sus condiciones y acciones, y la renumeración de prioridades de la entidad dentro de una única transacción. Cualquier rechazo o fallo deja la base de datos exactamente como estaba; lo mismo valen la reordenación de definiciones y de filas y el borrado de una definición.

### Casos exhaustivos

| #  | Situación                                                                                               | Resultado                                                                                                                                                                         |
| -- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1  | Guardado correcto                                                                                       | Plan de escritura y renumeración se ejecutan dentro de `db.transaction`; todas las lecturas y escrituras reciben el mismo manejador con la transacción; la respuesta se lee después de confirmar |
| 2  | Permiso insuficiente o validación fallida                                                               | Se rechaza antes de la primera escritura (BR-015, BR-016); nada escrito                                                                                                           |
| 3  | Una escritura falla a mitad del plan (p. ej. la clave primaria de la tercera fila ya existe)             | El ejecutor se detiene en la primera escritura que falla y rechaza; la transacción deshace lo ya escrito; no se renumera ni se devuelve nada; las reglas anteriores quedan intactas |
| 4  | Falla la renumeración al final                                                                          | Rechaza: nunca se confirma una entidad a medio renumerar                                                                                                                          |
| 5  | Orden interno del plan                                                                                  | Reglas de filas quitadas, celdas, filas y columnas quitadas, definición, columnas, filas, celdas, hijos de las reglas que se conservan, reglas, condiciones y acciones; respeta las claves foráneas |
| 6  | Reordenar definiciones o filas                                                                          | Las posiciones nuevas y la renumeración van en una transacción; una lista que no es exactamente el conjunto actual se rechaza antes de escribir; un fallo revierte las posiciones   |
| 7  | Borrar una definición                                                                                   | Borrado en cascada, borrado de la definición y renumeración en una transacción; si falla la cascada no se borra la definición ni se renumera                                        |
| 8  | Guardar sin cambios respecto a lo persistido                                                            | Se ejecuta igual la misma transacción; el plan no escribe filas de tabla salvo los hijos de las reglas, que se recrean                                                            |

### Implementa

- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.ts:68` — `db.transaction` que envuelve lectura del estado guardado, permisos, validación, plan, ejecución y renumeración (`:159`); el manejador con la transacción se construye en `:69`.
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.ts:162` — la definición devuelta se lee tras la transacción.
- `backend/src/@app/automation/shared/services/automation-rules-engine-write-plan-executor.service.ts:55` — `main`: aplica los grupos del plan en el orden de las claves foráneas con el mismo `handlerMeta`; un fallo rechaza y el resto no se ejecuta.
- `backend/src/@app/automation/rules-engine-definition/application/reorder/automation-reorder-rules-engine-definition.handler.ts:34` — reordenación de definiciones en una transacción (lista validada en `:45`, renumeración en `:61`).
- `backend/src/@app/automation/rules-engine-definition-row/application/reorder/automation-reorder-rules-engine-definition-row.handler.ts:36` — reordenación de filas en una transacción (lista validada en `:59`, renumeración en `:71`).
- `backend/src/@app/automation/rules-engine-definition/application/delete/automation-delete-rules-engine-definition-by-id.handler.ts:64` — cascada, borrado y renumeración en una transacción.

### Tests

- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.spec.ts:193` — `'applies the plan and renumbers the entity, both on the transaction handle'`
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.spec.ts:254` — `'returns the saved definition with its relations, read after the transaction'`
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.spec.ts:456` — `'rejects when a write fails in the middle of the plan and does not renumber or return'`
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.spec.ts:468` — `'rejects when the renumbering fails, so a half-renumbered entity is never committed'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-write-plan-executor.service.spec.ts:198` — `'applies the groups in the order the foreign keys require'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-write-plan-executor.service.spec.ts:229` — `'hands every write the same handler meta, so all of them share the transaction'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-write-plan-executor.service.spec.ts:236` — `'stops at the first failing write and rejects, leaving the rest unwritten'`
- `backend/src/@app/automation/rules-engine-definition/application/reorder/automation-reorder-rules-engine-definition.handler.spec.ts:112` — `'rejects when a write fails, so the transaction rolls the positions back'`
- `backend/src/@app/automation/rules-engine-definition-row/application/reorder/automation-reorder-rules-engine-definition-row.handler.spec.ts:119` — `'rejects when a write fails, so the transaction rolls the positions back'`
- `backend/src/@app/automation/rules-engine-definition/application/delete/automation-delete-rules-engine-definition-by-id.handler.spec.ts:183` — `'deletes the children first, then the definition, then renumbers, all on the transaction handle'`
- `backend/src/@app/automation/rules-engine-definition/application/delete/automation-delete-rules-engine-definition-by-id.handler.spec.ts:210` — `'rejects when the cascade fails and neither deletes the definition nor renumbers'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1736` — `'persists nothing when the write fails halfway'` (la huella de la definición nueva y de la existente y las prioridades de la entidad quedan como estaban)
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1867` — `'a list that is not exactly the current set'` (`it.each` en `:1875` y `:1896`): las prioridades no cambian
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1920` — `'deletes its columns, rows, cells and rules and renumbers the entity'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-012** — qué escribe el plan.
- **BR-AUTOMATION-RULES-ENGINE-030** — la descripción de la definición se escribe en esta misma transacción, con el resto de la estructura.
- **BR-AUTOMATION-RULES-ENGINE-014** — la renumeración que cierra la transacción.
- **BR-AUTOMATION-RULES-ENGINE-015** y **BR-AUTOMATION-RULES-ENGINE-016** — las comprobaciones que se hacen antes de la primera escritura.
- **BR-AUTOMATION-RULES-ENGINE-004** — contraste: en la evaluación cada acción tiene su propio punto de guardado y el fallo de una no deshace a las demás; aquí no hay aislamiento parcial.

**Severidad `blocking`**: un guardado a medias dejaría reglas que no corresponden a la tabla que el administrador ve, con prioridades con huecos o duplicadas, y la evaluación las ejecutaría igualmente.

**Diferencias título vs. código**: coincide. Matiz: el caso 8 sale del código (el plan recrea siempre las condiciones y acciones de las reglas conservadas), no tiene test propio con esa formulación; lo cubre `'recreates the conditions and actions of every kept rule...'` (BR-012).

---

## BR-AUTOMATION-RULES-ENGINE-014 — La prioridad de las reglas de una entidad se deriva en dos niveles, posición de la definición y posición de la fila, y se renumera completa en cada guardado y reordenación; no se intercalan filas de definiciones distintas.

| Campo     | Valor                                                                                       |
| --------- | ------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                    |
| Severidad | `blocking`                                                                                  |
| Origen    | `openspec/changes/archive/2026-10-08-add-rules-engine-decision-tables/proposal.md`          |
| Efecto en | automation/rules-engine-definition, -definition-row, -rule                                  |

### Enunciado

La prioridad de cada regla generada es `10 × posición` de su fila en la lista de todas las filas de la entidad ordenadas por (posición de la definición, posición de la fila). Esa numeración se recalcula para toda la entidad en cada guardado, borrado de definición y reordenación, de modo que ningún hueco ni empate persiste y las filas de una definición se ejecutan siempre todas antes que las de la siguiente; para intercalar se coloca otra definición donde deba ejecutarse.

### Casos exhaustivos

| #  | Situación                                                                                   | Resultado                                                                                                                                                  |
| -- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1  | Definición D1 con filas a, b y definición D2 con fila c                                      | Prioridades a=10, b=20, c=30                                                                                                                               |
| 2  | Añadir una fila a D1                                                                         | Se renumera todo: D1 = 10, 20, 30 y D2 = 40                                                                                                                |
| 3  | Guardar una definición nueva                                                                 | Se coloca al final de las de su entidad (`sort` = mayor existente + 1) y sus filas toman las prioridades siguientes                                         |
| 4  | Reordenar las definiciones de una entidad                                                    | La lista debe ser exactamente el conjunto actual; se guardan las posiciones nuevas y se renumera: D2, D1 da D2 = 10 y D1 = 20, 30                           |
| 5  | Reordenar las filas de una definición                                                        | Igual, con la entidad tomada de la definición; la regla de la fila movida se ejecuta antes o después según su nueva posición                               |
| 6  | Lista de reordenación a la que le falta un elemento, repite uno o incluye uno ajeno           | `BadRequestException` `automation.error.rulesEngineReorderListInvalid` (param `scope`); nada escrito                                                       |
| 7  | Reordenar las filas de una definición que no existe                                          | `NotFoundException`                                                                                                                                        |
| 8  | Fila inactiva                                                                                | Ocupa su hueco: reactivarla no desplaza a las demás                                                                                                        |
| 9  | Filas de definiciones distintas                                                              | Nunca se intercalan: toda fila de una definición anterior se ejecuta antes que cualquiera de una posterior                                                 |
| 10 | Guardar o reordenar en una entidad                                                           | Las reglas de otras entidades no cambian de prioridad (se filtra por entidad al calcular y al leer las reglas)                                             |
| 11 | Tras cualquier guardado, borrado o reordenación                                              | Las posiciones de las definiciones pasan a 0..n-1 y solo se escriben las reglas cuya prioridad difiere; si ya es coherente no se escribe nada               |
| 12 | Dos definiciones con la misma posición                                                       | Se respeta el orden de llegada; el empate no se guarda porque la renumeración lo elimina; el desempate por `rowId` del evaluador (BR-027) queda como red de seguridad que esta derivación no usa |
| 13 | Borrar una definición                                                                        | Se renumera la entidad: las definiciones restantes cierran el hueco                                                                                        |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-priorities.function.ts:24` — `automationRulesEnginePriorities`: `10 × posición` sobre las filas ordenadas por (definición, fila); ignora otras entidades (`:30`); `PRIORITY_STEP` en `:2`.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-priorities.function.ts:57` — `automationRulesEnginePriorityDeltas`: solo las reglas cuya prioridad difiere.
- `backend/src/@app/automation/shared/services/automation-rules-engine-renumber.service.ts:28` — `AutomationRulesEngineRenumberService.main`: definiciones a 0..n-1 (`:36`), prioridades derivadas (`:46`), escritura de los deltas (`:64`); lo llaman el guardado, ambas reordenaciones y el borrado.
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.ts:111` — prioridades de la entidad con las otras definiciones y la guardada (`:125`), posición de una definición nueva (`:120`), renumeración final (`:159`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-reorder-list.function.ts:8` — `automationRulesEngineAssertReorderList`: conjunto exacto, sin repetidos ni ajenos.
- `backend/src/@app/automation/rules-engine-definition/application/reorder/automation-reorder-rules-engine-definition.handler.ts:45` y `backend/src/@app/automation/rules-engine-definition-row/application/reorder/automation-reorder-rules-engine-definition-row.handler.ts:59` — validación de la lista antes de escribir; `NotFoundException` en `:47` del segundo.
- `backend/src/@app/automation/rules-engine-definition/application/delete/automation-delete-rules-engine-definition-by-id.handler.ts:104` — renumeración tras borrar.

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-priorities.function.spec.ts:21` — `'numbers every row of the first definition before any row of the second, in steps of 10'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-priorities.function.spec.ts:30` — `'orders by the sort of definitions and rows, not by the order of the input'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-priorities.function.spec.ts:46` — `'numbers inactive rows too, so reactivating one does not shift the others'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-priorities.function.spec.ts:62` — `'ignores the definitions of other entities'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-priorities.function.spec.ts:78` — `'returns only the rules whose stored priority differs from the derived one'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-renumber.service.spec.ts:45` — `'closes the gap of definition positions and derives every priority from the new order'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-renumber.service.spec.ts:70` — `'writes nothing when positions and priorities are already consistent'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-renumber.service.spec.ts:86` — `'reads only the given entity, through the transaction handle'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-reorder-list.function.spec.ts:19` — `'rejects a list that misses an element, with a translated 400'` (y los tres casos siguientes)
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.spec.ts:215` — `'appends the definition after the existing ones and derives the priorities from the two levels'`
- `backend/src/@app/automation/rules-engine-definition/application/reorder/automation-reorder-rules-engine-definition.handler.spec.ts:57` — `'stores the new positions of the definitions that moved and renumbers the entity, in one transaction'`
- `backend/src/@app/automation/rules-engine-definition-row/application/reorder/automation-reorder-rules-engine-definition-row.handler.spec.ts:94` — `'rejects a definition that does not exist'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1757` — `'derives priorities in two levels, in steps of 10, renumbering the whole entity'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1788` — `'keeps the definitions of equal authoring priority in call order and never leaves a tie'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1801` — `'leaves the priorities of another entity alone'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1810` — `'reorders the definitions of an entity atomically over GraphQL'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1830` — `'reorders the rows of a definition atomically over REST'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1845` — `'reorders the rows over GraphQL and the definitions over REST'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1875` y `:1896` — `it.each` de listas que no son el conjunto actual
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2448` — `'runs definitions of equal authoring priority in call order, whatever the names say'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-027** — el evaluador ejecuta por prioridad ascendente; esta regla es quien produce esas prioridades para las reglas generadas.
- **BR-AUTOMATION-RULES-ENGINE-032** — el orden de prioridad fija el orden de recogida y de aplicación de las acciones, no lo que ve cada condición: ninguna ve las acciones del mismo paso.
- **BR-AUTOMATION-RULES-ENGINE-012** — las reglas a las que se asigna la prioridad.
- **BR-AUTOMATION-RULES-ENGINE-013** — la renumeración va en la misma transacción que la escritura.

**Severidad `blocking`**: el orden de prioridad decide qué ve cada regla de los efectos de las anteriores (BR-002); una numeración con huecos desordenados, empates o filas de definiciones intercaladas cambiaría el resultado de la evaluación sin que el panel lo muestre.

**Diferencias título vs. código**: coincide. Matiz: la prioridad no se escribe por separado de la fila, la regla guarda la derivada y el evaluador solo la lee; no existe ningún campo de prioridad editable por el cliente en la tabla de decisión.

---

## BR-AUTOMATION-RULES-ENGINE-016 — Cambiar la estructura de una definición exige el permiso de estructura y cambiar sus filas exige el permiso de filas.

| Campo     | Valor                                                                                       |
| --------- | ------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                    |
| Severidad | `blocking`                                                                                  |
| Origen    | `openspec/changes/archive/2026-10-08-add-rules-engine-decision-tables/proposal.md`          |
| Efecto en | automation/rules-engine-definition, -definition-column, -definition-row, -definition-cell   |

### Enunciado

Un guardado se acepta solo si la cuenta tiene el permiso de cada parte que cambia: `automation.rulesEngineDefinition.update` para la estructura (nombre, columnas y sus valores permitidos, orden de las definiciones, creación y borrado) y `automation.rulesEngineDefinitionRow.update` para las filas (alta, baja, activación, orden y celdas de las columnas que se conservan). La comprobación compara el payload con lo guardado, se hace antes de validar y antes de la primera escritura, y rechaza con 403 la parte no permitida.

### Casos exhaustivos

| #  | Situación                                                                                                | Resultado                                                                                                                                                              |
| -- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1  | Cambia el nombre, una columna, sus valores permitidos o el orden de las columnas                          | Parte «estructura»: exige `automation.rulesEngineDefinition.update`                                                                                                    |
| 2  | Cambia una celda (valor o parámetros), el indicador de activa de una fila, se añade o quita una fila o se reordenan las filas | Parte «filas»: exige `automation.rulesEngineDefinitionRow.update`                                                                                       |
| 3  | Definición nueva sin filas                                                                               | Solo estructura                                                                                                                                                        |
| 4  | Definición nueva que ya trae filas                                                                       | Estructura y filas: exige ambos permisos                                                                                                                               |
| 5  | Se borra una columna con sus celdas                                                                      | Solo estructura: las celdas de una columna que no se conserva no cuentan como cambio de filas                                                                          |
| 6  | Se rellena una celda de una columna añadida en el mismo guardado                                         | Ambas partes                                                                                                                                                           |
| 7  | Payload igual a lo guardado                                                                              | Ninguna parte cambia: no se exige ninguno de los dos permisos en el manejador (el guard `@Auth` sigue exigiendo uno de ellos)                                          |
| 8  | Cuenta con solo el permiso de filas que cambia la estructura                                             | `ForbiddenException` 403 con el listado de permisos que faltan; HTTP 403 en REST; nada escrito                                                                         |
| 9  | Cuenta con solo el permiso de estructura que cambia una celda                                            | Igual que el caso 8                                                                                                                                                    |
| 10 | Cuenta con solo el permiso de filas que cambia una celda; cuenta con solo el de estructura que renombra o crea una definición vacía | Procede                                                                                                                  |
| 11 | Cuenta sin ninguno de los dos permisos                                                                   | Lo rechaza el guard `@Auth` antes del manejador: REST HTTP 403 con cuerpo `statusCode: 403`; GraphQL `originalError.statusCode` 403 y `extensions.code` `FORBIDDEN`                                                               |
| 12 | Llamada sin token válido                                                                                 | 401                                                                                                                                                                    |
| 13 | Reordenar las definiciones de una entidad; borrar una definición                                         | Permiso de estructura (`@Auth('automation.rulesEngineDefinition.update')`; el borrado usa `.update`, no el `.delete` generado)                                         |
| 14 | Reordenar las filas de una definición                                                                    | Permiso de filas (`@Auth('automation.rulesEngineDefinitionRow.update')`)                                                                                               |
| 15 | Petición sin cuenta o sin `dPermissions`                                                                 | Se trata como cuenta sin permisos                                                                                                                                      |
| 16 | Orden de comprobación                                                                                    | Permisos antes que validación y ambos antes de la primera escritura                                                                                                    |
| 17 | Permisos que lee el manejador                                                                            | `dPermissions.all` de la cuenta autenticada (BR-IAM-ACCOUNT-007); el panel calcula `canEditStructure` y `canEditRows` con los mismos nombres y la misma separación de partes, pero decide el servidor |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-permission-parts.function.ts:10` — constantes de los dos permisos (`:10`, `:14`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-permission-parts.function.ts:133` — `automationRulesEngineDefinitionPermissionParts`: definición nueva (`:138`), si no estructura (`structureChanged` `:46`) y filas (`rowsChanged` `:105`; solo columnas que se conservan en `:120`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-permission-parts.function.ts:148` — `automationRulesEngineDefinitionMissingPermissions`: los permisos de las partes cambiadas que la cuenta no tiene, en orden estable.
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.ts:92` — cálculo de las partes y `ForbiddenException` (`:98`), antes de validar (`:106`) y de escribir.
- `backend/src/@api/automation/rules-engine-definition/resolvers/automation-save-rules-engine-definition.resolver.ts:22` y `.../controllers/automation-save-rules-engine-definition.controller.ts:24` — `@Auth` con ambos permisos (basta uno para pasar el guard; el manejador exige el de cada parte cambiada).
- `backend/src/@api/automation/rules-engine-definition/resolvers/automation-reorder-rules-engine-definition.resolver.ts:15`, `.../controllers/automation-reorder-rules-engine-definition.controller.ts:17`, `.../controllers/automation-delete-rules-engine-definition-by-id.controller.ts:17` — `@Auth('automation.rulesEngineDefinition.update')`.
- `backend/src/@api/automation/rules-engine-definition-row/resolvers/automation-reorder-rules-engine-definition-row.resolver.ts:15` y `.../controllers/automation-reorder-rules-engine-definition-row.controller.ts:17` — `@Auth('automation.rulesEngineDefinitionRow.update')`.
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.ts:259` — `definitionDirtyParts`: las partes del guardado con el mismo criterio que el servidor.
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/features/rules-engine-definition-detail.page.ts:167` y `.../features/rules-engine-definition-panel.page.ts:297` — `canEditStructure` y `canEditRows` según `hasPermission`.

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-permission-parts.function.spec.ts:103` — `'touches nothing when the payload equals the persisted state'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-permission-parts.function.spec.ts:110` — `'counts a changed name as structure only'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-permission-parts.function.spec.ts:156` — `'counts an added column without cells as structure only'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-permission-parts.function.spec.ts:191` — `'counts deleting a column, with its cells, as structure only'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-permission-parts.function.spec.ts:202` — `'counts an edited cell as rows only'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-permission-parts.function.spec.ts:294` — `'counts a filled cell in a column added by the same save as both parts'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-permission-parts.function.spec.ts:310` — `'counts the active flag, a removed row and a reordered row as rows only'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-permission-parts.function.spec.ts:340` — `'needs both parts for a new definition that carries rows'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-permission-parts.function.spec.ts:347` — `'needs the structure part only for a new definition without rows'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-permission-parts.function.spec.ts:383` — `'uses the two generated permission names of design D10'`
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.spec.ts:345` — `'rejects a structure change from an account that holds only the rows permission (403)'`
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.spec.ts:383` — `'rejects a row change from an account that holds only the structure permission (403)'`
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.spec.ts:397` — `'accepts a row change from an account that holds only the rows permission'`
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.spec.ts:406` — `'checks the permissions before it validates anything'`
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.spec.ts:417` — `'treats a request with no account as having no permission'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1987` — `'answers 401 to an anonymous caller on every operation, over REST'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2012` — `'answers 401 to an anonymous caller on every operation, over GraphQL'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2031` — `'rejects an account with neither definition permission at the guard'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2087` — `'rejects a save from an account with neither definition permission at the guard'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2105` — `'lets an account holding only the rows permission change a cell'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2114` — `'rejects, with a 403 from the handler, an account holding only the rows permission that adds a column'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2134` — `'rejects, with a 403 from the handler, an account holding only the structure permission that changes a cell'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2150` — `'lets an account holding only the structure permission rename a definition and create an empty one'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2170` — `'requires both permissions to create a definition that already carries rows'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2185` — `'requires the structure permission to reorder the definitions of an entity'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2213` — `'requires the rows permission to reorder the rows of a definition'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2245` — `'requires the structure permission to delete a definition'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:321` — `describe('definitionDirtyParts')`

### Reglas relacionadas

- **BR-IAM-ACCOUNT-007** — de dónde sale `dPermissions.all`, que el manejador compara con los permisos de las partes.
- **BR-AUTOMATION-RULES-ENGINE-012** — los cambios de estructura y de filas son los que generan o borran reglas.
- **BR-AUTOMATION-RULES-ENGINE-013** — el rechazo ocurre antes de la transacción de escritura.
- **BR-AUTOMATION-RULES-ENGINE-014** — reordenar definiciones es estructura y reordenar filas es filas.
- **BR-AUTOMATION-RULES-ENGINE-028** — la marca «parar aquí» de una fila también es parte de filas.
- **BR-AUTOMATION-RULES-ENGINE-030** — la descripción de la definición también es parte de estructura.

**Severidad `blocking`**: sin la separación, quien solo debe rellenar valores de la tabla podría añadir o quitar columnas, y quien solo diseña la estructura podría cambiar los valores que gobiernan los envíos; son dos responsabilidades distintas del administrador.

**Diferencias título vs. código**: coincide. Matiz: hay dos rechazos, ambos `ForbiddenException` (REST HTTP 403; GraphQL `originalError.statusCode` 403). El guard `@Auth` (cuenta sin ninguno de los dos permisos) lista en el mensaje los permisos declarados en `@Auth`; el manejador, por una parte no permitida, lista solo los permisos que faltan. Además, con `@Auth` de la operación de guardado basta uno de los dos permisos para entrar: la exigencia por parte la hace el manejador, no el guard.

---

## BR-AUTOMATION-RULES-ENGINE-018 — Un campo de línea declarado se evalúa posición a posición: una condición de línea se cumple cuando al menos una posición la cumple, cada condición busca su propia posición y una lista sin posiciones no la cumple nunca.

| Campo     | Valor                                                                                                |
| --------- | ---------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                             |
| Severidad | `blocking`                                                                                           |
| Origen    | `openspec/changes/archive/2026-10-20-add-rules-engine-line-fields-and-list-operators/proposal.md`    |

### Enunciado

Un campo se trata como campo de línea solo si su declaración lo marca con `isLine`; el motor nunca lo infiere de que el hecho sea una lista. El resolutor de un campo de línea devuelve una posición por línea del documento, y una condición sobre él se cumple cuando al menos una posición cumple el operador, que se aplica a cada posición por separado. Cada condición busca su propia posición, sin correlación entre las condiciones de línea de una misma regla; una lista sin posiciones no cumple nunca ninguna condición, tampoco `NOT_EQUALS`, `NOT_EXISTS` ni `NOT_IN`.

Además: un campo no declarado como de línea conserva la semántica escalar aunque su resolutor devuelva una lista; si el resolutor de un campo de línea devuelve algo que no es una lista (`null` y `undefined` incluidos) la condición termina en `error` con el código `LINE_FACT_NOT_A_LIST` y la regla no se cumple; un `null` dentro de la lista es una posición sin valor.

### Casos exhaustivos

| #  | Situación                                                                                                    | Resultado                                                                                                                         |
| -- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| 1  | Campo de línea con posiciones `B`, `A` y condición `EQUALS "A"`                                               | `held`: basta una posición                                                                                                        |
| 2  | Posiciones `B`, `C` y condición `EQUALS "A"`                                                                  | `not-held`                                                                                                                        |
| 3  | Posiciones `A`, `B` y condición `NOT_EQUALS "A"`                                                              | `held`: significa «alguna posición difiere»                                                                                       |
| 4  | Posiciones `A`, `A` y condición `NOT_EQUALS "A"`                                                              | `not-held`                                                                                                                        |
| 5  | Lista de posiciones vacía, con cualquiera de los seis operadores (`EXISTS`, `NOT_EXISTS`, `EQUALS`, `NOT_EQUALS`, `IN`, `NOT_IN`) | `not-held` siempre: `some` sobre una lista vacía es falso, sin caso especial para los operadores `NOT_*`                          |
| 6  | Posiciones `x` y cadena vacía: `NOT_EXISTS` / `EXISTS`                                                         | `held` en ambos: alguna posición no tiene valor / alguna lo tiene                                                                 |
| 7  | Posiciones `x` y `null`, condición `NOT_EXISTS`                                                               | `held`: un `null` dentro de la lista es una posición sin valor                                                                    |
| 8  | Posiciones `A`, `B`, `Z` y condición `NOT_IN [A, B, C]` / posiciones `A`, `B`, `C` con la misma condición     | `held` (la posición `Z` queda fuera) / `not-held`                                                                                 |
| 9  | Una regla con dos condiciones de línea (`SKU EQUALS A`, `QUANTITY EQUALS 1`) y posiciones `A`,`B` y `5`,`1`   | Se cumple: cada condición halla su propia posición, no hay correlación                                                            |
| 10 | Una regla con una condición de línea y otra escalar                                                            | Se cumple solo si todas se cumplen (BR-002): el cuantificador vive dentro de una condición                                       |
| 11 | Campo sin `isLine` cuyo resolutor devuelve la lista `["A"]`                                                    | Semántica escalar: `EQUALS "A"` `not-held`, `NOT_EQUALS "A"` `held`                                                               |
| 12 | Campo de línea cuyo resolutor devuelve `null`, `undefined`, `"A"` u `{}`                                      | Resultado `error` con `LINE_FACT_NOT_A_LIST`, que nombra campo y entidad; la regla no se cumple                                   |
| 13 | Resultado de una condición sobre un campo de línea                                                             | Lleva `values` (o `value`) tal como están guardados y como `fact` la lista de posiciones                                          |
| 14 | `isLine` guardado en la fila del catálogo difiere del de la declaración en memoria                             | Manda la declaración en memoria: la lista y el cuantificador salen del mismo objeto del mismo proceso                             |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:96` — documentación del cuantificador y citas de BR-002 y BR-005.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:46` — `findField` devuelve `resolve` e `isLine` de la declaración en memoria.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:165` — el operando de la condición (`value`, `values`); en `:167` la rama de campo de línea.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:168` — hecho que no es lista: `error` `LINE_FACT_NOT_A_LIST` (`:170`); en `:175-181` el cuantificador `fact.some(...)` y el resultado con la lista de posiciones como `fact`.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:184` — rama escalar, sin cambios para un campo no declarado como de línea.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:254` — la regla se cumple cuando todas sus condiciones están `held` (BR-002).
- `backend/src/@bridges/automation/rules-engine/ports/automation-rules-engine-declaration.dto.ts:50` — `isLine?: boolean` en la declaración del campo (el resolutor debe devolver una lista).
- `backend/src/@bridges/automation/rules-engine/ports/automation-rules-engine-evaluation-result.dto.ts:6` — código de error `LINE_FACT_NOT_A_LIST`.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:112` — `findField` se sirve de la declaración en memoria de la entidad, no de la fila del catálogo; en `:85-92` las filas de condición se mapean al input del run con `values`.

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:294` — `it.each` `'%s %j over positions %j is %s (no positions never holds, one position is enough)'` (los seis operadores, lista vacía, una posición basta, `null` como posición)
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:321` — `'lets two conditions on the same field hold on different positions (no correlation)'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:337` — `'keeps the scalar result when an undeclared field returns an array'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:351` — `it.each` `'is an error, naming field and entity, when the resolver returns %j instead of a list'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:368` — `'reports the values and the list of positions in the condition result'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:387` — `'hands the operator the whole operand, not a single value'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:209` — `'evaluates and reports every condition of a rule, with no short-circuit'` (todas las condiciones, BR-002)
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:179` — `'reads isLine from the in-memory declaration: a line field matches on any position'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:190` — `'ignores isLine on the catalog row: a declaration without it stays scalar'`

Sin e2e: el fixture no declara ningún campo de línea (decisión D10 del cambio archivado).

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-032** — las condiciones de una regla siguen combinándose con AND; una condición de línea es una condición con su propio cuantificador «alguna posición».
- **BR-AUTOMATION-RULES-ENGINE-005** — el hecho que no es lista es un resultado de error explícito, igual que un campo u operador sin inscribir.
- **BR-AUTOMATION-RULES-ENGINE-019** — `IN` y `NOT_IN` se aplican a cada posición por esta regla.
- **BR-AUTOMATION-RULES-ENGINE-020** — el registro guarda `isLine` en el catálogo; la evaluación lo lee de la declaración en memoria.

**Severidad `blocking`**: tratar una lista como escalar (o una lista vacía como cumplida) cambia en silencio qué reglas se disparan; un resolutor que no devuelve lista, si se adivinara, ocultaría el defecto del consumidor.

**Diferencias título vs. código**: coincide. Matiz: el título no recoge el error `LINE_FACT_NOT_A_LIST` ni que `isLine` se lea de la declaración en memoria y no de la fila del catálogo (para que una réplica antigua, con un resolutor escalar, no cuantifique sobre un escalar durante un despliegue gradual).

---

## BR-AUTOMATION-RULES-ENGINE-019 — Los operadores `IN` y `NOT_IN` comparan por texto exacto el hecho, o cada posición de un campo de línea, con la lista de valores de la condición.

| Campo     | Valor                                                                                                |
| --------- | ---------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                             |
| Severidad | `blocking`                                                                                           |
| Origen    | `openspec/changes/archive/2026-10-20-add-rules-engine-line-fields-and-list-operators/proposal.md`    |

### Enunciado

`IN` se cumple cuando el hecho es una cadena, un número o un booleano cuya forma de texto es exactamente igual a un elemento de la lista `values` de la condición, con la misma comparación que `EQUALS`: sin recortar espacios, sin ignorar mayúsculas y sin normalizar números (`5.0` no es `5`). `NOT_IN` se cumple exactamente cuando `IN` no. Un hecho que no es escalar no es nunca elemento de la lista, y una lista `null` no contiene nada, de modo que `NOT_IN` se cumple con un hecho ausente. Ambos operadores declaran `valueKind` `LIST` y sobre un campo de línea se aplican a cada posición (BR-018).

### Casos exhaustivos

| #  | Hecho (o posición)                                       | Lista `values`                | Resultado                                                           |
| -- | -------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------- |
| 1  | Texto `A-1`                                              | `[A-1, A-2]`                  | `IN` se cumple; `NOT_IN` no                                         |
| 2  | Texto `A-3`                                              | `[A-1, A-2]`                  | `IN` no se cumple; `NOT_IN` sí                                      |
| 3  | Número `5`                                               | `[4, 5]`                      | `IN` se cumple (compara la forma de texto)                          |
| 4  | Número `5`                                               | `[5.0]`                       | `IN` no se cumple: el formato distinto no coincide                  |
| 5  | Booleano `false`                                         | `[true, false]`               | `IN` se cumple                                                      |
| 6  | Texto `a-1` frente a `[A-1]`, o ` A-1` frente a `[A-1]`  | `[A-1]`                       | `IN` no se cumple (texto exacto); `NOT_IN` sí                       |
| 7  | Cadena vacía                                             | `[""]`                        | `IN` se cumple (texto exacto)                                       |
| 8  | Lista, objeto, `null` o `undefined`                      | cualquiera                    | `IN` no se cumple; `NOT_IN` sí: un hecho no escalar nunca es elemento |
| 9  | Cualquier hecho                                          | `null`                        | `IN` no se cumple; `NOT_IN` sí                                      |
| 10 | Cualquier hecho                                          | `[]`                          | `IN` no se cumple; `NOT_IN` sí (a nivel de operador; el guardado rechaza la lista vacía, BR-022) |
| 11 | Operando `{ value: "A-1", values: ["A-2"] }`             | `[A-2]`                       | Lee `values`, no `value`: `IN` de `A-1` no se cumple               |
| 12 | Campo de línea con posiciones `B`, `C` frente a `IN [A, C]` / `B`, `D` | `[A, C]`        | `held` / `not-held`; con lista de posiciones vacía, `not-held`      |
| 13 | Campo de línea con posiciones `A`, `B` frente a `NOT_IN [A]` / `A`, `A` / `A`, `null` | `[A]`   | `held` / `not-held` / `held` (una posición fuera de la lista basta) |
| 14 | Catálogo tras el arranque                                | —                             | `IN` y `NOT_IN` constan como `LIST`; `EXISTS` y `NOT_EXISTS` como `NONE`; `EQUALS` y `NOT_EQUALS` como `SINGLE` |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-operators.function.ts:22` — `automationRulesEngineFactText`: forma de texto de una cadena, un número o un booleano, `null` para el resto (la misma que usa `EQUALS`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-operators.function.ts:48` — `automationRulesEngineIn`: la forma de texto del hecho está entre `values`; una lista `null` no contiene nada (`:54`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-operators.function.ts:57` — `automationRulesEngineNotIn`: negación exacta de `IN`.
- `backend/src/@app/automation/shared/services/automation-rules-engine-built-in-operators.registration.ts:31` — `IN` y `NOT_IN` con `valueKind: 'LIST'`, inscritos por el mismo puerto que usaría un consumidor.
- `backend/src/@bridges/automation/rules-engine/ports/automation-rules-engine-declaration.dto.ts:116` — `AutomationRulesEngineOperand`: `value` y `values` tal como los guarda la fila de la condición.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:165` — el run entrega al operador el operando completo; en `:178` se aplica por posición a un campo de línea.

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-operators.function.spec.ts:62` — `it.each` `'IN holds for %s: %s'` (texto, número, booleano, mayúsculas, espacios, cadena vacía, lista, objeto, `null`, `undefined`)
- `backend/src/@app/automation/shared/functions/automation-rules-engine-operators.function.spec.ts:80` — `'never contains anything when the list is null, so NOT_IN holds'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-operators.function.spec.ts:86` — `'never contains anything when the list is empty'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-operators.function.spec.ts:91` — `'reads the list, not the single value'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:294` — `it.each` `'%s %j over positions %j is %s ...'` (filas `IN` y `NOT_IN` sobre un campo de línea)
- `backend/src/@app/automation/shared/services/automation-rules-engine-built-in-operators.registration.spec.ts:36` — `'registers exactly the six built-in operators through the registrar token, once each'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-built-in-operators.registration.spec.ts:50` — `'declares the value kind of each operator: none, a single value or a list'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-built-in-operators.registration.spec.ts:65` — `'binds each code to its own comparison, not a neighbour'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:162` — `'maps the values of the condition row, so a list operator sees its operand'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2462` — `'saves an IN cell through a definition, persists its values and matches only a listed code'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:910` — `'registers the six built-in operators through the same path with their value kinds'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-018** — sobre un campo de línea, `IN` y `NOT_IN` se aplican a cada posición.
- **BR-AUTOMATION-RULES-ENGINE-020** — el registro guarda el `valueKind` `LIST` de estos operadores en el catálogo.
- **BR-AUTOMATION-RULES-ENGINE-022** — qué elementos de `values` admite el guardado (lista no vacía, sin elementos vacíos).
- **BR-AUTOMATION-RULES-ENGINE-023** — una condición con operador `LIST` lleva `values` y no `value`.

**Severidad `blocking`**: una comparación laxa (recortar, ignorar mayúsculas o formato) cambiaría qué elementos casan sin que ningún error lo delate.

**Diferencias título vs. código**: coincide. Matiz: `NOT_IN` con un hecho ausente o una lista `null` se cumple, la misma paridad que `NOT_EQUALS` con un valor `null`.

---

## BR-AUTOMATION-RULES-ENGINE-021 — Una definición (tabla de decisión) genera una regla por fila al guardarse; una celda de condición vacía no genera condición y una presente pasa a su condición su `value` o su `values`; las reglas, condiciones y acciones solo se escriben desde su definición.

| Campo     | Valor                                                                                                |
| --------- | ---------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                             |
| Severidad | `blocking`                                                                                           |
| Origen    | `openspec/changes/archive/2026-10-20-add-rules-engine-line-fields-and-list-operators/proposal.md`    |
| Efecto en | automation/rules-engine-definition, -definition-column, -definition-row, -definition-cell, -rule, -condition, -action |

### Enunciado

Sucesora de **BR-AUTOMATION-RULES-ENGINE-012**; todo lo que esa regla fijaba sigue vigente y cambia lo que una celda de condición pasa a su condición. Guardar una definición hace que las reglas persistidas de esa definición sean exactamente sus filas: una regla por fila, con una condición por cada celda de condición presente y una acción por cada celda de acción presente. La condición copia de la celda el `value` o los `values` tal como llegan (el `value` de un operador `SINGLE`, la lista `values` de uno `LIST`, nada para uno `NONE`; la coherencia con el operador ya la validó el guardado, BR-023). Una celda de condición ausente significa «cualquier valor» y no genera condición, tampoco la de un operador `LIST`. Las reglas, condiciones y acciones no se escriben por ninguna otra vía: sus operaciones de escritura no existen en la API y solo el plan de escritura del guardado llama a sus servicios.

### Casos exhaustivos

| #  | Situación                                                                                  | Resultado                                                                                                                                                                                              |
| -- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1  | Guardar una fila nueva                                                                     | Se crea una regla con id nuevo, la entidad de la definición, el nombre de la definición, el `isActive` de la fila, `definitionId`, `definitionRowId` y la prioridad derivada (BR-014)                  |
| 2  | Guardar una fila ya existente                                                              | La regla conserva su id; sus condiciones y acciones se borran y se recrean desde las celdas; `name`, `priority` e `isActive` se actualizan solo si difieren                                           |
| 3  | Quitar una fila del payload                                                                | Se borran su regla con sus condiciones y acciones, antes que la propia fila (la clave foránea apunta a la fila), y sus celdas                                                                          |
| 4  | Celda de condición presente de una columna con operador `SINGLE`                           | Una condición con el campo y el operador de su columna, el `value` de la celda y `values` a `null`                                                                                                    |
| 5  | Celda de condición presente de una columna con operador `LIST`                             | Una condición con el campo y el operador de su columna, la lista `values` de la celda copiada tal cual y `value` a `null`                                                                              |
| 6  | Celda de condición presente de una columna con operador `NONE`                             | Una condición con `value` y `values` a `null`                                                                                                                                                          |
| 7  | Celda de condición ausente (de cualquier `valueKind`)                                      | Ninguna condición: «cualquier valor». Una regla sin condiciones se cumple siempre (BR-002). Una celda guardada que el payload ya no trae se borra                                                      |
| 8  | Editar un elemento de la lista de una celda ya guardada                                    | El delta de la celda lleva la lista completa nueva (array atómico) y la condición recreada lleva la lista nueva; una lista idéntica no genera delta de celda                                           |
| 9  | Celda nueva con lista                                                                      | Se crea la celda con su `values`                                                                                                                                                                       |
| 10 | Celda de acción presente                                                                   | Una acción con el tipo de acción de su columna, los parámetros de la celda y `sort` igual a la posición de su columna entre las columnas de acción                                                     |
| 11 | Celda de acción ausente                                                                    | Esa fila no ejecuta esa acción                                                                                                                                                                         |
| 12 | Fila guardada como inactiva                                                                | Su regla queda inactiva: la evaluación ni la ejecuta ni la informa (BR-027)                                                                                                                            |
| 13 | Renombrar la definición                                                                    | Todas sus reglas generadas toman el nuevo nombre                                                                                                                                                       |
| 14 | Quitar una columna del payload                                                             | Se borran la columna y sus celdas; ninguna regla vuelve a generar condiciones ni acciones de esa columna                                                                                               |
| 15 | Guardar con una `entityId` distinta de la de una definición ya guardada                    | `BadRequestException` `automation.error.rulesEngineDefinitionEntityChanged` (param `definitionId`); nada escrito                                                                                       |
| 16 | Borrar una definición                                                                      | Equivale a guardarla sin columnas ni filas: el plan borra reglas, condiciones, acciones, celdas, filas y columnas, y después la definición                                                             |
| 17 | Crear, actualizar o borrar una regla, condición o acción desde GraphQL o REST              | No existe: GraphQL responde `Cannot query field` y REST 404; las lecturas siguen disponibles, incluida la lista `values` de una condición                                                              |
| 18 | Evaluar las reglas generadas                                                               | Son reglas ordinarias: el evaluador no conoce las definiciones y aplica COLLECT (BR-027) y BR-002 sin cambios                                                                                          |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.ts:85` — `automationRulesEngineBuildWritePlan` (documentada en `:78-84`, con `@rule`): calcula todo lo que escribe un guardado como delta contra lo persistido.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.ts:234` — la celda: `next` con `value`, `values` (`?? null`) y `parameters` (`:236-240`); se crea si no existe (`:242`) y si existe se diferencia contra lo guardado, leyendo también `values` (`:253-257`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.ts:264` — la regla de cada fila: id estable si existe (`:272`), borrado de sus condiciones y acciones (`:274`), creación con `definitionId` y `definitionRowId` si es nueva (`:286`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.ts:297` — una condición por celda de condición presente, con `value` y `values` de la celda (`:306-313`) y una acción por celda de acción presente, con `sort` por posición de columna (`:315-321`); una celda ausente se salta (`:301`).
- `backend/src/@app/automation/shared/services/automation-rules-engine-write-plan-executor.service.ts:33` — `AutomationRulesEngineWritePlanExecutorService`: único código que llama a los servicios de crear, actualizar y borrar de regla, condición y acción (las condiciones se crean en `:131`).
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.ts:147` — el guardado construye el plan y lo ejecuta; `entityId` inmutable en `:82`.
- `backend/src/@app/automation/rules-engine-definition/application/delete/automation-delete-rules-engine-definition-by-id.handler.ts:60` — borrar una definición es guardarla vacía (plan de escritura en `:84`) y luego borrarla.
- `backend/src/@api/automation/rules-engine-definition/graphql/automation-rules-engine-definition.graphql:110` y `.../dto/automation-save-rules-engine-definition.dto.ts:29` — la celda del payload de guardado acepta `values` (GraphQL y REST).
- `blueprint/automation/rules-engine-condition.module.yaml:77` y `rules-engine-definition-cell.module.yaml:65` — columnas `values` (`array` de `varchar`, nullable) junto a `value`.
- `blueprint/automation/rules-engine-rule.module.yaml:58` (`definitionRowId`, `createOnly`, `unique`) y `:132` (`excludedOperations`); `rules-engine-condition.module.yaml:99` y `rules-engine-action.module.yaml:85` — sin escritura en la API.
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.ts:174` — `draftToSavePayload`: una celda de condición se envía como `{ columnId, value, values }` (`:197`); `draftFromDefinition` copia `values` sin compartir el array (`:145`).

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:210` — `'creates one rule per row mapped as design D2 says, with the derived priority'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:229` — `'creates one condition per present condition cell and one action per present action cell'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:290` — `'recreates the conditions and actions of every kept rule, as design D2 states'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:319` — `'sends the whole values list when one element changes (atomic array)'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:329` — `'plans no cell delta when the values list is unchanged'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:340` — `'copies the values list of a cell to the condition it generates'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:357` — `'creates a new cell carrying its values list'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:377` — `'updates the definition name and the name of every rule it generated'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:387` — `'updates the active flag of the row and of its rule, and the rule priority'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:452` — `'lists the rule of a removed row, with its children, for deletion before the row'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:466` — `'deletes a removed column with its cells and stops generating its conditions and actions'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:480` — `'deletes a stored cell that the payload leaves out: absent means any value'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:514` — `'numbers the actions by the position of their column among the action columns'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-write-plan-executor.service.spec.ts:198` — `'applies the groups in the order the foreign keys require'`
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.spec.ts:293` — `'rejects a payload that moves the definition to another entity, writing nothing'`
- `backend/src/@app/automation/rules-engine-definition/application/delete/automation-delete-rules-engine-definition-by-id.handler.spec.ts:151` — `'plans the removal of every rule with its children, every cell, row and column, and nothing else'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1480` — `'saves a definition and the next evaluation uses the rule it generated'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1522` — `'generates one rule per row with its conditions, its actions in column order and its active flag'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1591` — `'keeps the rule of an edited row and replaces its conditions'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1604` — `'removes the rule of a removed row and the cells of a removed column'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1635` — `'lets a client read a generated rule with its definition, row, conditions and actions'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1787` — `'rejects a save that moves a stored definition to another entity and changes nothing'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2344` — `it.each` `'exposes no write operation on %s over GraphQL'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2360` — `it.each` `'exposes no write route on %s over REST'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2462` — `'saves an IN cell through a definition, persists its values and matches only a listed code'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:178` — `'should copy the values of a list cell without sharing the stored array'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:371` — `'should send the elements of a list cell as values and no value'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-012** — derogada por esta regla: la celda solo llevaba `value`.
- **BR-AUTOMATION-RULES-ENGINE-027** — las reglas generadas son las que el evaluador ordena y ejecuta con COLLECT, hasta la primera marcada para parar que se cumple.
- **BR-AUTOMATION-RULES-ENGINE-028** — la regla generada también copia de su fila la marca «parar aquí».
- **BR-AUTOMATION-RULES-ENGINE-032** — una regla sin condiciones (todas las celdas de condición ausentes) se cumple siempre.
- **BR-AUTOMATION-RULES-ENGINE-013** — el guardado completo es una transacción.
- **BR-AUTOMATION-RULES-ENGINE-014** — la prioridad que lleva cada regla generada.
- **BR-AUTOMATION-RULES-ENGINE-016** — la comparación de celdas para el permiso de filas incluye también `values`.
- **BR-AUTOMATION-RULES-ENGINE-022** y **BR-AUTOMATION-RULES-ENGINE-023** — las guardas de campo, de `value`/`values` y de tipo se aplican al guardar la definición, antes de generar nada.

**Severidad `blocking`**: si una regla, condición o acción pudiera escribirse por otra vía, dejaría de coincidir con las filas de su definición y el panel mostraría una configuración distinta de la que el evaluador ejecuta; si la lista no se copiara, una condición `IN` se evaluaría con una lista `null` y nunca coincidiría.

**Diferencias título vs. código**: coincide. Matiz: el plan copia `value` y `values` de la celda sin consultar el `valueKind` del operador; la coherencia la garantiza la validación previa (BR-022, BR-023), no el plan. La «puerta única» descansa en las `excludedOperations` de las YAML y en que los servicios de aplicación solo los llama el ejecutor del plan; no hay ningún guard que impida a otro código inyectar esos servicios.

---

## BR-AUTOMATION-RULES-ENGINE-023 — Una condición solo usa campos de la entidad de su regla y lleva `value`, `values` o ninguno según el `valueKind` de su operador; una acción solo usa tipos de acción de la entidad de su regla.

| Campo     | Valor                                                                                                |
| --------- | ---------------------------------------------------------------------------------------------------- |
| Estado    | `active`                                                                                             |
| Severidad | `blocking`                                                                                           |
| Origen    | `openspec/changes/archive/2026-10-20-add-rules-engine-line-fields-and-list-operators/proposal.md`    |
| Efecto en | automation/rules-engine-condition, automation/rules-engine-action                                    |

### Enunciado

Sucesora de **BR-AUTOMATION-RULES-ENGINE-017**; el invariante de campo y de tipo de acción no cambia, y el de valor pasa de «valor si y solo si el operador lo exige» a «lo que pide su `valueKind`». Una condición lleva un `value` cuando el `valueKind` de su operador es `SINGLE`, una lista `values` con al menos un elemento cuando es `LIST`, y ninguno de los dos cuando es `NONE`; cualquier otra combinación (falta uno, sobra uno o llegan ambos) es inválida. La regla vale para las escrituras que quedan: los handlers de create y el guardado de definiciones (**BR-AUTOMATION-RULES-ENGINE-022**, que reutiliza la misma función de guarda). Los handlers de create de condición y de acción rechazan con una `BadRequestException` traducida, antes de escribir, cuatro incumplimientos: un campo de otra entidad distinta de la de la regla, un valor o una lista ausentes cuando el operador los exige, y un valor o una lista presentes cuando no los admite (cadena vacía cuenta como valor ausente y una lista cuenta como presente solo con un elemento); y un tipo de acción de otra entidad. Un id inexistente de regla, campo u operador lo rechaza la clave foránea.

### Casos exhaustivos

| #  | Operación                                                                                        | Resultado                                                                                                                  |
| -- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| 1  | Crear una condición con un campo de OTRA entidad                                                 | `BadRequestException` `automation.error.rulesEngineConditionFieldForeign` (params `fieldId`, `ruleId`); nada escrito       |
| 2  | Operador `SINGLE`, valor `undefined`, `null` o `''`                                              | `automation.error.rulesEngineConditionValueRequired` (param `operatorCode`)                                                |
| 3  | Operador `SINGLE` con una lista `values` no vacía                                                | `automation.error.rulesEngineConditionValuesForbidden` (param `operatorCode`)                                              |
| 4  | Operador `LIST`, `values` `undefined`, `null` o `[]`                                             | `automation.error.rulesEngineConditionValuesRequired` (param `operatorCode`)                                               |
| 5  | Operador `LIST` con un `value` no vacío (con o sin lista)                                        | `automation.error.rulesEngineConditionValueForbidden` (param `operatorCode`)                                               |
| 6  | Operador `LIST` con una lista de al menos un elemento y sin `value`                              | Procede                                                                                                                    |
| 7  | Operador `NONE` con un `value` no vacío, o con una lista no vacía                                | `rulesEngineConditionValueForbidden` / `rulesEngineConditionValuesForbidden`                                               |
| 8  | Operador `NONE`, valor `undefined`, `null` o `''`, y lista ausente o vacía                       | Procede                                                                                                                    |
| 9  | `values` que no es una lista (REST no tiene tubería de tipos: p. ej. una cadena JSON)            | Cuenta como enviada: con un operador sin lista, `...ValuesForbidden`; con uno `LIST`, `...ValuesRequired`                   |
| 10 | Condición válida (campo de la entidad y valor o lista coherentes)                                | Se delega al servicio y se devuelve la fila persistida                                                                     |
| 11 | Crear una acción con un tipo de acción de OTRA entidad                                           | `BadRequestException` `automation.error.rulesEngineActionTypeForeign` (params `actionTypeId`, `ruleId`); nada escrito      |
| 12 | Regla, campo u operador inexistente                                                              | La guarda no lo rechaza (compara `undefined` con `undefined` y con operador ausente sale tras la comprobación de campo); lo rechaza la clave foránea al escribir |
| 13 | Cambia el `valueKind` de un operador y quedan condiciones guardadas con la forma anterior         | No hay error de ejecución: se evalúan con el operando que falta a `null`; el panel muestra esas celdas como inválidas y volver a guardar las corrige |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-condition-guard.function.ts:26` — `assertAutomationRulesEngineCondition` (con `@rule` en `:24`): campo de la entidad de la regla (`:29`); salida si no hay operador (`:37`); `value` presente (`:43`), `values` presente solo con un elemento o si llega algo que no es lista (`:44-49`); valor requerido (`:53`), lista requerida (`:61`), valor prohibido (`:69`), lista prohibida (`:77`).
- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.ts:40-54` — lee regla, campo y operador y llama a la guarda (`:46`, con `value` y `values`) antes de `createService` (`:57`).
- `backend/src/@app/automation/rules-engine-action/application/create/automation-create-rules-engine-action.handler.ts:38-52` — compara `entityId` del tipo de acción con el de la regla; rechazo en `:43`.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:181` — el guardado de definiciones reutiliza la misma guarda por cada celda de condición.
- `backend/src/@app/automation/shared/functions/automation-state-machine-bad-request.function.ts:12` — construye la `BadRequestException` con `statusCode`, `translation` y `params`.
- `backend/src/i18n/en/automation.json:14-18` (y `es/automation.json`) — claves traducidas de los cinco rechazos.
- `blueprint/automation/rules-engine-operator.module.yaml:43` — `valueKind` (`NONE`, `SINGLE`, `LIST`), `readOnly`; `blueprint/automation/rules-engine-condition.module.yaml:71` y `:77` — `value` y `values`.

### Tests

- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.spec.ts:81` — `'rejects a field that belongs to another entity than the rule'`
- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.spec.ts:94` — `it.each` `'rejects a missing value (%j) for an operator that takes one'`
- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.spec.ts:117` — `'rejects a value'` (operador que no admite valor)
- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.spec.ts:128` — `it.each` `'accepts an absent value (%j)'`
- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.spec.ts:135` — `'rejects a list of values for an operator that takes a single value'`
- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.spec.ts:155` — `it.each` `'rejects a missing list (%j)'` (operador `LIST`)
- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.spec.ts:169` — `'rejects a single value'` (operador `LIST`)
- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.spec.ts:179` — `'accepts a list with at least one element'`
- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.spec.ts:186` — `'delegates a valid condition to the service and returns the persisted row'`
- `backend/src/@app/automation/rules-engine-action/application/create/automation-create-rules-engine-action.handler.spec.ts:59` — `'rejects an action type that belongs to another entity than the rule'`
- `backend/src/@app/automation/rules-engine-action/application/create/automation-create-rules-engine-action.handler.spec.ts:79` — `'delegates a valid action to the service and returns the persisted row'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:325` — `'rejects a missing value when the operator requires one'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:334` — `'rejects an empty string as a missing value'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:341` — `'rejects a value when the operator takes none'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:399` — `'rejects a value on a LIST operator'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:408` — `it.each` `'rejects %j as the values of a LIST operator: a list needs one element'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:417` — `'rejects values on a SINGLE and on a NONE operator'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:431` — `'rejects values that are not a list: a REST client may send a string, which Postgres reads as an array'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1673` — `'rejects a column on a field of another entity'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1684` — `'rejects an action column whose type belongs to another entity'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1695` — `'rejects an operator that takes a value filled without one'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1705` — `'rejects an operator that takes no value filled with one'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1715` — `'rejects a LIST operator filled with an empty values list and persists nothing'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1725` — `'rejects a LIST operator filled with a single value instead of values'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-017** — derogada por esta regla: el valor dependía de un booleano (`requiresValue`).
- **BR-AUTOMATION-RULES-ENGINE-007** — derogada antes por 017 (retirados los handlers de update-by-id de condición y de acción).
- **BR-AUTOMATION-RULES-ENGINE-020** — el catálogo de campos, operadores (con `valueKind`) y tipos de acción contra el que se comprueban estas filas.
- **BR-AUTOMATION-RULES-ENGINE-019** — los operadores `IN` y `NOT_IN`, los que declaran `LIST`.
- **BR-AUTOMATION-RULES-ENGINE-021** — la celda de la que sale la condición.
- **BR-AUTOMATION-RULES-ENGINE-022** — extiende esta regla: las mismas guardas se aplican al guardar una definición, con la misma función, y se añade la comprobación de tipos de valores, elementos y parámetros.
- **BR-AUTOMATION-STATE-MACHINE-006** — mismo patrón: guarda en el handler, rechazo traducido, comparación contra la fila persistida.
- **BR-AUTOMATION-RULES-ENGINE-005** — lo que ocurre en evaluación si, pese a la guarda, el código ya no inscribe el campo, operador o acción.

**Severidad `blocking`**: una condición sobre un campo de otra entidad o una acción de otro tipo se guardaría sin que ninguna clave foránea lo impida y fallaría después en cada evaluación; un operando mal formado cambia el significado de la condición (un `IN` sin lista nunca casaría y su `NOT_IN` casaría siempre).

**Diferencias título vs. código**: la regla se impone en los handlers de create y en el guardado, no en la base de datos; el registro del catálogo y cualquier escritura directa por servicios no pasan por ellos. Los casos 9 (cadena enviada como `values`), 12 y 13 salen del código: el 9 lo cubre solo el test de la validación (`:431`), el 12 y el 13 no tienen test propio.

---

## BR-AUTOMATION-RULES-ENGINE-024 — Sustituye a BR-AUTOMATION-RULES-ENGINE-020: El registro asegura en cada arranque el catálogo del motor: crea lo que falta y nunca borra; el identificador se fija al crear, la etiqueta es del cliente y los metadatos que declara el código (`valueType` e `isLine` del campo, `parameters` del tipo de acción, `valueKind` y `valueTypes` del operador) son del código y el registro los reescribe.

| Campo | Valor |
| --- | --- |
| Estado | `active` |
| Severidad | `blocking` |
| Origen | openspec/changes/archive/2026-10-20-add-rules-engine-boolean-type/proposal.md (Backlog T-298); sustituye a BR-AUTOMATION-RULES-ENGINE-020 |
| Efecto en | automation/rules-engine-entity, -field, -action-type, -operator |

### Enunciado

Sucesora de **BR-AUTOMATION-RULES-ENGINE-020**; todo lo que esa regla fijaba sigue vigente y cambia el alcance de los metadatos del código: ahora también lo son los `valueTypes` del operador (los tipos de valor de campo que acepta), y `BOOLEAN` es un tipo de valor de campo declarable. El registro asegura en cada arranque las filas del catálogo (`rules-engine-entity`, `-field`, `-action-type`, `-operator`): crea las que faltan y nunca borra ninguna. El identificador (`entityType`, `code`) se fija al crear. La etiqueta es del cliente y el registro nunca la pisa. Los metadatos que declara el código (`valueType` e `isLine` del campo, `parameters` del tipo de acción, `valueKind` y `valueTypes` del operador) son del código: el registro los reescribe cuando la declaración cambia y el cliente no puede editarlos.

Además: una declaración inválida (incluido un operador sin `valueKind` válido o sin una lista `valueTypes` no vacía de tipos conocidos, un campo `BOOLEAN` con resolutor de opciones o un parámetro de acción de tipo `BOOLEAN`) o un segundo registro de la misma entidad u operador en el mismo proceso falla el arranque antes de escribir; y el cliente no puede crear ni eliminar filas del catálogo, porque esas operaciones no existen en la API.

### Casos exhaustivos

| # | Situación | Resultado |
| --- | --- | --- |
| 1 | Primer arranque de una entidad | En UNA transacción se crean la entidad, sus campos (con `valueType` e `isLine`, `false` si no lo declaran) y sus tipos de acción (con sus `parameters`, `NULL` si no declaran), más `MOVE_TO_STATE` con sus parámetros si enlaza `stateMachines` |
| 2 | Arranque posterior, todo lo declarado existe y los metadatos coinciden | No escribe nada (un `isLine` no declarado frente a un `false` guardado coincide) |
| 3 | El `valueType` declarado de un campo difiere del guardado (por ejemplo, un campo guardado como `TEXT` que ahora declara `BOOLEAN`) | Actualiza esa fila con solo `{ id, valueType }`; nada más |
| 4 | El `isLine` declarado de un campo difiere del guardado (pasa a `true`, o un campo guardado como de línea deja de declararlo) | Actualiza esa fila con solo `{ id, isLine }`; nunca la etiqueta |
| 5 | Los `parameters` declarados de un tipo de acción difieren de los guardados, o ya no declara ninguno | Actualiza con solo `{ id, parameters }`; sin parámetros declarados los reescribe a `NULL` |
| 6 | `MOVE_TO_STATE` guardado sin sus parámetros / con ellos | Se reescriben sus `parameters` / no se escribe nada |
| 7 | Operador inexistente | Se crea con su `valueKind` y su `valueTypes`; se rellena el registro en memoria |
| 8 | Operador existente con un `valueKind` distinto del declarado | Se actualiza con solo `{ id, valueKind }`; se rellena el registro en memoria |
| 9 | Operador existente con unos `valueTypes` distintos de los declarados | Se actualiza con solo `{ id, valueTypes }`; nunca la etiqueta; se rellena el registro en memoria |
| 10 | Operador existente con `valueKind` y `valueTypes` distintos de los declarados | Una sola actualización con `{ id, valueKind, valueTypes }` |
| 11 | Operador existente con el mismo `valueKind` y los mismos `valueTypes` | No se escribe nada; se rellena el registro en memoria |
| 12 | La etiqueta guardada de una entidad, un campo, un tipo de acción o un operador difiere de la declarada (el cliente la editó) | Se conserva: la etiqueta nunca entra en la diferencia |
| 13 | El consumidor añade un campo o una acción | Se crea solo lo que falta, bajo la entidad existente |
| 14 | El consumidor deja de declarar un campo o acción | La fila permanece, sin tocar y con sus últimos metadatos (ver BR-005) |
| 15 | Localización de lo existente | La entidad por `entityType`; campos y tipos de acción por `code` dentro de esa entidad; un código nuevo es una fila nueva |
| 16 | Las escrituras de metadatos de campos y tipos de acción, y las creaciones | Van en la misma transacción y con el mismo manejador; el registro de un operador no usa transacción (es una sola fila) |
| 17 | Declaración con `entityType`, código de campo, de acción o de parámetro vacío o en blanco | `Error` plano `Invalid rules engine declaration for "<entityType>": ...`; nada escrito |
| 18 | Declaración con código de campo, de acción o de parámetro (dentro de su acción) duplicado | Mismo `Error`; nada escrito |
| 19 | Acción del consumidor con el código reservado `MOVE_TO_STATE` | Mismo `Error`; nada escrito (`MOVE_TO_STATE` solo se opta con `stateMachines`) |
| 20 | Campo o parámetro con tipo ausente o desconocido, u opciones incoherentes con el tipo (solo `OPTIONS` y `REFERENCE` llevan resolutor de opciones; `BOOLEAN` no) | Mismo `Error`; nada escrito. `isLine` no tiene validación: un campo de línea puede ser de cualquier tipo y sigue exigiendo resolutor de opciones si es `OPTIONS` o `REFERENCE` |
| 21 | Campo `BOOLEAN` sin resolutor de opciones, también de línea | Se acepta: `BOOLEAN` no lleva opciones |
| 22 | Campo `BOOLEAN` con resolutor de opciones | Mismo `Error` nombrando la entidad y el campo; nada escrito |
| 23 | Parámetro de acción de tipo `BOOLEAN` | Mismo `Error` nombrando entidad, acción y parámetro; nada escrito: `BOOLEAN` es solo un tipo de campo |
| 24 | Operador con código vacío, con `valueKind` ausente o desconocido (distinto de `NONE`, `SINGLE`, `LIST`), o con `valueTypes` ausente, que no es una lista, vacía o con un tipo desconocido | `Error` plano `Invalid rules engine operator declaration: ...` antes de escribir |
| 25 | Operador con `valueTypes` que lista los cinco tipos, `BOOLEAN` incluido | Se acepta |
| 26 | Segundo registro de la misma `entityType` o del mismo código de operador en el proceso | `Error` antes de escribir; el primero se conserva |
| 27 | Los seis operadores propios | Se inscriben por el mismo puerto que un consumidor, cada uno con su `valueKind` y su `valueTypes`: `EXISTS`, `NOT_EXISTS`, `IN` y `NOT_IN` declaran `TEXT`, `NUMBER`, `OPTIONS` y `REFERENCE`; `EQUALS` y `NOT_EQUALS` esos cuatro y `BOOLEAN` |
| 28 | Fallo de escritura del catálogo de una entidad | La transacción se revierte y el registro en memoria no se rellena |
| 29 | Cliente: crear o eliminar en entidad, campo, operador o tipo de acción (GraphQL y REST) | La operación no existe (`create` excluido en capas `api` y `ui`; `delete` y `deleteById` excluidos; GraphQL responde `Cannot query field`, REST 404) |
| 30 | Cliente: editar la etiqueta (`updateById`) | Procede; `entityType`, `code` y `entityId` son `createOnly` |
| 31 | Cliente: enviar `valueType`, `isLine`, `parameters`, `valueKind` o `valueTypes` en un `updateById` | Rechazado con error que nombra el campo (`readOnly`); la fila conserva lo que escribió el código |

### Implementa

- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:70` — `toStoredParameters`: lo que el catálogo guarda de un parámetro (sin su resolutor de opciones) y `null` si no hay.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:97` — `registerEntity`: valida (`:100`), comprueba duplicado en proceso (`:101`) y abre la transacción única (`:103`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:110` — busca la entidad por `entityType` y solo la crea si falta (`:117`); nunca la actualiza.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:125` — lee los campos existentes de ESA entidad por `code`; crea los que faltan con `valueType` (incluido `BOOLEAN`) e `isLine` (`:134-142`, `isLine ?? false` en `:141`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:149` — diferencia de campo: solo `valueType` e `isLine` (`:151-152`), la etiqueta ausente a propósito; actualiza solo si hay diferencia (`:157`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:162` — lee los tipos de acción existentes; añade `MOVE_TO_STATE` si la declaración trae `stateMachines` (`:174`); crea los que faltan (`:188`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:193` — diferencia de tipo de acción: solo `parameters`; actualiza solo si hay diferencia (`:198`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:204` — rellena el registro en memoria solo tras asegurar el catálogo.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:208` — `registerOperator`: valida (`:209`), comprueba duplicado (`:210`), busca la fila (`:216`), la crea si falta con su `valueKind` y su `valueTypes` (`:225-229`), o actualiza solo lo que difiere de `{ valueKind, valueTypes }` (`:232-243`, la etiqueta ausente), y rellena el registro (`:246`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.ts:70` — validación pura previa a cualquier escritura de la entidad: tipo de campo conocido (`:110`, con `VALUE_TYPES` en `:12`, `BOOLEAN` incluido), tipo de parámetro conocido (`:151`, con `PARAMETER_TYPES` en `:22`, sin `BOOLEAN` a propósito) y resolutor solo en `OPTIONS` y `REFERENCE` (`checkResolver`, `:83`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.ts:170` — validación del operador: `valueKind` ausente o desconocido (`:177`, con `VALUE_KINDS` en `:31`) y `valueTypes` ausente, no lista, vacío o con un tipo desconocido (`:183-193`).
- `backend/src/@bridges/automation/rules-engine/ports/automation-rules-engine-declaration.dto.ts:10` — `AutomationRulesEngineValueType` con `BOOLEAN`; `:17` el tipo de parámetro lo excluye; `:114` `AUTOMATION_RULES_ENGINE_VALUE_KIND`; `:138` `valueTypes` obligatorio en la declaración del operador.
- `backend/src/@app/automation/shared/services/automation-rules-engine-registry.service.ts:18` — `assertEntityNotRegistered` / `assertOperatorNotRegistered` (`:24`) y registro en memoria por código.
- `backend/src/@app/automation/shared/services/automation-rules-engine-built-in-operators.registration.ts:18` — `COMPARABLE_VALUE_TYPES` y los seis operadores propios (`:25-67`), cada uno con su `valueKind` y su `valueTypes` (`EQUALS` y `NOT_EQUALS` añaden `BOOLEAN`, `:44` y `:51`), inscritos por el mismo puerto que usaría un consumidor (`:83`).
- `blueprint/automation/rules-engine-entity.module.yaml:63`, `rules-engine-field.module.yaml:93`, `rules-engine-operator.module.yaml:88` y `rules-engine-action-type.module.yaml:79` — `excludedOperations`: `create`, `delete`, `deleteById` y demás; solo queda `updateById`.
- `blueprint/automation/rules-engine-entity.module.yaml:34`, `rules-engine-field.module.yaml:32` y `:49`, `rules-engine-action-type.module.yaml:32` y `:49`, `rules-engine-operator.module.yaml:33` — `createOnly`: identificadores fijados al crear.
- `blueprint/automation/rules-engine-field.module.yaml:67` (`valueType`, con `BOOLEAN` en `:65`) y `:74` (`isLine`), `rules-engine-action-type.module.yaml:61` (`parameters`), `rules-engine-operator.module.yaml:50` (`valueKind`) y `:65` (`valueTypes`) — `readOnly`: solo los escribe el registro.
- `backend/src/database/migrations/drizzle/20261020110638_add-rules-engine-operator-value-types/migration.sql` — añade la columna `value_types` del operador (valor por defecto `TEXT`, `NUMBER`, `OPTIONS`, `REFERENCE`, que el registro reescribe en el primer arranque).

### Tests

- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:151` — `'creates the entity, its fields and its action types in ONE transaction, all on the same handle'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:203` — `'creates a field with its isLine flag, false when undeclared'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:222` — `'stores the declared parameters without their resolvers'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:231` — `'adds the MOVE_TO_STATE action type only when the declaration binds a state machine'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:288` — `'writes nothing when every row already exists, and never updates a client-edited label'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:305` — `'reads the existing fields and action types of THE found entity'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:318` — `'creates only the codes that are missing, under the existing entity'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:338` — `'keeps in the catalog a code the declaration no longer lists, creating nothing for it'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:372` — `'rewrites only the value type of a field whose declared type changed, never its label'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:388` — `'rewrites only isLine of a field declared as a line field, never its label'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:399` — `'rewrites isLine back to false when a stored line field is declared without the flag'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:412` — `'writes nothing when a stored line field is declared as a line field again'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:425` — `'rewrites only the parameters of an action type whose declaration changed, never its label'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:443` — `'clears the stored parameters when the declaration no longer has any'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:454` — `'writes the metadata on the same transaction handle as the creates'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:477` — `'syncs the MOVE_TO_STATE parameters of a row stored without them'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:492` — `'writes nothing when MOVE_TO_STATE already holds its parameters'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:508` — `'writes nothing and registers nothing for an invalid declaration'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:519` — `'rejects a second registration of the same entityType before any write'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:530` — `'does not fill the registry when the catalog write fails'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:540` — `'ensures the operator row with its valueKind and valueTypes and fills the registry'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:559` — `'writes nothing when the row exists with the declared valueKind and valueTypes, but still fills the registry'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:575` — `'rewrites only the valueKind of an existing operator whose declaration changed, never its label'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:593` — `'rewrites only the valueTypes of an existing operator whose declaration changed, never its label'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:614` — `'rewrites valueKind and valueTypes together when both differ'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:638` — `'rejects an empty code and a second registration of the same code before any write'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:43` — `'accepts a line field, with or without options, and a field without isLine'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:98` — `'rejects a duplicated field code naming the entity and the code'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:125` — `'rejects a consumer action coded MOVE_TO_STATE, which the engine reserves'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:178` — `it.each` `'rejects a missing or unknown field value type (%j) naming the entity and the field'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:190` — `it.each` `'rejects a %s field without a resolver naming the entity and the field'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:303` — `'rejects a duplicated parameter code naming entity, action and code'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:357` — `it.each` `'accepts valueKind %s'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:363` — `it.each` `'rejects a missing or unknown valueKind (%j) naming the operator'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:372` — `'accepts every value type, BOOLEAN included'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:380` — `it.each` `'rejects a missing, non-array, empty or unknown valueTypes (%j) naming the operator'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:215` — `'accepts a BOOLEAN field without a resolver, also as a line field'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:231` — `'rejects a BOOLEAN field that declares a resolver naming the entity and the field'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:241` — `'rejects a BOOLEAN parameter naming entity, action and parameter'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-registry.service.spec.ts:59` — `'rejects a second registration of the same entityType naming it, keeping the first'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-registry.service.spec.ts:67` — `'rejects a second registration of the same operator code naming it, keeping the first'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-built-in-operators.registration.spec.ts:36` — `'registers exactly the six built-in operators through the registrar token, once each'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-built-in-operators.registration.spec.ts:50` — `'declares the value kind of each operator: none, a single value or a list'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-built-in-operators.registration.spec.ts:65` — `'declares the field value types each operator accepts: BOOLEAN only for EQUALS and NOT_EQUALS'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:855` — `'holds the fixture entity with its fields, its actions and MOVE_TO_STATE'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:864` — `'persists the declared value types of the fields and the typed parameters of the actions'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:896` — `'holds only what an entity declared, with MOVE_TO_STATE only when it opted in'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:910` — `'registers the six built-in operators through the same path with their value kinds'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:941` — `'re-registering on a later boot creates nothing, keeps a client label and keeps dropped codes'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1012` — `'syncs the code-owned metadata on reboot without touching a label or a dropped code'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1072` — `'writes nothing to the catalog on a reboot when the metadata is unchanged'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1138` — `'fails the boot for the same entity type registered twice in one process'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1144` — `'fails the boot naming the entity and the code, before any write, on a duplicate field code'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1166` — `'rejects a consumer action that uses the reserved MOVE_TO_STATE code'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1186` — `it.each` `'exposes no create or delete operation for the %s catalog over GraphQL'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1200` — `'rejects a client that sends a value type, a line flag, a value kind or parameters, and keeps what the code wrote'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1268` — `it.each` `'exposes no REST route to %s/%s'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-020** — derogada por esta regla: los metadatos del código no incluían los `valueTypes` del operador y un operador sin ellos no fallaba el arranque.
- **BR-AUTOMATION-RULES-ENGINE-011** — derogada antes por 020: los metadatos del código no incluían `isLine` ni `valueKind` y el operador no sincronizaba.
- **BR-AUTOMATION-RULES-ENGINE-005** — la consecuencia de conservar códigos que el código ya no declara.
- **BR-AUTOMATION-RULES-ENGINE-018** — lo que el motor hace con `isLine` en la evaluación (lo lee de la declaración en memoria, no de la fila que este registro escribe).
- **BR-AUTOMATION-RULES-ENGINE-023** — la guarda de condiciones lee el `valueKind` que este registro guarda.
- **BR-AUTOMATION-RULES-ENGINE-026** — el guardado de una definición lee los `valueTypes` que este registro guarda para rechazar un operador que no admite el tipo de su campo.
- **BR-AUTOMATION-RULES-ENGINE-025** — los tipos de valor de campo (`BOOLEAN` incluido) y de parámetro que declara el código y contra los que el guardado juzga cada valor.
- **BR-AUTOMATION-STATE-MACHINE-010** — mismo criterio de «asegurar sin sobrescribir» en el registro de la máquina de estados.
- **BR-AUTOMATION-STATE-MACHINE-006** — mismo criterio: el cliente no crea ni elimina máquinas ni categorías.

**Severidad `blocking`**: sobrescribir la etiqueta en cada arranque destruiría lo que edita el cliente; no reescribir los metadatos del código dejaría al cliente (y a la guarda de condiciones y al guardado de definiciones) ante un `valueKind`, unos `valueTypes`, un tipo de valor o unos parámetros que ya no existen; permitir que el cliente cree o borre filas rompería el vínculo entre catálogo e implementación en código (tablas nombran, código implementa).

**Diferencias título vs. código**: coincide. Matiz: el registro de un operador no usa transacción (es una sola fila). La inmutabilidad frente al cliente descansa en `excludedOperations`, `createOnly` y `readOnly` de las YAML, no en un guard escrito a mano. El e2e `:1012` reescribe en reinicio solo `valueType` y `parameters`; la sincronización de `isLine`, `valueKind` y `valueTypes` la cubren los tests unitarios del registrador. El rechazo de un `updateById` del cliente con `valueTypes` (caso 31) sale de su `readOnly` en la YAML: el e2e `:1200` ejercita `valueType`, `parameters`, `isLine` y `valueKind`, no `valueTypes`. Ningún test arranca sobre una fila de operador anterior a la migración que añade la columna.

---

## BR-AUTOMATION-RULES-ENGINE-026 — Una columna de condición solo usa un operador que declara el tipo de valor de su campo; el guardado rechaza cualquier otra combinación antes de escribir.

| Campo | Valor |
| --- | --- |
| Estado | `active` |
| Severidad | `blocking` |
| Origen | openspec/changes/archive/2026-10-20-add-rules-engine-boolean-type/proposal.md (Backlog T-298) |
| Efecto en | automation/rules-engine-definition, -definition-column |

### Enunciado

Cada operador declara, en su lista `valueTypes`, los tipos de valor de campo que acepta (obligatoria y nunca inferida, BR-AUTOMATION-RULES-ENGINE-024). Una columna de condición de una definición solo puede usar un operador cuyo `valueTypes` incluya el tipo de su campo. El guardado lo comprueba por columna, antes de escribir y aunque ninguna fila rellene la columna, y rechaza cualquier otra combinación con una `BadRequestException` traducida que nombra la columna, el operador y el tipo del campo. La comprobación va tras resolver el campo y el operador de la columna y antes de los valores permitidos y de las celdas, de modo que no se consulta ningún resolvedor de opciones. El panel refleja la regla: el desplegable de operadores de una columna ofrece solo los que declaran el tipo de su campo, y una combinación incompatible se marca `OPERATOR_TYPE_MISMATCH` y bloquea el guardado. Es una comprobación del guardado: la evaluación no la repite.

### Casos exhaustivos

| # | Situación | Resultado |
| --- | --- | --- |
| 1 | Columna de condición cuyo operador declara en `valueTypes` el tipo de su campo (por ejemplo `EQUALS` sobre un campo `BOOLEAN`, `IN` o `EXISTS` sobre un campo `TEXT`) | Procede |
| 2 | Columna cuyo operador no declara el tipo de su campo (por ejemplo `IN` sobre un campo `BOOLEAN`) | `automation.error.rulesEngineDefinitionOperatorTypeMismatch` (params `columnId`, `operatorCode`, `valueType`); no se escribe nada |
| 3 | La misma combinación con ninguna fila que rellene la columna, o con sus celdas vacías | Se rechaza igual con el mismo error: la columna sola es la configuración errónea |
| 4 | Columna incompatible que además declara valores permitidos, junto a otra columna cuya celda lleva un código de opción inexistente | Se rechaza el tipo del operador; no se juzgan los valores permitidos ni se consulta ningún resolvedor de opciones |
| 5 | Campo o operador de la columna inexistente, o campo de otra entidad | `rulesEngineDefinitionColumnTargetUnknown`: el tipo solo se compara con un campo y un operador ya resueltos |
| 6 | Operadores propios sobre un campo `BOOLEAN` | Solo `EQUALS` y `NOT_EQUALS`; `EXISTS`, `NOT_EXISTS`, `IN` y `NOT_IN` se rechazan |
| 7 | Operadores propios sobre un campo `TEXT`, `NUMBER`, `OPTIONS` o `REFERENCE` | Los seis: `EQUALS` y `NOT_EQUALS` declaran los cinco tipos; `EXISTS`, `NOT_EXISTS`, `IN` y `NOT_IN` declaran los cuatro que no son `BOOLEAN` |
| 8 | Operador registrado por un consumidor | Acepta exactamente los tipos de su `valueTypes`, que es obligatorio (BR-AUTOMATION-RULES-ENGINE-024) |
| 9 | Panel: desplegable de operadores de una columna de condición | Ofrece solo los operadores cuyo `valueTypes` incluye el tipo del campo; todos mientras no hay campo elegido o el campo es desconocido (`operatorsForField`) |
| 10 | Panel: el usuario cambia el campo de una columna a uno cuyo tipo el operador actual no acepta | El operador se conserva y sigue visible en el desplegable, la columna se marca `OPERATOR_TYPE_MISMATCH` (`aria-invalid` y mensaje) y el guardado no se envía hasta que se cambie el operador |
| 11 | Panel: `validateDraft` con una columna incompatible | Emite `OPERATOR_TYPE_MISMATCH` en esa columna, antes de los valores permitidos y de las celdas, y no juzga las celdas de esa columna |
| 12 | Evaluación de una condición ya guardada cuyo operador no declara el tipo de su campo (por ejemplo `IN` sobre un campo que pasó a `BOOLEAN`) | No se vuelve a comprobar: el evaluador no lee `valueTypes` y la condición sigue evaluándose; el único control es el guardado, que rechaza esa definición en su siguiente guardado |
| 13 | Crear o actualizar una condición por la guarda de BR-AUTOMATION-RULES-ENGINE-023 | La guarda comprueba campo de la entidad y operando según `valueKind`, no el tipo del operador: este se juzga solo al guardar la definición, que es la única vía de escritura (BR-AUTOMATION-RULES-ENGINE-021) |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:75` — `validateColumn` (con `@rule` en `:74`, a completar con 026): tras resolver el campo (`:123-128`) y el operador (`:130-132`), compara el tipo del campo con `operator.valueTypes` (`:135`) y rechaza con `rulesEngineDefinitionOperatorTypeMismatch` y los params `columnId`, `operatorCode` y `valueType` (`:136-140`), antes de los valores permitidos (`:147`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:429` — `automationRulesEngineValidateDefinition` valida todas las columnas (`:429-431`) antes que cualquier celda (`:436`) y que las comprobaciones de opciones (`:468`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:29` — `AutomationRulesEngineValidationCatalog.operators` lleva `valueTypes` (`:41`); `backend/src/@app/automation/shared/services/automation-rules-engine-definition-catalog.service.ts:91` lo lee del catálogo.
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.ts:106` — la validación corre antes del primer escrito.
- `backend/src/@app/automation/shared/services/automation-rules-engine-built-in-operators.registration.ts:18` — los `valueTypes` de los seis operadores propios (`COMPARABLE_VALUE_TYPES`, y `BOOLEAN` solo en `EQUALS` `:44` y `NOT_EQUALS` `:51`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:208` y `automation-rules-engine-declaration.validator.ts:170` — el registro exige y guarda los `valueTypes` del operador (BR-024).
- `backend/src/i18n/en/automation.json:33` y `es/automation.json:33` — `rulesEngineDefinitionOperatorTypeMismatch`; en el panel, `frontend/public/i18n/automation/{en,es}.json:107` (error del servidor) y `:237` (`OPERATOR_TYPE_MISMATCH` del cliente).
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.ts:352` — `operatorsForField`: filtra por `operator.valueTypes.includes(field.valueType)` (`:359-364`) y conserva el operador que la columna ya tiene (`heldOperatorId`, `:362`).
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.ts:398` — `DRAFT_ISSUE.OPERATOR_TYPE_MISMATCH`; `validateDraft` (`:579`) lo emite por columna antes de los valores permitidos y de las celdas (`:620-624`).
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/rules-engine-definition-editor.component.ts:750` — `operatorsOf` aplica `operatorsForField` al desplegable; `:337` marca `aria-invalid` con `OPERATOR_TYPE_MISMATCH`.
- `blueprint/automation/rules-engine-operator.module.yaml:54` — `valueTypes` (`readOnly`, `:65`), la columna que lee el guardado y el panel.

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:329` — `'rejects a condition column whose operator does not declare its field type, naming column, operator and type'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:341` — `'rejects it even when no row fills a cell of that column'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:354` — `'rejects it before any options resolver is asked and before the allowed values are judged'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:373` — `'accepts IN and EXISTS on a TEXT field, and EQUALS on a BOOLEAN field'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-built-in-operators.registration.spec.ts:65` — `'declares the field value types each operator accepts: BOOLEAN only for EQUALS and NOT_EQUALS'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-definition-catalog.service.spec.ts:144` — `'indexes the rows by id and carries the entity and the stored column kinds'` (comprueba que el catálogo lleva los `valueTypes` del operador)
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:627` — `describe('operatorsForField')`: `'should offer only EQUALS and NOT_EQUALS for a BOOLEAN field'` (`:631`), `'should also offer the operator the column holds, and no other refused one'` (`:635`), `'should offer every operator that declares the type for a TEXT field'` (`:644`), `'should offer every operator while no field is chosen or the field is unknown'` (`:648`)
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:714` — `'should flag, at column level, an operator that does not accept the type of its field'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/rules-engine-definition-editor.component.spec.ts:381` — `'should keep an operator the new field does not accept, and not emit until it is changed'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-024** — el registro obliga a declarar `valueTypes` en cada operador y los guarda en el catálogo que lee esta comprobación.
- **BR-AUTOMATION-RULES-ENGINE-025** — regla hermana del mismo guardado: los valores de las celdas se juzgan contra el tipo del campo, después de esta comprobación de columna.
- **BR-AUTOMATION-RULES-ENGINE-023** — la guarda de `value` / `values` según `valueKind`; no comprueba el tipo del operador.
- **BR-AUTOMATION-RULES-ENGINE-021** — el guardado de la definición es la única vía que escribe condiciones, por eso no hay otro punto donde comprobar el tipo.
- **BR-AUTOMATION-RULES-ENGINE-013** — nada se escribe si falla alguna comprobación.
- **BR-AUTOMATION-RULES-ENGINE-019** — `IN` y `NOT_IN` comparan por texto exacto y no aceptan campos `BOOLEAN`.
- **BR-AUTOMATION-RULES-ENGINE-018** — un campo de línea `BOOLEAN` se evalúa posición a posición como cualquier otro tipo, con operadores que declaren `BOOLEAN`.

**Severidad `blocking`**: sin esta comprobación el panel (o la API) podría guardar `IN` o `EXISTS` sobre un campo `BOOLEAN`, una condición sin sentido que el evaluador aceptaría y evaluaría en silencio con un resultado que nadie esperaba.

**Diferencias título vs. código**: coincide. Matiz: la comprobación es solo del guardado. El caso 12 (una condición ya guardada con un operador que el campo ya no admite sigue evaluándose) sale del código y del diseño del cambio: ni `automation-rules-engine-run.function.ts` ni el adaptador del evaluador leen `valueTypes` (comprobado por búsqueda), y ningún test lo cubre; la definición afectada se rechaza en su siguiente guardado. El caso 13 sale de que la guarda de BR-023 no recibe `valueTypes`. No hay e2e de esta regla: la cubren los tests unitarios del guardado y del panel.

---

## BR-AUTOMATION-RULES-ENGINE-027 — Sustituye a BR-AUTOMATION-RULES-ENGINE-001: La evaluación es acumulativa (COLLECT / RULE ORDER) con corte por regla: se ejecutan las acciones de todas las reglas activas que se cumplen, por prioridad numérica ascendente y, a igual prioridad, por `rowId`, nunca en paralelo, hasta la primera regla con la marca «parar aquí» (`isStopsEvaluation`) que se cumple; esa regla ejecuta sus acciones, haya fallado alguna o no, y ninguna regla posterior de la entidad, sea de la tabla que sea, se evalúa ni aparece en el resultado, que registra en `stoppedAtRuleId` la regla que cortó.

| Campo | Valor |
| --- | --- |
| Estado | `active` |
| Severidad | `blocking` |
| Origen | openspec/changes/archive/2026-10-20-add-rules-engine-stop-processing-flag/proposal.md (Backlog T-299); sustituye a BR-AUTOMATION-RULES-ENGINE-001 |

### Enunciado

Sucesora de **BR-AUTOMATION-RULES-ENGINE-001**. El evaluador toma las reglas activas de la entidad, las ordena por `priority` ascendente y, a igual prioridad, por `rowId` ascendente, y ejecuta las acciones de cada una que se cumple hasta la primera regla que se cumple con la marca «parar aquí» (`isStopsEvaluation`), que corta la evaluación; dentro de una regla, las acciones van por `sort` ascendente y, a igual `sort`, por `rowId`. Todo es secuencial: ni las reglas, ni las condiciones, ni las acciones se lanzan en paralelo. Una regla inactiva no se evalúa ni aparece en el resultado.

El corte depende solo de que la regla marcada se cumpla, nunca del resultado de sus acciones: esa regla ejecuta todas sus acciones (cada una en su punto de guardado, BR-004), aunque alguna falle o aunque no tenga ninguna, y después termina la evaluación. Ninguna regla de prioridad posterior se evalúa ni aparece en el resultado, sea de la misma tabla de decisión o de otra, porque la prioridad derivada ya cruza las definiciones de la entidad (BR-014). El resultado lleva `stoppedAtRuleId` con el id de la regla que cortó, o `null` cuando se evaluaron todas las reglas activas. Una regla marcada que no se cumple, también cuando una de sus condiciones termina en error, no corta nada.

### Casos exhaustivos

| # | Situación | Resultado |
| --- | --- | --- |
| 1 | Dos reglas activas que se cumplen, prioridades 20 y 10, ninguna marcada | Se ejecutan las acciones de la de prioridad 10 y después las de la de 20; `stoppedAtRuleId` es `null` |
| 2 | Reglas activas que se cumplen y otra que no, ninguna marcada | Se ejecutan las acciones de todas las que se cumplen; la que no se cumple se informa sin acciones |
| 3 | Dos reglas con la misma prioridad | Va primero la de `rowId` menor, sea cual sea su nombre o el orden de entrada |
| 4 | Las reglas llegan al motor en cualquier orden | El motor las ordena: el orden de entrada no influye |
| 5 | Acciones de una regla con `sort` distinto | Por `sort` ascendente |
| 6 | Acciones de una regla con el mismo `sort` | Por `rowId` ascendente |
| 7 | Regla inactiva (`isActive = false`) que cumpliría sus condiciones | No se evalúa, no ejecuta acciones y no aparece en el resultado (el filtro va en la lectura de reglas) |
| 8 | Reglas y acciones | Se procesan una a una con `await`; nunca hay dos acciones ni dos reglas en vuelo a la vez |
| 9 | R1 (prioridad 10, marcada), R2 (20) y R3 (30) se cumplen | Se ejecutan las acciones de R1; R2 y R3 ni se evalúan ni aparecen en el resultado; `stoppedAtRuleId` es el id de R1 |
| 10 | R1 (prioridad 10, marcada) no se cumple y R2 (20) sí | R1 se informa como no cumplida; R2 ejecuta sus acciones; `stoppedAtRuleId` es `null` |
| 11 | R1 (prioridad 10, marcada) tiene una condición en error (por ejemplo, su resolutor lanza) y R2 (20) se cumple | R1 se informa como no cumplida, con el error; R2 ejecuta sus acciones; `stoppedAtRuleId` es `null` |
| 12 | R1 (prioridad 10, marcada) se cumple, ejecuta A y B, B lanza, y R2 (20) se cumpliría | A se informa correcta y B fallida y deshecha sola (BR-004); R2 ni se evalúa ni aparece; `stoppedAtRuleId` es el id de R1 |
| 13 | R1 (prioridad 10, marcada) se cumple y no tiene acciones; R2 (20) se cumpliría | R2 ni se evalúa ni aparece; `stoppedAtRuleId` es el id de R1 |
| 14 | R1 (prioridad 10, marcada) está inactiva y se cumpliría; R2 (20) se cumple | R1 no aparece en el resultado y no corta; R2 ejecuta sus acciones; `stoppedAtRuleId` es `null` |
| 15 | Una regla marcada de la primera definición de la entidad se cumple y una regla de la segunda definición también se cumpliría | La regla de la segunda definición ni se evalúa ni aparece: el corte cruza las tablas de decisión |
| 16 | Dos reglas marcadas que se cumplen | Corta la primera en el orden (prioridad, `rowId`); la segunda ni se evalúa ni aparece |
| 17 | Ninguna regla marcada (una regla sin valor explícito de la marca lee `false`) | Se evalúan todas las reglas activas y se ejecutan las acciones de todas las que se cumplen; `stoppedAtRuleId` es `null` |
| 18 | Forma del resultado de una evaluación cortada | `rules` lista, en el orden en que se procesaron, las reglas hasta la que cortó incluida, con sus acciones; ninguna posterior |
| 19 | Alcance del corte | Una sola llamada a `evaluate`: la siguiente llamada empieza de nuevo por la primera regla; un consumidor que evalúa dos entidades decide él si llama a la segunda |
| 20 | Se guarda la marca en una regla entre dos evaluaciones del mismo elemento | La primera evaluación ejecuta todas las reglas que se cumplen; la segunda corta en esa regla (las reglas se leen en cada llamada, sin caché) |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:258` — ordena las reglas por `priority` y, a igual prioridad, por `rowId`, y las recorre una a una.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:208` — ordena las acciones de la regla por `sort` y, a igual `sort`, por `rowId`, y las ejecuta con `await` dentro de un bucle `for`.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:261` — las condiciones de una regla también se evalúan en secuencia (por `rowId`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:288` — el corte: tras ejecutar las acciones (`:268`) y registrar la regla en el resultado (`:279`), una regla cumplida con `isStopsEvaluation` fija `stoppedAtRuleId` (`:289`) y sale del bucle (`:290`); no mira el estado de sus acciones.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:294` — devuelve `stoppedAtRuleId`, `null` si nada cortó (`:256`); la marca entra por `AutomationRulesEngineRunRule.isStopsEvaluation` (`:36`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:70` — la lectura de reglas filtra `isActive = true` y la entidad; se hace en cada llamada, sin caché.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:85` — pasa la marca `isStopsEvaluation` de la regla leída a la entrada del run.
- `backend/src/@bridges/automation/rules-engine/ports/automation-rules-engine-evaluation-result.dto.ts:55` — `stoppedAtRuleId` en el resultado de la evaluación.

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:166` — `'processes rules by ascending priority and, on a tie, by ascending rowId, whatever the input order'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:180` — `'runs the actions of a rule by ascending sort and, on a tie, by ascending rowId'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:199` — `'processes one rule at a time: the next rule is evaluated after the actions of the previous one'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:687` — `'ends the evaluation after a matched flagged rule: later rules are neither evaluated nor reported'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:711` — `'does not stop at a flagged rule that does not match'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:729` — `'does not stop at a flagged rule with a condition in error'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:743` — `'stops at a matched flagged rule whose action fails, reporting the failure rolled back through its savepoint'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:774` — `'stops at a matched flagged rule that has no actions'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:788` — `'reports stoppedAtRuleId as null when no rule is flagged'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:797` — `'yields the unchanged result for a fixed scenario when no rule is flagged (compatibility)'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:136` — `'loads only the active rules of the entity, with their conditions, operators, fields and action types'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:474` — `'carries isStopsEvaluation of the loaded rule into the run: the matched flagged rule runs its actions, ends the evaluation and is named'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:491` — `'reports stoppedAtRuleId null and evaluates every rule when no matched rule is flagged'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:508` — `'does not load an inactive flagged rule, so it stops nothing'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:526` — `'turns the loaded rows into an ordered, complete result'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2659` — `'runs every matching rule by ascending priority and skips the one that does not match'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2677` — `'runs definitions of equal authoring priority in call order, whatever the names say'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2685` — `'runs the actions of a rule by ascending sort, then creation order'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2752` — `'ends the evaluation at a matching flagged rule, across definitions, and reports where'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2781` — `'runs the next definition when the flagged rule does not match'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2805` — `'applies a flag saved between two evaluations to the second one'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2828` — `'matches a rule with no conditions and ignores an inactive one'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-001** — derogada por esta regla: la evaluación no se detenía nunca y su nota de severidad prohibía cortar.
- **BR-AUTOMATION-RULES-ENGINE-004** — una acción fallida se deshace sola y no termina la evaluación por sí misma; lo que la termina es la marca de una regla cumplida, haya fallado o no.
- **BR-AUTOMATION-RULES-ENGINE-034** — la pasada es única y una re-evaluación vuelve a ejecutar las acciones de las reglas que se cumplen y que la evaluación alcanza; esta regla fija hasta dónde alcanza.
- **BR-AUTOMATION-RULES-ENGINE-014** — la prioridad derivada en dos niveles es la que hace que el corte cruce las definiciones de la entidad.
- **BR-AUTOMATION-RULES-ENGINE-018** — un campo de línea se evalúa posición a posición; si la regla marcada se cumple por una posición, corta igual.
- **BR-AUTOMATION-RULES-ENGINE-028** — de dónde sale la marca: se declara en la fila y el guardado la copia a la regla.
- **BR-AUTOMATION-RULES-ENGINE-032** — esta regla fija qué reglas se recogen y dónde corta la recogida; la 032 fija que recoger no ejecuta nada y que las acciones recogidas se aplican después, en orden.
- **BR-AUTOMATION-RULES-ENGINE-033** — una exclusión declarada quita acciones ya recogidas; no cambia dónde corta esta regla.

**Severidad `blocking`**: el orden decide en qué secuencia se recogen y se aplican las acciones y la marca decide cuáles se recogen; si el corte no ocurriera, una regla que retiene un elemento no impediría que las posteriores (un envío de correo, por ejemplo) actuaran sobre él, y si el corte dependiera del resultado de las acciones, un fallo transitorio de la acción de retención dejaría actuar a las reglas posteriores sin ningún error visible.

**Diferencias título vs. código**: coincide. Matiz: el corte se decide en la función pura del run, que no conoce las definiciones; que cruce las tablas de decisión se debe a que el adaptador le pasa todas las reglas activas de la entidad con la prioridad global derivada (BR-014), y lo cubre el e2e `:2752`. El caso 16 (dos reglas marcadas que se cumplen) sale del `break` de `:290` y no tiene test propio. El caso 19 sale de que `stoppedAtRuleId` es local a cada llamada; ningún test encadena dos entidades.

---

## BR-AUTOMATION-RULES-ENGINE-028 — La marca «parar aquí» (`isStopsEvaluation`) se declara en la fila de una tabla de decisión, está desactivada por defecto y el guardado la copia a la regla que genera la fila, como `isActive`; cambiarla es un cambio de la parte de filas y exige `automation.rulesEngineDefinitionRow.update`.

| Campo | Valor |
| --- | --- |
| Estado | `active` |
| Severidad | `blocking` |
| Origen | openspec/changes/archive/2026-10-20-add-rules-engine-stop-processing-flag/proposal.md (Backlog T-299) |
| Efecto en | automation/rules-engine-definition-row, -rule |

### Enunciado

La fila de una tabla de decisión lleva la marca `isStopsEvaluation`, desactivada por defecto, con el mismo ciclo de vida que `isActive`: el guardado la escribe en la fila y la copia a la regla que genera esa fila, al crearla y en cada guardado en que cambia, y la regla no tiene otra vía de escritura (BR-021). El guardado exige la marca de cada fila, porque reemplaza la definición entera y una marca omitida la borraría en silencio. Cambiarla es un cambio de la parte de filas: exige `automation.rulesEngineDefinitionRow.update`, en el servidor y en el panel, que ofrece un interruptor por fila y marca en la lista las filas que cortan la evaluación.

### Casos exhaustivos

| # | Situación | Resultado |
| --- | --- | --- |
| 1 | Fila o regla almacenada sin valor explícito de la marca | Lee `false`: en ambas tablas la columna es `is_stops_evaluation boolean NOT NULL DEFAULT false` |
| 2 | Se añade una fila en el panel | Empieza con el interruptor «parar aquí» apagado (`isStopsEvaluation: false`) |
| 3 | Se guarda una fila nueva marcada | Se crean la fila y su regla con `isStopsEvaluation: true` |
| 4 | Se guarda una fila nueva sin marcar | Se crean la fila y su regla con `isStopsEvaluation: false` |
| 5 | Se guarda una fila existente cambiando solo la marca | La fila y su regla reciben un cambio con `isStopsEvaluation` (y nada más); la regla conserva su id |
| 6 | Se guarda una fila existente sin cambiar la marca | La marca no genera cambio en la fila ni en la regla |
| 7 | Fila inactiva y marcada | Su regla se guarda inactiva y marcada; no corta nada porque no se evalúa (BR-027) |
| 8 | Guardado por GraphQL cuya fila omite la marca | Lo rechaza el esquema (`isStopsEvaluation: GraphQLBoolean!`) como entrada inválida; nada escrito |
| 9 | Cuenta con solo el permiso de estructura que solo cambia la marca de una fila | `ForbiddenException` 403 del manejador con el permiso de filas que falta (REST HTTP 403, GraphQL `originalError.statusCode` 403); nada escrito |
| 10 | Cuenta con solo el permiso de filas que cambia la marca | Procede: la fila y su regla quedan con la marca nueva |
| 11 | Payload con la marca igual a la guardada | La marca no cuenta como cambio de ninguna parte |
| 12 | Panel sin el permiso de filas | El interruptor «parar aquí» de cada fila está deshabilitado |
| 13 | Panel: se conmuta la marca de una fila guardada | La definición queda modificada en la parte de filas: Guardar la envía y salir sin guardar pide confirmación |
| 14 | Panel: Guardar | Envía la marca de cada fila, la cambiada y las demás |
| 15 | Panel: lista compacta de una definición con una fila marcada y otra no | Solo la fila marcada muestra la insignia traducida «Para aquí» |

### Implementa

- `blueprint/automation/rules-engine-definition-row.module.yaml:56` y `blueprint/automation/rules-engine-rule.module.yaml:89` — `isStopsEvaluation` (`boolean`, `nullable: false`, `defaultValue: false`) en la fila y en la regla, junto a `isActive`.
- `backend/src/database/migrations/drizzle/20261020143746_add-rules-engine-stops-evaluation/migration.sql:1` — añade la columna, `DEFAULT false NOT NULL`, a la tabla de filas (`:1`) y a la de reglas (`:2`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.ts:216` — fila nueva con la marca (`:221`); fila existente: cambio de `sort`, `isActive` e `isStopsEvaluation` contra lo guardado (`:224`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.ts:270` — `ruleFields` copia la marca de la fila a la regla (`:274`); cambio de la regla existente contra lo guardado (`:283`) y creación de la regla nueva con esos campos (`:295`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-persisted-state.function.ts:33` y `:55` — lo guardado de la fila y de la regla lleva la marca, para que el plan y los permisos la comparen; tipos en `automation-rules-engine-definition.types.ts:21` y `:51`.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-permission-parts.function.ts:71` — `rowChanged`: una marca distinta de la guardada es cambio de filas (`:78`).
- `backend/src/@api/automation/rules-engine-definition/graphql/automation-rules-engine-definition.graphql:105` y `.../dto/automation-save-rules-engine-definition.dto.ts:51` — la fila del guardado exige la marca (GraphQL `GraphQLBoolean!`; REST la declara, sin pipe de validación).
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.ts:145` y `:193` — el borrador copia la marca de cada fila y el payload la envía.
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.ts:243` — `isRowChanged`: una marca distinta es cambio de filas (`:248`), con el mismo criterio que el servidor.
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/rules-engine-definition-editor.component.ts:547` — el interruptor por fila, deshabilitado sin `canEditRows` (`:548`); una fila nueva empieza en `false` (`:862`); `setStopsEvaluation` (`:881`).
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/rules-engine-definition-table.component.ts:211` — la insignia «Para aquí» en las filas marcadas.

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:205` — `'copies the stop flag of each row to the row and to its rule'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:421` — `'updates the stop flag of the row and of its rule, and nothing when it is unchanged'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-permission-parts.function.spec.ts:287` — `'counts a toggled stop flag as rows only, and an unchanged one as nothing'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-persisted-state.function.spec.ts:13` — `'maps columns, rows and cells, dropping the columns the functions never read'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-persisted-state.function.spec.ts:151` — `'maps a rule to its identity and the ids of its conditions and actions'`
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.spec.ts:285` — `'carries a toggled stop flag to the row and to its rule in the executor plan'`
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.spec.ts:297` — `'rejects a stop flag toggle from an account that holds only the structure permission (403)'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1696` — `'generates a rule that carries the flag of its row and follows a later edit of the row'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1883` — `'rejects a save whose row omits isStopsEvaluation and writes nothing'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2295` — `'rejects, with a 403 from the handler, an account holding only the structure permission that toggles the stop flag of a row'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:272` — `'should copy the stops-evaluation flag of every row'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:389` — `'should send the stops-evaluation flag of every row'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:522` — `'should report rows only when the stops-evaluation flag of a row is toggled'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/rules-engine-definition-editor.component.spec.ts:781` — `'should add an active row with no cells, with its own id'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/rules-engine-definition-editor.component.spec.ts:813` — `'should offer a stops-here switch per row, named by the row position, next to the active one'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/rules-engine-definition-editor.component.spec.ts:828` — `'should toggle the stops-evaluation flag of one row only'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/rules-engine-definition-editor.component.spec.ts:937` — `'should lock the row controls and keep the structure controls with only the structure permission'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/rules-engine-definition-table.component.spec.ts:268` — `'should badge a row that stops the evaluation and only that row'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/features/rules-engine-definition-detail.page.spec.ts:238` — `'asks before leaving after toggling the stops-here switch of a stored row'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-016** — la marca es un miembro más de la parte de filas, junto al indicador de activa.
- **BR-AUTOMATION-RULES-ENGINE-021** — la regla generada copia de su fila la marca, como copia `isActive`; esa es la única vía que escribe la regla.
- **BR-AUTOMATION-RULES-ENGINE-027** — lo que la marca hace en la evaluación: una regla marcada que se cumple corta las posteriores.

**Severidad `blocking`**: si el guardado no copiara la marca a la regla, el evaluador (que solo lee reglas) nunca cortaría y la tabla mostraría una configuración distinta de la que se ejecuta; si la marca no contara como parte de filas, una cuenta con solo el permiso de estructura podría decidir qué reglas dejan de ejecutarse; y si el guardado aceptara una fila sin la marca, un cliente que no la conoce la borraría en silencio al volver a guardar.

**Diferencias título vs. código**: coincide. Matiz: «desactivada por defecto» lo garantizan la columna (`DEFAULT false`) y el panel (fila nueva en `false`); el guardado no aplica ningún valor por defecto, porque exige la marca. Por REST la fila no tiene pipe de validación (D6, igual que `isActive`), así que una fila REST sin la marca no se rechaza en la frontera; ningún test cubre qué escribe en ese caso. El caso 1 sale del `DEFAULT false` de la columna; ningún test lee una fila insertada sin valor para ella.

---

---

## BR-AUTOMATION-RULES-ENGINE-029 — Sustituye a BR-AUTOMATION-RULES-ENGINE-025: Los valores de condición, cada elemento de una lista de valores y los parámetros de acción se validan contra el tipo que declara el código antes de escribir; un valor `BOOLEAN` solo puede ser `true` o `false`, un parámetro `MULTILINE_TEXT` es una cadena como `TEXT`, y una lista vacía o con un elemento vacío se rechaza.

| Campo | Valor |
| --- | --- |
| Estado | `active` |
| Severidad | `blocking` |
| Origen | openspec/changes/archive/2026-10-20-add-multiline-text-rules-engine-parameter/proposal.md (Backlog T-302); sustituye a BR-AUTOMATION-RULES-ENGINE-025 |
| Efecto en | automation/rules-engine-definition, -definition-column, -definition-cell |

### Enunciado

Sucesora de **BR-AUTOMATION-RULES-ENGINE-025**; todo lo que esa regla fijaba sigue vigente y los tipos de parámetro incluyen `MULTILINE_TEXT`, un texto cuyos saltos de línea forman parte del valor. Antes de la primera escritura, el guardado juzga el payload contra el catálogo: cada valor de una celda de condición, cada elemento de su lista `values` y cada parámetro de una celda de acción debe ajustarse al tipo que el código declaró para su campo (`TEXT`, `NUMBER`, `OPTIONS`, `REFERENCE`, `BOOLEAN`) o para su parámetro (`TEXT`, `MULTILINE_TEXT`, `NUMBER`, `EMAIL_LIST`, `OPTIONS`, `REFERENCE`; `BOOLEAN` no es un tipo de parámetro y `MULTILINE_TEXT` no es un tipo de campo), a los valores permitidos de su columna (solo en campos `TEXT` y `NUMBER`; en una columna `LIST` restringen cada elemento) y, en `OPTIONS` y `REFERENCE`, a un código que el resolvedor de opciones devuelva. Un valor `BOOLEAN` solo puede ser `true` o `false`, exactos y en minúsculas. Un parámetro `MULTILINE_TEXT` debe ser una cadena, como `TEXT`, y se guarda tal cual, con sus saltos de línea. Una lista vacía y una lista con un elemento vacío se rechazan. El primer incumplimiento se rechaza con una `BadRequestException` traducida que nombra la columna y, cuando aplica, el elemento, y no se escribe nada.

### Casos exhaustivos

| # | Situación | Resultado |
| --- | --- | --- |
| 1 | Celda de condición sobre campo `NUMBER` con un valor, o un elemento de lista, que no es un número finito | `automation.error.rulesEngineDefinitionValueNotNumber` (params `columnId`, `value` con el valor o el elemento) |
| 2 | Celda de condición sobre campo `NUMBER` con un número finito (o una lista de ellos) | Procede |
| 3 | Columna `TEXT` o `NUMBER` con valores permitidos y celda con un valor, o un elemento, fuera de la lista | `automation.error.rulesEngineDefinitionValueNotAllowed` (params `columnId`, `value`) |
| 4 | Celda de condición sobre campo `OPTIONS` o `REFERENCE` con un código, o un elemento, que el resolvedor del campo no devuelve | `automation.error.rulesEngineDefinitionValueUnknownOption`; el resolvedor se consulta por código, una comprobación por elemento |
| 5 | Celda de condición sobre campo `BOOLEAN` con un valor, o un elemento de lista, que no es exactamente `true` ni `false` (`yes`, `1`, `TRUE`, `False`, ` true`) | `automation.error.rulesEngineDefinitionValueNotBoolean` (params `columnId`, `value`) |
| 6 | Celda de condición sobre campo `BOOLEAN` con `true` o `false` | Procede; se guarda el texto tal cual y el evaluador compara la forma textual del hecho |
| 7 | Valor, o elemento de lista, de más de 255 caracteres | `automation.error.rulesEngineDefinitionValueTooLong` (param `max`) |
| 8 | Celda `LIST` con una lista ausente o vacía, o con un `value`; celda `SINGLE` o `NONE` con una lista no vacía; `values` que no es una lista (REST) | Lo rechaza la guarda de BR-023 (`rulesEngineConditionValuesRequired` / `...ValuesForbidden` / `...ValueRequired` / `...ValueForbidden`); aquí se reutiliza la misma función |
| 9 | Lista con un elemento vacío (`''`) entre otros, en un campo `TEXT`, `NUMBER` u `OPTIONS` | `automation.error.rulesEngineDefinitionValueBlank` (param `columnId`); se comprueba antes que el tipo |
| 10 | Valores permitidos en una columna cuyo operador es `NONE` o cuyo campo no es `TEXT` ni `NUMBER` (`OPTIONS`, `REFERENCE` o `BOOLEAN`) | `automation.error.rulesEngineDefinitionAllowedValuesForbidden` (en una columna `LIST` sí se admiten sobre un campo `TEXT` o `NUMBER`: restringen cada elemento) |
| 11 | Valores permitidos vacíos, con textos en blanco, repetidos o que no son texto | `automation.error.rulesEngineDefinitionAllowedValuesInvalid` |
| 12 | Parámetro requerido ausente (`undefined`, `null` o cadena vacía) | `automation.error.rulesEngineDefinitionParameterRequired` (params `columnId`, `parameterCode`); un parámetro opcional ausente se omite |
| 13 | Clave de parámetro que el tipo de acción no declara | `automation.error.rulesEngineDefinitionParameterUnknown` |
| 14 | Parámetro `TEXT` o `MULTILINE_TEXT` que no es una cadena | `automation.error.rulesEngineDefinitionParameterInvalid` (param `type`) |
| 15 | Parámetro `MULTILINE_TEXT` con saltos de línea | Procede; se guarda tal cual, sin recortar ni sustituir los saltos de línea |
| 16 | Parámetro `NUMBER` que no es un número finito (un texto como `"3"` no vale) | `automation.error.rulesEngineDefinitionParameterInvalid` |
| 17 | Parámetro `EMAIL_LIST` que no es una lista no vacía de correos válidos y distintos | `automation.error.rulesEngineDefinitionParameterInvalid` |
| 18 | Parámetro de acción de tipo `BOOLEAN`, o campo de tipo `MULTILINE_TEXT` | No existe: `BOOLEAN` es solo tipo de campo y `MULTILINE_TEXT` solo tipo de parámetro; el registro de BR-024 rechaza la declaración al arrancar y este guardado no tiene comprobación para ella |
| 19 | Parámetro `OPTIONS` o `REFERENCE` que no es texto o cuyo código el resolvedor no devuelve (incluido `stateCode` de `MOVE_TO_STATE`, cuyas opciones son los estados de las máquinas que enlaza la entidad, con valores `field:code`) | `automation.error.rulesEngineDefinitionParameterInvalid` o `rulesEngineDefinitionParameterUnknownOption` |
| 20 | Parámetros de una celda de acción que no son un objeto | `automation.error.rulesEngineDefinitionParametersInvalid` |
| 21 | Valor o `values` en una celda de acción, o parámetros en una celda de condición | `automation.error.rulesEngineDefinitionCellKindMismatch` |
| 22 | Columna con campo, operador o tipo de acción inexistente o de otra entidad; referencias que no son de su tipo; tipo de columna cambiado respecto a lo guardado | `rulesEngineDefinitionColumnTargetUnknown` / `...ColumnKindMismatch` / `...ColumnKindChanged` |
| 23 | Celda de una columna que no es de esta definición, o dos celdas de una fila en la misma columna | `rulesEngineDefinitionCellColumnUnknown` / `rulesEngineDefinitionCellDuplicated` |
| 24 | Nombre en blanco o de más de 128 caracteres; id repetido entre columnas y filas | `rulesEngineDefinitionNameInvalid` / `rulesEngineDefinitionIdDuplicated` |
| 25 | Orden de las comprobaciones | Primero todo lo que no necesita consultas, columnas antes que celdas (el tipo del operador de BR-026 se juzga ya en la columna); los resolvedores de opciones, que llegan a datos del consumidor, solo se consultan cuando el resto del payload es válido; se lanza el primer rechazo |
| 26 | El cliente (panel) valida lo que puede ver | `validateDraft` refleja estas comprobaciones, con `VALUES_REQUIRED` y `VALUE_BLANK` para las listas, `VALUE_NOT_BOOLEAN` para un valor `BOOLEAN` y cada elemento por las mismas comprobaciones de un valor, salvo la existencia de un código de opción, que decide solo el servidor; un parámetro `MULTILINE_TEXT` se comprueba como cadena, igual que `TEXT` |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:408` — `automationRulesEngineValidateDefinition` (con `@rule` en `:405`): nombre, ids, columnas, celdas y al final las opciones de los resolvedores.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:78` — `validateColumn` (con `@rule` en `:75`): destino existente y de la entidad, tipo fijo; valores permitidos solo con operador que toma valor y campo `TEXT` o `NUMBER`, no vacíos, no en blanco y distintos. La comprobación del tipo del operador es de BR-026.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:179` — `validateConditionCell`: guarda de BR-023; una lista se recorre elemento a elemento y un elemento vacío se rechaza; un valor único pasa por `validateConditionValue`.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:233` — `validateConditionValue` (con `@rule` en `:232`): longitud, `NUMBER`, `BOOLEAN` solo `true` o `false`, valores permitidos y una comprobación de opciones pendiente por valor o elemento.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:290` — `validateActionCell`: `value` o `values` en una celda de acción, objeto, parámetro desconocido, requerido y tipo (`TEXT` y `MULTILINE_TEXT` `:353-354`, `NUMBER` `:359`, `EMAIL_LIST` `:364`, `OPTIONS`/`REFERENCE` `:374`; sin caso `BOOLEAN`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.ts:22` — `PARAMETER_TYPES` incluye `MULTILINE_TEXT` y `VALUE_TYPES` (`:12`) no: un campo `MULTILINE_TEXT` falla el arranque (BR-024).
- `backend/src/@app/automation/shared/services/automation-rules-engine-definition-catalog.service.ts:47` — lee los campos, operadores (con su `valueKind`, `:90`, y sus `valueTypes`, `:91`) y tipos de acción del payload y construye `findOptionCodes` (`:116`), que pregunta al resolvedor por código; `resolverOf` (`:141`) resuelve el de un campo, el de un parámetro o los estados de `MOVE_TO_STATE` (`:164`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-condition-guard.function.ts:26` — guarda compartida con BR-023.
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.ts:106` — la validación corre antes del primer escrito.
- `backend/src/i18n/en/automation.json:15-18` y `:34-35`, `:39-44` — claves traducidas de la guarda y de los valores, con `rulesEngineDefinitionValueNotBoolean` en `:41` y `rulesEngineDefinitionValueBlank` en `:42`; también en `es/automation.json` y en `frontend/public/i18n/automation/{en,es}.json` (`:113` para `ValueNotBoolean`).
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.ts:594` — `validateDraft`, la comprobación del cliente; `conditionCellIssue` (`:525`) y `conditionValueIssue` (`:500`, con `VALUE_NOT_BOOLEAN` en `:515`) aplican las mismas comprobaciones a un valor y a cada elemento; `allowedValuesIssue` (`:471`) y `canRestrictValues` (`:464`, solo `TEXT` y `NUMBER`); `isParameterValid` (`:447`) acepta un `MULTILINE_TEXT` que es una cadena.
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.ts:324` — `conditionControlKind`: un campo `BOOLEAN` con un operador de un valor usa el control sí/no; su celda lo emite como `true` o `false` (`frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/rules-engine-definition-cell.component.ts:168`). `parameterControlKind` (`:381`) da a un parámetro `MULTILINE_TEXT` su propio control, un `hlmTextarea` (`rules-engine-definition-cell.component.ts:137`), que conserva los saltos de línea.

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:159` — `'accepts a valid definition'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:166` — `'rejects a blank name and a name longer than 128 characters'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:257` — `'rejects allowed values on an operator that takes no value'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:266` — `'rejects allowed values on an OPTIONS or REFERENCE field'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:320` — `'rejects allowed values on a BOOLEAN column: its field takes no free value'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:278` — `'rejects allowed values that are empty, blank or duplicated'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:296` — `'accepts allowed values on a column of a LIST operator: only NONE forbids them'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:496` — `'accepts a list of values for a LIST operator'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:548` — `'rejects an element longer than the stored column, naming column and element'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:561` — `it.each` `'rejects an empty element in the values of a %s field, naming the column'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:569` — `'rejects an element that is not a number for a NUMBER field, naming it'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:580` — `'rejects an element outside the allowed values of the column, naming it'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:594` — `'checks every OPTIONS element against the resolver, one check each'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:613` — `'checks every REFERENCE element against the resolver'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:623` — `'rejects a value that is not a number for a NUMBER field'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:643` — `'accepts a finite number for a NUMBER field'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:677` — `'rejects a value outside the allowed list, naming the column and the value'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:698` — `'rejects a value longer than the stored column'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:705` — `'checks an OPTIONS or REFERENCE value against the field resolver, by code'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:653` — `it.each` `'accepts the BOOLEAN value %j'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:664` — `it.each` `'rejects the BOOLEAN value %j, naming column and value'` (`yes`, `1`, `TRUE`, `False`, ` true`)
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:726` — `'rejects values in an action cell'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:746` — `'rejects a missing required parameter'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:765` — `'rejects an unknown parameter key'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:777` — `'rejects parameters that are not an object'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:797` — `'requires a NUMBER parameter to be a finite number'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:807` — `'requires a TEXT parameter to be a string'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:835` — `'rejects an invalid email, naming the parameter'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:843` — `'rejects an email list that is empty, duplicated, not an array or holds a non-string'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:870` — `'rejects a REFERENCE code the resolver does not return'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:893` — `'asks the resolvers nothing before the cheap checks have passed'`
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.spec.ts:395` — `'rejects an invalid payload with a translated 400 before the first write'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1775` — `'rejects a LIST operator filled with an empty values list and persists nothing'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1795` — `'rejects a value outside the allowed values of its column'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1805` — `'rejects a condition value that is not an option of an OPTIONS field'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1115` — `it.each` `'rejects %s in an action cell'` (correo inválido, texto donde se espera un número, parámetro requerido ausente, parámetro desconocido, código de referencia desconocido, código de estado desconocido)
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:22` — `describe('validateDraft')`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:937` — `'should require at least one element, an absent list and an empty one both counting'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:945` — `'should reject an empty element inside a non-empty list'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:969` — `'should reject an element outside the allowed values of its column'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:1361` — `'should allow a restriction for a list operator, where it limits each element'` (en `describe('canRestrictValues')`, `:1324`)
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:861` — `'should accept only true or false for a BOOLEAN field'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:815` — `'accepts a MULTILINE_TEXT parameter with line breaks'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:827` — `'requires a MULTILINE_TEXT parameter to be a string'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:241` — `'accepts an optional MULTILINE_TEXT parameter without a resolver'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:250` — `'rejects a MULTILINE_TEXT field: it is a parameter type only'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/rules-engine-definition-cell.component.spec.ts:727` — `'should edit a MULTILINE_TEXT parameter in a textarea that keeps the line breaks'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/rules-engine-definition-cell.component.spec.ts:739` — `'should show a stored MULTILINE_TEXT value with its line breaks'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/rules-engine-definition-cell.component.spec.ts:749` — `'should keep a TEXT parameter of the same action in a single-line input'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-025** — derogada por esta regla: los tipos de parámetro no incluían `MULTILINE_TEXT`.
- **BR-AUTOMATION-RULES-ENGINE-022** — derogada antes por 025: los tipos de valor de campo no incluían `BOOLEAN`.
- **BR-AUTOMATION-RULES-ENGINE-015** — derogada antes por 022: validaba un único `value` por celda.
- **BR-AUTOMATION-RULES-ENGINE-023** — la guarda de campo de la entidad y de `value` / `values` según `valueKind`; este guardado la reutiliza y añade la comprobación de tipos.
- **BR-AUTOMATION-RULES-ENGINE-026** — regla hermana del mismo guardado: la columna solo usa un operador que declara el tipo de su campo, y se juzga antes que los valores de sus celdas.
- **BR-AUTOMATION-RULES-ENGINE-024** — los tipos de valor, los `valueKind`, los `valueTypes` y los parámetros que declara el código y que el registro guarda en el catálogo.
- **BR-AUTOMATION-RULES-ENGINE-021** — las celdas validadas son las que generan condiciones y acciones.
- **BR-AUTOMATION-RULES-ENGINE-013** — nada se escribe si falla alguna comprobación.
- **BR-AUTOMATION-RULES-ENGINE-005** — lo que ocurre en evaluación si el código deja de registrar un campo o una acción tras guardar.

**Severidad `blocking`**: un valor de tipo equivocado (un texto en un `NUMBER`, un correo mal formado, un código de opción inexistente, un elemento vacío en una lista, un `yes` donde el evaluador espera `true`) se guardaría sin que ninguna clave foránea lo impida y fallaría en cada evaluación, o nunca casaría, o enviaría la acción a un destinatario inválido.

**Diferencias título vs. código**: coincide. Matiz: los valores y parámetros se guardan como códigos, y la existencia de un código de opción se comprueba solo al guardar: si después desaparece de las opciones del consumidor, la regla ya guardada no se revalida. En una lista `OPTIONS` o `REFERENCE` los códigos se teclean como fichas y se validan en el servidor. La comprobación de tipos vive en el guardado de la definición; no existe en otra vía de escritura porque no hay otra (BR-021). Una regla guardada con `true` o `false` sobre un campo que antes era `TEXT` u `OPTIONS` conserva su resultado: el evaluador compara la forma textual del hecho. Un `body` de `FORWARD_PDF` guardado cuando el parámetro era `TEXT` sigue siendo una cadena válida para `MULTILINE_TEXT`; el registro reescribe el tipo del parámetro en el siguiente arranque y no hace falta migración.

---

## BR-AUTOMATION-RULES-ENGINE-030 — La definición de una tabla de decisión lleva una descripción opcional de varias líneas, que se guarda con el resto de la estructura, cambiarla exige el permiso de estructura y no se copia a las reglas generadas.

| Campo | Valor |
| --- | --- |
| Estado | `active` |
| Severidad | `blocking` |
| Origen | Backlog T-365 |
| Efecto en | automation/rules-engine-definition |

### Enunciado

La definición lleva `description`, un texto libre opcional de varias líneas. El guardado la escribe en la misma transacción que la definición, sus columnas, sus filas y sus reglas generadas (BR-013). Añadirla, cambiarla o vaciarla es un cambio de la parte de estructura y exige `automation.rulesEngineDefinition.update` (BR-016); el panel envía un texto en blanco como `null`, y eso no cuenta como cambio frente a una definición sin descripción. La descripción es solo documentación de la tabla: no se copia a las reglas que genera (BR-012). Quien puede ver la tabla ve la descripción, tenga o no el permiso de estructura.

### Casos exhaustivos

| # | Situación | Resultado |
| --- | --- | --- |
| 1 | Definición nueva con descripción | La definición se crea con ese texto, con sus saltos de línea, en la transacción del guardado |
| 2 | Definición nueva sin descripción | Se crea con `description` `null` |
| 3 | Definición guardada cuya descripción cambia | Cambio atómico de la definición con solo `description`; ningún campo de las reglas generadas cambia por ella (sus condiciones y acciones se recrean como en todo guardado, BR-013) |
| 4 | Se vacía una descripción guardada | Se escribe `null` |
| 5 | Payload sin descripción (o `null`) sobre una definición sin descripción | No es un cambio: `null` y ausente son lo mismo, no se escribe nada y no se exige ningún permiso por ella |
| 6 | Payload con la descripción igual a la guardada | No es un cambio |
| 7 | Cuenta con solo el permiso de filas que cambia la descripción | `ForbiddenException` 403 del manejador con el permiso de estructura que falta; nada escrito |
| 8 | Cuenta con solo el permiso de estructura que cambia la descripción | Procede |
| 9 | Panel: texto vacío o solo espacios y saltos de línea | Se envía `null`; frente a una definición sin descripción no marca la definición como modificada |
| 10 | Panel: texto con saltos de línea interiores | Se envía tal cual, sin recortar los saltos interiores |
| 11 | Panel: editor sin el permiso de estructura | El cuadro de texto de la descripción está deshabilitado |
| 12 | Panel: lectura de la tabla, con o sin permiso de estructura | Muestra la descripción respetando los saltos de línea; si no hay descripción, no muestra nada |
| 13 | Una regla generada por una fila de la definición | No lleva descripción: la regla conserva solo lo que BR-012 define |

### Implementa

- `blueprint/automation/rules-engine-definition.module.yaml` — `description` (`text`, `nullable: true`); migración `backend/src/database/migrations/drizzle/20261105224016_automation-rules-engine-definition-description/migration.sql`.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.ts:125` — la definición nueva lleva la descripción; el cambio de la definición existente la compara contra lo guardado (`:131`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-persisted-state.function.ts:19` — lo guardado lleva la descripción, `null` si falta.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-permission-parts.function.ts:51` — `structureChanged`: una descripción distinta de la guardada es cambio de estructura (`null` y ausente se igualan).
- `backend/src/@api/automation/rules-engine-definition/graphql/automation-rules-engine-definition.graphql` y `.../dto/automation-save-rules-engine-definition.dto.ts` — `description` opcional en la entrada del guardado.
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.ts:194` — el payload envía `null` si el texto está en blanco; `definitionDirtyParts` la cuenta como estructura (`:301`).
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/rules-engine-definition-editor.component.ts:121` — cuadro de texto bajo el nombre, deshabilitado sin `canEditStructure`.
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/rules-engine-definition-table.component.ts:110` — la tarjeta de la definición muestra la descripción a cualquier lector.

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-permission-parts.function.spec.ts:119` — `'counts a changed description as structure only'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-permission-parts.function.spec.ts:128` — `'counts adding and clearing a description as structure'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-permission-parts.function.spec.ts:139` — `'does not count a missing description as a change when none is stored'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:410` — `'updates only the description when it changes, with no update to any rule field'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:420` — `'writes a cleared description as null, and omits it when it is unchanged'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-persisted-state.function.spec.ts:13` — `'reads a definition without description as null'`
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.spec.ts:244` — `'writes the description in the plan of the transaction'`
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.spec.ts:370` — `'rejects a description change from an account that holds only the rows permission (403)'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:403` — `'should send a blank or whitespace-only description as null'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:470` — `'should report structure only for a changed description'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/rules-engine-definition-editor.component.spec.ts:486` — `'should show the description in a textarea and report an edit with its line breaks'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/rules-engine-definition-table.component.spec.ts:195` — `'should show the description to a reader with no permission, keeping its line breaks'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-013** — extiende: la descripción se escribe en la misma transacción que el resto del guardado.
- **BR-AUTOMATION-RULES-ENGINE-016** — extiende: la descripción es parte de estructura y exige el permiso de estructura.
- **BR-AUTOMATION-RULES-ENGINE-012** — relacionada: la descripción no se propaga a las reglas generadas.

**Severidad `blocking`**: sin el permiso de estructura sobre la descripción, quien solo rellena valores podría reescribir la documentación de una tabla que otro diseñó; y si el guardado no la escribiera en la transacción, la tabla podría quedar con una descripción que no corresponde a su estructura.

**Diferencias título vs. código**: coincide. Matiz: el caso 13 sale del plan de escritura, que no pasa la descripción a los campos de la regla (`ruleFields`); ningún test lo afirma con esa formulación, lo cubre `'updates only the description when it changes, with no update to any rule field'`. Los casos 5 y 6 de BR-016 siguen valiendo para el resto de la estructura.

## BR-AUTOMATION-RULES-ENGINE-031 — La acción pasar a estado guarda `stateCode` como `field:code`, mueve la máquina de ese campo con una transición automática y no hace nada si el elemento ya está en el destino

| Campo | Valor |
| --- | --- |
| Estado | `active` |
| Severidad | `blocking` |
| Origen | Backlog T-368 |
| Trigger en | automation/rules-engine-action (tipo `MOVE_TO_STATE`) |
| Efecto en | automation/state-machine-history — una fila automática por movimiento; consumidor — la columna del `field` movido |

### Enunciado

`MOVE_TO_STATE` es la única acción propia del motor y solo existe para las entidades cuya declaración enlaza `stateMachines`: una lista de enlaces `{ field, readStateId, writeStateId }`, uno por campo de estado, sin campos repetidos. Tiene un único parámetro `stateCode` cuyo valor es `field:code`, partido por el PRIMER `:`: el `field` elige el enlace y por tanto la máquina (`entityType` + `field`, BR-AUTOMATION-STATE-MACHINE-009) y el `code` el estado destino. Las opciones del parámetro son los estados de todas las máquinas de los campos enlazados, con código `field:code` y etiqueta `<etiqueta de la máquina>: <nombre del estado>` en el idioma de respaldo del sistema. La acción resuelve el estado con el lector, mueve el elemento con el transicionador como transición automática (sin cuenta) desde el estado que la ejecución tiene para ese campo y pide al consumidor que escriba esa columna en el mismo savepoint que la fila de historial; si el elemento ya está en el destino, tiene éxito sin llamar a la máquina ni al consumidor. El estado de la ejecución se lleva por campo: dos movimientos del mismo campo parten cada uno del estado que dejó el anterior y los de campos distintos no se mezclan. El motor no infiere el campo: un valor sin `field:code` válido hace fallar la acción.

### Casos exhaustivos

| # | Situación | Resultado |
| --- | --- | --- |
| 1 | Elemento en `RECEIVED`, `stateCode = stateId:READY`, existe la arista automática | `succeeded` con `{ fromStateId, toStateId, toStateCode }`; la columna `stateId` pasa a `READY`; una fila de historial automática de la máquina de `stateId` |
| 2 | La máquina del campo no tiene arista automática desde el estado al destino | `failed` con el rechazo de la máquina (BR-AUTOMATION-STATE-MACHINE-003); el elemento sigue donde estaba; sin historial |
| 3 | El elemento ya está en el estado destino de ese campo | `succeeded` con `{ isUnchanged: true }`; no se llama a la máquina ni al consumidor |
| 4 | `stateCode` ausente, `null`, vacío o no cadena | La acción falla (`MOVE_TO_STATE requires the parameter "stateCode"...`) sin consultar la máquina |
| 5 | `stateCode` sin `:`, con el campo vacío o con el código vacío (`READY`, `:READY`, `stateId:`) | La acción falla (`MOVE_TO_STATE expects "stateCode" as "field:code"...`) sin consultar la máquina |
| 6 | `field` que no es de ningún enlace de la entidad | La acción falla (`Entity "..." has no state machine bound to field "..."`) sin consultar la máquina |
| 7 | `field:code` con un código que la máquina de ese campo no tiene | La acción falla (`State "X" does not exist for entity "..." on field "..."`) sin transicionar ni escribir |
| 8 | El código contiene `:` (`stateId:A:B`) | Se parte por el primer `:`; el código es `A:B` |
| 9 | La máquina acepta pero el consumidor falla al escribir su columna | La acción falla, el savepoint deshace la fila de historial y el estado de la ejecución de ese campo no avanza |
| 10 | Dos movimientos del mismo campo en una evaluación | El segundo parte del estado que dejó el primero |
| 11 | Un movimiento en `stateId` y otro en `reviewStateId` | Cada uno parte del estado de su campo; solo se escribe la columna de cada uno |
| 12 | Entidad que no enlaza `stateMachines` | `MOVE_TO_STATE` no está disponible: una fila de ese tipo se informa como tipo de acción no inscrito (BR-005) |
| 13 | Movimiento aceptado | Siempre automático: `isAutomatic = true`, `account = null`; los roles de la arista no se consultan |
| 14 | Declaración con `stateMachines` vacío, un `field` vacío o repetido, o una acción propia `MOVE_TO_STATE` | Rechazada al arrancar, nombrando la entidad |
| 15 | Consulta de opciones de `stateCode` | Estados de todos los campos enlazados como `field:code` con etiqueta `<máquina>: <estado>`; los códigos pedidos se resuelven cada uno en la máquina de su campo; un código de un campo no enlazado o sin `:` no devuelve nada |
| 16 | Parámetros guardados antes de esta regla con el código solo (`READY`) | La migración `move-to-state-state-code-with-field` los reescribe a `stateId:READY` en acciones de regla y en celdas de definición |

### Implementa

- `backend/src/@app/automation/shared/services/automation-rules-engine-move-to-state.service.ts:45` — `main`: valida `stateCode` (`:51`), lo parte (`:55`), elige el enlace del campo (`:62`), resuelve el destino por el lector con el campo (`:68`) y devuelve `isUnchanged` si ya está en él (`:76`).
- `backend/src/@app/automation/shared/services/automation-rules-engine-move-to-state.service.ts:82` — `transitioner.transition(entityType, field, item.id, fromStateId, target.id, true, null, options)`: automática, sin cuenta, con las opciones del savepoint; `:92` el consumidor escribe su columna y `:94` avanza el estado de la ejecución de ese campo solo tras el éxito.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-state-code.function.ts:19` — parte el valor por el primer `:` y devuelve `null` si falta alguno de los dos lados.
- `backend/src/@app/automation/shared/services/automation-rules-engine-state-code-options.service.ts:43` — opciones de `stateCode`: una máquina por campo enlazado, código `field:code` y etiqueta `<máquina>: <estado>`.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:106` — un `runState` por campo y ejecución, leído del elemento con cada `readStateId`; `:121` resuelve `MOVE_TO_STATE` solo si la entidad enlazó `stateMachines`.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:174` — añade el tipo de acción `MOVE_TO_STATE` al catálogo solo si la declaración trae `stateMachines`.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.ts:40` — `stateMachines` no vacío, sin `field` vacío ni repetido (`assertValidStateBindings`, llamada en `:119`).
- `backend/src/@app/automation/shared/services/automation-rules-engine-definition-catalog.service.ts:165` y `backend/src/@app/automation/rules-engine-entity/application/get-options/automation-get-options-rules-engine-entity.handler.ts:147` — la validación de celdas y la consulta de opciones usan los campos de `stateMachines`.
- `backend/src/database/migrations/drizzle/20261107212445_move-to-state-state-code-with-field/migration.sql` — reescribe los parámetros `stateCode` guardados a `stateId:<code>` (idempotente).
- `backend/src/@bridges/automation/rules-engine/ports/automation-rules-engine-move-to-state.constant.ts:4` — el código reservado `MOVE_TO_STATE`.

### Tests

- `backend/src/@app/automation/shared/services/automation-rules-engine-move-to-state.service.spec.ts:74` — `'resolves the code, transitions automatically with no account from the current state, then writes the state'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-move-to-state.service.spec.ts:100` — `'fails on an unknown state code without transitioning, writing or moving the run state'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-move-to-state.service.spec.ts:129` — `'succeeds with isUnchanged and calls neither the machine nor the consumer when already in the target state'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-move-to-state.service.spec.ts:153` — `'moves the machine of the field named in the value and writes only that field'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-move-to-state.service.spec.ts:174` — `'keeps the run state of each field apart'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-move-to-state.service.spec.ts:186` — `'splits the value on the first colon only'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-move-to-state.service.spec.ts:194` — `it.each` `'fails without calling the machine when the value %j is not field:code'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-move-to-state.service.spec.ts:204` — `'fails when the field is not bound to the entity, without calling the machine'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-state-code-options.service.spec.ts:110` — `'merges the states of every bound machine, each under its own field'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-state-code-options.service.spec.ts:197` — `'resolves exactly the requested field:code values, each in the machine of its field'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:440` — `'reads one run state per bound field and shares each across the moves of the run'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:55` — `'rejects two state bindings on the same field naming the entity and the field'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-state-code.function.spec.ts:7` — `'splits on the FIRST colon only, so the code keeps the rest'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts` — `'moves the item as an automatic transition and writes one history row'` (con `stateCode = stateId:READY`; lo lanza el usuario: BD compartida)

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-009** — derogada por esta regla: `stateCode` era un código suelto y la entidad enlazaba una sola máquina.
- **BR-AUTOMATION-STATE-MACHINE-009** — `entityType` + `field` identifican la máquina que mueve la acción.
- **BR-AUTOMATION-STATE-MACHINE-003** — la arista automática debe existir; el modo automático ignora los roles y no registra cuenta.
- **BR-AUTOMATION-STATE-MACHINE-004** — el movimiento deja una fila de historial en la misma transacción (aquí, el savepoint de la acción).
- **BR-AUTOMATION-STATE-MACHINE-011** — la columna del consumidor solo cambia a través del puerto; el motor la escribe por el enlace del consumidor.
- **BR-AUTOMATION-RULES-ENGINE-004** — un fallo del movimiento deshace su savepoint y no detiene las demás acciones.
- **BR-AUTOMATION-RULES-ENGINE-011** — `MOVE_TO_STATE` es un código reservado que solo se asegura en el catálogo si la entidad opta.

**Severidad `blocking`**: el movimiento automático salta la autorización por roles (BR-AUTOMATION-STATE-MACHINE-003); si moviera la máquina de otro campo, dejara de pasar por la máquina o dejara de ser idempotente en el destino, se escribirían estados o historial inválidos o duplicados.

---

## BR-AUTOMATION-RULES-ENGINE-032 — Sustituye a BR-AUTOMATION-RULES-ENGINE-002 y -003: una llamada a `evaluate` es un paso en dos fases; primero se recogen, por prioridad ascendente y `rowId`, las reglas que se cumplen contra una vista fija de los hechos (cada hecho se resuelve como máximo una vez y la memoria no se vacía en el paso), hasta la primera cumplida con «parar aquí» incluida; después se aplican las acciones de las reglas recogidas en orden de prioridad, `sort` y `rowId`, cada una en su punto de guardado; ninguna condición ve el efecto de una acción del mismo paso.

| Campo | Valor |
| --- | --- |
| Estado | `active` |
| Severidad | `blocking` |
| Origen | openspec/changes/archive/2026-12-13-separate-rules-engine-evaluation-from-effects/proposal.md (Backlog T-493); sustituye a BR-AUTOMATION-RULES-ENGINE-002 y BR-AUTOMATION-RULES-ENGINE-003 |
| Trigger en | automation/rules-engine (llamada a `evaluate` de un consumidor) |
| Efecto en | agregado del consumidor (lo que escriben las acciones aplicadas, cada una en su punto de guardado) |

### Enunciado

Sucesora de **BR-AUTOMATION-RULES-ENGINE-002** y **BR-AUTOMATION-RULES-ENGINE-003**. Una llamada a `evaluate` es un paso con dos fases. En COLLECT el motor recorre las reglas activas por `priority` ascendente y, a igual prioridad, por `rowId`, evalúa todas las condiciones de cada una (sin cortocircuito) y no ejecuta ninguna acción; una regla se cumple cuando todas sus condiciones dan `held`, y una regla sin condiciones se cumple siempre. COLLECT termina al recoger la primera regla cumplida con la marca «parar aquí» (BR-027). Los hechos se memorizan en su primera lectura, sea valor o fallo, y la memoria no se vacía en todo el paso, así que ninguna condición ve el efecto de una acción del mismo paso.

En APPLY el motor ejecuta las acciones de las reglas recogidas en el orden de recogida y, dentro de cada regla, por `sort` y `rowId`, una a una, cada una en su punto de guardado, salvo las que una exclusión declarada retira (BR-033). Un campo que ninguna condición leyó y que una acción lee por primera vez se resuelve en ese momento y ve las escrituras de las acciones anteriores del paso. Un paso posterior es otra llamada a `evaluate` del consumidor, que sí ve los efectos persistidos del primero. La pasada es única: ninguna regla se evalúa dos veces ni ninguna acción dispara otra evaluación.

### Diagrama de cascada

```
evaluate(item)
  │
  ▼
COLLECT: por regla (prioridad asc, rowId asc)
  │   evaluar TODAS sus condiciones contra hechos congelados
  │   (la memoria no se vacía; ninguna acción corre)
  │   ¿cumplida y «parar aquí»? ── sí ──▶ recogerla y cortar
  ▼
exclusiones declaradas (BR-033), decididas solo con lo recogido
  │
  ▼
APPLY: por regla recogida, por acción (sort, rowId)
  │   savepoint propio ──▶ éxito: se conserva ─ fallo: se deshace solo
  ▼
resultado (reglas recogidas, acciones, stoppedAtRuleId)
  │
  ▼ (otra llamada del consumidor)
siguiente paso: lee el estado persistido por este
```

### Casos exhaustivos

| # | Situación | Resultado |
| --- | --- | --- |
| 1 | Todas las condiciones de la regla `held` | `isMatched = true`; la regla se recoge y sus acciones se aplican en APPLY |
| 2 | Alguna condición `not-held` | `isMatched = false`; sin acciones |
| 3 | Alguna condición `error` (campo u operador no inscritos, o resolutor que lanza) | `isMatched = false`; sin acciones (BR-005) |
| 4 | Regla sin condiciones | Se cumple siempre |
| 5 | Varias condiciones y la primera no se cumple | Se evalúan e informan todas igualmente (sin cortocircuito) |
| 6 | Reglas A (prioridad 1) y B (prioridad 2) que se cumplen | Se evalúan todas las condiciones de A y de B antes de que corra la primera acción de A |
| 7 | A (prioridad 1) mueve el elemento de `RECEIVED` a `READY` y B (prioridad 2) exige `STATE EQUALS "READY"` | B se informa como no cumplida con el hecho `RECEIVED` y sus acciones no corren; el movimiento de A se aplica; una segunda llamada a `evaluate` sí cumple B sobre `READY` |
| 8 | Tres condiciones de dos reglas leen el mismo campo y ninguna acción lo escribe | El resolutor corre exactamente una vez |
| 9 | Una acción de A escribe el campo que B y otras condiciones leen | El resolutor sigue corriendo una sola vez; B y las demás ven el valor congelado, no la escritura de A |
| 10 | A ejecuta una acción que escribe y lanza; B condiciona sobre lo escrito y C sobre el valor anterior | B no se cumple y C sí; el hecho congelado es el anterior a la acción y su escritura se deshizo con su punto de guardado; la siguiente llamada ve el estado deshecho |
| 11 | Una acción lee con `facts.get` un campo que ninguna condición leyó, tras una acción que escribió ese campo | Se resuelve en ese momento y ve la escritura de la acción anterior; el resolutor corre una vez |
| 12 | Una acción lee con `facts.get` un campo que las condiciones ya leyeron, tras otra acción que lo escribió | Ve el valor congelado de las condiciones, no la escritura |
| 13 | El resolutor de un campo lanza | Cada condición que lee ese campo es `error` (`FACT_RESOLUTION_FAILED`); el fallo se memoriza y las demás reglas se evalúan con normalidad |
| 14 | Reglas con distinta prioridad, o con la misma prioridad y distinto `rowId`, y acciones con distinto `sort` o igual `sort` y distinto `rowId` | Las acciones se aplican por regla recogida (prioridad, `rowId`) y dentro de ella por (`sort`, `rowId`), una a una y nunca en paralelo |
| 15 | Tres acciones A, B y C aplicadas en un paso | Cada una corre en un punto de guardado propio y ninguna corre fuera de uno; el manejador recibe las opciones de ese punto |
| 16 | La acción B de una regla con A, B y C lanza | A `succeeded`; B `failed` (`ACTION_FAILED`) y se deshace sola; C se aplica y se informa; las reglas recogidas siguientes también se aplican |
| 17 | Acción de un tipo que el código ya no inscribe | `failed` con `ACTION_TYPE_NOT_REGISTERED`, sin punto de guardado; las demás acciones se aplican (BR-005) |
| 18 | Regla marcada «parar aquí» cumplida | Se recoge y se aplican sus acciones; las reglas posteriores ni se evalúan ni aparecen; `stoppedAtRuleId` es su id (BR-027) |
| 19 | R0 (prioridad 5) se cumple, R1 (prioridad 10, marcada) se cumple y R2 (prioridad 20) se cumpliría | Se aplican las acciones de R0 y de R1: el corte detiene la recogida, no las acciones ya recogidas; R2 no aparece |
| 20 | Regla marcada cumplida cuya acción falla, o sin acciones | Corta igual: el corte depende de la condición, no del resultado de las acciones |
| 21 | Regla marcada que no se cumple, o con una condición en error | No corta; `stoppedAtRuleId` es `null` |
| 22 | Regla no cumplida | Aparece en el resultado con `actions: []` y no ejecuta nada |
| 23 | Una regla ya evaluada y una acción posterior cambia sus hechos | No se vuelve a evaluar en el paso (BR-008) |
| 24 | El consumidor aporta su transacción, o no | Si la aporta, el paso se une a ella sin abrir otra; si no, abre una propia; si la transacción del consumidor revierte después, ninguna escritura de ninguna acción persiste |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:73` — `createAlmanac`: memoriza cada hecho (valor o fallo) en su primera lectura y nunca lo vacía; los lectores concurrentes comparten resolución, y una lectura de una acción resuelve en ese momento contra las opciones del run (`:124-133`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:289-314` — COLLECT: ordena las reglas por `priority` y `rowId`, evalúa todas las condiciones de cada una (`:292`, `:296`), la registra con `actions: []` y corta tras la primera regla cumplida con `isStopsEvaluation` (`:310-313`); no ejecuta ninguna acción.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:135` — `evaluateCondition`: lee el hecho del almanaque y devuelve `held`, `not-held` o `error` con su código.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:316-341` — APPLY: recorre las reglas recogidas y cumplidas, ordena sus acciones por `sort` y `rowId` (`:325`) y aplica cada una tras decidir su exclusión (`:326`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:207-248` — `applyAction`: ejecuta el manejador en `runInSavepoint` (`:230`); un fallo se informa como `failed` con `ACTION_FAILED` (`:241-246`) y un tipo no inscrito como `ACTION_TYPE_NOT_REGISTERED` (`:218-226`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:343-348` — devuelve las reglas en el orden de recogida y `stoppedAtRuleId`.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:40-60` — une la transacción del consumidor si la hay y, si no, abre una propia.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:112-139` — entrega al run las reglas leídas en cada llamada y `runInSavepoint`, que abre un punto de guardado anidado sobre la transacción del paso.
- `backend/src/@bridges/automation/rules-engine/ports/automation-rules-engine-evaluator.port.ts:3-14` — el contrato del puerto documenta las dos fases, la vista fija de los hechos y la pasada única.

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:168` — `'processes rules by ascending priority and, on a tie, by ascending rowId, whatever the input order'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:182` — `'runs the actions of a rule by ascending sort and, on a tie, by ascending rowId'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:201` — `'evaluates every condition of every rule before the first action runs'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:217` — `'applies the actions by rule (priority, rowId) and then by action (sort, rowId)'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:235` — `'runs every applied action in a savepoint of its own and none outside one'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:255` — `'evaluates and reports every condition of a rule, with no short-circuit'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:277` — `'matches a rule that has no conditions'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:455` — `'resolves a shared field once while no rule acts'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:467` — `'does not let a later rule match on the effect of an earlier rule in the same call'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:487` — `'resolves a shared field once per call even when a rule acts'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:504` — `'keeps the frozen fact after a rule whose action FAILED'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:525` — `'gives an action the fact the conditions saw, not the write of an earlier action'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:544` — `'resolves at the moment an action first reads a fact no condition read, seeing the earlier write'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:564` — `'does not re-evaluate an earlier rule when a later action changes its facts'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:584` — `'marks every condition that reads a throwing resolver as an error, memoises the failure and leaves other rules alone'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:615` — `'runs every action in its own savepoint and hands that savepoint to the handler as options'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:663` — `'reports a failing action as failed with its message and still runs the next ones, keeping earlier effects'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:709` — `'does not run any action of a rule that did not match, and reports it with no actions'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:780` — `'applies the rules collected before the stop, the flagged one and none after it'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:833` — `'stops at a matched flagged rule whose action fails, reporting the failure rolled back through its savepoint'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:1147` — `'reports an unregistered action type as failed, naming it, while the other actions still run'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:208` — `'joins the consumer transaction when given, opening none of its own'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:241` — `'opens its own transaction otherwise and runs everything inside it'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:274` — `'runs every action in its own savepoint of the run transaction and hands it over as options'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:331` — `'does not abort the run when an action throws: it is reported failed and the consumer transaction goes on'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2706` — `'does not let a later rule match on the effect of an earlier rule in the same evaluation, and matches it in the next'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2736` — `'does not evaluate an earlier rule again after a later rule moved the item'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2881` — `'rolls back only the failing action between two succeeding ones'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2907` — `'keeps later rules on the frozen state in the evaluation and shows the next one the rolled-back state, not the failed write'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2943` — `'rolls back every write of the evaluation when the consumer transaction rolls back'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2968` — `'resolves a shared fact once while no action runs'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2989` — `'resolves the fact once per step even for the rule after one that ran an action'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:3010` — `'reports a throwing resolver as an error, does not match its rule and evaluates the rest'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-002** y **BR-AUTOMATION-RULES-ENGINE-003** — derogadas; esta regla las sustituye. Lo que cambia: una regla ya no ve los efectos de las anteriores dentro del paso (antes los veía porque cada regla se evaluaba y ejecutaba antes de pasar a la siguiente) y la memoria de hechos ya no se vacía tras una regla que actuó. Lo que se conserva: una regla se cumple con todas sus condiciones `held`, sin cortocircuito, y una regla sin condiciones se cumple siempre; el resolutor corre como máximo una vez por hecho; el fallo de un resolutor se memoriza.
- **BR-AUTOMATION-RULES-ENGINE-027** — se extiende: sigue fijando qué reglas se recogen, en qué orden y dónde corta la marca «parar aquí»; esta regla fija que la recogida no ejecuta nada y que las acciones de lo recogido se aplican después, incluidas las de la regla que cortó.
- **BR-AUTOMATION-RULES-ENGINE-004** — cada acción aplicada corre en su punto de guardado y un fallo se deshace solo sin impedir las demás; ahora ocurre en APPLY y afecta también a las acciones de las reglas recogidas siguientes.
- **BR-AUTOMATION-RULES-ENGINE-005** — un campo, operador o tipo de acción no inscrito se informa como error explícito: en COLLECT para campos y operadores, en APPLY para tipos de acción.
- **BR-AUTOMATION-RULES-ENGINE-034** — la pasada es única y una regla ya evaluada no se vuelve a evaluar; con la vista fija de los hechos el caso es más fuerte, porque ninguna acción cambia lo que las condiciones ven.
- **BR-AUTOMATION-RULES-ENGINE-018** — un campo de línea se evalúa posición a posición dentro de COLLECT, contra el mismo hecho congelado.
- **BR-AUTOMATION-RULES-ENGINE-031** — `MOVE_TO_STATE` escribe en el punto de guardado de su acción y lleva un estado de ejecución compartido entre los movimientos del paso, de modo que un segundo movimiento parte de donde dejó el primero aunque las condiciones sigan viendo el estado congelado.
- **BR-AUTOMATION-RULES-ENGINE-033** — la exclusión declarada entre tipos de acción que se decide entre COLLECT y APPLY.

**Severidad `blocking`**: si una condición viera el efecto de una acción del mismo paso, el resultado dependería del orden en que el consumidor declaró sus acciones y un fallo en el punto de guardado de una acción cambiaría qué reglas se cumplen sin ningún error visible; si las acciones corrieran antes de terminar la recogida, la exclusión declarada (BR-033) no podría decidirse sobre el conjunto completo.

**Diferencias título vs. código**: coincide. Matiz: el caso 11 es el único punto en que un hecho se resuelve después de que una acción haya actuado, porque ninguna condición lo había leído; el caso 24 (transacción) lo cubre el adaptador, no la función pura del run.

---

## BR-AUTOMATION-RULES-ENGINE-033 — Exclusión declarada entre tipos de acción: una acción cuyo tipo declara `excludes` no se ejecuta si en el mismo paso se recogió otra acción de un tipo que esa lista nombra, sea cual sea el resultado de esa otra acción; se informa con estado `excluded` y error `ACTION_EXCLUDED`, nombrando las acciones y reglas que la excluyen; el motor no deduce ninguna exclusión, y el registro rechaza al arrancar un `excludes` que nombra la propia acción o un tipo que la entidad no ofrece.

| Campo | Valor |
| --- | --- |
| Estado | `active` |
| Severidad | `blocking` |
| Origen | openspec/changes/archive/2026-12-13-separate-rules-engine-evaluation-from-effects/proposal.md (Backlog T-493) |
| Trigger en | automation/rules-engine (paso de `evaluate`, entre la recogida y la aplicación) |
| Efecto en | agregado del consumidor (la acción excluida no escribe nada); resultado de la evaluación (`status: excluded`, `ACTION_EXCLUDED`) |

### Enunciado

El consumidor declara en una acción `excludes`, la lista de códigos de tipo de acción que la excluyen: si en el mismo paso se recoge otra acción de uno de esos tipos, la acción no se ejecuta y se informa con estado `excluded` y error `ACTION_EXCLUDED`, cuyo mensaje nombra cada tipo excluyente con su regla (nombre e id). La exclusión se decide solo con las acciones de las reglas recogidas, antes de aplicar la primera, así que no depende del resultado de la acción excluyente (aunque falle, excluye), de la prioridad de su regla ni de que la propia excluyente quede a su vez excluida. El motor no deduce ninguna exclusión: solo se aplica lo que el consumidor declara.

El registro valida cada `excludes` al arrancar: rechaza una acción que se nombra a sí misma y un código que no es una acción declarada por la entidad ni `MOVE_TO_STATE` de una entidad con `stateMachines`. El error nombra la entidad y la acción, y se lanza en el arranque, nunca en la evaluación.

### Casos exhaustivos

| # | Situación | Resultado |
| --- | --- | --- |
| 1 | `APPROVE` declara `excludes: ['HOLD']`; una regla anterior recoge `HOLD` y otra posterior `APPROVE` | `HOLD` se ejecuta; `APPROVE` no corre, `excluded` con `ACTION_EXCLUDED`, sin `output`; el mensaje nombra `HOLD`, la regla y su id |
| 2 | Igual, pero la regla con `HOLD` tiene prioridad posterior a la de `APPROVE` | `APPROVE` queda `excluded` igualmente: la prioridad no cuenta; `HOLD` se ejecuta |
| 3 | `HOLD` y `APPROVE` en la misma regla | `HOLD` `succeeded`, `APPROVE` `excluded` |
| 4 | Exclusión mutua: `A` excluye a `B` y `B` a `A`, ambas recogidas | Las dos quedan `excluded`, cada una nombrando a la otra; ninguna corre |
| 5 | La acción excluyente falla (por ejemplo `HOLD` lanza) | `HOLD` `failed` con `ACTION_FAILED` y su punto de guardado deshecho; `APPROVE` `excluded` igualmente; no queda escritura de ninguna de las dos |
| 6 | La declaración nombra un tipo que no se recogió | No se excluye nada; la acción se ejecuta |
| 7 | Ninguna acción declara `excludes` | No se excluye nada: el motor no deduce exclusiones |
| 8 | La regla de la acción excluyente queda tras el corte de «parar aquí» | No se recogió, así que no excluye; la acción se ejecuta |
| 9 | La regla de la acción excluyente no se cumple | No aporta acciones al conjunto recogido, así que no excluye (sale de `run.function.ts:316-318`; sin test propio) |
| 10 | Dos acciones del mismo tipo recogidas | No se excluyen entre sí: un tipo no puede nombrarse a sí mismo en `excludes` |
| 11 | Una acción excluida | No corre su manejador ni abre punto de guardado; su `output` no existe; un lector que comprueba `status === 'succeeded'` la trata como no ocurrida |
| 12 | Entidad con `stateMachines` y `NOTIFY` declara `excludes: ['MOVE_TO_STATE']`; se recogen `NOTIFY` y `MOVE_TO_STATE` | `NOTIFY` `excluded` nombrando `MOVE_TO_STATE`; el movimiento se ejecuta y tiene éxito; el movimiento incorporado no declara `excludes` |
| 13 | Un tipo recogido que el código ya no inscribe | Nunca queda excluido y falla con `ACTION_TYPE_NOT_REGISTERED`; ninguna declaración válida puede nombrarlo en `excludes`, porque el arranque rechaza un código no declarado (sale de `run.function.ts:216-226`; sin test propio) |
| 14 | Arranque: una acción nombra su propio código en `excludes` | Error `Invalid rules engine declaration for "<entidad>": action "<acción>" excludes itself`; no se escribe nada en el catálogo |
| 15 | Arranque: `excludes` nombra un código que la entidad no declara | Error que nombra entidad, acción y código; la validación corre tras recorrer todas las acciones, así que un código declarado más adelante en la lista no es desconocido |
| 16 | Arranque: `excludes: ['MOVE_TO_STATE']` en una entidad sin `stateMachines` | Rechazado: la entidad no ofrece ese tipo |
| 17 | Arranque: `excludes: ['MOVE_TO_STATE']` en una entidad con `stateMachines` | Aceptado |
| 18 | Arranque: `excludes` nombra otra acción de la entidad | Aceptado |

### Implementa

- `backend/src/@bridges/automation/rules-engine/ports/automation-rules-engine-declaration.dto.ts:98-102` — `excludes?: readonly string[]` en la declaración de la acción; opcional, así que una declaración sin ella no cambia.
- `backend/src/@bridges/automation/rules-engine/ports/automation-rules-engine-evaluation-result.dto.ts:8` — código de error `ACTION_EXCLUDED`; `:32-33` — estado `excluded` de una acción, distinto de `failed` porque nunca se ejecutó.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:316-318` — conjunto de acciones recogidas de las reglas cumplidas, con su regla.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:254-281` — `exclusionMessageOf`: busca entre las acciones recogidas las de un tipo que `excludes` nombra y compone el mensaje con tipo, nombre e id de la regla de cada una.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:326-337` — en APPLY, antes de ejecutar cada acción, si hay mensaje de exclusión la informa `excluded` con `ACTION_EXCLUDED` y no llama a `applyAction`.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:118-137` — `findAction` entrega la declaración completa, `excludes` incluido, sin mapearla; el `MOVE_TO_STATE` incorporado no declara `excludes` pero cuenta como excluyente por su código.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.ts:44-65` — `assertValidActionExclusions`: rechaza el propio código y un código desconocido, salvo `MOVE_TO_STATE` con `stateMachines`; se invoca tras el bucle de acciones (`:191`) para admitir acciones declaradas después.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:100` — el registro valida la declaración antes de escribir en el catálogo.

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:994` — `'excludes an action when an earlier rule collected an action its declaration names'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:1015` — `'excludes an action whose excluding action sits in a LATER rule (priority is irrelevant)'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:1028` — `'excludes inside one rule'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:1036` — `'excludes both actions of a mutual exclusion, each naming the other'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:1054` — `'excludes nothing when the declaration names no collected type'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:1062` — `'excludes nothing when no action declares excludes'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:1077` — `'lets a rule cut by the stop exclude nothing'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:1089` — `'reports a failed HOLD and an excluded APPROVE together, with no write of either left'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:304` — `'excludes an action whose declaration names an action type collected in the same call'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:467` — `'takes the built-in move as an excluder: a consumer action excluding MOVE_TO_STATE is excluded while the move succeeds'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:195` — `'accepts an exclusion that names another action of the entity'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:201` — `'rejects an exclusion that names an unknown code, naming entity, action and code'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:207` — `'rejects an action that excludes itself, naming entity and action'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:213` — `'rejects MOVE_TO_STATE when the entity declares no stateMachines'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:219` — `'accepts MOVE_TO_STATE when the entity declares stateMachines'`
- `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts:662` — `'does not take an excluded DELETE, HOLD or FORWARD_PDF for one that happened'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-032** — el paso en dos fases: la exclusión se decide con lo que COLLECT recogió y antes de que APPLY ejecute la primera acción; sin esa separación no habría conjunto completo sobre el que decidirla.
- **BR-AUTOMATION-RULES-ENGINE-027** — el corte de «parar aquí» fija qué reglas se recogen; una regla cortada no excluye (caso 8).
- **BR-AUTOMATION-RULES-ENGINE-004** — un fallo se deshace solo en su punto de guardado; una acción excluida no abre ninguno.
- **BR-AUTOMATION-RULES-ENGINE-005** — un tipo de acción no inscrito se informa como `failed`; una acción excluida es otro estado y no un fallo.
- **BR-BPP-PURCHASE-INVOICE-HEADER-091** — primera declaración real: la tabla de negocio de la factura ofrece `APPROVE` con `excludes: ['HOLD', 'REVIEW']`.
- **BR-BPP-PURCHASE-INVOICE-HEADER-092** — el caso límite de esa declaración: un `HOLD` que falla y un `APPROVE` excluido.

**Severidad `blocking`**: si el motor dejara pasar una acción que el consumidor declaró incompatible con otra recogida en el mismo paso, el consumidor ejecutaría las dos (una aprobación junto a una retención, por ejemplo) sin ningún error visible; si la exclusión dependiera del resultado de la excluyente, un fallo transitorio de la retención dejaría pasar la aprobación.

**Diferencias título vs. código**: coincide. Los casos 9 y 13 salen del código del run y no tienen test propio.

---

## BR-AUTOMATION-RULES-ENGINE-034 — Sustituye a BR-AUTOMATION-RULES-ENGINE-008: re-evaluar un elemento vuelve a ejecutar las acciones de todas las reglas que se cumplen; el motor no deduplica ni lee su registro para decidir; la evaluación es de una sola pasada

| Campo     | Valor |
| --------- | ----- |
| Estado    | `active` |
| Severidad | `blocking` |
| Origen    | `openspec/changes/archive/2026-12-14-add-rules-engine-decision-record/specs/rules-engine/spec.md` (Backlog T-494); sustituye a BR-AUTOMATION-RULES-ENGINE-008 |

### Enunciado

Sucesora de **BR-AUTOMATION-RULES-ENGINE-008**. Cada llamada a `evaluate` ejecuta de nuevo las acciones de todas las reglas que se cumplen, sea cual sea lo que hicieran evaluaciones anteriores: el motor no deduplica, no lee las decisiones que registró antes (BR-AUTOMATION-RULES-ENGINE-035) para decidir nada y lee la configuración en cada llamada (sin caché), así que una regla editada entre dos evaluaciones se aplica a la segunda. Dentro de una evaluación la pasada es única: cada regla se evalúa una sola vez, una acción no dispara una nueva evaluación y una regla anterior no se reevalúa aunque una acción posterior cambie sus hechos.

Lo que cambia respecto de -008: el motor ya no «no guarda historial». El registro de cada llamada es del motor, no del consumidor, pero es solo un registro: no interviene en qué reglas se evalúan ni en qué acciones se ejecutan.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | El mismo elemento se evalúa dos veces y una regla que se cumple tiene una acción | La acción se ejecuta una vez por evaluación (dos en total) y cada resultado la informa |
| 2 | La primera evaluación registró la acción como `succeeded` y se evalúa de nuevo | Las acciones de toda regla que se cumple vuelven a ejecutarse: la decisión anterior no se consulta |
| 3 | Entre dos evaluaciones se desactiva o edita una regla | La segunda evaluación usa la configuración nueva (se lee en cada llamada) |
| 4 | La regla B (prioridad 1) exige `STATE EQUALS "READY"`; el elemento está en `RECEIVED` y la regla A (prioridad 2) lo mueve a `READY` | B se informa una sola vez, como no cumplida, y sus acciones no corren en esa evaluación |
| 5 | Una acción cambia el elemento | No se lanza otra evaluación: el motor no escucha eventos ni reentra |
| 6 | Una regla ya procesada | No vuelve a procesarse en la misma llamada: el bucle recorre cada regla una sola vez |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:313` — un único bucle `for` sobre las reglas ordenadas: cada una se evalúa una vez; no hay segundo recorrido ni reentrada.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:80` — lee reglas y condiciones en cada llamada (sin caché) y no lee decisiones anteriores.
- `backend/src/@bridges/automation/rules-engine/ports/automation-rules-engine-evaluator.port.ts:1` — el contrato del puerto documenta la pasada única y que ninguna acción dispara una nueva evaluación.

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:565` — `'does not re-evaluate an earlier rule when a later action changes its facts'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2867` — `'does not evaluate an earlier rule again after a later rule moved the item'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2983` — `'re-runs the actions on every call and reads the configuration again each time'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-027** — qué reglas y en qué orden se ejecutan en cada pasada.
- **BR-AUTOMATION-RULES-ENGINE-032** — una regla posterior no ve los efectos de las anteriores dentro del mismo paso, y una anterior no se reevalúa.
- **BR-AUTOMATION-RULES-ENGINE-035** — el registro de cada llamada, que no condiciona la siguiente.

**Severidad `blocking`**: reevaluar reglas o encadenar evaluaciones podría ciclar o duplicar efectos (envíos, movimientos de estado) sin que el consumidor lo controlara; que el motor deduplicara en silencio a partir de sus decisiones negaría la re-evaluación manual que el consumidor decide pedir.

**Diferencias título vs. código**: coincide. Los casos 5 y 6 son ausencias de mecanismo: se derivan del código del run y del adaptador; el caso 2 lo cubre la ausencia de lectura de decisiones en el adaptador y el caso 1 el test e2e.

---

## BR-AUTOMATION-RULES-ENGINE-035 — El motor registra una decisión por cada llamada a `evaluate`, en la transacción de la evaluación y después de aplicar las acciones, sin excepción por consumidor

| Campo     | Valor |
| --------- | ----- |
| Estado    | `active` |
| Severidad | `blocking` |
| Origen    | `openspec/changes/archive/2026-12-14-add-rules-engine-decision-record/specs/rules-engine/spec.md` (Backlog T-494) |
| Efecto en | automation/rules-engine-decision (una fila por llamada) |

### Enunciado

Cada llamada a `evaluate` escribe exactamente una fila de decisión, después de aplicar las acciones y con las opciones de la propia evaluación (la transacción del consumidor si la pasa, la del motor si no), de modo que la decisión se confirma o se deshace junto con las acciones que describe. Se escribe siempre, también cuando ninguna regla se cumple o la entidad no tiene reglas activas, y sin excepción por consumidor. Guarda la entidad, el elemento, la cuenta que el consumidor pasó (o ninguna), la regla en la que se cortó la recogida, los hechos resueltos en el paso, una copia congelada de todas las reglas evaluadas (con sus condiciones y acciones, sus resultados y sus errores) y el hash del contenido de las reglas activas usadas. El motor nunca edita ni borra una decisión ni la lee para decidir (BR-AUTOMATION-RULES-ENGINE-034); los clientes solo la leen, por entidad y elemento. Borrar el elemento evaluado no borra sus decisiones.

### Casos exhaustivos

| # | Situación | Resultado |
| - | --------- | --------- |
| 1 | Un elemento se evalúa dos veces | Dos filas, cada una describe su llamada |
| 2 | Ninguna regla se cumple | Una fila con todas las reglas evaluadas como no cumplidas y ninguna acción |
| 3 | La entidad no tiene reglas activas | Una fila sin reglas y con los hechos vacíos |
| 4 | El consumidor evalúa dentro de su transacción y esta se deshace | No persiste ninguna escritura de acción ni la decisión |
| 5 | Una acción borra el elemento evaluado | La decisión se escribe igualmente y se conserva (`itemId` es una referencia blanda) |
| 6 | Una acción falla o se excluye | La decisión guarda esa acción como `failed` (con su error) o `excluded` (con `ACTION_EXCLUDED`) |
| 7 | Una regla guardada se edita o se borra después | La decisión conserva la regla como se evaluó (copia congelada) |
| 8 | Se guarda de nuevo una definición con el mismo contenido (condiciones y acciones recreadas con ids nuevos) | El hash del contenido no cambia; si cambia un operando, un parámetro, el orden de evaluación o la marca de corte, el hash cambia; una regla inactiva no cuenta |
| 9 | Falla la inserción de la decisión | La evaluación falla: nada captura el error |
| 10 | Un cliente intenta crear, actualizar o borrar una decisión por la API | GraphQL responde que el campo no existe y REST responde 404 |
| 11 | Un campo cuya resolución falla, o que nadie leyó | No aparece en los hechos |

### Implementa

- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:158` — tras `automationRulesEngineRun`, llama a `recordDecision` con las opciones de la ejecución.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:171` — `recordDecision`: lee la fila de la entidad por `entityType` e inserta una decisión con la cuenta, el hash, la regla del corte, los hechos y la copia de las reglas sin ids de condición ni de acción.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:97` — `settled()`: los hechos resueltos en el paso; el resultado los devuelve (`:372`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-content-hash.function.ts:1` — hash SHA-256 de la forma canónica de las reglas activas cargadas.
- `backend/src/@app/automation/rules-engine-decision/` — módulo generado de solo lectura de las decisiones (sin operaciones de creación, actualización ni borrado en la API).

### Tests

- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:682` — `'inserts ONE decision with the entity, item, account, hash, stop, facts and rules snapshot'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:783` — `'writes after the last action has run'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:812` — `'writes a decision with no rule and no facts when the entity has no active rule'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:820` — `'stores the failed and the excluded actions with their errors'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:850` — `'rejects the evaluation when the insert fails, without catching it'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-content-hash.function.spec.ts:61` — `'does not change when conditions and actions arrive with new ids and row ids'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2571` — `'records the facts, the evaluated rules and a 64-character content hash of an evaluation'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2592` — `'keeps the hash when a definition is saved again with the same content and changes it when an operand is edited'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2638` — `'exposes no write operation on a decision over GraphQL or REST'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-034** — la re-evaluación no consulta lo registrado.
- **BR-AUTOMATION-RULES-ENGINE-032** — los hechos del paso que la decisión guarda.
- **BR-AUTOMATION-RULES-ENGINE-027** — la regla en la que se cortó la recogida, que la decisión guarda.
- **BR-AUTOMATION-RULES-ENGINE-004** — cada acción en su punto de guardado; la decisión se escribe fuera de ellos, después de aplicar.
- **BR-AUTOMATION-RULES-ENGINE-033** — la acción excluida que la decisión guarda como `excluded`.

**Severidad `blocking`**: sin un registro uniforme y atómico con las acciones, un consumidor no podría explicar qué hizo el motor ni por qué una regla no se cumplió, y un registro fuera de la transacción describiría efectos que luego se deshicieron.

**Diferencias título vs. código**: coincide. Los casos 3 y 4 los cubren los tests del adaptador y los casos 5 y 9 el adaptador y el e2e del portal; el caso 11 sale del código de `settled()`.
