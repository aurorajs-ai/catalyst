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
last_updated: 2026-11-07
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

## BR-AUTOMATION-RULES-ENGINE-001 — La evaluación es acumulativa (COLLECT / RULE ORDER): se ejecutan las acciones de todas las reglas activas que se cumplen, por prioridad numérica ascendente y, a igual prioridad, por `rowId`; nunca en paralelo.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-10-01-add-rules-engine/proposal.md`                |

### Enunciado

El evaluador toma las reglas activas de la entidad y ejecuta las acciones de **todas** las que se cumplen (no se detiene en la primera), ordenadas por `priority` ascendente y, a igual prioridad, por `rowId` ascendente. Dentro de una regla, las acciones se ejecutan por `sort` ascendente y, a igual `sort`, por `rowId`. Todo es secuencial: ni las reglas, ni las condiciones, ni las acciones se lanzan en paralelo. Una regla inactiva no se evalúa ni aparece en el resultado.

### Casos exhaustivos

| # | Situación                                                                 | Resultado                                                                                              |
| - | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 1 | Dos reglas activas que se cumplen, prioridades 20 y 10                    | Se ejecutan las acciones de la de prioridad 10 y después las de la de 20                               |
| 2 | Reglas activas que se cumplen y otra que no                               | Se ejecutan las acciones de todas las que se cumplen; la que no se cumple se informa sin acciones      |
| 3 | Dos reglas con la misma prioridad                                         | Va primero la de `rowId` menor, sea cual sea su nombre o el orden de entrada                           |
| 4 | Las reglas llegan al motor en cualquier orden                             | El motor las ordena: el orden de entrada no influye                                                    |
| 5 | Acciones de una regla con `sort` distinto                                 | Por `sort` ascendente                                                                                  |
| 6 | Acciones de una regla con el mismo `sort`                                 | Por `rowId` ascendente                                                                                 |
| 7 | Regla inactiva (`isActive = false`) que cumpliría sus condiciones         | No se evalúa, no ejecuta acciones y no aparece en el resultado (el filtro va en la lectura de reglas)  |
| 8 | Reglas y acciones                                                         | Se procesan una a una con `await`; nunca hay dos acciones ni dos reglas en vuelo a la vez              |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:222` — ordena las reglas por `priority` y, a igual prioridad, por `rowId`, y las recorre una a una.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:172` — ordena las acciones de la regla por `sort` y, a igual `sort`, por `rowId`, y las ejecuta con `await` dentro de un bucle `for`.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:225` — las condiciones de una regla también se evalúan en secuencia (por `rowId`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:72` — la lectura de reglas filtra `isActive = true` y la entidad; se hace en cada llamada, sin caché.

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:141` — `'processes rules by ascending priority and, on a tie, by ascending rowId, whatever the input order'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:155` — `'runs the actions of a rule by ascending sort and, on a tie, by ascending rowId'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:174` — `'processes one rule at a time: the next rule is evaluated after the actions of the previous one'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:121` — `'loads only the active rules of the entity, with their conditions, operators, fields and action types'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:384` — `'turns the loaded rows into an ordered, complete result'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1119` — `'runs every matching rule by ascending priority and skips the one that does not match'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1137` — `'breaks a priority tie by creation order, whatever the names say'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1145` — `'runs the actions of a rule by ascending sort, then creation order'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1216` — `'matches a rule with no conditions and ignores an inactive one'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-002** — el orden es semántico porque cada regla se evalúa tras las acciones de las anteriores.
- **BR-AUTOMATION-RULES-ENGINE-008** — la pasada es única: nada se reevalúa ni se re-dispara.

**Severidad `blocking`**: el orden decide qué efectos ve cada regla posterior; alterarlo (o cortar en la primera regla que se cumple) cambia el comportamiento del dominio sin ningún error visible.

### Derogación

Derogada el 2026-10-20 a partir del cambio archivado `openspec/changes/archive/2026-10-20-add-rules-engine-stop-processing-flag/`. Reemplazada por **BR-AUTOMATION-RULES-ENGINE-027**. Razón: la evaluación deja de ser incondicionalmente acumulativa: una regla que se cumple con la marca «parar aquí» (`isStopsEvaluation`) termina la evaluación tras ejecutar sus acciones. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-AUTOMATION-RULES-ENGINE-002 — Una regla se cumple cuando se cumplen todas sus condiciones y una regla sin condiciones se cumple siempre; las reglas se procesan una a una: se evalúan sus condiciones y, si se cumple, se ejecutan sus acciones antes de pasar a la siguiente regla, de modo que una regla posterior ve los efectos de las anteriores y el orden de prioridad es semántico.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-10-01-add-rules-engine/proposal.md`                |

### Enunciado

Una regla se cumple solo si todas sus condiciones dan `held`; una condición `not-held` o `error` impide el cumplimiento, y una regla sin condiciones se cumple siempre. Se evalúan todas las condiciones de la regla (sin cortocircuito) para poder informarlas. Cada regla se procesa completa (condiciones y, si se cumple, acciones) antes de pasar a la siguiente, así que la siguiente lee ya los efectos persistidos de las acciones anteriores (siempre que su hecho se resuelva contra la base de datos, no contra el elemento en memoria).

### Diagrama de cascada

```
para cada regla (prioridad asc, rowId asc)
  │
  ▼
evaluar TODAS sus condiciones (sin cortocircuito)
  │
  ▼
¿todas held? ── no ──▶ regla no cumplida, sin acciones ──▶ siguiente regla
  │ sí
  ▼
ejecutar sus acciones (una a una, cada una en su savepoint)
  │
  ▼
¿se ejecutó alguna? ── sí ──▶ vaciar la memoria de hechos (BR-003)
  │
  ▼
