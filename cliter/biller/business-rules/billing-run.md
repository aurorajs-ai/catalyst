---
bounded_contexts:
  - biller
aggregates:
  - biller/billing-run
  - biller/billing-period
  - biller/billing-run-error
  - biller/billing-run-stage
last_updated: 2026-09-05
keywords:
  - ejecución de facturación
  - billing run
  - registro de periodo
  - period registry
  - una ejecución vigente por periodo
  - periodo ya facturado
  - reintento por cliente
  - parámetros congelados
  - frozen parameters
paths:
  - cliter/biller/billing-run.aurora.yaml
  - cliter/biller/billing-period.aurora.yaml
  - backend/src/@app/biller/billing-run/application/launch-billing-run/biller-launch-billing-run-billing-run.handler.ts
  - backend/src/@app/biller/billing-run/application/retry-billing-run-customer/biller-retry-billing-run-customer-billing-run.handler.ts
  - backend/src/@app/biller/billing-run/application/cancel-billing-run/biller-cancel-billing-run-billing-run.handler.ts
  - backend/src/@app/biller/billing-run/application/workers/biller-sync-worker.ts
  - backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts
  - backend/src/@app/biller/billing-run/shared/services/biller-billing-run-rollup.service.ts
  - backend/src/@app/biller/billing-run/shared/services/biller-billing-parameter-reader.service.ts
---

# Reglas de Billing Run (biller)

> **Glosario**:
>
> - **Ejecución (`billing run`)**: una facturación de un periodo, de principio a fin. Es la unidad
>   de ejecución: todo lo que produce esa facturación — etapas, facturas, errores, remesa — lleva su
>   identificador.
> - **Registro de periodo (`billing-period`)**: una fila por periodo que actúa como cerrojo. Tenerla
>   significa "este periodo está tomado"; tener además `billedAt` significa "ya se facturó".
> - **Parámetros congelados**: los valores de configuración (redondeo de IVA, días de vencimiento,
>   formato del número de factura, base de prorrateo) se copian sobre la ejecución al lanzarla, para
>   que cambiarlos después no altere lo que aquella ejecución ya calculó.
> - **Vigente**: la ejecución que ahora mismo tiene tomado el periodo, esté todavía en curso o ya
>   completada. Una ejecución `FAILED` o `CANCELLED` no es vigente: soltó el registro de periodo.
> - **Dead-letter (agotar los reintentos)**: cuando un trabajo falla y ya no le quedan intentos, la
>   cola deja de reintentarlo. Solo entonces el fallo se considera definitivo y se registra.

> **Estados de los agregados involucrados**:
>
> | Agregado    | Estados                                                                                          |
> | ----------- | ------------------------------------------------------------------------------------------------ |
> | BillingRun  | `CREATED`, `VALIDATING`, `IN_PROGRESS`, `COMPLETED`, `COMPLETED_WITH_ERRORS`, `FAILED`, `CANCELLED` |

---

## Cascadas que afectan a este agregado

- ← **BR-BILLER-008** (vive en [`customer.md`](./customer.md)): el interruptor de simulación de un
  cliente hace fallar su trabajo y arrastra la ejecución a `COMPLETED_WITH_ERRORS`.
- ← **BR-BILLER-013** (vive en [`billing-run-stage.md`](./billing-run-stage.md)): los contadores por
  etapa son lo que decide cuándo esta ejecución puede darse por cerrada.
- ← **BR-BILLER-014**, **BR-BILLER-015**, **BR-BILLER-016**, **BR-BILLER-017** (viven en
  [`invoice.md`](./invoice.md)): lo que la ejecución produce, y lo que deja de producir.
- → **BR-BILLER-018** (vive en [`charge.md`](./charge.md)): anular una ejecución devuelve a
  pendientes los cargos que había consumido.

---

## BR-BILLER-009 — Una ejecución vigente por periodo: el registro de periodo se toma al lanzar y solo se libera al fallar o al anular

| Campo      | Valor                                                                            |
| ---------- | -------------------------------------------------------------------------------- |
| Estado     | `active`                                                                         |
| Severidad  | `blocking`                                                                       |
| Origen     | `openspec/changes/archive/2026-09-05-add-biller-billing-run-pipeline/proposal.md` |
| Trigger en | biller/billing-run (lanzar, fallar, anular)                                      |
| Efecto en  | biller/billing-period (fila del registro, `currentBillingRunId`, `billedAt`)      |

### Enunciado

Un periodo tiene como mucho una ejecución vigente a la vez: al lanzar se crea, en la misma
transacción que la ejecución, la fila del registro de periodo, cuya columna `period` es única. Esa
fila solo se libera cuando la ejecución falla o cuando se anula el mes; una ejecución que completa
la deja en su sitio, marcada como facturada.

