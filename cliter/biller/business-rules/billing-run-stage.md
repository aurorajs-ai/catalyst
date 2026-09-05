---
bounded_contexts:
  - biller
aggregates:
  - biller/billing-run-stage
  - biller/billing-run
last_updated: 2026-09-05
keywords:
  - etapa
  - stage
  - contadores por etapa
  - stage counters
  - incremento atómico
  - atomic increment
  - jobsPending
  - actualización perdida
  - lost update
paths:
  - cliter/biller/billing-run-stage.aurora.yaml
  - backend/src/@app/biller/billing-run/shared/services/biller-billing-run-stage-progress.service.ts
  - backend/src/@app/biller/billing-run/shared/services/biller-billing-run-rollup.service.ts
  - backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts
  - backend/src/@app/biller/billing-run/application/workers/biller-cycle-worker.ts
  - backend/src/@app/biller/billing-run/application/workers/biller-invoice-worker.ts
---

# Reglas de Billing Run Stage (biller)

> **Glosario**:
>
> - **Etapa (`stage`)**: cada uno de los seis tramos por los que pasa una ejecución. Cada etapa
>   lleva su propio recuento de trabajos: total, pendientes, completados y fallados.
> - **Incremento atómico**: una única sentencia `SET columna = columna + n` que la base de datos
>   resuelve sin leer antes. Evita la **actualización perdida**: dos procesos que leen 5, ambos
>   calculan 6, y una de las dos actualizaciones desaparece.
> - **Plaza reservada**: la etapa apunta cuántos trabajos espera **antes** de lanzarlos, para no
>   darse por cerrada cuando el contador toca cero de paso.
> - **Transacción del cliente**: la transacción de base de datos en la que un trabajo de la etapa
>   `CUSTOMER` escribe la factura, sus líneas y el sello de los cargos. Es de ese cliente y de nadie
>   más.

---

## Cascadas que afectan a este agregado

- ← **BR-BILLER-008** (vive en [`customer.md`](./customer.md)): el fallo simulado de un cliente
  mueve `jobsFailed` y `jobsPending` de la etapa `CUSTOMER`, y resuelve su plaza en `INVOICE`.
- ← **BR-BILLER-011** (vive en [`billing-run.md`](./billing-run.md)): un reintento deshace la cuenta
  de fallo de la etapa `CUSTOMER`.
- ← **BR-BILLER-015** (vive en [`invoice.md`](./invoice.md)): un cliente sin nada que facturar
  resuelve por sí mismo su plaza reservada de la etapa `INVOICE`.

---

## BR-BILLER-013 — Los contadores por etapa se incrementan atómicamente y viven fuera de la transacción del cliente

| Campo      | Valor                                                                            |
| ---------- | -------------------------------------------------------------------------------- |
| Estado     | `active`                                                                         |
| Severidad  | `blocking`                                                                       |
| Origen     | `openspec/changes/archive/2026-09-05-add-biller-billing-run-pipeline/proposal.md` |
| Trigger en | biller/billing-run-stage (cualquier trabajo que se resuelve)                      |
| Efecto en  | biller/billing-run (`state`, `finishedAt`) a través del cierre de la ejecución    |

### Enunciado

Cada movimiento de un contador de etapa es una única sentencia `SET columna = columna + n`, nunca
una lectura seguida de una escritura, y ocurre **fuera** de la transacción en la que ese cliente
escribió su factura. La pregunta "¿ha sido esta llamada la que ha dejado la etapa a cero?" se
responde ejecutando el incremento y la lectura dentro de la misma transacción, de modo que dos
trabajos que terminan a la vez no pueden creerse ambos el último.

### Diagrama de cascada

```
un trabajo termina (bien o en dead-letter)
  |
  v
UNA transaccion propia del contador:
   UPDATE ... SET jobs_completed = jobs_completed + 1, jobs_pending = jobs_pending - 1
   SELECT de la misma fila (read-your-own-writes, con el lock aun tomado)
  |
  +--> jobsPending > 0 --> closed = false; el llamante no hace nada mas
  |
  v  jobsPending == 0 --> closed = true
finishedAt sellado en la etapa
  |
  v
el llamante encola la etapa siguiente / liquida la remesa
  |
  v
finalizeIfFullyClosed: las seis etapas a cero --> COMPLETED o COMPLETED_WITH_ERRORS
```