siguiente regla (lee los efectos de las anteriores)
```

### Casos exhaustivos

| # | Condiciones de la regla                              | Regla anterior                          | Resultado                                                                                       |
| - | ---------------------------------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 1 | Todas `held`                                         | —                                       | `isMatched = true`; se ejecutan sus acciones                                                    |
| 2 | Alguna `not-held`                                    | —                                       | `isMatched = false`; sin acciones                                                               |
| 3 | Alguna `error` (campo u operador no inscritos, o resolutor que lanza) | —                     | `isMatched = false`; sin acciones (ver BR-005)                                                  |
| 4 | Ninguna condición                                    | —                                       | `isMatched = true` siempre (`every` sobre lista vacía)                                          |
| 5 | Varias condiciones y la primera no se cumple         | —                                       | Se evalúan e informan todas igualmente (sin cortocircuito)                                      |
| 6 | Condición sobre un hecho que una regla anterior cambió | Se cumplió y su acción lo cambió      | Se cumple con el valor cambiado: la memoria se vació tras la regla anterior                     |
| 7 | Regla A (prioridad 1) cumple y mueve el elemento de `RECEIVED` a `READY`; regla B (prioridad 2) exige `STATE EQUALS "READY"` | A ejecutó acciones | B se cumple y sus acciones corren después de las de A |
| 8 | Condición sobre un hecho no cambiado por nadie       | Regla anterior sin acciones ejecutadas  | Se usa el valor memorizado (no se vuelve a resolver)                                            |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:229` — `isMatched = conditions.every(... === 'held')`: una lista vacía se cumple y `not-held` o `error` la impiden.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:225` — evalúa todas las condiciones en un bucle con `await`, sin cortocircuito.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:232` — solo si la regla se cumple ejecuta sus acciones, y lo hace antes de pasar a la siguiente iteración del bucle de reglas (`:222`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:238` — vacía la memoria tras la regla que ejecutó acciones, que es lo que hace visible el efecto a la regla siguiente.

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:174` — `'processes one rule at a time: the next rule is evaluated after the actions of the previous one'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:191` — `'evaluates and reports every condition of a rule, with no short-circuit'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:213` — `'matches a rule that has no conditions'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:223` — `'reports the resolved fact, the operator, the value and the outcome of each condition'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:268` — `'clears the memo after a rule that ran an action, so a later rule matches on the changed value'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:478` — `'does not run any action of a rule that did not match, and reports it with no actions'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1170` — `'lets a later rule match on the effect of an earlier rule'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1216` — `'matches a rule with no conditions and ignores an inactive one'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-027** — el orden por prioridad que hace semántico este procesado.
- **BR-AUTOMATION-RULES-ENGINE-003** — la memoria de hechos que se vacía tras cada regla que actuó.
- **BR-AUTOMATION-RULES-ENGINE-008** — la contrapartida: una regla anterior no se reevalúa aunque una acción posterior cambie sus hechos.

**Severidad `blocking`**: si las reglas se evaluaran todas primero y se ejecutaran después, una regla no vería el efecto de las anteriores y el orden de prioridad dejaría de significar nada.

## BR-AUTOMATION-RULES-ENGINE-003 — Cada hecho se memoriza durante la evaluación y la memoria se vacía tras cada regla que ejecutó al menos una acción, haya fallado o no; un hecho resuelto de nuevo tras una acción fallida ve el estado anterior a ella, porque su punto de guardado se deshizo.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-10-01-add-rules-engine/proposal.md`                |

### Enunciado

Mientras ninguna acción actúe, el resolutor de un campo se llama como máximo una vez por evaluación, aunque lo lean varias condiciones, reglas o acciones, y todos ven el mismo valor (o el mismo fallo, que también se memoriza). Tras cada regla que ejecutó al menos un manejador de acción, haya terminado bien o mal, se vacía toda la memoria, de modo que el siguiente lector resuelve de nuevo y ve el estado persistido. Si la acción falló, su savepoint se deshizo y la nueva resolución ve el estado anterior a ella.

### Casos exhaustivos

| # | Situación                                                                                   | Resultado                                                                                           |
| - | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 1 | Tres condiciones de dos reglas leen el mismo campo y ninguna regla actúa                    | El resolutor corre exactamente una vez                                                              |
| 2 | Lectores concurrentes del mismo campo (condición y acción a la vez)                          | Comparten la misma promesa: una sola resolución                                                     |
| 3 | La regla A ejecutó una acción con éxito y la regla B lee un campo que ya leyó A             | Se vacía la memoria: el resolutor corre de nuevo para B                                             |
| 4 | La regla A ejecutó una acción que escribió y lanzó; la regla B condiciona sobre lo escrito | Se vacía igualmente; B ve el valor anterior a A porque el savepoint se deshizo                      |
| 5 | La regla se cumplió pero no ejecutó ninguna acción (sin acciones)                           | No se vacía la memoria                                                                              |
| 6 | La regla no se cumplió                                                                      | No se vacía la memoria                                                                              |
| 7 | La regla solo tenía una acción de un tipo no inscrito (no llegó a ejecutarse ningún manejador) | No se vacía la memoria (`ranAction` queda a `false`)                                             |
| 8 | El resolutor de un campo lanza                                                              | Cada condición que lee ese campo es `error` (`FACT_RESOLUTION_FAILED`); el fallo se memoriza; las demás reglas se evalúan con normalidad |
| 9 | Tras vaciar la memoria, un campo cuyo resolutor lanzó                                       | Se resuelve de nuevo (el fallo memorizado no sobrevive al vaciado)                                  |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:72` — `createAlmanac`: memoriza la promesa de cada campo (valor o fallo) hasta `clear`; los lectores concurrentes comparten resolución.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:105` — el resolutor recibe el elemento y las opciones del run (no las de un savepoint de acción).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:193` — `ranAction = true` en cuanto hay manejador, antes de ejecutarlo; no depende del resultado.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:238` — `almanac.clear()` si la regla ejecutó alguna acción, haya fallado o no.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:149` — un resolutor que lanza se traduce en `FACT_RESOLUTION_FAILED` para la condición.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:134` — el savepoint de la acción es el que se deshace al fallar, lo que hace que la relectura vea el estado previo.

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:256` — `'resolves a shared field once while no rule acts'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:268` — `'clears the memo after a rule that ran an action, so a later rule matches on the changed value'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:287` — `'clears the memo after a rule whose action FAILED, and the fresh read sees the rolled-back state'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:309` — `'does not clear the memo for a rule that ran no action'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:343` — `'does not clear the memo for a rule whose only action type is not registered (nothing ran)'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:355` — `'marks every condition that reads a throwing resolver as an error, memoises the failure and leaves other rules alone'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1286` — `'lets a later rule see the rolled-back state, not the failed action write'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1341` — `'resolves a shared fact once while no action runs'` (describe `facts`)
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1362` — `'resolves the fact again for the rule after one that ran an action'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1383` — `'reports a throwing resolver as an error, does not match its rule and evaluates the rest'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-002** — la memoria vaciada es lo que permite a una regla ver los efectos de la anterior.
- **BR-AUTOMATION-RULES-ENGINE-004** — el savepoint que se deshace al fallar una acción.
- **BR-AUTOMATION-RULES-ENGINE-008** — una regla ya evaluada no se reevalúa, aunque la memoria se vacíe después.

**Severidad `blocking`**: sin vaciar la memoria una regla decidiría con hechos obsoletos; si se vaciara siempre se resolvería un hecho por condición y se perdería la coherencia de lectura dentro de una regla.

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

- **BR-AUTOMATION-RULES-ENGINE-003** — tras una acción fallida la memoria se vacía y la relectura ve el estado previo al fallo.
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
- **BR-AUTOMATION-RULES-ENGINE-002** — una condición en `error` impide que la regla se cumpla.
- **BR-AUTOMATION-RULES-ENGINE-004** — una acción `failed` no detiene las demás.

**Severidad `blocking`**: saltar en silencio una condición o una acción haría que una regla pareciera correcta mientras no hace lo que su configuración dice.

## BR-AUTOMATION-RULES-ENGINE-006 — El registro asegura en cada arranque la entidad, sus campos, sus tipos de acción y los operadores: crea lo que falta y no actualiza ni elimina lo existente; el cliente no crea ni elimina filas del catálogo.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                            |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-10-01-add-rules-engine/proposal.md`                |
| Efecto en | automation/rules-engine-entity, -field, -action-type, -operator        |

### Enunciado

`IAutomationRulesEngineRegistrar` asegura el catálogo en cada arranque: busca por código y crea lo que falta (entidad, campos, tipos de acción y, aparte, operadores). Nunca actualiza ni elimina una fila existente (el adaptador no inyecta servicios de update ni de delete), así que una etiqueta editada por el cliente sobrevive y un código que el consumidor deja de declarar permanece en el catálogo. Una declaración inválida o un segundo registro de la misma entidad u operador en el mismo proceso falla el arranque antes de escribir. El cliente no puede crear ni eliminar filas del catálogo: esas operaciones no existen en la API; solo puede editar la etiqueta.

### Casos exhaustivos

| # | Situación                                                                                 | Resultado                                                                                                      |
| - | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| 1 | Primer arranque de una entidad                                                            | En UNA transacción: se crean la entidad, sus campos y sus tipos de acción (con `MOVE_TO_STATE` si enlaza `stateMachine`) |
| 2 | Arranque posterior, todo lo declarado ya existe                                           | No escribe nada                                                                                                |
| 3 | Arranque posterior, el cliente cambió una etiqueta                                        | Se conserva; no hay servicio de update                                                                         |
| 4 | Arranque posterior, el consumidor añade un campo o una acción                             | Se crea solo lo que falta, bajo la entidad existente                                                           |
| 5 | Arranque posterior, el consumidor deja de declarar un campo o acción                      | La fila permanece en el catálogo (ver BR-005)                                                                  |
| 6 | Declaración con `entityType`, código de campo o de acción vacío o en blanco               | `Error` plano `Invalid rules engine declaration for "<entityType>": ...`; nada escrito                         |
| 7 | Declaración con código de campo o de acción duplicado                                     | Mismo `Error`; nada escrito (el mismo código puede ser campo y acción: son catálogos distintos)               |
| 8 | Acción del consumidor con el código reservado `MOVE_TO_STATE`                             | Mismo `Error`; nada escrito (`MOVE_TO_STATE` solo se opta con `stateMachine`)                                  |
| 9 | Segundo registro de la misma `entityType` o del mismo código de operador en el proceso    | `Error` antes de escribir; el primero se conserva                                                              |
| 10 | Fallo de escritura del catálogo                                                          | La transacción se revierte y el registro en memoria no se rellena                                              |
| 11 | Operador: fila inexistente / existente                                                    | Se crea con `requiresValue` / no se escribe nada; en ambos casos el registro en memoria se rellena             |
| 12 | Cliente: crear en entidad, campo, operador o tipo de acción (GraphQL y REST)              | La operación no existe (`create` excluido en capas `api` y `ui`; GraphQL responde `Cannot query field`, REST 404) |
| 13 | Cliente: eliminar una de esas filas                                                       | La operación no existe (`deleteById` y `delete` excluidos)                                                     |
| 14 | Cliente: editar la etiqueta (`updateById`)                                                | Procede; los códigos y `entityId` son `createOnly`, y `requiresValue` del operador es `readOnly`               |

### Implementa

Vigente en **BR-AUTOMATION-RULES-ENGINE-011**, que recoge el registro con su sincronización de metadatos; sus citas son las que cuentan. Las de esta entrada habían quedado desplazadas por esa ampliación.

### Tests

Vigentes en **BR-AUTOMATION-RULES-ENGINE-011**: los casos de esta entrada, salvo el que afirmaba que nunca se actualiza lo existente, siguen cubiertos allí.

### Reglas relacionadas

- **BR-AUTOMATION-STATE-MACHINE-005** — mismo criterio de «asegurar sin sobrescribir» en el registro de la máquina de estados.
- **BR-AUTOMATION-STATE-MACHINE-006** — mismo criterio: el cliente no crea ni elimina máquinas ni categorías.
- **BR-AUTOMATION-RULES-ENGINE-005** — la consecuencia de conservar códigos que el código ya no declara.

**Severidad `blocking`**: sobrescribir el catálogo en cada arranque destruiría las etiquetas del cliente; permitir que el cliente cree o borre filas rompería el vínculo entre catálogo e implementación en código (tablas nombran, código implementa).

**Diferencias título vs. código**: el registro de operadores no usa transacción (es una sola fila), a diferencia del de entidad. La inmutabilidad frente al cliente descansa en `excludedOperations` de las YAML, no en un guard escrito a mano; los dos `it.each` del e2e la prueban por GraphQL y REST.

### Derogación

Derogada el 2026-10-07 (Backlog T-246, cambio `add-rules-engine-decision-tables`). Reemplazada por **BR-AUTOMATION-RULES-ENGINE-011**. Razón: el registro deja de ser «solo crea»: reescribe en cada arranque los metadatos que son del código (`valueType` del campo, `parameters` del tipo de acción) cuando la declaración cambia, sin tocar nunca la etiqueta ni borrar. La regla se conserva como entrada histórica; su identificador no se reutiliza.

## BR-AUTOMATION-RULES-ENGINE-007 — Una condición solo usa campos de la entidad de su regla y lleva valor si y solo si su operador lo exige; una acción solo usa tipos de acción de la entidad de su regla.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-10-01-add-rules-engine/proposal.md`                |
| Efecto en | automation/rules-engine-condition, automation/rules-engine-action      |

### Enunciado

Los handlers de create y de update de condición y de acción juzgan la fila tal como quedará tras la escritura (el payload se superpone a lo persistido) y rechazan con una `BadRequestException` traducida, antes de escribir, tres incumplimientos: un campo de otra entidad distinta de la de la regla, un valor ausente cuando el operador lo exige, y un valor presente cuando no lo admite (cadena vacía cuenta como ausente); y un tipo de acción de otra entidad. Un id inexistente de regla, campo u operador lo rechaza la clave foránea.

### Casos exhaustivos

| # | Operación                                                                       | Resultado                                                                                                                  |
| - | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 1 | Crear o actualizar una condición con un campo de OTRA entidad                   | `BadRequestException` `automation.error.rulesEngineConditionFieldForeign` (params `fieldId`, `ruleId`); nada escrito       |
| 2 | Operador que exige valor, valor `undefined`, `null` o `''`                      | `automation.error.rulesEngineConditionValueRequired` (param `operatorCode`)                                                |
| 3 | Operador que no admite valor, valor no vacío                                    | `automation.error.rulesEngineConditionValueForbidden` (param `operatorCode`)                                               |
| 4 | Operador que no admite valor, valor `undefined`, `null` o `''`                  | Procede                                                                                                                    |
| 5 | Condición válida (campo de la entidad y valor coherente)                        | Se delega al servicio y se devuelve la fila persistida                                                                     |
| 6 | Update que borra el valor mientras el operador sigue exigiéndolo                | Rechazado como caso 2 (se compara con la fila resultante: payload sobre lo persistido)                                     |
| 7 | Update que cambia a un operador sin valor dejando el valor guardado             | Rechazado como caso 3                                                                                                      |
| 8 | Update que cambia a un operador sin valor y limpia el valor en el mismo update  | Procede                                                                                                                    |
| 9 | Crear o actualizar una acción con un tipo de acción de OTRA entidad             | `BadRequestException` `automation.error.rulesEngineActionTypeForeign` (params `actionTypeId`, `ruleId`); nada escrito      |
| 10 | Update de acción que no toca el tipo                                           | Se juzga con el tipo persistido; procede si es coherente                                                                   |
| 11 | Update de condición o acción inexistente                                       | `NotFoundException`                                                                                                        |
| 12 | Regla, campo u operador inexistente                                            | La guarda no lo rechaza (compara `undefined` con `undefined`); lo rechaza la clave foránea al escribir                     |
| 13 | Cambiar la regla de una condición o acción ya creada                           | No se puede: `ruleId` es `createOnly` (si no, la comprobación de entidad podría quedar invalidada)                         |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-condition-guard.function.ts:18` — `assertAutomationRulesEngineCondition`: campo de la entidad de la regla (`:21`), valor requerido (`:35`), valor prohibido (`:43`); cadena vacía cuenta como sin valor (`:33`).
- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.ts:40` — lee regla, campo y operador y llama a la guarda antes de `createService` (`:56`).
- `automation-update-rules-engine-condition-by-id.handler.ts` (eliminado por 2026-10-18-retire-unconsumed-auth-api) — superpone el payload a lo persistido (`fieldId`, `operatorId`, `value`) y llama a la guarda (`:62`) antes de escribir.
- `backend/src/@app/automation/rules-engine-action/application/create/automation-create-rules-engine-action.handler.ts:38` — compara `entityId` del tipo de acción con el de la regla; rechazo en `:43`.
- `automation-update-rules-engine-action-by-id.handler.ts` (eliminado por 2026-10-18-retire-unconsumed-auth-api) — misma comprobación sobre el tipo resultante; rechazo en `:52`.
- `backend/src/@app/automation/shared/functions/automation-state-machine-bad-request.function.ts:12` — construye la `BadRequestException` con `statusCode`, `translation` y `params`.
- `backend/src/i18n/en/automation.json:14` (y `es/automation.json`) — claves traducidas de los cuatro rechazos.
- `blueprint/automation/rules-engine-condition.module.yaml:35` y `rules-engine-action.module.yaml:35` — `ruleId` `createOnly`.

### Tests

- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.spec.ts:80` — `'rejects a field that belongs to another entity than the rule'`
- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.spec.ts:93` — `it.each` `'rejects a missing value (%j) for an operator that takes one'`
- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.spec.ts:116` — `'rejects a value'` (operador que no admite valor)
- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.spec.ts:127` — `it.each` `'accepts an absent value (%j)'`
- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.spec.ts:134` — `'delegates a valid condition to the service and returns the persisted row'`
- `backend/src/@app/automation/rules-engine-condition/application/update/automation-update-rules-engine-condition-by-id.handler.spec.ts:86` — `'throws NotFoundException when the condition does not exist'`
- `backend/src/@app/automation/rules-engine-condition/application/update/automation-update-rules-engine-condition-by-id.handler.spec.ts:94` — `'rejects a field that belongs to another entity than the rule'`
- `backend/src/@app/automation/rules-engine-condition/application/update/automation-update-rules-engine-condition-by-id.handler.spec.ts:107` — `'rejects clearing the value while the operator still takes one'`
- `backend/src/@app/automation/rules-engine-condition/application/update/automation-update-rules-engine-condition-by-id.handler.spec.ts:119` — `'rejects switching to an operator with no value while the stored value remains'`
- `backend/src/@app/automation/rules-engine-condition/application/update/automation-update-rules-engine-condition-by-id.handler.spec.ts:131` — `'accepts switching to an operator with no value when the value is cleared in the same update'`
- `backend/src/@app/automation/rules-engine-condition/application/update/automation-update-rules-engine-condition-by-id.handler.spec.ts:145` — `'delegates only the changed fields (Obj.diffAtomic delta) of a valid update'`
- `backend/src/@app/automation/rules-engine-action/application/create/automation-create-rules-engine-action.handler.spec.ts:59` — `'rejects an action type that belongs to another entity than the rule'`
- `backend/src/@app/automation/rules-engine-action/application/create/automation-create-rules-engine-action.handler.spec.ts:79` — `'delegates a valid action to the service and returns the persisted row'`
- `backend/src/@app/automation/rules-engine-action/application/update/automation-update-rules-engine-action-by-id.handler.spec.ts:66` — `'throws NotFoundException when the action does not exist'`
- `backend/src/@app/automation/rules-engine-action/application/update/automation-update-rules-engine-action-by-id.handler.spec.ts:74` — `'rejects an action type that belongs to another entity than the rule'`
- `backend/src/@app/automation/rules-engine-action/application/update/automation-update-rules-engine-action-by-id.handler.spec.ts:91` — `'delegates only the changed fields (Obj.diffAtomic delta) of a valid update'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:882` — `'rejects a condition on a field of another entity with a translated error and persists nothing'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:898` — `'rejects updating a condition to a field of another entity and keeps the row'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:938` — `'rejects an operator that takes a value saved without one'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:953` — `'rejects an operator that takes no value saved with one'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:969` — `'rejects an action of a type that belongs to another entity'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-011** — el catálogo de campos, operadores (con `requiresValue`) y tipos de acción contra el que se comprueban estas filas.
- **BR-AUTOMATION-STATE-MACHINE-006** — mismo patrón: guarda en el handler, rechazo traducido, comparación contra la fila persistida.
- **BR-AUTOMATION-RULES-ENGINE-005** — lo que ocurre en evaluación si, pese a la guarda, el código ya no inscribe el campo, operador o acción.
- **BR-AUTOMATION-RULES-ENGINE-015** — extiende esta regla: las mismas guardas (campo y tipo de acción de la entidad, valor si y solo si el operador lo exige) se aplican al guardar una definición, con la misma función `assertAutomationRulesEngineCondition`, y se añade la comprobación de tipos de valores y parámetros. Las condiciones y acciones se escriben ahora solo desde la definición (**BR-AUTOMATION-RULES-ENGINE-012**).

**Severidad `blocking`**: una condición sobre un campo de otra entidad o una acción de otro tipo se guardaría sin que ninguna clave foránea lo impida y fallaría después en cada evaluación; un valor mal formado cambia el significado de la condición.

**Diferencias título vs. código**: la regla se impone en los handlers (create y update), no en la base de datos; el registro del catálogo y cualquier escritura directa por servicios no pasan por ellos. Los casos 12 y 13 salen del código y las YAML, no tienen test propio.

### Derogación

Derogada el 2026-10-18 a partir del cambio archivado `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/`. Reemplazada por **BR-AUTOMATION-RULES-ENGINE-017**. La regla se conserva como entrada histórica; su identificador no se reutiliza.

## BR-AUTOMATION-RULES-ENGINE-008 — Re-evaluar un elemento vuelve a ejecutar las acciones de todas las reglas que se cumplen; el motor no guarda historial (el registro es del consumidor); la evaluación es de una sola pasada: una acción no vuelve a disparar la evaluación y una regla ya evaluada no se vuelve a evaluar aunque una acción posterior cambie sus hechos.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-10-01-add-rules-engine/proposal.md`                |

### Enunciado

Cada llamada a `evaluate` ejecuta de nuevo las acciones de todas las reglas que se cumplen, sea cual sea lo que hicieran evaluaciones anteriores: el motor no guarda qué ejecutó ni deduplica, y lee la configuración en cada llamada (sin caché), así que una regla editada entre dos evaluaciones se aplica a la segunda. Dentro de una evaluación la pasada es única: cada regla se evalúa una sola vez, una acción no dispara una nueva evaluación y una regla anterior no se reevalúa aunque una acción posterior cambie sus hechos. El resultado devuelto no se persiste: registrarlo es cosa del consumidor.

### Casos exhaustivos

| # | Situación                                                                                                | Resultado                                                                                               |
| - | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 1 | El mismo elemento se evalúa dos veces y una regla que se cumple tiene una acción                         | La acción se ejecuta una vez por evaluación (dos en total) y cada resultado la informa                  |
| 2 | Entre dos evaluaciones se desactiva o edita una regla                                                    | La segunda evaluación usa la configuración nueva (se lee en cada llamada)                               |
| 3 | La regla B (prioridad 1) exige `STATE EQUALS "READY"`; el elemento está en `RECEIVED` y la regla A (prioridad 2) lo mueve a `READY` | B se informa una sola vez, como no cumplida, y sus acciones no corren en esa evaluación |
| 4 | Una acción cambia el elemento                                                                            | No se lanza otra evaluación: el motor no escucha eventos ni reentra                                     |
| 5 | Una regla ya procesada                                                                                   | No vuelve a procesarse en la misma llamada: el bucle recorre cada regla una sola vez                    |
| 6 | Acciones que se ejecutaron en una evaluación anterior                                                    | El motor no las recuerda; ningún registro propio impide repetirlas                                      |
| 7 | Consumidor que necesita traza                                                                            | Debe registrar el resultado devuelto; el motor no escribe historial                                     |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:222` — un único bucle `for` sobre las reglas ordenadas: cada una se evalúa una vez; no hay segundo recorrido ni reentrada.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:253` — devuelve el resultado completo; no escribe nada propio.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:70` — lee reglas y condiciones en cada llamada (sin caché), por lo que una edición se aplica a la siguiente evaluación.
- `backend/src/@bridges/automation/rules-engine/ports/automation-rules-engine-evaluator.port.ts:1` — el contrato del puerto documenta la pasada única y que ninguna acción dispara una nueva evaluación.

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.spec.ts:323` — `'does not re-evaluate an earlier rule when a later action changes its facts'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1193` — `'does not evaluate an earlier rule again after a later rule moved the item'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1233` — `'re-runs the actions on every call and reads the configuration again each time'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-027** — qué reglas y en qué orden se ejecutan en cada pasada.
- **BR-AUTOMATION-RULES-ENGINE-002** — una regla posterior sí ve los efectos de las anteriores; una anterior no se reevalúa.
- **BR-AUTOMATION-RULES-ENGINE-003** — la memoria de hechos se vacía tras actuar, pero eso no reabre reglas ya evaluadas.

**Severidad `blocking`**: reevaluar reglas o encadenar evaluaciones podría ciclar o duplicar efectos (envíos, movimientos de estado) sin que el consumidor lo controlara; que el motor deduplicara en silencio negaría la re-evaluación manual que el consumidor decide pedir.

**Diferencias título vs. código**: el título afirma que «el motor no guarda historial»; es cierto del propio motor (no hay tabla de ejecuciones). Los casos 4, 6 y 7 son ausencias de mecanismo: se derivan del código del run y del adaptador, y solo el 3 y el 1/2 tienen test.

## BR-AUTOMATION-RULES-ENGINE-009 — La acción pasar a estado X usa una transición automática de la máquina de estados y no hace nada si el elemento ya está en X.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                            |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-10-01-add-rules-engine/proposal.md`                |
| Trigger en | automation/rules-engine-action (tipo `MOVE_TO_STATE`)                 |
| Efecto en | automation/state-machine-history — una fila automática por movimiento; consumidor — su `stateId` |

### Enunciado

`MOVE_TO_STATE` es la única acción propia del motor y solo existe para las entidades cuya declaración enlaza `stateMachine`. Lee `stateCode` de los parámetros, lo resuelve con el lector de la máquina de estados y mueve el elemento con el transicionador como transición automática (modo automático, sin cuenta) desde el estado almacenado; si el elemento ya está en el destino, tiene éxito sin llamar a la máquina ni al consumidor. Tras mover, pide al consumidor que escriba su `stateId` por su propia vía, en el mismo savepoint que la fila de historial. Un `stateCode` inválido, un estado inexistente o una arista automática que la máquina rechaza hacen fallar la acción. Dos movimientos en una evaluación parten cada uno del estado que dejó el anterior.

### Casos exhaustivos

| # | Situación                                                                                | Resultado                                                                                                                  |
| - | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 1 | Elemento en `RECEIVED`, destino `READY`, existe la arista automática                     | Acción `succeeded` con `{ fromStateId, toStateId, toStateCode }`; `stateId` pasa a `READY`; una fila de historial automática |
| 2 | La máquina no tiene arista automática desde el estado al destino                         | Acción `failed` con el rechazo de la máquina (BR-AUTOMATION-STATE-MACHINE-003); el elemento sigue en `RECEIVED`; sin historial |
| 3 | El elemento ya está en el estado destino                                                 | `succeeded` con `{ isUnchanged: true }`; no se llama a la máquina ni al consumidor; sin historial                          |
| 4 | `stateCode` ausente, `null`, vacío o no cadena                                           | La acción falla (`MOVE_TO_STATE requires the parameter "stateCode"...`) sin consultar la máquina                           |
| 5 | `stateCode` que la máquina no tiene                                                      | La acción falla (`State "X" does not exist for entity "..."`) sin transicionar ni escribir                                 |
| 6 | La máquina acepta pero el consumidor falla al escribir su `stateId`                      | La acción falla, el savepoint deshace la fila de historial y el estado de la ejecución no avanza                           |
| 7 | Dos acciones `MOVE_TO_STATE` en una evaluación                                           | La segunda parte del estado que dejó la primera (el estado de la ejecución avanza tras cada movimiento exitoso)            |
| 8 | Entidad cuya declaración no enlaza `stateMachine`                                        | `MOVE_TO_STATE` no está disponible: una fila de ese tipo se informa como tipo de acción no inscrito (BR-005)               |
| 9 | Movimiento aceptado                                                                      | Siempre automático: `isAutomatic = true`, `account = null`; los roles de la arista no se consultan                         |
| 10 | Consumidor que declara una acción propia con el código `MOVE_TO_STATE`                  | Rechazado al arrancar (código reservado, BR-011)                                                                           |

### Implementa

- `backend/src/@app/automation/shared/services/automation-rules-engine-move-to-state.service.ts:37` — `main`: valida `stateCode` (`:43`), resuelve el destino por el lector (`:47-51`), devuelve `isUnchanged` si ya está en él (`:53-55`).
- `backend/src/@app/automation/shared/services/automation-rules-engine-move-to-state.service.ts:59` — `transitioner.transition(entityType, item.id, fromStateId, target.id, true, null, options)`: automática, sin cuenta, con las opciones del savepoint de la acción.
- `backend/src/@app/automation/shared/services/automation-rules-engine-move-to-state.service.ts:68` — el consumidor escribe su `stateId` con `stateBinding.writeStateId`; `:70` avanza el estado de la ejecución solo tras el éxito.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:106` — un único `runState` por ejecución, leído del elemento con `stateMachine.readStateId`.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:115` — resuelve `MOVE_TO_STATE` solo si la entidad enlazó `stateMachine`; delega en el servicio con la vinculación y el savepoint.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:115` — añade el tipo de acción `MOVE_TO_STATE` al catálogo solo si la declaración trae `stateMachine`.
- `backend/src/@bridges/automation/rules-engine/ports/automation-rules-engine-move-to-state.constant.ts:4` — el código reservado `MOVE_TO_STATE`.

### Tests

- `backend/src/@app/automation/shared/services/automation-rules-engine-move-to-state.service.spec.ts:69` — `'resolves the code, transitions automatically with no account from the current state, then writes the state'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-move-to-state.service.spec.ts:94` — `'fails on an unknown state code without transitioning, writing or moving the run state'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-move-to-state.service.spec.ts:104` — `'fails when the machine rejects the transition, without writing the state or moving the run state'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-move-to-state.service.spec.ts:114` — `'does not move the run state when the consumer fails to write the new state'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-move-to-state.service.spec.ts:123` — `'succeeds with isUnchanged and calls neither the machine nor the consumer when already in the target state'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-move-to-state.service.spec.ts:134` — `'starts a second move from the state the first one left'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-move-to-state.service.spec.ts:147` — `it.each` `'fails without calling the machine when the stateCode parameter is %j'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:334` — `'delegates to the engine service with the consumer binding, the action savepoint and ONE run state shared by every move'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.spec.ts:369` — `'reports a MOVE_TO_STATE row as an unregistered action type when the entity declares no state binding'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1488` — `'moves the item as an automatic transition and writes one history row'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1508` — `'fails the action when the machine has no automatic edge and leaves the item alone'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1522` — `'succeeds without a history row when the item is already in the target state'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1538` — `'fails the action for a state code the machine does not have'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1548` — `'starts each of two moves in one evaluation from the state the previous one left'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:693` — `'rejects a consumer action that uses the reserved MOVE_TO_STATE code'`

### Reglas relacionadas

- **BR-AUTOMATION-STATE-MACHINE-003** — la arista automática debe existir; el modo automático ignora los roles y no registra cuenta.
- **BR-AUTOMATION-STATE-MACHINE-004** — el movimiento deja una fila de historial en la misma transacción (aquí, el savepoint de la acción).
- **BR-AUTOMATION-STATE-MACHINE-007** — el `stateId` del consumidor solo cambia a través del puerto; el motor lo escribe por la vinculación del consumidor, no por la API genérica.
- **BR-AUTOMATION-RULES-ENGINE-004** — un fallo del movimiento deshace su savepoint y no detiene las demás acciones.
- **BR-AUTOMATION-RULES-ENGINE-011** — `MOVE_TO_STATE` es un código reservado que solo se asegura en el catálogo si la entidad opta.

**Severidad `blocking`**: el movimiento automático salta la autorización por roles (BR-AUTOMATION-STATE-MACHINE-003); si dejara de pasar por la máquina o dejara de ser idempotente en el destino, se escribirían estados o historial inválidos o duplicados.

### Derogación

Derogada el 2026-11-07 (Backlog T-368). Reemplazada por **BR-AUTOMATION-RULES-ENGINE-031**. Razón: una entidad puede tener varias máquinas de estado, una por campo; `MOVE_TO_STATE` ya no usa un `stateCode` suelto sobre una única máquina `stateMachine` sino `field:code` sobre los enlaces `stateMachines`. La regla se conserva como entrada histórica; su identificador no se reutiliza.

## BR-AUTOMATION-RULES-ENGINE-010 — Un código de destino se resuelve a sus buzones, y una acción puede resolverlo por un código fijo o por el valor de un campo del elemento; un código inexistente se resuelve a nada.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                            |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-10-01-add-rules-engine/proposal.md`                |

### Enunciado

Todas las acciones reciben en su contexto un resolutor de destinos con dos formas: `findByCode(code)`, que devuelve el código, su nombre y sus buzones distintos (nombre y correo) ordenados por `rowId`, o `null` si el código no existe; y `findByField(fieldCode)`, que lee el hecho de ese campo con la memoria de la ejecución, toma su forma de texto como código y resuelve como `findByCode`; un hecho que no existe (nulo, vacío, lista vacía) o que no es cadena, número o booleano resuelve a `null` sin consultar. El resolutor lee con las opciones del savepoint de la acción y solo está disponible a través del contexto de la acción.

### Casos exhaustivos

| # | Situación                                                                            | Resultado                                                                                              |
| - | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| 1 | `findByCode` con un código con varios buzones                                        | Devuelve código, nombre y los buzones distintos (sin duplicados por `id`) ordenados por `rowId`        |
| 2 | `findByCode` con un código sin buzones                                               | Devuelve el código con lista de buzones vacía                                                          |
| 3 | `findByCode` con un código inexistente                                               | Devuelve `null`                                                                                        |
| 4 | `findByField` con un campo cuyo hecho es `1`                                         | Resuelve el código `1` (texto del hecho) y devuelve sus buzones                                        |
| 5 | `findByField` con un hecho que no existe (`null`, `undefined`, `''`, `[]`)           | Devuelve `null` sin consultar el código                                                                |
| 6 | `findByField` con un hecho que no es cadena, número ni booleano (objeto o lista con elementos) | Devuelve `null` sin consultar                                                                |
| 7 | `findByField` con un hecho que existe pero no coincide con ningún código             | Devuelve `null`                                                                                        |
| 8 | `findByField` y la memoria de hechos                                                 | Lee a través de la memoria de la ejecución: el campo se resuelve una vez y se refresca tras actuar una regla |
| 9 | Búsqueda del código                                                                  | Coincidencia exacta de `code`, con las opciones (transacción) de la acción                             |

### Implementa

Código eliminado por Backlog T-246 (cambio `add-rules-engine-decision-tables`): el servicio `automation-rules-engine-destination-resolver.service.ts`, `createDestinations` del adaptador evaluador y el miembro `destinations` del contexto de la acción.

### Tests

Tests eliminados con el código: `automation-rules-engine-destination-resolver.service.spec.ts`, el caso del evaluador que pasaba el resolutor al contexto y los casos de destinos del e2e de la capacidad del motor.

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-003** — `findByField` lee a través de la memoria de hechos de la ejecución.
- **BR-AUTOMATION-RULES-ENGINE-004** — las lecturas del resolutor ocurren dentro del savepoint de la acción.

**Severidad `blocking`**: el resultado decide a qué buzones se dirige una acción; devolver un destinatario equivocado (o lanzar donde debería resolver a nada) cambia el comportamiento del dominio sin error visible.

**Diferencias título vs. código**: coincide. Matiz: el resolutor no se expone como puerto propio, solo a través del contexto de la acción, y un `findByField` sobre un hecho no textual (objeto, lista no vacía) también resuelve a `null`, caso que el título no menciona.

### Derogación

Derogada el 2026-10-07 (Backlog T-246, cambio `add-rules-engine-decision-tables`). Razón: los buzones y los códigos de destino eran un concepto de un cliente dentro del núcleo genérico del motor; los destinatarios pasan a ser un parámetro tipado de la acción, escrito en la propia fila. La regla se conserva como entrada histórica; su identificador no se reutiliza.

## BR-AUTOMATION-RULES-ENGINE-011 — El registro asegura en cada arranque el catálogo del motor: crea lo que falta y nunca borra; el identificador se fija al crear, la etiqueta es del cliente y los metadatos que declara el código (`valueType`, `parameters`) son del código y el registro los reescribe.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-10-08-add-rules-engine-decision-tables/proposal.md` |
| Efecto en | automation/rules-engine-entity, -field, -action-type, -operator        |

### Enunciado

El registro asegura en cada arranque las filas del catálogo (`rules-engine-entity`, `-field`, `-action-type`, `-operator`): crea las que faltan y nunca borra ninguna. El identificador (`entityType`, `code`) se fija al crear y no lo cambia nadie. La etiqueta es del cliente: solo él la edita y el registro nunca la pisa. Los metadatos que declara el código (`valueType` del campo, `parameters` del tipo de acción) son del código: el registro los reescribe cuando la declaración cambia y el cliente no puede editarlos.

Además: una declaración inválida o un segundo registro de la misma entidad u operador en el mismo proceso falla el arranque antes de escribir; y el cliente no puede crear ni eliminar filas del catálogo, porque esas operaciones no existen en la API.

### Casos exhaustivos

| #  | Situación                                                                                         | Resultado                                                                                                                                  |
| -- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 1  | Primer arranque de una entidad                                                                    | En UNA transacción se crean la entidad, sus campos (con su `valueType`) y sus tipos de acción (con sus `parameters`, `NULL` si no declaran), más `MOVE_TO_STATE` con sus parámetros si enlaza `stateMachine` |
| 2  | Arranque posterior, todo lo declarado existe y los metadatos coinciden                            | No escribe nada                                                                                                                            |
| 3  | Arranque posterior, el `valueType` declarado de un campo difiere del guardado                     | Actualiza esa fila con solo `{ id, valueType }`; nada más                                                                                   |
| 4  | Arranque posterior, los `parameters` declarados de un tipo de acción difieren de los guardados    | Actualiza esa fila con solo `{ id, parameters }`; nada más                                                                                  |
| 5  | Arranque posterior, el tipo de acción ya no declara parámetros y la fila los tenía                | Reescribe `parameters` a `NULL`                                                                                                            |
| 6  | Arranque posterior, `MOVE_TO_STATE` guardado sin sus parámetros / con ellos                       | Se reescriben sus `parameters` / no se escribe nada                                                                                        |
| 7  | La etiqueta guardada de una entidad, un campo o un tipo de acción difiere de la declarada (el cliente la editó) | Se conserva: la etiqueta nunca entra en la diferencia ni se actualiza la entidad existente                                           |
| 8  | Arranque posterior, el consumidor añade un campo o una acción                                     | Se crea solo lo que falta, bajo la entidad existente                                                                                       |
| 9  | Arranque posterior, el consumidor deja de declarar un campo o acción                              | La fila permanece, sin tocar y con sus últimos metadatos (ver BR-005)                                                                      |
| 10 | Localización de lo existente                                                                      | La entidad se busca por `entityType` y sus campos y tipos de acción por `code` dentro de esa entidad; un código nuevo es una fila nueva    |
| 11 | Las escrituras de metadatos y las creaciones                                                      | Van en la misma transacción y con el mismo manejador                                                                                       |
| 12 | Declaración con `entityType`, código de campo, de acción o de parámetro vacío o en blanco         | `Error` plano `Invalid rules engine declaration for "<entityType>": ...`; nada escrito                                                     |
| 13 | Declaración con código de campo, de acción o de parámetro (dentro de su acción) duplicado         | Mismo `Error`; nada escrito (el mismo código puede ser campo y acción, y dos acciones pueden repetir un código de parámetro)                |
| 14 | Acción del consumidor con el código reservado `MOVE_TO_STATE`                                     | Mismo `Error`; nada escrito (`MOVE_TO_STATE` solo se opta con `stateMachine`)                                                              |
| 15 | Campo o parámetro con tipo ausente o desconocido, u opciones incoherentes con el tipo             | Mismo `Error`; nada escrito (`OPTIONS` y `REFERENCE` exigen resolutor; `TEXT`, `NUMBER` y `EMAIL_LIST` lo prohíben)                         |
| 16 | Segundo registro de la misma `entityType` o del mismo código de operador en el proceso            | `Error` antes de escribir; el primero se conserva                                                                                          |
| 17 | Fallo de escritura del catálogo                                                                   | La transacción se revierte y el registro en memoria no se rellena                                                                          |
| 18 | Operador inexistente / existente                                                                  | Se crea con `requiresValue` / no se escribe nada (el registro no actualiza operadores); en ambos casos se rellena el registro en memoria  |
| 19 | Operador con código vacío o ya registrado                                                         | `Error` antes de escribir                                                                                                                  |
| 20 | Cliente: crear en entidad, campo, operador o tipo de acción (GraphQL y REST)                      | La operación no existe (`create` excluido en capas `api` y `ui`; GraphQL responde `Cannot query field`, REST 404)                          |
| 21 | Cliente: eliminar una de esas filas                                                               | La operación no existe (`deleteById` y `delete` excluidos)                                                                                 |
| 22 | Cliente: editar la etiqueta (`updateById`)                                                        | Procede; `entityType`, `code` y `entityId` son `createOnly`                                                                                |
| 23 | Cliente: enviar `valueType`, `parameters` o `requiresValue` en un `updateById`                    | Rechazado con error que nombra el campo (`readOnly`); la fila conserva lo que escribió el código                                           |

### Implementa

- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:64` — `toStoredParameters`: lo que el catálogo guarda de un parámetro (sin su resolutor de opciones) y `null` si no hay parámetros.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:89` — `registerEntity`: valida (`:92`), comprueba duplicado en proceso (`:93`) y abre la transacción única (`:95`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:102` — busca la entidad por `entityType` y solo la crea si falta (`:109`); nunca la actualiza.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:117` — lee campos existentes de ESA entidad por `code`; crea los que faltan (`:125`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:140` — diferencia de campo: solo `valueType`, la etiqueta ausente a propósito; actualiza solo si hay diferencia (`:145`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:150` — lee tipos de acción existentes; añade `MOVE_TO_STATE` si la declaración trae `stateMachine` (`:162`); crea los que faltan (`:173`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:181` — diferencia de tipo de acción: solo `parameters`; actualiza solo si hay diferencia (`:186`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:192` — rellena el registro en memoria solo tras asegurar el catálogo.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:195` — `registerOperator`: valida, comprueba duplicado, crea la fila si falta (`:209`) y rellena el registro (`:221`); sin servicio de actualización.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.ts:31` — validación pura previa a cualquier escritura (códigos vacíos `:39`/`:63`/`:83`/`:102`, duplicados `:67`/`:93`/`:106`, `MOVE_TO_STATE` reservado `:87`, tipos y resolutores `:71`/`:110`/`:44`); operador en `:123`.
- `backend/src/@app/automation/shared/services/automation-rules-engine-registry.service.ts:18` — `assertEntityNotRegistered` / `assertOperatorNotRegistered` (`:24`) y registro en memoria por código.
- `backend/src/@app/automation/shared/services/automation-rules-engine-built-in-operators.registration.ts:44` — los cuatro operadores propios se inscriben por el mismo puerto que usaría un consumidor.
- `blueprint/automation/rules-engine-entity.module.yaml:63`, `rules-engine-field.module.yaml:85`, `rules-engine-operator.module.yaml:64` y `rules-engine-action-type.module.yaml:79` — `excludedOperations`: `create` (capas `api` y `ui`), `delete`, `deleteById`, `update` y demás; solo queda `updateById`.
- `blueprint/automation/rules-engine-entity.module.yaml:34`, `rules-engine-field.module.yaml:32` y `:49`, `rules-engine-action-type.module.yaml:32` y `:49`, `rules-engine-operator.module.yaml:33` — `createOnly`: identificadores fijados al crear.
- `blueprint/automation/rules-engine-field.module.yaml:66`, `rules-engine-action-type.module.yaml:61` y `rules-engine-operator.module.yaml:46` — `readOnly` de `valueType`, `parameters` y `requiresValue`: solo los escribe el registro.

### Tests

- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:142` — `'creates the entity, its fields and its action types in ONE transaction, all on the same handle'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:194` — `'stores the declared parameters without their resolvers'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:203` — `'adds the MOVE_TO_STATE action type only when the declaration binds a state machine'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:260` — `'writes nothing when every row already exists, and never updates a client-edited label'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:277` — `'reads the existing fields and action types of THE found entity'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:290` — `'creates only the codes that are missing, under the existing entity'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:310` — `'keeps in the catalog a code the declaration no longer lists, creating nothing for it'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:344` — `'rewrites only the value type of a field whose declared type changed, never its label'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:360` — `'rewrites only the parameters of an action type whose declaration changed, never its label'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:378` — `'clears the stored parameters when the declaration no longer has any'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:389` — `'writes the metadata on the same transaction handle as the creates'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:412` — `'syncs the MOVE_TO_STATE parameters of a row stored without them'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:427` — `'writes nothing when MOVE_TO_STATE already holds its parameters'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:443` — `'writes nothing and registers nothing for an invalid declaration'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:454` — `'rejects a second registration of the same entityType before any write'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:465` — `'does not fill the registry when the catalog write fails'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:475` — `'ensures the operator row with its requiresValue and fills the registry'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:493` — `'creates nothing when the row exists, but still fills the registry'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:503` — `'rejects an empty code and a second registration of the same code before any write'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:63` — `'rejects a duplicated field code naming the entity and the code'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:90` — `'rejects a consumer action coded MOVE_TO_STATE, which the engine reserves'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:143` — `it.each` `'rejects a missing or unknown field value type (%j) naming the entity and the field'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:155` — `it.each` `'rejects a %s field without a resolver naming the entity and the field'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:231` — `'rejects a duplicated parameter code naming entity, action and code'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-registry.service.spec.ts:58` — `'rejects a second registration of the same entityType naming it, keeping the first'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-built-in-operators.registration.spec.ts:36` — `'registers exactly the four PRD operators through the registrar token, once each'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:849` — `'holds the fixture entity with its fields, its actions and MOVE_TO_STATE'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:521` — `'persists the declared value types of the fields and the typed parameters of the actions'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:553` — `'holds only what an entity declared, with MOVE_TO_STATE only when it opted in'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:567` — `'registers the four PRD operators through the same path with their value flags'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:915` — `'re-registering on a later boot creates nothing, keeps a client label and keeps dropped codes'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:649` — `'syncs the code-owned metadata on reboot without touching a label or a dropped code'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:709` — `'writes nothing to the catalog on a reboot when the metadata is unchanged'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:775` — `'fails the boot for the same entity type registered twice in one process'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:781` — `'fails the boot naming the entity and the code, before any write, on a duplicate field code'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:803` — `'rejects a consumer action that uses the reserved MOVE_TO_STATE code'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:823` — `it.each` `'exposes no create or delete operation for the %s catalog over GraphQL'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:837` — `'rejects a client that sends a value type or parameters, and keeps what the code wrote'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:872` — `it.each` `'exposes no REST route to %s/%s'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-006** — derogada por esta regla: antes el registro nunca actualizaba lo existente.
- **BR-AUTOMATION-RULES-ENGINE-005** — la consecuencia de conservar códigos que el código ya no declara.
- **BR-AUTOMATION-STATE-MACHINE-005** — mismo criterio de «asegurar sin sobrescribir» en el registro de la máquina de estados.
- **BR-AUTOMATION-STATE-MACHINE-006** — mismo criterio: el cliente no crea ni elimina máquinas ni categorías.

**Severidad `blocking`**: sobrescribir la etiqueta en cada arranque destruiría lo que edita el cliente; no reescribir los metadatos del código dejaría al cliente ante tipos de valor y parámetros que ya no existen; permitir que el cliente cree o borre filas rompería el vínculo entre catálogo e implementación en código (tablas nombran, código implementa).

**Diferencias título vs. código**: coincide para campos y tipos de acción. Matiz: el operador no sincroniza metadatos; si su `requiresValue` declarado cambiara, el registro no lo reescribe (ni su etiqueta), pese a ser `readOnly` para el cliente. El registro de operadores tampoco usa transacción (es una sola fila). La inmutabilidad frente al cliente descansa en `excludedOperations`, `createOnly` y `readOnly` de las YAML, no en un guard escrito a mano.

---

### Derogación

Derogada el 2026-10-19 a partir del cambio archivado `openspec/changes/archive/2026-10-20-add-rules-engine-line-fields-and-list-operators/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
## BR-AUTOMATION-RULES-ENGINE-012 — Una definición (tabla de decisión) genera una regla por fila al guardarse; una celda de condición vacía no genera condición; las reglas, condiciones y acciones solo se escriben desde su definición.

| Campo     | Valor                                                                                                                   |
| --------- | ----------------------------------------------------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                                                                |
| Severidad | `blocking`                                                                                                              |
| Origen    | `openspec/changes/archive/2026-10-08-add-rules-engine-decision-tables/proposal.md`                                      |
| Efecto en | automation/rules-engine-definition, -definition-column, -definition-row, -definition-cell, -rule, -condition, -action   |

### Enunciado

Guardar una definición hace que las reglas persistidas de esa definición sean exactamente sus filas: una regla por fila, con una condición por cada celda de condición presente y una acción por cada celda de acción presente. Una celda de condición ausente significa «cualquier valor» y no genera condición. Las reglas, condiciones y acciones no se escriben por ninguna otra vía: sus operaciones de escritura no existen en la API y solo el plan de escritura del guardado llama a sus servicios.

### Casos exhaustivos

| #  | Situación                                                                                  | Resultado                                                                                                                                                                                              |
| -- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1  | Guardar una fila nueva                                                                     | Se crea una regla con id nuevo, la entidad de la definición, el nombre de la definición, el `isActive` de la fila, `definitionId`, `definitionRowId` y la prioridad derivada (BR-014)                  |
| 2  | Guardar una fila ya existente                                                              | La regla conserva su id; sus condiciones y acciones se borran y se recrean desde las celdas; `name`, `priority` e `isActive` se actualizan solo si difieren                                           |
| 3  | Quitar una fila del payload                                                                | Se borran su regla con sus condiciones y acciones, antes que la propia fila (la clave foránea apunta a la fila), y sus celdas                                                                          |
| 4  | Celda de condición presente                                                                | Una condición con el campo y el operador de su columna y el valor de la celda (`null` si el operador no admite valor)                                                                                  |
| 5  | Celda de condición ausente                                                                 | Ninguna condición: «cualquier valor». Una regla sin condiciones se cumple siempre (BR-002). Una celda guardada que el payload ya no trae se borra                                                      |
| 6  | Celda de acción presente                                                                   | Una acción con el tipo de acción de su columna, los parámetros de la celda y `sort` igual a la posición de su columna entre las columnas de acción, de modo que las acciones se ejecutan en el orden de las columnas |
| 7  | Celda de acción ausente                                                                    | Esa fila no ejecuta esa acción                                                                                                                                                                         |
| 8  | Fila guardada como inactiva                                                                | Su regla queda inactiva: la evaluación ni la ejecuta ni la informa (BR-001)                                                                                                                            |
| 9  | Renombrar la definición                                                                    | Todas sus reglas generadas toman el nuevo nombre                                                                                                                                                       |
| 10 | Quitar una columna del payload                                                             | Se borran la columna y sus celdas; ninguna regla vuelve a generar condiciones ni acciones de esa columna                                                                                               |
| 11 | Guardar con una `entityId` distinta de la de una definición ya guardada                    | `BadRequestException` `automation.error.rulesEngineDefinitionEntityChanged` (param `definitionId`); nada escrito                                                                                       |
| 12 | Borrar una definición                                                                      | Equivale a guardarla sin columnas ni filas: el plan borra reglas, condiciones, acciones, celdas, filas y columnas, y después la definición                                                             |
| 13 | Crear, actualizar o borrar una regla, condición o acción desde GraphQL o REST              | No existe: GraphQL responde `Cannot query field` y REST 404; las lecturas siguen disponibles. Las YAML excluyen esas operaciones y fijan `definitionRowId` como único y `createOnly`                    |
| 14 | Evaluar las reglas generadas                                                               | Son reglas ordinarias: el evaluador no conoce las definiciones y aplica COLLECT (BR-001) y BR-002 sin cambios                                                                                          |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.ts:79` — `automationRulesEngineBuildWritePlan`: calcula todo lo que escribe un guardado como delta contra lo persistido.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.ts:253` — la regla de cada fila: id estable si existe (`:261`), borrado de sus condiciones y acciones (`:263`), creación con `definitionId` y `definitionRowId` si es nueva (`:275`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.ts:286` — una condición por celda de condición presente (`:294`) y una acción por celda de acción presente, con `sort` por posición de columna (`:302`); una celda ausente se salta (`:290`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.ts:132` — filas quitadas: se lista su regla para borrarla (`:139`) y se borran las celdas que el payload ya no trae (`:150`).
- `backend/src/@app/automation/shared/services/automation-rules-engine-write-plan-executor.service.ts:33` — `AutomationRulesEngineWritePlanExecutorService`: único código que llama a los servicios de crear, actualizar y borrar de regla, condición y acción; las reglas de filas quitadas se borran primero (`:57`).
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.ts:146` — el guardado construye el plan y lo ejecuta; `entityId` inmutable en `:80`.
- `backend/src/@app/automation/rules-engine-definition/application/delete/automation-delete-rules-engine-definition-by-id.handler.ts:64` — borrar una definición es guardarla vacía y luego borrarla.
- `blueprint/automation/rules-engine-rule.module.yaml:58` (`definitionRowId`, `createOnly`, `unique`) y `:132` (`excludedOperations`); `rules-engine-condition.module.yaml:92` y `rules-engine-action.module.yaml:85` — sin escritura en la API.

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:195` — `'creates one rule per row mapped as design D2 says, with the derived priority'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:214` — `'creates one condition per present condition cell and one action per present action cell'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:273` — `'recreates the conditions and actions of every kept rule, as design D2 states'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:311` — `'updates the definition name and the name of every rule it generated'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:321` — `'updates the active flag of the row and of its rule, and the rule priority'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:386` — `'lists the rule of a removed row, with its children, for deletion before the row'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:400` — `'deletes a removed column with its cells and stops generating its conditions and actions'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:414` — `'deletes a stored cell that the payload leaves out: absent means any value'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-write-plan.function.spec.ts:448` — `'numbers the actions by the position of their column among the action columns'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-write-plan-executor.service.spec.ts:198` — `'applies the groups in the order the foreign keys require'`
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.spec.ts:293` — `'rejects a payload that moves the definition to another entity, writing nothing'`
- `backend/src/@app/automation/rules-engine-definition/application/delete/automation-delete-rules-engine-definition-by-id.handler.spec.ts:151` — `'plans the removal of every rule with its children, every cell, row and column, and nothing else'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1434` — `'saves a definition and the next evaluation uses the rule it generated'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1476` — `'generates one rule per row with its conditions, its actions in column order and its active flag'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1545` — `'keeps the rule of an edited row and replaces its conditions'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1558` — `'removes the rule of a removed row and the cells of a removed column'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1589` — `'lets a client read a generated rule with its definition, row, conditions and actions'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1721` — `'rejects a save that moves a stored definition to another entity and changes nothing'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2278` — `it.each` `'exposes no write operation on %s over GraphQL'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:2294` — `it.each` `'exposes no write route on %s over REST'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-001** — las reglas generadas son las que el evaluador ordena y ejecuta con COLLECT.
- **BR-AUTOMATION-RULES-ENGINE-002** — una regla sin condiciones (todas las celdas de condición ausentes) se cumple siempre.
- **BR-AUTOMATION-RULES-ENGINE-007** — las mismas guardas de campo, tipo de acción y valor se aplican al guardar la definición (ver BR-015).
- **BR-AUTOMATION-RULES-ENGINE-013** — el guardado completo es una transacción.
- **BR-AUTOMATION-RULES-ENGINE-014** — la prioridad que lleva cada regla generada.

**Severidad `blocking`**: si una regla, condición o acción pudiera escribirse por otra vía, dejaría de coincidir con las filas de su definición y el panel mostraría una configuración distinta de la que el evaluador ejecuta.

**Diferencias título vs. código**: coincide. Matiz: la «puerta única» descansa en las `excludedOperations` de las YAML y en que los servicios de aplicación solo los llama el ejecutor del plan; no hay ningún guard que impida a otro código inyectar esos servicios. La eliminación de una definición reutiliza el mismo plan con un payload vacío.

---

### Derogación

Derogada el 2026-10-19 a partir del cambio archivado `openspec/changes/archive/2026-10-20-add-rules-engine-line-fields-and-list-operators/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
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
- **BR-AUTOMATION-RULES-ENGINE-002** — el orden de prioridad es semántico: una regla posterior ve los efectos de las anteriores.
- **BR-AUTOMATION-RULES-ENGINE-012** — las reglas a las que se asigna la prioridad.
- **BR-AUTOMATION-RULES-ENGINE-013** — la renumeración va en la misma transacción que la escritura.

**Severidad `blocking`**: el orden de prioridad decide qué ve cada regla de los efectos de las anteriores (BR-002); una numeración con huecos desordenados, empates o filas de definiciones intercaladas cambiaría el resultado de la evaluación sin que el panel lo muestre.

**Diferencias título vs. código**: coincide. Matiz: la prioridad no se escribe por separado de la fila, la regla guarda la derivada y el evaluador solo la lee; no existe ningún campo de prioridad editable por el cliente en la tabla de decisión.

---

## BR-AUTOMATION-RULES-ENGINE-015 — Los valores de condición y los parámetros de acción se validan contra el tipo que declara el código (número, lista de correos, valor permitido de la columna, código existente en las opciones) antes de escribir.

| Campo     | Valor                                                                                       |
| --------- | ------------------------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                                    |
| Severidad | `blocking`                                                                                  |
| Origen    | `openspec/changes/archive/2026-10-08-add-rules-engine-decision-tables/proposal.md`          |
| Efecto en | automation/rules-engine-definition, -definition-column, -definition-cell                    |

### Enunciado

Antes de la primera escritura, el guardado juzga el payload contra el catálogo: cada valor de una celda de condición y cada parámetro de una celda de acción debe ajustarse al tipo que el código declaró para su campo o su parámetro (`TEXT`, `NUMBER`, `EMAIL_LIST`, `OPTIONS`, `REFERENCE`), a los valores permitidos de su columna y, en `OPTIONS` y `REFERENCE`, a un código que el resolvedor de opciones devuelva. El primer incumplimiento se rechaza con una `BadRequestException` traducida y no se escribe nada.

### Casos exhaustivos

| #  | Situación                                                                                              | Resultado                                                                                                                                                                                  |
| -- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1  | Celda de condición sobre campo `NUMBER` con valor que no es un número finito                            | `automation.error.rulesEngineDefinitionValueNotNumber` (params `columnId`, `value`)                                                                                                        |
| 2  | Celda de condición sobre campo `NUMBER` con un número finito                                           | Procede                                                                                                                                                                                    |
| 3  | Columna `TEXT` o `NUMBER` con valores permitidos y celda con un valor que no está en la lista          | `automation.error.rulesEngineDefinitionValueNotAllowed` (params `columnId`, `value`)                                                                                                       |
| 4  | Celda de condición sobre campo `OPTIONS` o `REFERENCE` con un código que el resolvedor del campo no devuelve | `automation.error.rulesEngineDefinitionValueUnknownOption`; el resolvedor se consulta por código                                                                                     |
| 5  | Valor de celda de condición de más de 255 caracteres                                                   | `automation.error.rulesEngineDefinitionValueTooLong` (param `max`)                                                                                                                         |
| 6  | Valor ausente con un operador que lo exige, o presente con uno que no lo admite                         | Lo rechaza la guarda de BR-007 (`rulesEngineConditionValueRequired` / `rulesEngineConditionValueForbidden`); aquí se reutiliza la misma función                                           |
| 7  | Valores permitidos en una columna cuyo operador no admite valor o cuyo campo es `OPTIONS` o `REFERENCE` | `automation.error.rulesEngineDefinitionAllowedValuesForbidden`                                                                                                                             |
| 8  | Valores permitidos vacíos, con textos en blanco, repetidos o que no son texto                          | `automation.error.rulesEngineDefinitionAllowedValuesInvalid`                                                                                                                               |
| 9  | Parámetro requerido ausente (`undefined`, `null` o cadena vacía)                                       | `automation.error.rulesEngineDefinitionParameterRequired` (params `columnId`, `parameterCode`); un parámetro opcional ausente se omite                                                     |
| 10 | Clave de parámetro que el tipo de acción no declara                                                    | `automation.error.rulesEngineDefinitionParameterUnknown`                                                                                                                                   |
| 11 | Parámetro `TEXT` que no es una cadena                                                                  | `automation.error.rulesEngineDefinitionParameterInvalid` (param `type`)                                                                                                                    |
| 12 | Parámetro `NUMBER` que no es un número finito (un texto como `"3"` no vale)                            | `automation.error.rulesEngineDefinitionParameterInvalid`                                                                                                                                   |
| 13 | Parámetro `EMAIL_LIST` que no es una lista no vacía de correos válidos y distintos                     | `automation.error.rulesEngineDefinitionParameterInvalid`                                                                                                                                   |
| 14 | Parámetro `OPTIONS` o `REFERENCE` que no es texto o cuyo código el resolvedor no devuelve (incluido `stateCode` de `MOVE_TO_STATE`, cuyas opciones son los estados de la máquina) | `automation.error.rulesEngineDefinitionParameterInvalid` o `rulesEngineDefinitionParameterUnknownOption` |
| 15 | Parámetros de una celda de acción que no son un objeto                                                 | `automation.error.rulesEngineDefinitionParametersInvalid`                                                                                                                                  |
| 16 | Valor en una celda de acción, o parámetros en una celda de condición                                   | `automation.error.rulesEngineDefinitionCellKindMismatch`                                                                                                                                   |
| 17 | Columna con campo, operador o tipo de acción inexistente o de otra entidad; referencias que no son de su tipo; tipo de columna cambiado respecto a lo guardado | `rulesEngineDefinitionColumnTargetUnknown` / `...ColumnKindMismatch` / `...ColumnKindChanged`                                                       |
| 18 | Celda de una columna que no es de esta definición, o dos celdas de una fila en la misma columna        | `rulesEngineDefinitionCellColumnUnknown` / `rulesEngineDefinitionCellDuplicated`                                                                                                           |
| 19 | Nombre en blanco o de más de 128 caracteres; id repetido entre columnas y filas                        | `rulesEngineDefinitionNameInvalid` / `rulesEngineDefinitionIdDuplicated`                                                                                                                   |
| 20 | Orden de las comprobaciones                                                                            | Primero todo lo que no necesita consultas; los resolvedores de opciones, que llegan a datos del consumidor, solo se consultan cuando el resto del payload es válido; se lanza el primer rechazo |
| 21 | El cliente (panel) valida lo que puede ver                                                             | `validateDraft` refleja estas comprobaciones salvo la existencia de un código de opción, que decide solo el servidor                                                                        |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:347` — `automationRulesEngineValidateDefinition`: nombre (`:351`), ids (`:359`), columnas (`:373`), celdas (`:380`), y al final las opciones (`:412`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:156` — `validateConditionCell`: guarda de BR-007 (`:176`), longitud (`:191`), `NUMBER` (`:199`), valores permitidos (`:207`), opciones (`:219`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:233` — `validateActionCell`: objeto (`:252`), parámetro desconocido (`:262`), requerido (`:276`), tipo (`:295`: `TEXT` `:296`, `NUMBER` `:301`, `EMAIL_LIST` `:306`, `OPTIONS`/`REFERENCE` `:316`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:64` — `validateColumn`: destino existente y de la entidad, tipo fijo, valores permitidos (`:127`).
- `backend/src/@app/automation/shared/services/automation-rules-engine-definition-catalog.service.ts:46` — lee los campos, operadores y tipos de acción del payload y construye `findOptionCodes` (`:110`), que pregunta al resolvedor por código (`:112`); `resolverOf` (`:135`) resuelve el de un campo, el de un parámetro o los estados de `MOVE_TO_STATE` (`:158`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-condition-guard.function.ts:18` — guarda compartida con BR-007.
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.ts:106` — la validación corre antes del primer escrito.
- `backend/src/i18n/en/automation.json:25` — claves traducidas (`rulesEngineDefinition*`).
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.ts:502` — `validateDraft`, la comprobación del cliente.

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:130` — `'accepts a valid definition'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:137` — `'rejects a blank name and a name longer than 128 characters'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:228` — `'rejects allowed values on an operator that takes no value'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:237` — `'rejects allowed values on an OPTIONS or REFERENCE field'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:249` — `'rejects allowed values that are empty, blank or duplicated'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:356` — `'rejects a value that is not a number for a NUMBER field'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:376` — `'accepts a finite number for a NUMBER field'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:386` — `'rejects a value outside the allowed list, naming the column and the value'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:407` — `'rejects a value longer than the stored column'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:414` — `'checks an OPTIONS or REFERENCE value against the field resolver, by code'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:446` — `'rejects a missing required parameter'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:465` — `'rejects an unknown parameter key'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:477` — `'rejects parameters that are not an object'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:497` — `'requires a NUMBER parameter to be a finite number'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:507` — `'requires a TEXT parameter to be a string'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:515` — `'rejects an invalid email, naming the parameter'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:523` — `'rejects an email list that is empty, duplicated, not an array or holds a non-string'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:550` — `'rejects a REFERENCE code the resolver does not return'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:573` — `'asks the resolvers nothing before the cheap checks have passed'`
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.spec.ts:364` — `'rejects an invalid payload with a translated 400 before the first write'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1669` — `'rejects a value outside the allowed values of its column'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1679` — `'rejects a condition value that is not an option of an OPTIONS field'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1689` — `it.each` `'rejects %s in an action cell'` (correo inválido, texto donde se espera un número, parámetro requerido ausente, parámetro desconocido, código de referencia desconocido, código de estado desconocido)
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:511` — `describe('validateDraft')`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-007** — la guarda de campo de la entidad y de valor exigido o prohibido por el operador; este guardado la reutiliza y añade la comprobación de tipos.
- **BR-AUTOMATION-RULES-ENGINE-011** — los tipos de valor y los parámetros que declara el código y que el registro guarda en el catálogo.
- **BR-AUTOMATION-RULES-ENGINE-012** — las celdas validadas son las que generan condiciones y acciones.
- **BR-AUTOMATION-RULES-ENGINE-013** — nada se escribe si falla alguna comprobación.
- **BR-AUTOMATION-RULES-ENGINE-005** — lo que ocurre en evaluación si el código deja de registrar un campo o una acción tras guardar.

**Severidad `blocking`**: un valor de tipo equivocado (un texto en un `NUMBER`, un correo mal formado, un código de opción inexistente) se guardaría sin que ninguna clave foránea lo impida y fallaría en cada evaluación o enviaría la acción a un destinatario inválido.

**Diferencias título vs. código**: coincide. Matiz: los valores y parámetros se guardan como códigos, y la existencia de un código de opción se comprueba solo al guardar: si después desaparece de las opciones del consumidor, la regla ya guardada no se revalida. La comprobación de tipos vive en el guardado de la definición; no existe en otra vía de escritura porque no hay otra (BR-012).

---

### Derogación

Derogada el 2026-10-19 a partir del cambio archivado `openspec/changes/archive/2026-10-20-add-rules-engine-line-fields-and-list-operators/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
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

## BR-AUTOMATION-RULES-ENGINE-017 — Una condición solo usa campos de la entidad de su regla y lleva valor si y solo si su operador lo exige; una acción solo usa tipos de acción de la entidad de su regla.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `derogated`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-10-18-retire-unconsumed-auth-api/proposal.md` |
| Efecto en | automation/rules-engine-condition, automation/rules-engine-action      |

### Enunciado

Sucesora de **BR-AUTOMATION-RULES-ENGINE-007**; el invariante no cambia, pero los handlers de update-by-id de condición y de acción están retirados (nada los consumía), así que la regla vale para las escrituras que quedan: los handlers de create y el guardado de definiciones (**BR-AUTOMATION-RULES-ENGINE-015**, que reutiliza la misma función de guarda). Los handlers de create de condición y de acción rechazan con una `BadRequestException` traducida, antes de escribir, tres incumplimientos: un campo de otra entidad distinta de la de la regla, un valor ausente cuando el operador lo exige, y un valor presente cuando no lo admite (cadena vacía cuenta como ausente); y un tipo de acción de otra entidad. Un id inexistente de regla, campo u operador lo rechaza la clave foránea.

### Casos exhaustivos

| # | Operación                                                                       | Resultado                                                                                                                  |
| - | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 1 | Crear una condición con un campo de OTRA entidad                                | `BadRequestException` `automation.error.rulesEngineConditionFieldForeign` (params `fieldId`, `ruleId`); nada escrito       |
| 2 | Operador que exige valor, valor `undefined`, `null` o `''`                      | `automation.error.rulesEngineConditionValueRequired` (param `operatorCode`)                                                |
| 3 | Operador que no admite valor, valor no vacío                                    | `automation.error.rulesEngineConditionValueForbidden` (param `operatorCode`)                                               |
| 4 | Operador que no admite valor, valor `undefined`, `null` o `''`                  | Procede                                                                                                                    |
| 5 | Condición válida (campo de la entidad y valor coherente)                        | Se delega al servicio y se devuelve la fila persistida                                                                     |
| 6 | Crear una acción con un tipo de acción de OTRA entidad                          | `BadRequestException` `automation.error.rulesEngineActionTypeForeign` (params `actionTypeId`, `ruleId`); nada escrito      |
| 7 | Regla, campo u operador inexistente                                             | La guarda no lo rechaza (compara `undefined` con `undefined`); lo rechaza la clave foránea al escribir                     |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-condition-guard.function.ts:18` — `assertAutomationRulesEngineCondition`: campo de la entidad de la regla (`:21`), valor requerido (`:35`), valor prohibido (`:43`); cadena vacía cuenta como sin valor (`:33`).
- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.ts:40-56` — lee regla, campo y operador y llama a la guarda (`:46`) antes de `createService` (`:56`).
- `backend/src/@app/automation/rules-engine-action/application/create/automation-create-rules-engine-action.handler.ts:38-52` — compara `entityId` del tipo de acción con el de la regla; rechazo en `:43`.
- `backend/src/@app/automation/shared/functions/automation-state-machine-bad-request.function.ts:12` — construye la `BadRequestException` con `statusCode`, `translation` y `params`.
- `backend/src/i18n/en/automation.json:14-17` (y `es/automation.json`) — claves traducidas de los cuatro rechazos.

### Tests

- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.spec.ts:80` — `'rejects a field that belongs to another entity than the rule'`
- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.spec.ts:93` — `it.each` `'rejects a missing value (%j) for an operator that takes one'`
- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.spec.ts:116` — `'rejects a value'` (operador que no admite valor)
- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.spec.ts:127` — `it.each` `'accepts an absent value (%j)'`
- `backend/src/@app/automation/rules-engine-condition/application/create/automation-create-rules-engine-condition.handler.spec.ts:134` — `'delegates a valid condition to the service and returns the persisted row'`
- `backend/src/@app/automation/rules-engine-action/application/create/automation-create-rules-engine-action.handler.spec.ts:59` — `'rejects an action type that belongs to another entity than the rule'`
- `backend/src/@app/automation/rules-engine-action/application/create/automation-create-rules-engine-action.handler.spec.ts:79` — `'delegates a valid action to the service and returns the persisted row'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-007** — regla derogada que esta sucede (retirados los handlers de update-by-id de condición y de acción).
- **BR-AUTOMATION-RULES-ENGINE-011** — el catálogo de campos, operadores (con `requiresValue`) y tipos de acción contra el que se comprueban estas filas.
- **BR-AUTOMATION-STATE-MACHINE-006** — mismo patrón: guarda en el handler, rechazo traducido, comparación contra la fila persistida.
- **BR-AUTOMATION-RULES-ENGINE-005** — lo que ocurre en evaluación si, pese a la guarda, el código ya no inscribe el campo, operador o acción.
- **BR-AUTOMATION-RULES-ENGINE-015** — extiende esta regla: las mismas guardas se aplican al guardar una definición, con la misma función `assertAutomationRulesEngineCondition`, y se añade la comprobación de tipos de valores y parámetros. Las condiciones y acciones se escriben ahora solo desde la definición (**BR-AUTOMATION-RULES-ENGINE-012**).

**Severidad `blocking`**: una condición sobre un campo de otra entidad o una acción de otro tipo se guardaría sin que ninguna clave foránea lo impida y fallaría después en cada evaluación; un valor mal formado cambia el significado de la condición.

**Diferencias título vs. código**: la regla se impone en los handlers de create, no en la base de datos; el registro del catálogo y cualquier escritura directa por servicios no pasan por ellos. El caso 7 sale del código, no tiene test propio.

### Derogación

Derogada el 2026-10-19 a partir del cambio archivado `openspec/changes/archive/2026-10-20-add-rules-engine-line-fields-and-list-operators/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.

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

- **BR-AUTOMATION-RULES-ENGINE-002** — las condiciones de una regla siguen combinándose con AND; una condición de línea es una condición con su propio cuantificador «alguna posición».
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

## BR-AUTOMATION-RULES-ENGINE-020 — El registro asegura en cada arranque el catálogo del motor: crea lo que falta y nunca borra; el identificador se fija al crear, la etiqueta es del cliente y los metadatos que declara el código (`valueType` e `isLine` del campo, `parameters` del tipo de acción, `valueKind` del operador) son del código y el registro los reescribe.

| Campo     | Valor                                                                                                |
| --------- | ---------------------------------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                                             |
| Severidad | `blocking`                                                                                           |
| Origen    | `openspec/changes/archive/2026-10-20-add-rules-engine-line-fields-and-list-operators/proposal.md`    |
| Efecto en | automation/rules-engine-entity, -field, -action-type, -operator                                      |

### Enunciado

Sucesora de **BR-AUTOMATION-RULES-ENGINE-011**; todo lo que esa regla fijaba sigue vigente y cambia el alcance de los metadatos del código: ahora también lo son el `isLine` del campo y el `valueKind` del operador (que sustituye a `requiresValue`). El registro asegura en cada arranque las filas del catálogo (`rules-engine-entity`, `-field`, `-action-type`, `-operator`): crea las que faltan y nunca borra ninguna. El identificador (`entityType`, `code`) se fija al crear. La etiqueta es del cliente y el registro nunca la pisa. Los metadatos que declara el código (`valueType` e `isLine` del campo, `parameters` del tipo de acción, `valueKind` del operador) son del código: el registro los reescribe cuando la declaración cambia y el cliente no puede editarlos. A diferencia de 011, el operador ya sincroniza su metadato: un `valueKind` distinto del guardado se reescribe.

Además: una declaración inválida (incluido un operador sin `valueKind` o con uno desconocido) o un segundo registro de la misma entidad u operador en el mismo proceso falla el arranque antes de escribir; y el cliente no puede crear ni eliminar filas del catálogo, porque esas operaciones no existen en la API.

### Casos exhaustivos

| #  | Situación                                                                                                   | Resultado                                                                                                                                         |
| -- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1  | Primer arranque de una entidad                                                                              | En UNA transacción se crean la entidad, sus campos (con `valueType` e `isLine`, `false` si no lo declaran) y sus tipos de acción (con sus `parameters`, `NULL` si no declaran), más `MOVE_TO_STATE` con sus parámetros si enlaza `stateMachine` |
| 2  | Arranque posterior, todo lo declarado existe y los metadatos coinciden                                      | No escribe nada (un `isLine` no declarado frente a un `false` guardado coincide)                                                                  |
| 3  | El `valueType` declarado de un campo difiere del guardado                                                   | Actualiza esa fila con solo `{ id, valueType }`; nada más                                                                                         |
| 4  | El `isLine` declarado de un campo difiere del guardado (pasa a `true`, o un campo guardado como de línea deja de declararlo) | Actualiza esa fila con solo `{ id, isLine }`; nunca la etiqueta                                                                                   |
| 5  | Los `parameters` declarados de un tipo de acción difieren de los guardados, o ya no declara ninguno         | Actualiza con solo `{ id, parameters }`; sin parámetros declarados los reescribe a `NULL`                                                         |
| 6  | `MOVE_TO_STATE` guardado sin sus parámetros / con ellos                                                     | Se reescriben sus `parameters` / no se escribe nada                                                                                               |
| 7  | Operador inexistente                                                                                        | Se crea con su `valueKind`; se rellena el registro en memoria                                                                                      |
| 8  | Operador existente con un `valueKind` distinto del declarado                                                | Se actualiza con solo `{ id, valueKind }` (11 no actualizaba operadores); se rellena el registro en memoria                                       |
| 9  | Operador existente con el mismo `valueKind`                                                                 | No se escribe nada; se rellena el registro en memoria                                                                                              |
| 10 | La etiqueta guardada de una entidad, un campo, un tipo de acción o un operador difiere de la declarada (el cliente la editó) | Se conserva: la etiqueta nunca entra en la diferencia                                                                                             |
| 11 | El consumidor añade un campo o una acción                                                                   | Se crea solo lo que falta, bajo la entidad existente                                                                                              |
| 12 | El consumidor deja de declarar un campo o acción                                                            | La fila permanece, sin tocar y con sus últimos metadatos (ver BR-005)                                                                             |
| 13 | Localización de lo existente                                                                                | La entidad por `entityType`; campos y tipos de acción por `code` dentro de esa entidad; un código nuevo es una fila nueva                         |
| 14 | Las escrituras de metadatos de campos y tipos de acción, y las creaciones                                   | Van en la misma transacción y con el mismo manejador; el registro de un operador no usa transacción (es una sola fila)                           |
| 15 | Declaración con `entityType`, código de campo, de acción o de parámetro vacío o en blanco                   | `Error` plano `Invalid rules engine declaration for "<entityType>": ...`; nada escrito                                                            |
| 16 | Declaración con código de campo, de acción o de parámetro (dentro de su acción) duplicado                   | Mismo `Error`; nada escrito                                                                                                                       |
| 17 | Acción del consumidor con el código reservado `MOVE_TO_STATE`                                               | Mismo `Error`; nada escrito (`MOVE_TO_STATE` solo se opta con `stateMachine`)                                                                      |
| 18 | Campo o parámetro con tipo ausente o desconocido, u opciones incoherentes con el tipo                       | Mismo `Error`; nada escrito. `isLine` no tiene validación: un campo de línea puede ser de cualquier tipo y sigue exigiendo resolutor de opciones si es `OPTIONS` o `REFERENCE` |
| 19 | Operador con código vacío, con `valueKind` ausente o desconocido (distinto de `NONE`, `SINGLE`, `LIST`)     | `Error` plano `Invalid rules engine operator declaration: ...` antes de escribir                                                                  |
| 20 | Segundo registro de la misma `entityType` o del mismo código de operador en el proceso                      | `Error` antes de escribir; el primero se conserva                                                                                                 |
| 21 | Fallo de escritura del catálogo de una entidad                                                              | La transacción se revierte y el registro en memoria no se rellena                                                                                  |
| 22 | Cliente: crear o eliminar en entidad, campo, operador o tipo de acción (GraphQL y REST)                      | La operación no existe (`create` excluido en capas `api` y `ui`; `delete` y `deleteById` excluidos; GraphQL responde `Cannot query field`, REST 404) |
| 23 | Cliente: editar la etiqueta (`updateById`)                                                                  | Procede; `entityType`, `code` y `entityId` son `createOnly`                                                                                       |
| 24 | Cliente: enviar `valueType`, `isLine`, `parameters` o `valueKind` en un `updateById`                         | Rechazado con error que nombra el campo (`readOnly`); la fila conserva lo que escribió el código                                                  |

### Implementa

- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:70` — `toStoredParameters`: lo que el catálogo guarda de un parámetro (sin su resolutor de opciones) y `null` si no hay.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:97` — `registerEntity`: valida (`:100`), comprueba duplicado en proceso (`:101`) y abre la transacción única (`:103`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:110` — busca la entidad por `entityType` y solo la crea si falta (`:117`); nunca la actualiza.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:125` — lee los campos existentes de ESA entidad por `code`; crea los que faltan con `valueType` e `isLine` (`:134-142`, `isLine ?? false` en `:141`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:149` — diferencia de campo: solo `valueType` e `isLine` (`:151-152`), la etiqueta ausente a propósito; actualiza solo si hay diferencia (`:157`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:162` — lee los tipos de acción existentes; añade `MOVE_TO_STATE` si la declaración trae `stateMachine` (`:174`); crea los que faltan (`:185`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:193` — diferencia de tipo de acción: solo `parameters`; actualiza solo si hay diferencia (`:198`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:204` — rellena el registro en memoria solo tras asegurar el catálogo.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:208` — `registerOperator`: valida (`:209`), comprueba duplicado (`:210`), crea la fila si falta con su `valueKind` (`:224`), o actualiza solo `valueKind` si difiere (`:231-241`), y rellena el registro (`:245`).
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.ts:37` — validación pura previa a cualquier escritura de la entidad; `:129-141` la del operador (`valueKind` ausente o desconocido, con `VALUE_KINDS` en `:24`).
- `backend/src/@bridges/automation/rules-engine/ports/automation-rules-engine-declaration.dto.ts:55` — `isLine?: boolean` del campo; `:106-124` `AUTOMATION_RULES_ENGINE_VALUE_KIND` y `valueKind` del operador.
- `backend/src/@app/automation/shared/services/automation-rules-engine-registry.service.ts:18` — `assertEntityNotRegistered` / `assertOperatorNotRegistered` (`:24`) y registro en memoria por código.
- `backend/src/@app/automation/shared/services/automation-rules-engine-built-in-operators.registration.ts:16` — los seis operadores propios, cada uno con su `valueKind`, se inscriben por el mismo puerto que usaría un consumidor (`:51`).
- `blueprint/automation/rules-engine-entity.module.yaml:63`, `rules-engine-field.module.yaml:92`, `rules-engine-operator.module.yaml:69` y `rules-engine-action-type.module.yaml:79` — `excludedOperations`: `create`, `delete`, `deleteById` y demás; solo queda `updateById`.
- `blueprint/automation/rules-engine-entity.module.yaml:34`, `rules-engine-field.module.yaml:32` y `:49`, `rules-engine-action-type.module.yaml:32` y `:49`, `rules-engine-operator.module.yaml:33` — `createOnly`: identificadores fijados al crear.
- `blueprint/automation/rules-engine-field.module.yaml:66` (`valueType`) y `:73` (`isLine`), `rules-engine-action-type.module.yaml:61` (`parameters`) y `rules-engine-operator.module.yaml:50` (`valueKind`) — `readOnly`: solo los escribe el registro.

### Tests

- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:150` — `'creates the entity, its fields and its action types in ONE transaction, all on the same handle'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:202` — `'creates a field with its isLine flag, false when undeclared'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:221` — `'stores the declared parameters without their resolvers'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:230` — `'adds the MOVE_TO_STATE action type only when the declaration binds a state machine'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:287` — `'writes nothing when every row already exists, and never updates a client-edited label'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:304` — `'reads the existing fields and action types of THE found entity'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:317` — `'creates only the codes that are missing, under the existing entity'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:337` — `'keeps in the catalog a code the declaration no longer lists, creating nothing for it'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:371` — `'rewrites only the value type of a field whose declared type changed, never its label'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:387` — `'rewrites only isLine of a field declared as a line field, never its label'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:398` — `'rewrites isLine back to false when a stored line field is declared without the flag'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:411` — `'writes nothing when a stored line field is declared as a line field again'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:424` — `'rewrites only the parameters of an action type whose declaration changed, never its label'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:442` — `'clears the stored parameters when the declaration no longer has any'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:453` — `'writes the metadata on the same transaction handle as the creates'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:476` — `'syncs the MOVE_TO_STATE parameters of a row stored without them'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:491` — `'writes nothing when MOVE_TO_STATE already holds its parameters'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:507` — `'writes nothing and registers nothing for an invalid declaration'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:518` — `'rejects a second registration of the same entityType before any write'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:529` — `'does not fill the registry when the catalog write fails'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:539` — `'ensures the operator row with its valueKind and fills the registry'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:557` — `'writes nothing when the row exists with the declared valueKind, but still fills the registry'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:572` — `'rewrites only the valueKind of an existing operator whose declaration changed, never its label'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.spec.ts:589` — `'rejects an empty code and a second registration of the same code before any write'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:42` — `'accepts a line field, with or without options, and a field without isLine'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:97` — `'rejects a duplicated field code naming the entity and the code'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:124` — `'rejects a consumer action coded MOVE_TO_STATE, which the engine reserves'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:177` — `it.each` `'rejects a missing or unknown field value type (%j) naming the entity and the field'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:189` — `it.each` `'rejects a %s field without a resolver naming the entity and the field'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:265` — `'rejects a duplicated parameter code naming entity, action and code'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:315` — `it.each` `'accepts valueKind %s'`
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-declaration.validator.spec.ts:321` — `it.each` `'rejects a missing or unknown valueKind (%j) naming the operator'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-registry.service.spec.ts:58` — `'rejects a second registration of the same entityType naming it, keeping the first'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-registry.service.spec.ts:66` — `'rejects a second registration of the same operator code naming it, keeping the first'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-built-in-operators.registration.spec.ts:36` — `'registers exactly the six built-in operators through the registrar token, once each'`
- `backend/src/@app/automation/shared/services/automation-rules-engine-built-in-operators.registration.spec.ts:50` — `'declares the value kind of each operator: none, a single value or a list'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:855` — `'holds the fixture entity with its fields, its actions and MOVE_TO_STATE'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:864` — `'persists the declared value types of the fields and the typed parameters of the actions'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:896` — `'holds only what an entity declared, with MOVE_TO_STATE only when it opted in'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:910` — `'registers the six built-in operators through the same path with their value kinds'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:928` — `'re-registering on a later boot creates nothing, keeps a client label and keeps dropped codes'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:999` — `'syncs the code-owned metadata on reboot without touching a label or a dropped code'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1059` — `'writes nothing to the catalog on a reboot when the metadata is unchanged'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1125` — `'fails the boot for the same entity type registered twice in one process'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1131` — `'fails the boot naming the entity and the code, before any write, on a duplicate field code'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1153` — `'rejects a consumer action that uses the reserved MOVE_TO_STATE code'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1173` — `it.each` `'exposes no create or delete operation for the %s catalog over GraphQL'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1187` — `'rejects a client that sends a value type, a line flag, a value kind or parameters, and keeps what the code wrote'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1255` — `it.each` `'exposes no REST route to %s/%s'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-011** — derogada por esta regla: los metadatos del código no incluían `isLine` ni `valueKind` y el operador no sincronizaba.
- **BR-AUTOMATION-RULES-ENGINE-006** — derogada antes por 011: el registro nunca actualizaba lo existente.
- **BR-AUTOMATION-RULES-ENGINE-005** — la consecuencia de conservar códigos que el código ya no declara.
- **BR-AUTOMATION-RULES-ENGINE-018** — lo que el motor hace con `isLine` en la evaluación (lo lee de la declaración en memoria, no de la fila que este registro escribe).
- **BR-AUTOMATION-RULES-ENGINE-023** — la guarda de condiciones lee el `valueKind` que este registro guarda.
- **BR-AUTOMATION-STATE-MACHINE-005** — mismo criterio de «asegurar sin sobrescribir» en el registro de la máquina de estados.
- **BR-AUTOMATION-STATE-MACHINE-006** — mismo criterio: el cliente no crea ni elimina máquinas ni categorías.

**Severidad `blocking`**: sobrescribir la etiqueta en cada arranque destruiría lo que edita el cliente; no reescribir los metadatos del código dejaría al cliente (y a la guarda de condiciones) ante un `valueKind`, un tipo de valor o unos parámetros que ya no existen; permitir que el cliente cree o borre filas rompería el vínculo entre catálogo e implementación en código (tablas nombran, código implementa).

**Diferencias título vs. código**: coincide. Matiz: el registro de un operador no usa transacción (es una sola fila). La inmutabilidad frente al cliente descansa en `excludedOperations`, `createOnly` y `readOnly` de las YAML, no en un guard escrito a mano. El e2e `:999` reescribe en reinicio solo `valueType` y `parameters`; la sincronización de `isLine` y de `valueKind` la cubren los tests unitarios del registrador.

---

### Derogación

Derogada el 2026-10-20 a partir del cambio archivado `openspec/changes/archive/2026-10-20-add-rules-engine-boolean-type/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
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
- **BR-AUTOMATION-RULES-ENGINE-002** — una regla sin condiciones (todas las celdas de condición ausentes) se cumple siempre.
- **BR-AUTOMATION-RULES-ENGINE-013** — el guardado completo es una transacción.
- **BR-AUTOMATION-RULES-ENGINE-014** — la prioridad que lleva cada regla generada.
- **BR-AUTOMATION-RULES-ENGINE-016** — la comparación de celdas para el permiso de filas incluye también `values`.
- **BR-AUTOMATION-RULES-ENGINE-022** y **BR-AUTOMATION-RULES-ENGINE-023** — las guardas de campo, de `value`/`values` y de tipo se aplican al guardar la definición, antes de generar nada.

**Severidad `blocking`**: si una regla, condición o acción pudiera escribirse por otra vía, dejaría de coincidir con las filas de su definición y el panel mostraría una configuración distinta de la que el evaluador ejecuta; si la lista no se copiara, una condición `IN` se evaluaría con una lista `null` y nunca coincidiría.

**Diferencias título vs. código**: coincide. Matiz: el plan copia `value` y `values` de la celda sin consultar el `valueKind` del operador; la coherencia la garantiza la validación previa (BR-022, BR-023), no el plan. La «puerta única» descansa en las `excludedOperations` de las YAML y en que los servicios de aplicación solo los llama el ejecutor del plan; no hay ningún guard que impida a otro código inyectar esos servicios.

---

## BR-AUTOMATION-RULES-ENGINE-022 — Los valores de condición, cada elemento de una lista de valores y los parámetros de acción se validan contra el tipo que declara el código antes de escribir; una lista vacía o con un elemento vacío se rechaza.

| Campo     | Valor                                                                                                |
| --------- | ---------------------------------------------------------------------------------------------------- |
| Estado    | `derogated`                                                                                             |
| Severidad | `blocking`                                                                                           |
| Origen    | `openspec/changes/archive/2026-10-20-add-rules-engine-line-fields-and-list-operators/proposal.md`    |
| Efecto en | automation/rules-engine-definition, -definition-column, -definition-cell                             |

### Enunciado

Sucesora de **BR-AUTOMATION-RULES-ENGINE-015**; todo lo que esa regla fijaba sigue vigente y los valores de una lista se juzgan elemento a elemento. Antes de la primera escritura, el guardado juzga el payload contra el catálogo: cada valor de una celda de condición, cada elemento de su lista `values` y cada parámetro de una celda de acción debe ajustarse al tipo que el código declaró para su campo o su parámetro (`TEXT`, `NUMBER`, `EMAIL_LIST`, `OPTIONS`, `REFERENCE`), a los valores permitidos de su columna (que en una columna `LIST` restringen cada elemento) y, en `OPTIONS` y `REFERENCE`, a un código que el resolvedor de opciones devuelva. Una lista vacía y una lista con un elemento vacío se rechazan. El primer incumplimiento se rechaza con una `BadRequestException` traducida que nombra la columna y, cuando aplica, el elemento, y no se escribe nada.

### Casos exhaustivos

| #  | Situación                                                                                              | Resultado                                                                                                                                                                                  |
| -- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1  | Celda de condición sobre campo `NUMBER` con un valor, o un elemento de lista, que no es un número finito | `automation.error.rulesEngineDefinitionValueNotNumber` (params `columnId`, `value` con el valor o el elemento)                                                                             |
| 2  | Celda de condición sobre campo `NUMBER` con un número finito (o una lista de ellos)                    | Procede                                                                                                                                                                                    |
| 3  | Columna `TEXT` o `NUMBER` con valores permitidos y celda con un valor, o un elemento, fuera de la lista | `automation.error.rulesEngineDefinitionValueNotAllowed` (params `columnId`, `value`)                                                                                                       |
| 4  | Celda de condición sobre campo `OPTIONS` o `REFERENCE` con un código, o un elemento, que el resolvedor del campo no devuelve | `automation.error.rulesEngineDefinitionValueUnknownOption`; el resolvedor se consulta por código, una comprobación por elemento                                              |
| 5  | Valor, o elemento de lista, de más de 255 caracteres                                                   | `automation.error.rulesEngineDefinitionValueTooLong` (param `max`)                                                                                                                         |
| 6  | Celda `LIST` con una lista ausente o vacía, o con un `value`; celda `SINGLE` o `NONE` con una lista no vacía; `values` que no es una lista (REST) | Lo rechaza la guarda de BR-023 (`rulesEngineConditionValuesRequired` / `...ValuesForbidden` / `...ValueRequired` / `...ValueForbidden`); aquí se reutiliza la misma función |
| 7  | Lista con un elemento vacío (`''`) entre otros, en un campo `TEXT`, `NUMBER` u `OPTIONS`                | `automation.error.rulesEngineDefinitionValueBlank` (param `columnId`); se comprueba antes que el tipo                                                                                     |
| 8  | Valores permitidos en una columna cuyo operador es `NONE` o cuyo campo es `OPTIONS` o `REFERENCE`       | `automation.error.rulesEngineDefinitionAllowedValuesForbidden` (en una columna `LIST` sí se admiten: restringen cada elemento)                                                             |
| 9  | Valores permitidos vacíos, con textos en blanco, repetidos o que no son texto                          | `automation.error.rulesEngineDefinitionAllowedValuesInvalid`                                                                                                                               |
| 10 | Parámetro requerido ausente (`undefined`, `null` o cadena vacía)                                       | `automation.error.rulesEngineDefinitionParameterRequired` (params `columnId`, `parameterCode`); un parámetro opcional ausente se omite                                                     |
| 11 | Clave de parámetro que el tipo de acción no declara                                                    | `automation.error.rulesEngineDefinitionParameterUnknown`                                                                                                                                   |
| 12 | Parámetro `TEXT` que no es una cadena                                                                  | `automation.error.rulesEngineDefinitionParameterInvalid` (param `type`)                                                                                                                    |
| 13 | Parámetro `NUMBER` que no es un número finito (un texto como `"3"` no vale)                            | `automation.error.rulesEngineDefinitionParameterInvalid`                                                                                                                                   |
| 14 | Parámetro `EMAIL_LIST` que no es una lista no vacía de correos válidos y distintos                     | `automation.error.rulesEngineDefinitionParameterInvalid`                                                                                                                                   |
| 15 | Parámetro `OPTIONS` o `REFERENCE` que no es texto o cuyo código el resolvedor no devuelve (incluido `stateCode` de `MOVE_TO_STATE`, cuyas opciones son los estados de la máquina) | `automation.error.rulesEngineDefinitionParameterInvalid` o `rulesEngineDefinitionParameterUnknownOption` |
| 16 | Parámetros de una celda de acción que no son un objeto                                                 | `automation.error.rulesEngineDefinitionParametersInvalid`                                                                                                                                  |
| 17 | Valor o `values` en una celda de acción, o parámetros en una celda de condición                        | `automation.error.rulesEngineDefinitionCellKindMismatch`                                                                                                                                   |
| 18 | Columna con campo, operador o tipo de acción inexistente o de otra entidad; referencias que no son de su tipo; tipo de columna cambiado respecto a lo guardado | `rulesEngineDefinitionColumnTargetUnknown` / `...ColumnKindMismatch` / `...ColumnKindChanged`                                                       |
| 19 | Celda de una columna que no es de esta definición, o dos celdas de una fila en la misma columna        | `rulesEngineDefinitionCellColumnUnknown` / `rulesEngineDefinitionCellDuplicated`                                                                                                           |
| 20 | Nombre en blanco o de más de 128 caracteres; id repetido entre columnas y filas                        | `rulesEngineDefinitionNameInvalid` / `rulesEngineDefinitionIdDuplicated`                                                                                                                   |
| 21 | Orden de las comprobaciones                                                                            | Primero todo lo que no necesita consultas; los resolvedores de opciones, que llegan a datos del consumidor, solo se consultan cuando el resto del payload es válido; se lanza el primer rechazo |
| 22 | El cliente (panel) valida lo que puede ver                                                             | `validateDraft` refleja estas comprobaciones, con `VALUES_REQUIRED` y `VALUE_BLANK` para las listas y cada elemento por las mismas comprobaciones de un valor, salvo la existencia de un código de opción, que decide solo el servidor |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:378` — `automationRulesEngineValidateDefinition` (con `@rule` en `:376`): nombre (`:382`), ids (`:390`), columnas (`:404`), celdas (`:411-440`) y al final las opciones (`:443-449`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:69` — `validateColumn`: destino existente y de la entidad, tipo fijo, valores permitidos (`:132`); prohibidos solo con operador `NONE` o campo con opciones (`:139`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:161` — `validateConditionCell`: guarda de BR-023 (`:181`); una lista se recorre elemento a elemento (`:192-207`), con el elemento vacío rechazado en `:195`; un valor único en `:209`.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:214` — `validateConditionValue`: longitud (`:220`), `NUMBER` (`:228`), valores permitidos (`:236`), opciones, una comprobación pendiente por valor o elemento (`:248`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:262` — `validateActionCell`: `value` o `values` en una celda de acción (`:269`), objeto (`:281`), parámetro desconocido (`:291`), requerido (`:301`), tipo (`:324`: `TEXT` `:325`, `NUMBER` `:330`, `EMAIL_LIST` `:335`, `OPTIONS`/`REFERENCE` `:345`).
- `backend/src/@app/automation/shared/services/automation-rules-engine-definition-catalog.service.ts:47` — lee los campos, operadores (con su `valueKind`, `:90`) y tipos de acción del payload y construye `findOptionCodes` (`:115`), que pregunta al resolvedor por código; `resolverOf` (`:140`) resuelve el de un campo, el de un parámetro o los estados de `MOVE_TO_STATE` (`:168`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-condition-guard.function.ts:26` — guarda compartida con BR-023.
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.ts:106` — la validación corre antes del primer escrito.
- `backend/src/i18n/en/automation.json:14-18` y `:40` — claves traducidas de la guarda y `rulesEngineDefinitionValueBlank` (el resto, `rulesEngineDefinition*`, en el mismo fichero); también en `es/automation.json`.
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.ts:543` — `validateDraft`, la comprobación del cliente; `conditionCellIssue` (`:474`) y `conditionValueIssue` (`:454`) aplican las mismas comprobaciones a un valor y a cada elemento; `canRestrictValues` (`:420`).

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:131` — `'accepts a valid definition'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:137` — `'rejects a blank name and a name longer than 128 characters'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:229` — `'rejects allowed values on an operator that takes no value'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:238` — `'rejects allowed values on an OPTIONS or REFERENCE field'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:250` — `'rejects allowed values that are empty, blank or duplicated'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:268` — `'accepts allowed values on a column of a LIST operator: only NONE forbids them'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:393` — `'accepts a list of values for a LIST operator'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:445` — `'rejects an element longer than the stored column, naming column and element'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:453` — `it.each` `'rejects an empty element in the values of a %s field, naming the column'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:466` — `'rejects an element that is not a number for a NUMBER field, naming it'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:477` — `'rejects an element outside the allowed values of the column, naming it'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:491` — `'checks every OPTIONS element against the resolver, one check each'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:510` — `'checks every REFERENCE element against the resolver'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:520` — `'rejects a value that is not a number for a NUMBER field'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:540` — `'accepts a finite number for a NUMBER field'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:550` — `'rejects a value outside the allowed list, naming the column and the value'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:571` — `'rejects a value longer than the stored column'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:578` — `'checks an OPTIONS or REFERENCE value against the field resolver, by code'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:599` — `'rejects values in an action cell'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:619` — `'rejects a missing required parameter'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:638` — `'rejects an unknown parameter key'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:650` — `'rejects parameters that are not an object'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:670` — `'requires a NUMBER parameter to be a finite number'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:680` — `'requires a TEXT parameter to be a string'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:688` — `'rejects an invalid email, naming the parameter'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:696` — `'rejects an email list that is empty, duplicated, not an array or holds a non-string'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:723` — `'rejects a REFERENCE code the resolver does not return'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:746` — `'asks the resolvers nothing before the cheap checks have passed'`
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.spec.ts:364` — `'rejects an invalid payload with a translated 400 before the first write'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1715` — `'rejects a LIST operator filled with an empty values list and persists nothing'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1735` — `'rejects a value outside the allowed values of its column'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1745` — `'rejects a condition value that is not an option of an OPTIONS field'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1755` — `it.each` `'rejects %s in an action cell'` (correo inválido, texto donde se espera un número, parámetro requerido ausente, parámetro desconocido, código de referencia desconocido, código de estado desconocido)
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:603` — `describe('validateDraft')`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:786` — `'should require at least one element, an absent list and an empty one both counting'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:794` — `'should reject an empty element inside a non-empty list'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:818` — `'should reject an element outside the allowed values of its column'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:1178` — `'should allow a restriction for a list operator, where it limits each element'` (en `describe('canRestrictValues')`, `:1172`)

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-015** — derogada por esta regla: validaba un único `value` por celda.
- **BR-AUTOMATION-RULES-ENGINE-023** — la guarda de campo de la entidad y de `value` / `values` según `valueKind`; este guardado la reutiliza y añade la comprobación de tipos.
- **BR-AUTOMATION-RULES-ENGINE-020** — los tipos de valor, los `valueKind` y los parámetros que declara el código y que el registro guarda en el catálogo.
- **BR-AUTOMATION-RULES-ENGINE-021** — las celdas validadas son las que generan condiciones y acciones.
- **BR-AUTOMATION-RULES-ENGINE-013** — nada se escribe si falla alguna comprobación.
- **BR-AUTOMATION-RULES-ENGINE-005** — lo que ocurre en evaluación si el código deja de registrar un campo o una acción tras guardar.

**Severidad `blocking`**: un valor de tipo equivocado (un texto en un `NUMBER`, un correo mal formado, un código de opción inexistente, un elemento vacío en una lista) se guardaría sin que ninguna clave foránea lo impida y fallaría en cada evaluación, o nunca casaría, o enviaría la acción a un destinatario inválido.

**Diferencias título vs. código**: coincide. Matiz: los valores y parámetros se guardan como códigos, y la existencia de un código de opción se comprueba solo al guardar: si después desaparece de las opciones del consumidor, la regla ya guardada no se revalida. En una lista `OPTIONS` o `REFERENCE` los códigos se teclean como fichas y se validan en el servidor. La comprobación de tipos vive en el guardado de la definición; no existe en otra vía de escritura porque no hay otra (BR-021).

---

### Derogación

Derogada el 2026-10-20 a partir del cambio archivado `openspec/changes/archive/2026-10-20-add-rules-engine-boolean-type/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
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

## BR-AUTOMATION-RULES-ENGINE-025 — Sustituye a BR-AUTOMATION-RULES-ENGINE-022: Los valores de condición, cada elemento de una lista de valores y los parámetros de acción se validan contra el tipo que declara el código antes de escribir; un valor `BOOLEAN` solo puede ser `true` o `false`, y una lista vacía o con un elemento vacío se rechaza.

| Campo | Valor |
| --- | --- |
| Estado | `derogated` |
| Severidad | `blocking` |
| Origen | openspec/changes/archive/2026-10-20-add-rules-engine-boolean-type/proposal.md (Backlog T-298); sustituye a BR-AUTOMATION-RULES-ENGINE-022 |
| Efecto en | automation/rules-engine-definition, -definition-column, -definition-cell |

### Enunciado

Sucesora de **BR-AUTOMATION-RULES-ENGINE-022**; todo lo que esa regla fijaba sigue vigente y los tipos de valor de campo incluyen `BOOLEAN`. Antes de la primera escritura, el guardado juzga el payload contra el catálogo: cada valor de una celda de condición, cada elemento de su lista `values` y cada parámetro de una celda de acción debe ajustarse al tipo que el código declaró para su campo (`TEXT`, `NUMBER`, `OPTIONS`, `REFERENCE`, `BOOLEAN`) o para su parámetro (`TEXT`, `NUMBER`, `EMAIL_LIST`, `OPTIONS`, `REFERENCE`; `BOOLEAN` no es un tipo de parámetro), a los valores permitidos de su columna (solo en campos `TEXT` y `NUMBER`; en una columna `LIST` restringen cada elemento) y, en `OPTIONS` y `REFERENCE`, a un código que el resolvedor de opciones devuelva. Un valor `BOOLEAN` solo puede ser `true` o `false`, exactos y en minúsculas. Una lista vacía y una lista con un elemento vacío se rechazan. El primer incumplimiento se rechaza con una `BadRequestException` traducida que nombra la columna y, cuando aplica, el elemento, y no se escribe nada.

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
| 14 | Parámetro `TEXT` que no es una cadena | `automation.error.rulesEngineDefinitionParameterInvalid` (param `type`) |
| 15 | Parámetro `NUMBER` que no es un número finito (un texto como `"3"` no vale) | `automation.error.rulesEngineDefinitionParameterInvalid` |
| 16 | Parámetro `EMAIL_LIST` que no es una lista no vacía de correos válidos y distintos | `automation.error.rulesEngineDefinitionParameterInvalid` |
| 17 | Parámetro de acción de tipo `BOOLEAN` | No existe: `BOOLEAN` es solo tipo de campo, el registro de BR-024 rechaza un parámetro así al arrancar y este guardado no tiene comprobación para él |
| 18 | Parámetro `OPTIONS` o `REFERENCE` que no es texto o cuyo código el resolvedor no devuelve (incluido `stateCode` de `MOVE_TO_STATE`, cuyas opciones son los estados de la máquina) | `automation.error.rulesEngineDefinitionParameterInvalid` o `rulesEngineDefinitionParameterUnknownOption` |
| 19 | Parámetros de una celda de acción que no son un objeto | `automation.error.rulesEngineDefinitionParametersInvalid` |
| 20 | Valor o `values` en una celda de acción, o parámetros en una celda de condición | `automation.error.rulesEngineDefinitionCellKindMismatch` |
| 21 | Columna con campo, operador o tipo de acción inexistente o de otra entidad; referencias que no son de su tipo; tipo de columna cambiado respecto a lo guardado | `rulesEngineDefinitionColumnTargetUnknown` / `...ColumnKindMismatch` / `...ColumnKindChanged` |
| 22 | Celda de una columna que no es de esta definición, o dos celdas de una fila en la misma columna | `rulesEngineDefinitionCellColumnUnknown` / `rulesEngineDefinitionCellDuplicated` |
| 23 | Nombre en blanco o de más de 128 caracteres; id repetido entre columnas y filas | `rulesEngineDefinitionNameInvalid` / `rulesEngineDefinitionIdDuplicated` |
| 24 | Orden de las comprobaciones | Primero todo lo que no necesita consultas, columnas antes que celdas (el tipo del operador de BR-026 se juzga ya en la columna); los resolvedores de opciones, que llegan a datos del consumidor, solo se consultan cuando el resto del payload es válido; se lanza el primer rechazo |
| 25 | El cliente (panel) valida lo que puede ver | `validateDraft` refleja estas comprobaciones, con `VALUES_REQUIRED` y `VALUE_BLANK` para las listas, `VALUE_NOT_BOOLEAN` para un valor `BOOLEAN` y cada elemento por las mismas comprobaciones de un valor, salvo la existencia de un código de opción, que decide solo el servidor |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:403` — `automationRulesEngineValidateDefinition` (con `@rule` en `:401`): nombre (`:407`), ids (`:415`), columnas (`:429`), celdas (`:436-466`) y al final las opciones (`:468-474`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:75` — `validateColumn` (con `@rule` en `:74`): destino existente y de la entidad (`:123-132`), tipo fijo; valores permitidos solo con operador que toma valor y campo `TEXT` o `NUMBER` (`:147-160`), no vacíos, no en blanco y distintos (`:162-173`). La comprobación del tipo del operador (`:135`) es de BR-026.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:176` — `validateConditionCell`: guarda de BR-023 (`:196`); una lista se recorre elemento a elemento (`:207-222`), con el elemento vacío rechazado en `:210`; un valor único en `:224`.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:230` — `validateConditionValue` (con `@rule` en `:229`): longitud (`:236`), `NUMBER` (`:244`), `BOOLEAN` solo `true` o `false` (`:252-259`), valores permitidos (`:261-271`), opciones, una comprobación pendiente por valor o elemento (`:273-284`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.ts:287` — `validateActionCell`: `value` o `values` en una celda de acción (`:294`), objeto (`:306`), parámetro desconocido (`:316`), requerido (`:326-340`), tipo (`:349`: `TEXT` `:350`, `NUMBER` `:355`, `EMAIL_LIST` `:360`, `OPTIONS`/`REFERENCE` `:370`; sin caso `BOOLEAN`).
- `backend/src/@app/automation/shared/services/automation-rules-engine-definition-catalog.service.ts:47` — lee los campos, operadores (con su `valueKind`, `:90`, y sus `valueTypes`, `:91`) y tipos de acción del payload y construye `findOptionCodes` (`:116`), que pregunta al resolvedor por código; `resolverOf` (`:141`) resuelve el de un campo, el de un parámetro o los estados de `MOVE_TO_STATE` (`:164`).
- `backend/src/@app/automation/shared/functions/automation-rules-engine-condition-guard.function.ts:26` — guarda compartida con BR-023.
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.ts:106` — la validación corre antes del primer escrito.
- `backend/src/i18n/en/automation.json:15-18` y `:34-35`, `:39-44` — claves traducidas de la guarda y de los valores, con `rulesEngineDefinitionValueNotBoolean` en `:41` y `rulesEngineDefinitionValueBlank` en `:42`; también en `es/automation.json` y en `frontend/public/i18n/automation/{en,es}.json` (`:113` para `ValueNotBoolean`).
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.ts:579` — `validateDraft`, la comprobación del cliente; `conditionCellIssue` (`:510`) y `conditionValueIssue` (`:485`, con `VALUE_NOT_BOOLEAN` en `:499`) aplican las mismas comprobaciones a un valor y a cada elemento; `allowedValuesIssue` (`:458`) y `canRestrictValues` (`:451`, solo `TEXT` y `NUMBER`).
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.ts:313` — `conditionControlKind`: un campo `BOOLEAN` con un operador de un valor usa el control sí/no (`:326`); su celda lo emite como `true` o `false` (`frontend/src/app/domains/admin/apps/automation/rules-engine-definition/ui/rules-engine-definition-cell.component.ts:154`).

### Tests

- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:157` — `'accepts a valid definition'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:164` — `'rejects a blank name and a name longer than 128 characters'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:255` — `'rejects allowed values on an operator that takes no value'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:264` — `'rejects allowed values on an OPTIONS or REFERENCE field'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:318` — `'rejects allowed values on a BOOLEAN column: its field takes no free value'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:276` — `'rejects allowed values that are empty, blank or duplicated'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:294` — `'accepts allowed values on a column of a LIST operator: only NONE forbids them'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:487` — `'accepts a list of values for a LIST operator'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:539` — `'rejects an element longer than the stored column, naming column and element'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:547` — `it.each` `'rejects an empty element in the values of a %s field, naming the column'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:560` — `'rejects an element that is not a number for a NUMBER field, naming it'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:571` — `'rejects an element outside the allowed values of the column, naming it'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:585` — `'checks every OPTIONS element against the resolver, one check each'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:604` — `'checks every REFERENCE element against the resolver'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:614` — `'rejects a value that is not a number for a NUMBER field'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:634` — `'accepts a finite number for a NUMBER field'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:668` — `'rejects a value outside the allowed list, naming the column and the value'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:689` — `'rejects a value longer than the stored column'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:696` — `'checks an OPTIONS or REFERENCE value against the field resolver, by code'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:644` — `it.each` `'accepts the BOOLEAN value %j'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:654` — `it.each` `'rejects the BOOLEAN value %j, naming column and value'` (`yes`, `1`, `TRUE`, `False`, ` true`)
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:717` — `'rejects values in an action cell'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:737` — `'rejects a missing required parameter'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:756` — `'rejects an unknown parameter key'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:768` — `'rejects parameters that are not an object'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:788` — `'requires a NUMBER parameter to be a finite number'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:798` — `'requires a TEXT parameter to be a string'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:806` — `'rejects an invalid email, naming the parameter'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:814` — `'rejects an email list that is empty, duplicated, not an array or holds a non-string'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:841` — `'rejects a REFERENCE code the resolver does not return'`
- `backend/src/@app/automation/shared/functions/automation-rules-engine-definition-validation.function.spec.ts:864` — `'asks the resolvers nothing before the cheap checks have passed'`
- `backend/src/@app/automation/rules-engine-definition/application/save/automation-save-rules-engine-definition.handler.spec.ts:366` — `'rejects an invalid payload with a translated 400 before the first write'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1728` — `'rejects a LIST operator filled with an empty values list and persists nothing'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1748` — `'rejects a value outside the allowed values of its column'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1758` — `'rejects a condition value that is not an option of an OPTIONS field'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:1790` — `it.each` `'rejects %s in an action cell'` (correo inválido, texto donde se espera un número, parámetro requerido ausente, parámetro desconocido, código de referencia desconocido, código de estado desconocido)
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:678` — `describe('validateDraft')`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:907` — `'should require at least one element, an absent list and an empty one both counting'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:915` — `'should reject an empty element inside a non-empty list'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:939` — `'should reject an element outside the allowed values of its column'`
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:1330` — `'should allow a restriction for a list operator, where it limits each element'` (en `describe('canRestrictValues')`, `:1324`)
- `frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.derive.spec.ts:831` — `'should accept only true or false for a BOOLEAN field'`

### Reglas relacionadas

- **BR-AUTOMATION-RULES-ENGINE-022** — derogada por esta regla: los tipos de valor de campo no incluían `BOOLEAN`.
- **BR-AUTOMATION-RULES-ENGINE-015** — derogada antes por 022: validaba un único `value` por celda.
- **BR-AUTOMATION-RULES-ENGINE-023** — la guarda de campo de la entidad y de `value` / `values` según `valueKind`; este guardado la reutiliza y añade la comprobación de tipos.
- **BR-AUTOMATION-RULES-ENGINE-026** — regla hermana del mismo guardado: la columna solo usa un operador que declara el tipo de su campo, y se juzga antes que los valores de sus celdas.
- **BR-AUTOMATION-RULES-ENGINE-024** — los tipos de valor, los `valueKind`, los `valueTypes` y los parámetros que declara el código y que el registro guarda en el catálogo.
- **BR-AUTOMATION-RULES-ENGINE-021** — las celdas validadas son las que generan condiciones y acciones.
- **BR-AUTOMATION-RULES-ENGINE-013** — nada se escribe si falla alguna comprobación.
- **BR-AUTOMATION-RULES-ENGINE-005** — lo que ocurre en evaluación si el código deja de registrar un campo o una acción tras guardar.

**Severidad `blocking`**: un valor de tipo equivocado (un texto en un `NUMBER`, un correo mal formado, un código de opción inexistente, un elemento vacío en una lista, un `yes` donde el evaluador espera `true`) se guardaría sin que ninguna clave foránea lo impida y fallaría en cada evaluación, o nunca casaría, o enviaría la acción a un destinatario inválido.

**Diferencias título vs. código**: coincide. Matiz: los valores y parámetros se guardan como códigos, y la existencia de un código de opción se comprueba solo al guardar: si después desaparece de las opciones del consumidor, la regla ya guardada no se revalida. En una lista `OPTIONS` o `REFERENCE` los códigos se teclean como fichas y se validan en el servidor. La comprobación de tipos vive en el guardado de la definición; no existe en otra vía de escritura porque no hay otra (BR-021). Una regla guardada con `true` o `false` sobre un campo que antes era `TEXT` u `OPTIONS` conserva su resultado: el evaluador compara la forma textual del hecho.

---

### Derogación

Derogada el 2026-10-20 a partir del cambio archivado `openspec/changes/archive/2026-10-20-add-multiline-text-rules-engine-parameter/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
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
- **BR-AUTOMATION-RULES-ENGINE-002** — el orden es semántico porque cada regla se evalúa tras las acciones de las anteriores; el corte solo quita las reglas posteriores, no cambia cómo se procesa una regla alcanzada.
- **BR-AUTOMATION-RULES-ENGINE-003** — la memoria de hechos se vacía tras la regla que cortó si ejecutó alguna acción; después ninguna regla la lee.
- **BR-AUTOMATION-RULES-ENGINE-004** — una acción fallida se deshace sola y no termina la evaluación por sí misma; lo que la termina es la marca de una regla cumplida, haya fallado o no.
- **BR-AUTOMATION-RULES-ENGINE-008** — la pasada es única y una re-evaluación vuelve a ejecutar las acciones de las reglas que se cumplen y que la evaluación alcanza; esta regla fija hasta dónde alcanza.
- **BR-AUTOMATION-RULES-ENGINE-014** — la prioridad derivada en dos niveles es la que hace que el corte cruce las definiciones de la entidad.
- **BR-AUTOMATION-RULES-ENGINE-018** — un campo de línea se evalúa posición a posición; si la regla marcada se cumple por una posición, corta igual.
- **BR-AUTOMATION-RULES-ENGINE-028** — de dónde sale la marca: se declara en la fila y el guardado la copia a la regla.

**Severidad `blocking`**: el orden decide qué efectos ve cada regla posterior y la marca decide cuáles se ejecutan; si el corte no ocurriera, una regla que retiene un elemento no impediría que las posteriores (un envío de correo, por ejemplo) actuaran sobre él, y si el corte dependiera del resultado de las acciones, un fallo transitorio de la acción de retención dejaría actuar a las reglas posteriores sin ningún error visible.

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