### Diagrama de cascada

```
lanzar(periodo)
  |
  +--> ya existe fila de registro --> se rechaza; no se crea segunda ejecucion
  |
  v  periodo libre
una transaccion: billing-run (CREATED) + billing-period (billedAt = null)
  |
  +--> la ejecucion COMPLETA --> billing-period sigue ahi, billedAt sellado
  +--> la ejecucion FALLA     --> billing-period borrado; el periodo queda libre
  +--> se ANULA el mes        --> billing-period borrado; el periodo queda libre
```

### Casos exhaustivos

| # | Estado del periodo al lanzar                                     | Resultado                                                                                                                                       |
| - | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1 | Sin fila de registro (periodo libre)                              | Se crean la ejecución en `CREATED` y la fila del registro con `billedAt: null`, **en una sola transacción**, y se encola el trabajo `sync`      |
| 2 | Con fila de registro y `billedAt` nulo (una ejecución en curso)   | Se rechaza con un conflicto que nombra el periodo y dice que ya hay una ejecución en curso; no se crea una segunda ejecución                    |
| 3 | Con fila de registro y `billedAt` sellado (periodo ya facturado)  | Se rechaza con un mensaje **distinto** del anterior: el periodo ya está facturado y hay que borrarlo antes (ver BR-BILLER-010)                  |
| 4 | Dos lanzamientos simultáneos sobre un periodo libre               | Solo uno crea la ejecución; el otro choca contra el índice único de `period` y se rechaza. El índice único es el control de concurrencia real, no la lectura previa |
| 5 | La ejecución alcanza `FAILED`                                     | La fila del registro se borra en la **misma transacción** que sella el estado `FAILED`, el periodo no queda marcado como facturado y un nuevo lanzamiento se acepta |
| 6 | La ejecución alcanza `COMPLETED` o `COMPLETED_WITH_ERRORS`        | La fila del registro **se conserva**, con `billedAt` sellado. El periodo sigue tomado                                                            |
| 7 | Se anula el mes (ver BR-BILLER-018)                               | La fila del registro se borra dentro de la transacción de anulación; la ejecución queda `CANCELLED` en el histórico y el periodo vuelve a estar libre |

### Implementa

- `cliter/biller/billing-period.aurora.yaml:26-31` — `period` con `index: unique`: la descripción
  del propio campo declara que ese índice **es** el control de concurrencia del caso 4.
- `backend/src/@app/biller/billing-period/infrastructure/drizzle/biller-drizzle-billing-period.schema.ts:21` —
  el índice único `biller_billing_period_period` que materializa lo anterior en base de datos.
- `backend/src/@app/biller/billing-run/application/launch-billing-run/biller-launch-billing-run-billing-run.handler.ts:54-57` —
  lectura previa del registro de periodo.
- `backend/src/@app/biller/billing-run/application/launch-billing-run/biller-launch-billing-run-billing-run.handler.ts:59-68` —
  las dos negativas distintas: "ya en curso" (`billedAt` nulo) y "ya facturado" (casos 2 y 3).
