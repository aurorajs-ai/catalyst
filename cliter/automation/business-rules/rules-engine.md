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
last_updated: 2026-10-07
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
  - cliter/automation/rules-engine-*.aurora.yaml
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
| Estado    | `active`                                                               |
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

- **BR-AUTOMATION-RULES-ENGINE-001** — el orden por prioridad que hace semántico este procesado.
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
| 5 | Acción `MOVE_TO_STATE` en una entidad cuya declaración no enlaza `stateMachine`    | Mismo caso que 4: se informa como tipo de acción no inscrito                                                         |
| 6 | Resolutor de un campo inscrito que lanza                                           | Condición `error` con `FACT_RESOLUTION_FAILED` (no es un código no inscrito, pero sigue el mismo principio de error explícito) |
| 7 | `evaluate` con un `entityType` que ninguna inscripción declaró                     | Lanza `Error` (`Rules engine entity "X" is not registered in this process`) sin abrir transacción ni cargar reglas  |
| 8 | Código no inscrito que una acción de la misma regla no usa                         | No afecta: solo se informa la condición o la acción que lo referencia                                                |

### Implementa

- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:131` — condición con campo no inscrito: `FIELD_NOT_REGISTERED`.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:138` — condición con operador no inscrito: `OPERATOR_NOT_REGISTERED`, antes de resolver el hecho.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:179` — acción con tipo no inscrito: `failed` con `ACTION_TYPE_NOT_REGISTERED` y `continue` con la siguiente.
- `backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:151` — resolutor que lanza: `FACT_RESOLUTION_FAILED`.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:47` — `entityType` no inscrito: lanza antes de cargar nada.
- `backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-evaluator.adapter.ts:115` — `MOVE_TO_STATE` solo existe como acción si la entidad enlazó `stateMachine`; si no, devuelve `undefined`.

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
| Estado    | `active`                                                               |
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
- `backend/src/@app/automation/rules-engine-condition/application/update/automation-update-rules-engine-condition-by-id.handler.ts:54` — superpone el payload a lo persistido (`fieldId`, `operatorId`, `value`) y llama a la guarda (`:62`) antes de escribir.
- `backend/src/@app/automation/rules-engine-action/application/create/automation-create-rules-engine-action.handler.ts:38` — compara `entityId` del tipo de acción con el de la regla; rechazo en `:43`.
- `backend/src/@app/automation/rules-engine-action/application/update/automation-update-rules-engine-action-by-id.handler.ts:47` — misma comprobación sobre el tipo resultante; rechazo en `:52`.
- `backend/src/@app/automation/shared/functions/automation-state-machine-bad-request.function.ts:12` — construye la `BadRequestException` con `statusCode`, `translation` y `params`.
- `backend/src/i18n/en/automation.json:14` (y `es/automation.json`) — claves traducidas de los cuatro rechazos.
- `cliter/automation/rules-engine-condition.aurora.yaml:35` y `rules-engine-action.aurora.yaml:35` — `ruleId` `createOnly`.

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

**Severidad `blocking`**: una condición sobre un campo de otra entidad o una acción de otro tipo se guardaría sin que ninguna clave foránea lo impida y fallaría después en cada evaluación; un valor mal formado cambia el significado de la condición.

**Diferencias título vs. código**: la regla se impone en los handlers (create y update), no en la base de datos; el registro del catálogo y cualquier escritura directa por servicios no pasan por ellos. Los casos 12 y 13 salen del código y las YAML, no tienen test propio.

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

- **BR-AUTOMATION-RULES-ENGINE-001** — qué reglas y en qué orden se ejecutan en cada pasada.
- **BR-AUTOMATION-RULES-ENGINE-002** — una regla posterior sí ve los efectos de las anteriores; una anterior no se reevalúa.
- **BR-AUTOMATION-RULES-ENGINE-003** — la memoria de hechos se vacía tras actuar, pero eso no reabre reglas ya evaluadas.

**Severidad `blocking`**: reevaluar reglas o encadenar evaluaciones podría ciclar o duplicar efectos (envíos, movimientos de estado) sin que el consumidor lo controlara; que el motor deduplicara en silencio negaría la re-evaluación manual que el consumidor decide pedir.

**Diferencias título vs. código**: el título afirma que «el motor no guarda historial»; es cierto del propio motor (no hay tabla de ejecuciones). Los casos 4, 6 y 7 son ausencias de mecanismo: se derivan del código del run y del adaptador, y solo el 3 y el 1/2 tienen test.

## BR-AUTOMATION-RULES-ENGINE-009 — La acción pasar a estado X usa una transición automática de la máquina de estados y no hace nada si el elemento ya está en X.

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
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
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/add-rules-engine-decision-tables/proposal.md`        |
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
- `cliter/automation/rules-engine-entity.aurora.yaml:63`, `rules-engine-field.aurora.yaml:85`, `rules-engine-operator.aurora.yaml:64` y `rules-engine-action-type.aurora.yaml:79` — `excludedOperations`: `create` (capas `api` y `ui`), `delete`, `deleteById`, `update` y demás; solo queda `updateById`.
- `cliter/automation/rules-engine-entity.aurora.yaml:34`, `rules-engine-field.aurora.yaml:32` y `:49`, `rules-engine-action-type.aurora.yaml:32` y `:49`, `rules-engine-operator.aurora.yaml:33` — `createOnly`: identificadores fijados al crear.
- `cliter/automation/rules-engine-field.aurora.yaml:66`, `rules-engine-action-type.aurora.yaml:61` y `rules-engine-operator.aurora.yaml:46` — `readOnly` de `valueType`, `parameters` y `requiresValue`: solo los escribe el registro.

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
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:512` — `'holds the fixture entity with its fields, its actions and MOVE_TO_STATE'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:521` — `'persists the declared value types of the fields and the typed parameters of the actions'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:553` — `'holds only what an entity declared, with MOVE_TO_STATE only when it opted in'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:567` — `'registers the four PRD operators through the same path with their value flags'`
- `backend/test/acceptance/fixture/rules-engine-capability.e2e-spec.ts:578` — `'re-registering on a later boot creates nothing, keeps a client label and keeps dropped codes'`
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