### Casos exhaustivos

| # | Operación sobre la etapa                                            | Cómo se escribe                                                                         | Resultado                                                                                                                             |
| - | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 1 | La etapa empieza con N trabajos                                      | Un `INSERT` de la fila con `jobsTotal = jobsPending = N`                                  | La etapa conoce su denominador **antes** de que se lance el primer trabajo                                                            |
| 2 | La etapa empieza con **cero** trabajos                               | El mismo `INSERT`, y además se sella `finishedAt` en el acto                              | La etapa nace cerrada y se pide comprobar el cierre de la ejecución. Sin esto, nadie preguntaría nunca por ella y la ejecución se quedaría atascada |
| 3 | Un trabajo termina bien                                              | Un incremento atómico `jobsCompleted +1, jobsPending -1`                                  | Nunca se lee antes de escribir: dos completados simultáneos suman dos                                                                 |
| 4 | Un trabajo agota sus reintentos                                      | Un incremento atómico `jobsFailed +1, jobsPending -1`                                     | Un dead-letter cierra la etapa exactamente igual que un éxito                                                                          |
| 5 | Se añade un trabajo a una etapa ya empezada                          | Un incremento atómico `jobsTotal +1, jobsPending +1`                                      | El denominador se mueve por delante del trabajo, nunca por detrás                                                                     |
| 6 | Dos trabajos de la misma etapa terminan en el mismo instante         | Cada uno con su incremento y su lectura dentro de **su propia transacción**               | Solo uno de los dos ve `jobsPending == 0`. El lock de la fila lo toma el `UPDATE` y se mantiene toda la transacción, así que la lectura del otro no puede colarse antes |
| 7 | La llamada que deja `jobsPending` en cero                            | Además del incremento, sella `finishedAt` dentro de la misma transacción                  | La etapa queda cerrada y el llamante recibe `closed: true`, que es su permiso para encolar la etapa siguiente exactamente una vez     |
| 8 | Un cliente escribe su factura y luego mueve los contadores           | La factura va en la transacción del cliente; los contadores, **después y fuera** de ella  | Un `throw` del cliente deshace su factura sin bloquear los contadores de los demás; y los incrementos, que tocan filas compartidas, no serializan a los workers entre sí |
| 9 | Cliente que produce factura: reservas y encolados antes del descuento | El encolado del trabajo de factura ocurre **antes** de descontar la plaza de `CUSTOMER`   | Si el encolado falla, la cola reintenta el trabajo entero sin haber gastado la plaza. Trabajo primero, contabilidad después          |

### Asunciones a verificar

- **[ASUNCIÓN]**: el caso 8 tiene un coste conocido y aceptado en el diseño (`design.md`,
  follow-ups diferidos): si el proceso muere entre el `COMMIT` de la factura y el incremento del
  contador, la factura existe y la etapa nunca avanza. El remedio correcto es un patrón *outbox*
  — escribir la intención dentro de la misma transacción y drenarla después — y está aplazado a
  propósito: es un patrón arquitectónico nuevo para este bounded context.
- **[ASUNCIÓN]**: `startStage` no es idempotente hoy (`design.md`, follow-ups diferidos). Un
  reintento del trabajo `sync` o del trabajo `cycle` vuelve a insertar sus filas de etapa, y la fila
  abandonada conserva un `jobsPending` que nadie decrementará: la ejecución no podría cerrar. El
  arreglo pendiente es un índice único sobre `(billingRunId, stage)` más un *upsert*.

### Implementa

- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-stage-progress.service.ts:66-92` —
  `startStage`: crea la fila con `jobsPending = jobsTotal` y, si el total es cero, la sella cerrada
  y pide comprobar el cierre de la ejecución (casos 1 y 2).
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-stage-progress.service.ts:95-107` —
  `growStageTotal`: un solo incremento atómico de `jobsTotal` y `jobsPending` (caso 5).
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-stage-progress.service.ts:109-123` —
  `completeJob` y `failJob`, las dos únicas formas de resolver un trabajo (casos 3 y 4).
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-stage-progress.service.ts:125-153` —
  `settleJob`: el incremento y la lectura dentro de la **misma** transacción, y el sellado de
  `finishedAt` cuando la lectura da cero (casos 6 y 7). El comentario de cabecera del servicio
  (`:27-41`) explica por qué una lectura posterior fuera de la transacción no bastaría.
- `backend/src/@app/biller/billing-run-stage/application/update/biller-update-and-increment-billing-run-stages.service.ts:20-25` —
  el servicio generado `UpdateAndIncrement`, que es el único camino de escritura de estos
  contadores. Delega en el repositorio de `@aurorajs.dev/core-back`, que convierte cada valor
  numérico del payload en la expresión SQL `"columna" + valor`: de ahí sale el `SET c = c + n`.
- `cliter/biller/billing-run-stage.aurora.yaml:49-72` — los cuatro contadores, todos `readonly`, con
  la descripción que declara el incremento atómico ("incremented atomically by the backend's own
  workers, never read then written").
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:194-224` — la
  transacción del cliente: solo factura, líneas y sello de cargos.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:227-246` — la
  contabilidad, ya **fuera** de esa transacción, con el motivo escrito en el propio código (casos 8 y 9).
- `backend/src/@app/biller/billing-run/application/workers/biller-cycle-worker.ts:63-81` — el
  denominador de las etapas `CUSTOMER` e `INVOICE` se fija antes del reparto de trabajos, y `PDF` y
  `REMITTANCE` nacen con cero (casos 1 y 2).
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-rollup.service.ts:76-97` —
  el cierre de la ejecución: las seis etapas con `jobsPending` a cero, y `COMPLETED_WITH_ERRORS` si
  alguna cerró con fallos.

### Tests

- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-stage-progress.service.spec.ts:45` —
  `'completeJob() issues ONE atomic increment for jobsCompleted and jobsPending, never a read-then-write'`.
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-stage-progress.service.spec.ts:65` —
  `'failJob() issues ONE atomic increment for jobsFailed and jobsPending'`.
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-stage-progress.service.spec.ts:106` —
  `'completeJob() and failJob() run the increment and the read inside the SAME db transaction'`.
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-stage-progress.service.spec.ts:81` —
  `'completeJob() reports closed:true and stamps finishedAt when the read (inside the SAME transaction as the write) shows jobsPending at zero'`.
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-stage-progress.service.spec.ts:97` —
  `"completeJob() reports closed:false and does NOT stamp finishedAt when jobs are still pending"`.
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-stage-progress.service.spec.ts:120` —
  `'growStageTotal() issues ONE atomic increment for jobsTotal and jobsPending'`.
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-stage-progress.service.spec.ts:134` —
  `'startStage() creates the stage row with jobsTotal = jobsPending and a start timestamp'`.
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-stage-progress.service.spec.ts:161` —
  `'startStage() stamps finishedAt and asks the rollup service to check completion when a stage is created with ZERO jobs'`.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.spec.ts:208` —
  `'(F5) spends this customer CUSTOMER slot only after the invoice job is safely enqueued'` (caso 9).
- `backend/src/@app/biller/billing-run/application/workers/biller-cycle-worker.spec.ts:67` —
  `'sets the CUSTOMER stage jobsTotal BEFORE fanning out, and enqueues exactly one job per selected customer'`.

El caso 6 (dos completados en el mismo instante) no tiene test de concurrencia real: la suite es
unitaria y no levanta dos conexiones contra Postgres. Lo que sí está verificado es el mecanismo del
que depende — que el incremento y la lectura comparten transacción (test de la línea 106).

### Reglas relacionadas

- **BR-BILLER-011** — el reintento de un cliente deshace la cuenta de fallo de la etapa `CUSTOMER`.
- **BR-BILLER-015** — un cliente sin nada que facturar resuelve su propia plaza reservada de `INVOICE`.
