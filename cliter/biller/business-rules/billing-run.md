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