- `backend/src/@app/biller/billing-run/application/launch-billing-run/biller-launch-billing-run-billing-run.handler.ts:72-104` —
  la transacción única que crea la ejecución y la fila del registro (caso 1).
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-rollup.service.ts:99-104` —
  el único sitio de todo el flujo que sella `billedAt` sobre la fila del registro (caso 6).
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-rollup.service.ts:114-136` —
  `failRun`: estado `FAILED` y borrado de la fila del registro dentro de la misma transacción (caso 5).
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-rollup.service.ts:110-112` —
  la guarda que hace `failRun` idempotente: una ejecución ya terminal no vuelve a soltar nada.
- `backend/src/@app/biller/billing-run/application/cancel-billing-run/biller-cancel-billing-run-billing-run.handler.ts:120-124` —
  el borrado de la fila del registro al anular el mes (caso 7).

### Tests

- `backend/src/@app/biller/billing-run/application/launch-billing-run/biller-launch-billing-run-billing-run.handler.spec.ts:44` —
  `'creates the run and the period-registry row in ONE transaction and enqueues the sync job, for a free period'`.
- `backend/src/@app/biller/billing-run/application/launch-billing-run/biller-launch-billing-run-billing-run.handler.spec.ts:61` —
  `'refuses a period with a registry row whose billedAt is null — "already in progress" — and creates nothing'`.
- `backend/src/@app/biller/billing-run/application/launch-billing-run/biller-launch-billing-run-billing-run.handler.spec.ts:72` —
  `'refuses a period with billedAt set — "already billed" — with a DIFFERENT message than the in-progress refusal'`.
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-rollup.service.spec.ts:205` —
  `'moves the run to FAILED with the given reason and releases its period-registry row, in one transaction'`.
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-rollup.service.spec.ts:112` —
  `'stamps billedAt on the period-registry row when the run reaches COMPLETED'`.
- `backend/src/@app/biller/billing-run/application/cancel-billing-run/biller-cancel-billing-run-billing-run.handler.spec.ts:73` —
  `'clears billedAt on the charges the run consumed, sets the run CANCELLED, and releases the period registry row'`.

El caso 4 (dos lanzamientos simultáneos) no tiene test: reproducirlo exige dos conexiones reales
compitiendo contra el índice único, y la suite es de tests unitarios con dobles. Lo que sí está
verificado es el mecanismo del que depende — el índice único existe en el esquema Drizzle.

### Reglas relacionadas

- **BR-BILLER-010** — el caso 3 de esta regla es su enunciado.
- **BR-BILLER-018** — el caso 7: anular el mes es lo que libera el periodo y devuelve los cargos.

---

## BR-BILLER-010 — Un periodo ya facturado no se reprocesa; hay que borrarlo primero

| Campo     | Valor                                                                            |
| --------- | -------------------------------------------------------------------------------- |
| Estado    | `active`                                                                         |
| Severidad | `blocking`                                                                       |
| Origen    | `openspec/changes/archive/2026-09-05-add-biller-billing-run-pipeline/proposal.md` |

### Enunciado

Un lanzamiento contra un periodo cuyo registro ya tiene `billedAt` sellado se rechaza, con un
mensaje que nombra el periodo y remite al borrado, y no encola ningún trabajo. La única forma de
volver a facturar ese mes es anularlo primero.

### Casos exhaustivos

| # | Situación                                                                    | Resultado                                                                                                                                    |
| - | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 | Lanzar un periodo cuya ejecución anterior alcanzó `COMPLETED`                 | Rechazo con "Period ... is already billed; delete it before relaunching."; no se crea ejecución, no se encola nada y las facturas existentes no se tocan |
| 2 | Lanzar un periodo cuya ejecución anterior alcanzó `COMPLETED_WITH_ERRORS`     | El mismo rechazo. Un mes completado con errores está facturado para los clientes que sí salieron; se completa reintentando cliente a cliente (BR-BILLER-011), nunca refacturando el mes entero |
| 3 | Lanzar un periodo cuya ejecución anterior alcanzó `FAILED`                    | Se acepta: `failRun` ya había borrado la fila del registro, así que el periodo está libre                                                     |
| 4 | Lanzar un periodo previamente anulado                                        | Se acepta: la anulación borró la fila del registro y las facturas de aquella ejecución                                                        |
| 5 | Un trabajo `sync` encuentra el periodo ya facturado (defensa en profundidad)  | La ejecución pasa a `FAILED` con esa razón registrada, se libera su fila de registro y no se encola la etapa siguiente                        |

### Asunciones a verificar

- **[ASUNCIÓN]**: el caso 5 es defensa en profundidad, no el camino habitual. Para alcanzarlo hace
  falta que el registro pase a facturado entre el lanzamiento y la ejecución del trabajo `sync`,
  algo que BR-BILLER-009 hace muy improbable: el lanzamiento y su fila de registro se crean en la
  misma transacción. Se documenta porque el código lo cubre explícitamente y hay un test que lo
  ejercita.

### Implementa

- `backend/src/@app/biller/billing-run/application/launch-billing-run/biller-launch-billing-run-billing-run.handler.ts:65-67` —
  el rechazo por periodo ya facturado, con su mensaje propio (casos 1 y 2).
- `backend/src/@app/biller/billing-run/application/launch-billing-run/biller-launch-billing-run-billing-run.handler.ts:106` —
  el encolado del trabajo `sync` está **después** de las negativas, de modo que un rechazo no encola nada.
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-rollup.service.ts:114-136` —
  `failRun` borra la fila del registro, que es lo que deja el periodo libre tras un fallo (caso 3).
- `backend/src/@app/biller/billing-run/application/cancel-billing-run/biller-cancel-billing-run-billing-run.handler.ts:120-124` —
  la anulación borra la fila del registro (caso 4).
- `backend/src/@app/biller/billing-run/application/workers/biller-sync-worker.ts:86-95` — la
  comprobación `alreadyBilled` del trabajo `sync`: falla la ejecución con la razón registrada y no
  encola la etapa `cycle` (caso 5).
- `cliter/biller/billing-period.aurora.yaml:44-47` — `billedAt`: nulo mientras la ejecución está en
  curso, sellado cuando termina; un lanzamiento contra un periodo con `billedAt` se rechaza.

### Tests

- `backend/src/@app/biller/billing-run/application/launch-billing-run/biller-launch-billing-run-billing-run.handler.spec.ts:72` —
  `'refuses a period with billedAt set — "already billed" — with a DIFFERENT message than the in-progress refusal'`.
