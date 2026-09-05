---
bounded_contexts:
  - biller
aggregates:
  - biller/charge
  - biller/billing-run
  - biller/billing-period
  - biller/invoice
last_updated: 2026-09-05
keywords:
  - cargo
  - charge
  - billedAt
  - cargo pendiente
  - anular un mes
  - reversión
  - reversal
paths:
  - cliter/biller/charge.aurora.yaml
  - backend/src/@app/biller/billing-run/application/cancel-billing-run/biller-cancel-billing-run-billing-run.handler.ts
  - backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts
  - backend/src/@app/biller/charge/domain/biller-charge.field-schema.ts
---

# Reglas de Charge (biller)

> **Glosario**:
>
> - **Cargo (`charge`)**: un importe suelto que se le debe cobrar a un cliente y que espera a que
>   una facturación lo recoja.
> - **Pendiente**: cargo con `billedAt` nulo. Todavía no lo ha tomado ninguna factura.
> - **Reversión**: anular un mes no oculta lo facturado, lo deshace. Los cargos que aquella
>   ejecución había consumido vuelven a pendientes, así que la siguiente facturación del mismo
>   periodo los recoge otra vez y reproduce la misma factura.
> - **Ventana del periodo**: el intervalo de instantes que abarca un periodo `AAAAMM`, desde el
>   primer instante de su primer día hasta el último de su último día. La consulta de reversión
>   selecciona por ella, no por un vínculo directo con la factura.

---

## Cascadas que afectan a este agregado

- ← **BR-BILLER-009** (vive en [`billing-run.md`](./billing-run.md)): anular el mes es una de las dos
  formas de liberar el registro de periodo, y la que dispara esta reversión.

---

## BR-BILLER-018 — Anular un mes devuelve a pendientes los cargos que esa ejecución había consumido

| Campo      | Valor                                                                            |
| ---------- | -------------------------------------------------------------------------------- |
| Estado     | `active`                                                                         |
| Severidad  | `blocking`                                                                       |
| Origen     | `openspec/changes/archive/2026-09-05-add-biller-billing-run-pipeline/proposal.md` |
| Trigger en | biller/billing-run (anular la facturación de un periodo)                          |
| Efecto en  | biller/charge (`billedAt` a null), biller/invoice, biller/invoice-line, biller/remittance (borrado físico), biller/billing-period (fila liberada) |

### Enunciado

Anular la facturación de un periodo borra físicamente las facturas, las líneas y la remesa de esa
ejecución, y devuelve a pendientes (`billedAt` a null) los cargos que aquella ejecución había
consumido. Todo ocurre en una única transacción: o se deshace entero, o no se deshace nada. La
ejecución queda `CANCELLED` en el histórico y el periodo vuelve a ser facturable.

### Diagrama de cascada

```
anular(ejecucion)
  |
  +--> estado no es COMPLETED ni COMPLETED_WITH_ERRORS --> se rechaza; no se borra nada
  |
  v  UNA transaccion, en este orden
invoice-line  (borrado por los ids de las facturas de la ejecucion)
  |
  v
invoice       (borrado por billingRunId)
  |
  v
remittance    (borrado por billingRunId)
  |
  v
charge        billedAt -> null, para la ventana del periodo
  |
  v
billing-run   -> CANCELLED, con cancelledAt
  |
  v
billing-period  fila borrada --> el periodo queda libre
  |
  +--> un throw en cualquier paso deshace TODO lo anterior
```

### Casos exhaustivos

| # | Situación                                                                     | Resultado                                                                                                                              |
| - | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 1 | Se anula una ejecución que había tomado cargos en sus facturas                | Cada uno de esos cargos vuelve a `billedAt` nulo, de modo que la siguiente facturación del mismo periodo lo recoge y reproduce el mismo resultado |
| 2 | Se anula una ejecución sin ningún cargo consumido                             | La consulta de reversión no encuentra ninguna fila que actualizar; el resto de la anulación se completa igual                          |
| 3 | Se anula: facturas, líneas y remesa                                           | Se borran físicamente, en ese orden (líneas primero): no hay borrado en cascada de la base de datos que lo haga por nosotros            |
| 4 | La anulación falla a mitad de camino                                          | No se borra nada, la ejecución conserva su estado anterior y el periodo se queda como estaba: toda la anulación es una única transacción |
| 5 | Se anula una ejecución en un estado distinto de `COMPLETED` o `COMPLETED_WITH_ERRORS` | Se rechaza con un conflicto que nombra el estado; no se borra nada                                                            |
| 6 | Tras anular, se lee el histórico del periodo                                  | La ejecución sigue ahí, en estado `CANCELLED` y con su `cancelledAt`: el histórico muestra todos los intentos                          |
| 7 | Tras anular, se vuelve a lanzar ese periodo                                   | Se acepta y se crea una ejecución nueva: la fila del registro de periodo se borró (BR-BILLER-009, caso 7)                              |
| 8 | Alguien intenta escribir `billedAt` desde el panel o la API                   | El campo es `readonly`: no aparece en los inputs de creación ni de actualización. Solo lo escriben el worker de cliente (al sellarlo) y el handler de anulación (al limpiarlo) |

### Asunciones a verificar