- `backend/src/@app/biller/billing-run/application/workers/biller-sync-worker.spec.ts:91` —
  `'fails the run with a recorded reason and releases the period when it is already billed, and enqueues nothing'`.
- `backend/src/@app/biller/billing-run/application/cancel-billing-run/biller-cancel-billing-run-billing-run.handler.spec.ts:73` —
  `'clears billedAt on the charges the run consumed, sets the run CANCELLED, and releases the period registry row'`
  (el lado del caso 4: la anulación libera el registro).

### Reglas relacionadas

- **BR-BILLER-009** — esta regla es el caso 3 de aquella, desarrollado.
- **BR-BILLER-011** — la alternativa correcta a refacturar el mes: reintentar el cliente concreto.
- **BR-BILLER-018** — el borrado que devuelve el periodo a facturable.

---

## BR-BILLER-011 — El fallo de un cliente no invalida el mes; el reintento reutiliza el mismo identificador de ejecución

| Campo      | Valor                                                                            |
| ---------- | -------------------------------------------------------------------------------- |
| Estado     | `active`                                                                         |
| Severidad  | `blocking`                                                                       |
| Origen     | `openspec/changes/archive/2026-09-05-add-biller-billing-run-pipeline/proposal.md` |
| Trigger en | biller/billing-run (reintentar un cliente)                                       |
| Efecto en  | biller/billing-run-error (`retriedAt`, `isResolved`), biller/billing-run-stage (`jobsFailed`, `jobsPending`) |

### Enunciado

Cada cliente se factura en su propia transacción, así que un cliente que agota sus reintentos
queda registrado como error de la ejecución y el resto del mes se factura igual: la ejecución
termina en `COMPLETED_WITH_ERRORS`, no en `FAILED`. Reintentar ese cliente encola un único trabajo
con **el mismo identificador de ejecución**, nunca crea una ejecución nueva, y cuando ya no queda
ningún error sin resolver la ejecución pasa a `COMPLETED`.

### Diagrama de cascada

```
un cliente agota sus reintentos
  |
  +--> billing-run-error: fila nueva, isResolved = false
  +--> etapa CUSTOMER: jobsFailed +1, jobsPending -1
  |
  v  el resto de clientes sigue facturandose
todas las etapas cerradas, alguna con fallos --> COMPLETED_WITH_ERRORS
  |
  v  el operador reintenta ESE cliente
retry: mismo runId; error marcado retriedAt; etapa CUSTOMER jobsFailed -1, jobsPending +1
  |
  +--> el trabajo falla otra vez --> vuelta al principio
  |
  v  el trabajo termina bien
error marcado isResolved = true --> no queda ninguno sin resolver --> COMPLETED
```

### Casos exhaustivos

| # | Situación                                                                     | Resultado                                                                                                                                          |
| - | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 | Un cliente lanza durante su transacción                                       | La transacción entera (factura, líneas y sello `billedAt` de los cargos) se deshace. Solo falla el trabajo de ese cliente                          |
| 2 | Un intento falla y quedan reintentos                                          | No se escribe fila de error y la etapa no mueve `jobsFailed`; la cola reintenta con su backoff                                                     |
| 3 | Uno de siete clientes agota sus reintentos                                    | Se escribe la fila de error con etapa, cliente, id del trabajo, intentos y mensaje; los otros seis quedan facturados; la ejecución alcanza `COMPLETED_WITH_ERRORS`, no `FAILED` |
| 4 | El operador reintenta ese cliente                                             | Se encola **un** trabajo `customer` con el mismo `runId`; ningún otro cliente se reprocesa; la fila de error recibe `retriedAt` y la etapa `CUSTOMER` deshace la cuenta de fallo (`jobsFailed -1`, `jobsPending +1`) |
| 5 | El reintento termina bien y era el único error sin resolver                   | La fila de error pasa a `isResolved: true` con `retriedAt`, la factura se atribuye a la misma ejecución y la ejecución pasa a `COMPLETED`          |
| 6 | El reintento termina bien pero quedan otros errores sin resolver              | La fila de error se resuelve, pero la ejecución sigue en `COMPLETED_WITH_ERRORS`                                                                    |
| 7 | El reintento vuelve a fallar hasta agotar reintentos                          | Se escribe una segunda fila de error; la plaza reservada de `INVOICE` de ese cliente **no** se vuelve a resolver (ya lo hizo el primer dead-letter) |
| 8 | Se reintenta un cliente que **no** tiene ningún error sin resolver            | Se rechaza con un conflicto y no se toca ningún contador. Sin esta guarda, el trabajo leería su factura ya existente, la trataría como "nada que facturar" y decrementaría `INVOICE` por segunda vez: `jobsPending` se iría a negativo y la ejecución no podría cerrar nunca |
| 9 | Se reintenta un cliente de una ejecución que no está en `COMPLETED_WITH_ERRORS` | Se rechaza con un conflicto y no se encola nada                                                                                                  |

### Implementa

- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:194-224` — un
  cliente, una transacción: la factura, sus líneas y el sello de los cargos entran o no entran
  juntos (caso 1).
- `backend/src/@app/biller/billing-run/application/workers/biller-worker-failure-recorder.service.ts:64-68` —
  un intento intermedio no registra nada (caso 2).
- `backend/src/@app/biller/billing-run/application/workers/biller-worker-failure-recorder.service.ts:70-83` —
  el dead-letter escribe la fila de error y decrementa la etapa (caso 3).
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-rollup.service.ts:85-97` —
  alguna etapa con fallos lleva la ejecución a `COMPLETED_WITH_ERRORS`, no a `FAILED` (caso 3).
- `backend/src/@app/biller/billing-run/application/retry-billing-run-customer/biller-retry-billing-run-customer-billing-run.handler.ts:90-93` —
  encola un único trabajo `customer` con el mismo `runId` (caso 4).
- `backend/src/@app/biller/billing-run/application/retry-billing-run-customer/biller-retry-billing-run-customer-billing-run.handler.ts:71-88` —
  sella `retriedAt` y deshace la cuenta de fallo en la etapa `CUSTOMER` (caso 4).
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:271-285` — el
  reintento que sale bien marca sus errores como resueltos y pide cerrar la ejecución (casos 5 y 6).
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-rollup.service.ts:139-161` —
  `closeRunIfNoUnresolvedErrors`: solo mueve a `COMPLETED` si no queda ningún error sin resolver.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:320-333` — la
  plaza reservada de `INVOICE` se resuelve solo en el primer dead-letter (caso 7).
- `backend/src/@app/biller/billing-run/application/retry-billing-run-customer/biller-retry-billing-run-customer-billing-run.handler.ts:60-69` —
  la guarda de "no hay nada que reintentar", con el motivo escrito en el propio código (caso 8).
- `backend/src/@app/biller/billing-run/application/retry-billing-run-customer/biller-retry-billing-run-customer-billing-run.handler.ts:44-48` —
  la guarda de estado de la ejecución (caso 9).

### Tests

- `backend/src/@app/biller/billing-run/application/retry-billing-run-customer/biller-retry-billing-run-customer-billing-run.handler.spec.ts:33` —
  `'enqueues exactly one customer job carrying the SAME run id'`.
- `backend/src/@app/biller/billing-run/application/retry-billing-run-customer/biller-retry-billing-run-customer-billing-run.handler.spec.ts:42` —
  `'marks the error retried and adjusts the customer stage counters (undoes the earlier failure tally)'`.
- `backend/src/@app/biller/billing-run/application/retry-billing-run-customer/biller-retry-billing-run-customer-billing-run.handler.spec.ts:59` —
  `'refuses a customer with no unresolved error, and touches no counter'`.
- `backend/src/@app/biller/billing-run/application/retry-billing-run-customer/biller-retry-billing-run-customer-billing-run.handler.spec.ts:77` —
  `'refuses a run that is not COMPLETED_WITH_ERRORS, and enqueues nothing'`.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.spec.ts:321` —
  `'resolves a prior unresolved error for this customer and asks the rollup service to close the run'`.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.spec.ts:80` —
  `'gathers the customer data, calls the calculator with it, and composes the invoice inside a transaction with the handle threaded as repositoryOptions.transaction'`.
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-rollup.service.spec.ts:252` —
  `'moves a COMPLETED_WITH_ERRORS run to COMPLETED when no unresolved error remains'`.
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-rollup.service.spec.ts:270` —
  `'does nothing when an unresolved error still remains'`.

### Reglas relacionadas

- **BR-BILLER-008** — la manera de provocar deliberadamente el fallo que esta regla gestiona.
- **BR-BILLER-010** — el mes con errores se completa reintentando, nunca refacturando.
- **BR-BILLER-014** — la idempotencia es lo que hace seguro reintentar un cliente ya facturado.

---

## BR-BILLER-012 — Los parámetros de facturación se congelan en la ejecución en el momento de lanzarla

| Campo     | Valor                                                                            |
| --------- | -------------------------------------------------------------------------------- |
| Estado    | `active`                                                                         |
| Severidad | `blocking`                                                                       |
| Origen    | `openspec/changes/archive/2026-09-05-add-biller-billing-run-pipeline/proposal.md` |

### Enunciado

Los cinco parámetros de facturación (tipo de IVA, redondeo de IVA, días de vencimiento, formato
del número de factura y base de prorrateo) viven en configuración de tiempo de ejecución y se
copian sobre la ejecución al lanzarla. Todos los clientes de esa ejecución calculan con los valores
copiados, aunque un operador edite el parámetro a mitad del proceso; y si al lanzar falta alguno,
el lanzamiento falla nombrando la clave en lugar de asumir un valor por defecto.

### Casos exhaustivos

| # | Situación                                                              | Resultado                                                                                                                                        |
| - | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 | Primer arranque contra una base de datos que nunca tuvo los parámetros | Las cinco claves existen, cada una con su descripción y su tipo, y con el valor a null para que el operador lo rellene                            |
| 2 | El operador fija un valor y se reinicia la aplicación                  | El valor sobrevive: el sembrado de arranque actualiza `key`, `type` y `description`, y **nunca** `value`                                          |
| 3 | Lanzamiento con las cinco claves con valor                             | El lector compone la instantánea y la escritura de la ejecución la guarda en `parameters` dentro de la misma transacción que crea la ejecución    |
| 4 | Lanzamiento con alguna clave sin valor o inactiva                      | El lanzamiento falla con un mensaje que nombra la clave que falta; no se crea ejecución ni fila de registro de periodo. Un valor por defecto silencioso sería una factura equivocada |
| 5 | Un operador edita un parámetro con una ejecución en curso              | Los clientes de esa ejecución siguen leyendo `run.parameters`, la copia congelada, no la configuración viva                                       |
| 6 | La ejecución siguiente, ya con el parámetro editado                    | Congela la instantánea nueva. Cada ejecución registra los valores con los que calculó                                                             |
| 7 | Alguien intenta escribir `parameters` desde el panel o la API          | El campo es `readonly`: no aparece en los inputs de creación ni de actualización. Solo el handler de lanzamiento lo escribe, una vez              |

### Asunciones a verificar

- **[ASUNCIÓN]**: de los cinco parámetros congelados, hoy solo dos se consumen — `dueDays`
  (fecha de vencimiento) e `invoiceNumberFormat` (número de factura). `vatRate`, `vatRounding` y
  `prorationBase` viajan hasta la calculadora dentro de la instantánea, pero la calculadora de este
  change no implementa todavía ninguna regla de cálculo. El mecanismo de congelación es completo;
  lo que aún no existe es el consumidor de esos tres valores, que llega con las reglas de cálculo.

### Implementa

- `backend/src/@api/biller/shared/types/biller.types.ts:8-13` — `BillerKeysEnum`, las cinco claves
  `biller.billing.*`.
- `backend/src/@app/biller/biller.seed.ts:558-604` — las cinco entradas sembradas, con descripción
  y `value: null` (caso 1).
- `backend/src/@api/biller/biller.seeder.ts:36-41` — el sembrado de arranque actualiza `key`,
  `type` y `description`, nunca `value`: eso es lo que protege el valor del operador (caso 2).
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-parameter-reader.service.ts:21-37` —
  el lector compone la instantánea leyendo las cinco claves.
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-parameter-reader.service.ts:39-49` —
  `readRequired`: una clave ausente lanza nombrando la clave, sin valor por defecto (caso 4).
- `backend/src/@app/biller/billing-run/application/launch-billing-run/biller-launch-billing-run-billing-run.handler.ts:47-52` —
  la lectura ocurre **antes** de crear nada, y su fallo se traduce a un `BadRequest` (caso 4).
- `backend/src/@app/biller/billing-run/application/launch-billing-run/biller-launch-billing-run-billing-run.handler.ts:89` —
  la instantánea se escribe en la columna `parameters` de la ejecución (caso 3).
- `cliter/biller/billing-run.aurora.yaml:87-91` — `parameters`, `type: jsonb`, `readonly: true`,
  con la descripción que declara la congelación (caso 7).
- `backend/src/@app/biller/billing-run/domain/biller-billing-parameters.types.ts:13-24` — la forma
  de la instantánea congelada.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:139` — el
  worker pasa `run.parameters` (la copia congelada) a la calculadora, no la configuración viva (caso 5).
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:205` —
  `dueDays` de la copia congelada para la fecha de vencimiento.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:208` —
  `invoiceNumberFormat` de la copia congelada para el número de factura.