- **[ASUNCIÓN]**: la reversión selecciona los cargos **por la ventana del periodo**, no por las
  facturas que acaba de borrar. No hay clave foránea de `charge` hacia la ejecución ni hacia la
  factura (convención `avoidConstraint` del bounded context), así que el handler limpia todo cargo
  todavía facturado cuyo `chargedAt` cae dentro del periodo. Esto es correcto **solo** porque
  BR-BILLER-009 garantiza como mucho una ejecución vigente por periodo, lo que hace equivalentes
  "facturado y dentro de este periodo" y "facturado por esta ejecución". Está recogido así en el
  diseño (`design.md`, acoplamiento aceptado): si alguna vez se admitieran dos ejecuciones
  concurrentes sobre un periodo, esta consulta desfacturaría en silencio los cargos de la otra. El
  remedio, llegado el caso, es llevar los ids de los cargos en la línea de factura.
- **[ASUNCIÓN]**: el límite superior de la ventana es inclusivo con precisión de milisegundo
  (`...T23:59:59.999Z`), mientras que la columna `timestamptz` guarda microsegundos (`design.md`,
  follow-ups diferidos). Un cargo sellado a `23:59:59.9997` del último día quedaría fuera. Hoy no lo
  produce ninguna fuente de datos de este proyecto; el arreglo correcto es una ventana semiabierta
  `[inicio, inicio del periodo siguiente)`.

### Implementa

- `cliter/biller/charge.aurora.yaml:71-75` — `billedAt`, `readonly: true`, con la descripción que
  declara el ciclo completo: nulo mientras está pendiente, sellado cuando una ejecución lo toma
  (caso 8).
- `backend/src/@app/biller/charge/domain/biller-charge.field-schema.ts:62-67` — el field schema
  marca el campo `readonly`, que es lo que lo saca de los inputs de escritura.
- `backend/src/@api/biller/charge/graphql/biller-charge.graphql:53-60` — `billedAt` no está en
  `BillerCreateChargeInput` (caso 8).
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:216-223` — el
  sello: el worker de cliente pone `billedAt` sobre los cargos que la factura consume, **dentro de
  la misma transacción** que escribe la factura.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:125-133` — la
  consulta que decide qué cargos son elegibles: del cliente, dentro de la ventana del periodo y con
  `billedAt` nulo. Es la que hace que un cargo revertido vuelva a entrar en la siguiente ejecución
  (caso 1).
- `backend/src/@app/biller/billing-run/application/cancel-billing-run/biller-cancel-billing-run-billing-run.handler.ts:96-108` —
  la reversión: `billedAt` a null para la ventana del periodo, con el motivo de la consulta escrito
  en el propio código (casos 1 y 2).
- `backend/src/@app/biller/billing-run/application/cancel-billing-run/biller-cancel-billing-run-billing-run.handler.ts:59` —
  el cálculo de la ventana del periodo a partir del periodo de la ejecución.
- `backend/src/@app/biller/billing-run/application/cancel-billing-run/biller-cancel-billing-run-billing-run.handler.ts:61-125` —
  la transacción única que envuelve todos los pasos (caso 4).
- `backend/src/@app/biller/billing-run/application/cancel-billing-run/biller-cancel-billing-run-billing-run.handler.ts:67-91` —
  el borrado físico en orden: líneas, facturas, remesa (caso 3).
- `backend/src/@app/biller/billing-run/application/cancel-billing-run/biller-cancel-billing-run-billing-run.handler.ts:110-118` —
  la ejecución pasa a `CANCELLED` con su `cancelledAt` y se conserva en el histórico (caso 6).
- `backend/src/@app/biller/billing-run/application/cancel-billing-run/biller-cancel-billing-run-billing-run.handler.ts:120-124` —
  el borrado de la fila del registro de periodo, que es lo que devuelve el mes a facturable (caso 7).
- `backend/src/@app/biller/billing-run/application/cancel-billing-run/biller-cancel-billing-run-billing-run.handler.ts:23-26,53-57` —
  `CANCELLABLE_STATES` y la guarda de estado (caso 5).

### Tests

- `backend/src/@app/biller/billing-run/application/cancel-billing-run/biller-cancel-billing-run-billing-run.handler.spec.ts:73` —
  `'clears billedAt on the charges the run consumed, sets the run CANCELLED, and releases the period registry row'`.
- `backend/src/@app/biller/billing-run/application/cancel-billing-run/biller-cancel-billing-run-billing-run.handler.spec.ts:43` —
  `'deletes lines, then invoices, then the remittance, all inside ONE transaction, in that order'`.
- `backend/src/@app/biller/billing-run/application/cancel-billing-run/biller-cancel-billing-run-billing-run.handler.spec.ts:100` —
  `'reverts charges by the full last-day instant window, independent of the process TZ (F1)'`.
- `backend/src/@app/biller/billing-run/application/cancel-billing-run/biller-cancel-billing-run-billing-run.handler.spec.ts:126` —
  `'refuses a run that has not reached COMPLETED or COMPLETED_WITH_ERRORS, and deletes nothing'`.
- `backend/src/@app/biller/billing-run/application/cancel-billing-run/biller-cancel-billing-run-billing-run.handler.spec.ts:139` —
  `'rolls back the whole transaction when a step fails part way through'`.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.spec.ts:275` —
  `'stamps billedAt on the consumed charges inside the SAME transaction as the invoice composition'`.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.spec.ts:232` —
  `'windows transits, services AND charges by the full last-day instant, independent of the process TZ (F1)'`.

### Reglas relacionadas

- **BR-BILLER-009** — anular es una de las dos formas de liberar el registro de periodo.
- **BR-BILLER-010** — anular es el único camino para volver a facturar un mes ya facturado.