### Tests

- `backend/src/@app/biller/billing-run/shared/services/biller-billing-parameter-reader.service.spec.ts:32` —
  `'produces a complete parameter snapshot when the port returns a value for each of the five keys'`.
- `backend/src/@app/biller/billing-run/application/launch-billing-run/biller-launch-billing-run-billing-run.handler.spec.ts:103` —
  `'fails the launch naming the missing key when a runtime parameter is missing, and creates nothing'`.
- `backend/src/@app/biller/billing-run/application/launch-billing-run/biller-launch-billing-run-billing-run.handler.spec.ts:118` —
  `'freezes the parameter snapshot onto the run'`.

Los casos 1 y 2 (sembrado de arranque y supervivencia del valor del operador) no tienen test
propio: dependen del `onApplicationBootstrap` del sembrador y del `onConflict` del puerto
`TOOLS_KEY_VALUE_SEEDER`, ambos fuera del alcance de los tests unitarios de este módulo.

### Reglas relacionadas

- **BR-BILLER-004** — vive en [`tariff.md`](./tariff.md) y habla del sembrador de tarifas, pero
  aplica la misma política que el caso 2 de esta regla: un arranque nunca pisa un valor que ya
  existe. Aquí el mecanismo es el sembrador de claves-valor (`TOOLS_KEY_VALUE_SEEDER`).
- **BR-BILLER-017** — el formato del número de factura es uno de los parámetros congelados.

---

## BR-BILLER-026 — El panel etiqueta como simulado el fallo de un cliente cuyo interruptor de fallo simulado está activo, para que un fallo de demostración nunca se lea como una incidencia real

| Campo     | Valor                                                                              |
| --------- | ---------------------------------------------------------------------------------- |
| Estado    | `active`                                                                           |
| Severidad | `informational`                                                                    |
| Origen    | `openspec/changes/archive/2026-09-07-add-biller-billing-control-panel/proposal.md` |

### Enunciado

Extiende a **BR-BILLER-005**, que obliga al panel a presentar `isBillingFailureSimulated` etiquetado
como utilidad de demostración y cuya tabla de casos cubría únicamente el formulario de cliente. La
misma obligación alcanza ahora la pantalla donde se ve el **resultado** de ese interruptor: en la
lista de errores sin resolver de una ejecución, la fila de un cliente cuyo interruptor está activo se
marca visiblemente como fallo de demostración, para que nadie la lea como una incidencia real de
facturación.

La etiqueta depende de un dato que hay que **pedir**: el fragmento GraphQL selecciona el cliente del
error, pero el resolver solo resuelve la relación que la consulta pide explícitamente. Sin ese
`relations: { customer: true }` la fila no puede nombrar al cliente NI etiquetar el fallo — las dos
cosas leen `error.customer` — y la regla se incumple en silencio, sin error y sin hueco visible.

### Casos exhaustivos

| #   | Situación                                                                | Resultado                                                                                          |
| --- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| 1   | Error sin resolver de un cliente con `isBillingFailureSimulated = true`  | La fila muestra el código y el nombre del cliente **y** la etiqueta `Fallo simulado (demo)`         |
| 2   | Error sin resolver de un cliente con `isBillingFailureSimulated = false` | La fila muestra el cliente **sin** etiqueta alguna: es una incidencia real                          |
| 3   | Error cuya relación `customer` no se pidió en la consulta                | La fila no puede nombrar al cliente ni etiquetar el fallo — incumplimiento silencioso, no un error  |
| 4   | Error ya resuelto                                                        | No aparece en la lista (solo se leen los `isResolved = false`), así que no hay etiqueta que poner   |
| 5   | Ejecución sin errores sin resolver                                       | La pantalla dice explícitamente que no hay ninguno; no se pinta una lista vacía sin explicación     |

### Implementa

- `frontend/src/app/domains/admin/apps/biller/billing-run/features/billing-run-errors.component.ts:54,63`
  — la etiqueta es condicional a `error.customer?.isBillingFailureSimulated` y su literal es
  `biller.billing-run.SimulatedFailure`.
- `frontend/src/app/domains/admin/apps/biller/billing-run/data-access/billing-run-control.service.ts:133`
  — `relations: { customer: true }` en la lectura de errores sin resolver. Es la línea que hace la
  regla observable; sin ella la etiqueta desaparece junto con el nombre del cliente.
- `frontend/public/i18n/biller/{es,en}.json` — la clave `biller.billing-run.SimulatedFailure`.

### Tests

- `frontend/src/app/domains/admin/apps/biller/billing-run/features/billing-run-errors.component.spec.ts`
  — "marks a simulated failure as a demonstration" y "carries no simulation label on a real failure"
  (casos 1 y 2).
- `frontend/src/app/domains/admin/apps/biller/billing-run/data-access/billing-run-control.service.spec.ts`
  — "asks for the customer of every unresolved error, which the row needs to name it" (caso 3): el
  test afirma sobre la CONSULTA que se envía, que es donde vivía el defecto.

### Reglas relacionadas

- **BR-BILLER-005** — la obligación de etiquetado que esta regla extiende del formulario a la
  pantalla del resultado.
- **BR-BILLER-008** — el motor descarta deliberadamente al cliente con el interruptor activo; esta
  regla solo gobierna cómo se presenta ese descarte.

---

## BR-BILLER-027 — Borrar la facturación de un mes exige una confirmación explícita que nombre el periodo y advierta de que el borrado es físico e irreversible

| Campo     | Valor                                                                              |
| --------- | ---------------------------------------------------------------------------------- |
| Estado    | `active`                                                                           |
| Severidad | `blocking`                                                                         |
| Origen    | `openspec/changes/archive/2026-09-07-add-biller-billing-control-panel/proposal.md` |

### Enunciado

Ninguna acción del panel borra la facturación de un mes sin una confirmación previa que **nombre el
periodo** y diga con claridad que se eliminan de forma permanente las facturas, sus líneas y la
remesa, y que el borrado es físico e irreversible. Descartar el diálogo no envía nada.

El periodo se resuelve a **una** ejecución a través del registro de periodos, que guarda como mucho
una entrada por periodo y nombra la ejecución a la que pertenece. No hay heurística: una entrada
inexistente, o existente pero sin ejecución, significa que no hay nada que borrar, y entonces no se
envía ninguna mutación. Nunca se recurre a "la ejecución más reciente de ese periodo", porque el
historial conserva todos los intentos anulados y eso anularía una ejecución que el operador no pidió.

### Casos exhaustivos

| #   | Situación                                                                      | Resultado                                                                                                                  |
| --- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| 1   | El periodo tiene entrada de registro con ejecución, y el operador confirma     | Se anula esa ejecución; queda `CANCELLED` en el historial, la fila del registro desaparece y el mes vuelve a ser facturable |
| 2   | El periodo tiene entrada con ejecución, y el operador descarta el diálogo      | **Cero** operaciones enviadas; el periodo y su ejecución quedan intactos                                                   |
| 3   | El periodo no tiene entrada de registro (mes nunca facturado)                  | El diálogo NO se abre, se avisa de que no hay nada que borrar y no se envía ninguna mutación                               |
| 4   | La entrada de registro existe pero no nombra ejecución (`null` o cadena vacía) | Se trata como "nada que borrar"; no se adivina ninguna ejecución                                                            |
| 5   | El operador confirma sin ejecución resuelta                                    | No se envía nada                                                                                                           |
| 6   | La anulación es rechazada por el servidor                                       | El mensaje lo da la tubería de errores compartida; el panel limpia su estado pendiente y no añade aviso propio              |
| 7   | El operador no tiene el permiso `biller.billingRun.cancel`                     | La acción no se ofrece; el límite real sigue siendo `@Auth` en el resolver                                                 |

### Implementa

- `frontend/src/app/domains/admin/apps/biller/billing-run/features/billing-run-list.component.ts:184-207`
  — el diálogo de confirmación, con el periodo interpolado en el título y en el cuerpo.
- `.../billing-run-list.component.ts:417-440` — `onRequestDeleteMonth`: lee el registro ANTES de
  preguntar nada y, si no hay nada que borrar, avisa y retorna sin enviar mutación.
- `.../billing-run-list.component.ts:442-445` — `onDismissDeleteMonth`: limpia el estado pendiente.
- `.../billing-run-list.component.ts:447-465` — `onConfirmDeleteMonth`: la única ruta que envía la
  anulación, y solo con una ejecución resuelta.
- `frontend/src/app/domains/admin/apps/biller/billing-run/data-access/billing-run.derive.ts` —
  `resolveRunToCancel`, la decisión pura: entrada del registro a una ejecución o a nada, sin
  heurística.
- `frontend/public/i18n/biller/{es,en}.json` — `DeleteMonthTitle`, `DeleteMonthConfirmation` (que
  nombra el periodo y dice "físico e irreversible") y `NothingToDelete`.

### Tests

- `frontend/src/app/domains/admin/apps/biller/billing-run/data-access/billing-run.derive.spec.ts`
  — los tres casos de `resolveRunToCancel`, incluido "rather than guessing" (casos 3 y 4).
- `frontend/src/app/domains/admin/apps/biller/billing-run/features/billing-run-list.component.spec.ts`
  — el bloque "deleting a month": abre el diálogo sin enviar nada, no envía mutación para un mes
  nunca facturado, no envía nada al descartar, anula una sola vez al confirmar, y limpia el estado
  pendiente aunque la anulación sea rechazada (casos 1, 2, 3, 5 y 6).
- Verificación manual registrada en el archive, tareas 8.6 y 8.7: el texto del diálogo, las cero
  operaciones al descartar, y la lectura por SQL de que la fila del registro desaparece y la remesa
  se borra de verdad.

### Reglas relacionadas

- **BR-BILLER-009** — una ejecución vigente por periodo: es la regla que hace que el registro de
  periodos resuelva a una sola ejecución, y por tanto la que hace innecesaria cualquier heurística.
- **BR-BILLER-018** — el borrado del mes devuelve los cargos consumidos a pendiente. La reversión es
  del backend; esta regla solo gobierna la confirmación que la precede.
