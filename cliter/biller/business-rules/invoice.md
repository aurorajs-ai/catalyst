---
bounded_contexts:
  - biller
aggregates:
  - biller/invoice
  - biller/invoice-line
  - biller/billing-run
  - biller/billing-run-stage
  - biller/remittance
last_updated: 2026-09-05
keywords:
  - factura
  - invoice
  - idempotencia
  - idempotency key
  - relanzar sin duplicar
  - nada que facturar
  - total negativo
  - a devolver
  - toRefund
  - número de factura
  - secuencia
paths:
  - cliter/biller/invoice.aurora.yaml
  - cliter/biller/invoice-line.aurora.yaml
  - backend/src/@app/biller/billing-run/application/compose/biller-billing-invoice-composer.service.ts
  - backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.ts
  - backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts
  - backend/src/@app/biller/billing-run/application/workers/biller-remittance-worker.ts
  - backend/src/@app/biller/billing-run/shared/services/biller-billing-run-remittance-settlement.service.ts
  - backend/src/@app/biller/invoice/domain/biller-invoice.field-schema.ts
  - backend/src/@app/biller/invoice/infrastructure/drizzle/biller-invoice-number.schema.ts
---

# Reglas de Invoice (biller)

> **Glosario**:
>
> - **Clave de idempotencia**: una huella única por `(ejecución, cliente, periodo)`. La base de
>   datos la guarda con un índice único, así que un segundo intento de facturar lo mismo choca
>   contra el índice en vez de crear una factura repetida.
> - **Idempotente**: repetir la operación deja el sistema igual que hacerla una sola vez.
> - **A devolver (`toRefund`)**: marca de una factura cuyo total sale negativo. Se emite igual, pero
>   queda fuera de la remesa, porque una remesa cobra y esta factura devuelve.
> - **Secuencia**: contador que lleva la base de datos. Garantiza que dos facturas nunca reciben el
>   mismo número, aunque se emitan a la vez.
> - **Calculadora (`calculator`)**: la pieza que recibe los datos de un cliente en un periodo y
>   devuelve el borrador de su factura, o `null` si no hay nada que facturar. Es una costura
>   deliberada: las reglas de cálculo llegan en un change posterior.
> - **Plaza reservada**: la etapa `INVOICE` apunta cuántas facturas espera antes de que se produzca
>   ninguna — una por cliente seleccionado. Cada cliente resuelve exactamente una.

---

## Cascadas que afectan a este agregado

- ← **BR-BILLER-013** (vive en [`billing-run-stage.md`](./billing-run-stage.md)): los contadores por
  etapa son lo que decide cuándo se liquida la remesa de estas facturas.
- ← **BR-BILLER-018** (vive en [`charge.md`](./charge.md)): anular un mes borra físicamente estas
  facturas y sus líneas antes de devolver los cargos a pendientes.

---

## BR-BILLER-014 — Idempotencia por `(runId, customerId, period)`: relanzar nunca duplica una factura

| Campo     | Valor                                                                            |
| --------- | -------------------------------------------------------------------------------- |
| Estado    | `active`                                                                         |
| Severidad | `blocking`                                                                       |
| Origen    | `openspec/changes/archive/2026-09-05-add-biller-billing-run-pipeline/proposal.md` |

### Enunciado

Un cliente tiene como mucho una factura por combinación de ejecución, cliente y periodo. La
combinación se guarda como una clave sintética (`runId:customerId:period`) con índice único, así
que volver a ejecutar el trabajo de ese cliente para la misma ejecución y periodo no crea una
segunda factura ni consume un número más.

### Casos exhaustivos

| # | Situación                                                                             | Resultado                                                                                                                             |
| - | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 1 | Primera vez que se factura ese cliente en esa ejecución y periodo                      | Se lee la secuencia, se compone el número y se crea la factura. El compositor devuelve `created: true`                                |
| 2 | El trabajo se vuelve a ejecutar y la factura ya existe                                 | La comprobación previa la encuentra por la clave, devuelve `created: false` y **no** llega a leer la secuencia: no se quema ningún número |
| 3 | Dos ejecuciones del mismo trabajo compiten y ambas pasan la comprobación previa        | La segunda choca contra el índice único de `idempotencyKey`; el conflicto se captura, se recupera la factura ganadora y el trabajo termina sin fallar |
| 4 | El conflicto es de otro campo (por ejemplo, una colisión real de `number`)             | **No** se captura: se propaga como error real. La captura está estrechada al conflicto cuyo campo es `idempotencyKey`                  |
| 5 | Se borra el periodo y se vuelve a facturar, con una ejecución nueva                    | El mismo cliente se factura otra vez: la clave lleva el `runId`, y el `runId` es distinto                                              |
| 6 | El mismo cliente en otro periodo de la misma ejecución                                 | No puede darse: una ejecución factura un único periodo. La clave incluye el periodo de todos modos, para que la huella sea legible por sí sola |
| 7 | Un reintento de un cliente que ya tenía factura (BR-BILLER-011, caso 8)                | El handler de reintento lo rechaza antes de encolar nada, precisamente porque este camino leería `created: false` y descuadraría la etapa `INVOICE` |

### Asunciones a verificar

- **[ASUNCIÓN]**: el camino del caso 3 tiene un límite conocido y documentado (`design.md`,
  follow-ups diferidos). Tras un conflicto de índice único, Postgres deja la transacción abortada
  del lado del servidor, de modo que la segunda consulta a `findExisting` sobre esa misma conexión
  puede lanzar `current transaction is aborted` en lugar de devolver la factura ganadora. El
  arreglo pendiente es tomar un `SAVEPOINT` antes del `INSERT` y volver a él en el `catch`. La
  garantía de "nunca hay dos facturas" **no** depende de ese arreglo: la da el índice único.

### Implementa

- `cliter/biller/invoice.aurora.yaml:81-87` — `idempotencyKey`, `index: unique`, `readonly: true`,
  con la descripción que declara la regla.
- `backend/src/@app/biller/invoice/infrastructure/drizzle/biller-drizzle-invoice.schema.ts:47` — el
  índice único `biller_invoice_idempotency_key`: la garantía real, la que sostiene el caso 3.
- `backend/src/@app/biller/billing-run/application/compose/biller-billing-invoice-composer.service.ts:82` —
  la composición de la clave: `${runId}:${customerId}:${period}` (casos 5 y 6).
- `backend/src/@app/biller/billing-run/application/compose/biller-billing-invoice-composer.service.ts:84-87` —
  la comprobación previa, colocada **antes** de leer la secuencia, que es lo que evita quemar un
  número en el caso 2.
- `backend/src/@app/biller/billing-run/application/compose/biller-billing-invoice-composer.service.ts:123-129` —
  la captura del conflicto de carrera y la recuperación de la factura ganadora (caso 3).
- `backend/src/@app/biller/billing-run/application/compose/biller-billing-invoice-composer.service.ts:37-51` —
  `isIdempotencyKeyConflict`: el estrechamiento que hace que cualquier otro conflicto se propague
  (caso 4).
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:214` — el
  worker distingue "creada" de "ya existía" a través de `composed.created`.
- `backend/src/@app/biller/billing-run/application/retry-billing-run-customer/biller-retry-billing-run-customer-billing-run.handler.ts:60-69` —
  la guarda que impide que un reintento innecesario recorra este camino (caso 7).

### Tests

- `backend/src/@app/biller/billing-run/application/compose/biller-billing-invoice-composer.service.spec.ts:69` —
  `'creates no second invoice and consumes no number when an invoice already exists for this run/customer/period'`.
- `backend/src/@app/biller/billing-run/application/compose/biller-billing-invoice-composer.service.spec.ts:84` —
  `'catches an idempotencyKey unique-violation from a concurrent racing insert and completes without throwing'`.
- `backend/src/@app/biller/billing-run/application/compose/biller-billing-invoice-composer.service.spec.ts:101` —
  `'rethrows a conflict on a field OTHER than idempotencyKey (e.g. a genuine number collision)'`.
- `backend/src/@app/biller/billing-run/application/retry-billing-run-customer/biller-retry-billing-run-customer-billing-run.handler.spec.ts:59` —
  `'refuses a customer with no unresolved error, and touches no counter'` (caso 7).

### Reglas relacionadas

- **BR-BILLER-011** — la idempotencia es lo que hace seguro reintentar un cliente.
- **BR-BILLER-017** — el número de factura se lee de la secuencia **después** de la comprobación de
  idempotencia, y por eso un relanzamiento no consume número.

---

## BR-BILLER-015 — Un cliente sin nada que facturar no genera factura y aun así cuenta como procesado

| Campo      | Valor                                                                            |
| ---------- | -------------------------------------------------------------------------------- |
| Estado     | `active`                                                                         |
| Severidad  | `blocking`                                                                       |
| Origen     | `openspec/changes/archive/2026-09-05-add-biller-billing-run-pipeline/proposal.md` |
| Trigger en | biller/invoice (la calculadora devuelve `null`)                                   |
| Efecto en  | biller/billing-run (`customersOk`, `invoicesCreated`), biller/billing-run-stage (plaza de `INVOICE`) |

### Enunciado

Un cliente sin dispositivos, sin tránsitos, sin servicios y sin cargos pendientes en el periodo no
produce factura, no consume número de factura y no entra en la remesa; pero cuenta igual como
cliente procesado por la ejecución, y resuelve por sí mismo la plaza que la etapa `INVOICE` le
tenía reservada.

### Diagrama de cascada

```
cliente sin ningun dato facturable en el periodo
  |
  v
la calculadora devuelve null
  |
  +--> NO se abre transaccion: ni factura, ni lineas, ni sello de cargos
  +--> NO se lee la secuencia: no se quema numero
  +--> NO se encola trabajo de factura ni de PDF
  |
  v
etapa CUSTOMER: jobsCompleted +1   |   billing-run: customersOk +1
  |
  v  cliente FRESCO (sin error previo sin resolver)
etapa INVOICE: se resuelve su plaza reservada
  |
  +--> esa resolucion cierra la etapa --> se liquida la remesa
```

### Casos exhaustivos

| # | Cliente en el periodo                                          | Historia previa en la ejecución            | Resultado                                                                                                                              |
| - | --------------------------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 1 | Sin dispositivos, tránsitos, servicios ni cargos pendientes     | Ninguna (cliente fresco)                     | Sin factura, sin número consumido y sin entrada en la remesa. `customersOk` +1 e `invoicesCreated` **sin tocar**; resuelve su plaza de `INVOICE` |
| 2 | Igual que el 1, y esa resolución deja la etapa `INVOICE` a cero | Ninguna                                      | Además se liquida la remesa de la ejecución                                                                                            |
| 3 | Igual que el 1                                                  | Tenía un error sin resolver (viene de un reintento) | No se toca la etapa `INVOICE`: su plaza ya se resolvió cuando aquel cliente hizo dead-letter. Decrementarla otra vez descuadraría el contador |
| 4 | Con al menos un dato facturable (por ejemplo, un dispositivo)   | Ninguna                                      | La calculadora devuelve un borrador y se compone la factura por el camino normal                                                       |
| 5 | Ejecución de 7 clientes, 1 de ellos sin nada que facturar       | —                                            | La ejecución informa 7 clientes procesados y 6 facturas creadas: un lector puede distinguir ambas cosas                                |
| 6 | Con cargos, pero todos ya facturados (`billedAt` sellado)       | Ninguna                                      | Se comporta como el caso 1: la consulta de cargos filtra por `billedAt` nulo, así que un cargo ya consumido no cuenta como facturable  |

### Asunciones a verificar

- **[ASUNCIÓN]**: la calculadora de este change decide "nada que facturar" mirando únicamente si
  las cuatro colecciones están vacías. Cuando lleguen las doce reglas de cálculo, ese criterio puede
  afinarse (por ejemplo, un cliente con datos cuyo importe resultante sea cero). El invariante que
  esta regla fija — sin factura, sin número, sin remesa, pero procesado — no cambia con ello.

### Implementa

- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.ts:16-25` —
  la calculadora devuelve `null` cuando las cuatro colecciones están vacías (casos 1 y 4).
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:125-133` — la
  consulta de cargos filtra `billedAt` nulo, que es lo que hace cierto el caso 6.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:193-225` — la
  transacción entera (factura, líneas, sello de cargos) queda dentro del `if (draft !== null)`: con
  `null` no se abre nada.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:241-246` — la
  etapa `CUSTOMER` se completa y `customersOk` sube igual (caso 1).
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:248-252` —
  `invoicesCreated` sube **solo** cuando hubo factura (caso 5).
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:253-263` — el
  cliente fresco sin nada que facturar resuelve su propia plaza de `INVOICE` y, si con eso cierra la
  etapa, liquida la remesa (casos 1 y 2).
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:264-265` — el
  comentario que fija el caso 3: un cliente reintentado no vuelve a tocar la etapa `INVOICE`.
- `backend/src/@app/biller/billing-run/application/workers/biller-cycle-worker.ts:75-79` — la etapa
  `INVOICE` reserva una plaza por cliente seleccionado, no una por factura: por eso hay algo que
  resolver aunque no se produzca ninguna.
- `cliter/biller/billing-run.aurora.yaml:81-86` — `invoicesCreated`, con la descripción que declara
  por qué es distinto de `customersOk` (caso 5).

### Tests

- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.spec.ts:56` —
  `'returns null for a customer with no billable item in the period (CN-11)'`.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.spec.ts:129` —
  `'writes no invoice but still completes the CUSTOMER stage job when the calculator returns null (nothing to bill)'`.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.spec.ts:150` —
  `'(F5) a FRESH customer (no prior unresolved error) with nothing to bill resolves its own reserved INVOICE slot directly'`.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.spec.ts:163` —
  `'(F5) settles the remittance when resolving its own nothing-to-bill INVOICE slot happens to close the stage'`.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.spec.ts:175` —
  `'(F5) a RETRIED customer (prior unresolved error) with nothing to bill does NOT touch the INVOICE stage again — its slot was already resolved at dead-letter time'`.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.spec.ts:299` —
  `'enqueues the invoice job and increments the run counters when an invoice was actually created'` (el contraste del caso 5).

### Reglas relacionadas

- **BR-BILLER-013** — la plaza reservada de la etapa `INVOICE` y su contabilidad atómica.
- **BR-BILLER-017** — no consumir número es parte de esta regla: la secuencia se lee dentro del
  compositor, y con `null` no se llega a él.

---

## BR-BILLER-016 — Una factura con total negativo se emite marcada a devolver y queda excluida de la remesa

| Campo      | Valor                                                                            |
| ---------- | -------------------------------------------------------------------------------- |
| Estado     | `active`                                                                         |
| Severidad  | `blocking`                                                                       |
| Origen     | `openspec/changes/archive/2026-09-05-add-biller-billing-run-pipeline/proposal.md` |
| Trigger en | biller/invoice (`toRefund`)                                                      |
| Efecto en  | biller/remittance (`invoiceCount`, `totalAmount`)                                |

### Enunciado

Una factura cuyo total sale negativo se emite igual, con número de la misma serie y el mismo
formato, marcada como pendiente de devolución. Esa marca la deja fuera de la remesa: una remesa
cobra, y esta factura devuelve.

### Diagrama de cascada

```
la calculadora devuelve un borrador con toRefund = true
  |
  v
invoice: se crea con numero de la MISMA serie y toRefund = true
  |
  +--> worker REMITTANCE (remesa principal): filtra toRefund = false --> no la recoge
  |         y su importe no entra en totalAmount
  |
  +--> settle() (factura reintentada que se une a una remesa abierta): return temprano
            --> ni se une a la remesa ni suma a su total
```

### Casos exhaustivos

| # | Total de la factura | Camino                                                     | Resultado                                                                                                     |
| - | ------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| 1 | Negativo            | Composición de la factura                                   | Se emite con número de la misma secuencia y el mismo formato, y con `toRefund = true`                        |
| 2 | Negativo            | Worker de la remesa (remesa principal de la ejecución)      | No entra en la selección: la consulta filtra `toRefund = false`. Ni cuenta en `invoiceCount` ni suma en `totalAmount` |
| 3 | Negativo            | Liquidación de una factura reintentada sobre una remesa abierta | Retorno temprano: no se le pone `remittanceId` ni se toca el total de la remesa                             |
| 4 | Cero o positivo     | Worker de la remesa                                         | Entra en la remesa, cuenta en `invoiceCount` y suma en `totalAmount`                                          |
| 5 | Cualquiera          | Escritura desde el panel o la API                           | `toRefund` es `readonly`: no aparece en los inputs de creación ni de actualización. Solo lo escribe el backend desde el borrador de la calculadora |

### Asunciones a verificar

- **[ASUNCIÓN]**: hoy **ninguna** factura llega a marcarse a devolver. La calculadora de este change
  devuelve siempre `toRefund: false` con totales a cero, porque las doce reglas de cálculo llegan en
  un change posterior. Lo que está implementado y probado es el otro lado de la regla: en cuanto una
  factura traiga la marca, ni la remesa principal la recoge ni la liquidación la une a una remesa
  abierta. La severidad se mantiene `blocking` porque el día que la calculadora produzca negativos,
  romper esta regla significa cobrarle a un cliente un dinero que se le debe.

### Implementa

- `cliter/biller/invoice.aurora.yaml:112-117` — `toRefund`, `readonly: true`, `defaultValue: false`,
  con la descripción que declara "keeps its series and number but is excluded from its run's
  remittance" (casos 1 y 5).
- `backend/src/@app/biller/billing-run/application/compose/biller-billing-invoice-composer.service.ts:119` —
  la marca se copia del borrador de la calculadora a la factura; el número se compone igual que
  para cualquier otra (caso 1).
- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.ts:27-33` —
  el borrador que produce hoy la calculadora: siempre `toRefund: false` (ver la asunción anterior).
- `backend/src/@app/biller/billing-run/application/workers/biller-remittance-worker.ts:57-59` — la
  remesa principal selecciona solo las facturas con la marca a `false` (caso 2).
- `backend/src/@app/biller/billing-run/application/workers/biller-remittance-worker.ts:62-64` — el
  total de la remesa se suma sobre esa misma selección, así que una factura a devolver no puede
  colarse en el importe.
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-remittance-settlement.service.ts:61-63` —
  el retorno temprano que impide unir una factura a devolver a una remesa abierta (caso 3).
- `backend/src/@api/biller/invoice/graphql/biller-invoice.graphql:90-112` — `toRefund` no está en
  `BillerCreateInvoiceInput` ni en `BillerUpdateInvoiceByIdInput` (caso 5).

### Tests

- `backend/src/@app/biller/billing-run/application/workers/biller-remittance-worker.spec.ts:37` —
  `'collects only the invoices with the refund flag clear'`.
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-remittance-settlement.service.spec.ts:87` —
  `'does NOT join a refund-flagged invoice'`.
- `backend/src/@app/biller/billing-run/application/workers/biller-remittance-worker.spec.ts:47` —
  `'writes the remittance as GENERATED with the collected invoice count and total, and stamps its reference onto each invoice'` (el contraste del caso 4).

El caso 1 (que una factura a devolver conserve serie y número) no tiene test propio, porque hoy
ninguna calculadora produce un total negativo. El mecanismo que lo garantiza es que el compositor
no ramifica por `toRefund`: la marca se copia después de componer el número.

### Reglas relacionadas

- **BR-BILLER-017** — la factura a devolver toma su número de la misma secuencia que cualquier otra.

---

## BR-BILLER-017 — El número de factura lo asigna el backend desde una secuencia y ningún cliente puede escribirlo

| Campo     | Valor                                                                            |
| --------- | -------------------------------------------------------------------------------- |
| Estado    | `active`                                                                         |
| Severidad | `blocking`                                                                       |
| Origen    | `openspec/changes/archive/2026-09-05-add-biller-billing-run-pipeline/proposal.md` |

### Enunciado

Cada factura lleva un número compuesto por el prefijo configurado, un valor secuencial de diez
dígitos con ceros a la izquierda y el mes y año del periodo facturado. El valor secuencial lo da
una secuencia de la base de datos, dentro de la misma transacción que escribe la factura, y ningún
cliente puede fijarlo ni cambiarlo.

### Casos exhaustivos

| # | Situación                                                                | Resultado                                                                                                                                    |
| - | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1 | Ejecución del periodo `202607` lanzada en septiembre                     | El sufijo es `0726` (mes y año del periodo facturado), no el del día en que se ejecuta. El compositor lo saca del propio periodo, nunca del reloj |
| 2 | Varias facturas emitidas a la vez                                        | Cada una recibe un número distinto: cada composición hace su propio `nextval` sobre la secuencia                                              |
| 3 | Un `INSERT` intentaría repetir un número                                  | El índice único de `number` lo rechaza. El conflicto **no** entra en la captura de idempotencia y se propaga como error real                  |
| 4 | Un payload de creación o de actualización trae el número                 | No hay dónde ponerlo: `number` no aparece en `BillerCreateInvoiceInput`, ni en `BillerUpdateInvoiceByIdInput`, ni en el DTO REST. GraphQL rechaza el campo desconocido nombrándolo |
| 5 | Una transacción de cliente se deshace después de haber leído la secuencia | Ese número se pierde: quedan huecos en la serie. Aceptado y documentado — lo que importa es que sean únicos y crecientes, no que sean correlativos sin saltos |
| 6 | Relanzar el trabajo de un cliente ya facturado                           | No se lee la secuencia: la comprobación de idempotencia corta antes (BR-BILLER-014, caso 2)                                                  |
| 7 | Se regenera el módulo `invoice` con el CLI                               | La secuencia sobrevive: su definición vive en un fichero propio, fuera del esquema Drizzle que el generador reescribe                        |

### Implementa

- `cliter/biller/invoice.aurora.yaml:74-80` — `number`: `index: unique`, `readonly: true`, con la
  descripción que declara la composición y la prohibición de escribirlo desde fuera.
- `backend/src/@app/biller/invoice/infrastructure/drizzle/biller-invoice-number.schema.ts:15-19` — la
  declaración de la secuencia `biller_invoice_number_seq`. La cabecera del fichero (`:1-12`) explica
  por qué vive aparte del esquema del agregado: para sobrevivir a una regeneración (caso 7).
- `backend/src/database/migrations/drizzle/20260904235725_add-biller-invoice-number-sequence/migration.sql:1` —
  la migración que crea la secuencia en la base de datos.
- `backend/src/@app/biller/billing-run/application/compose/biller-billing-invoice-composer.service.ts:90-92` —
  el `nextval` dentro de la transacción de la factura, y la composición del número (caso 2).
- `backend/src/@app/biller/billing-run/application/compose/biller-billing-invoice-composer.service.ts:53-60` —
  `composeInvoiceNumber`: diez dígitos con ceros a la izquierda y el sufijo `MMAA` sacado del
  periodo facturado, nunca del reloj (caso 1).
- `backend/src/@app/biller/invoice/infrastructure/drizzle/biller-drizzle-invoice.schema.ts:46` — el
  índice único `biller_invoice_number` (caso 3).
- `backend/src/@app/biller/billing-run/application/compose/biller-billing-invoice-composer.service.ts:37-51` —
  el estrechamiento de la captura: un conflicto de `number` se propaga en lugar de tratarse como
  carrera de idempotencia (caso 3).
- `backend/src/@api/biller/invoice/graphql/biller-invoice.graphql:90-124` — `number` no aparece en
  ninguno de los tres inputs de escritura (caso 4).
- `backend/src/@api/biller/invoice/dto/biller-create-invoice.dto.ts:7-68` — el DTO REST de creación
  tampoco lo declara (caso 4).
- `backend/src/@app/biller/invoice/domain/biller-invoice.field-schema.ts:73-80` — el field schema
  marca `number` como `readonly`, que es el origen de todo lo anterior.
- `backend/src/@app/biller/billing-run/application/compose/biller-billing-invoice-composer.service.ts:84-87` —
  la comprobación de idempotencia, colocada antes del `nextval` (caso 6).

### Tests

- `backend/src/@app/biller/billing-run/application/compose/biller-billing-invoice-composer.service.spec.ts:50` —
  `"composes the invoice number's suffix from the BILLED period, not a clock read (design D5)"`.
- `backend/src/@app/biller/billing-run/application/compose/biller-billing-invoice-composer.service.spec.ts:150` —
  `'never accepts an externally supplied invoice number — the input type has no such member'`.
- `backend/src/@app/biller/billing-run/application/compose/biller-billing-invoice-composer.service.spec.ts:69` —
  `'creates no second invoice and consumes no number when an invoice already exists for this run/customer/period'` (caso 6).
- `backend/src/@app/biller/billing-run/application/compose/biller-billing-invoice-composer.service.spec.ts:101` —
  `'rethrows a conflict on a field OTHER than idempotencyKey (e.g. a genuine number collision)'` (caso 3).

El caso 2 (dos facturas concurrentes) no tiene test de concurrencia real: la suite es unitaria. La
unicidad la sostienen la secuencia de Postgres y el índice único de `number`, ambos verificados en
el esquema y en la migración.

### Reglas relacionadas

- **BR-BILLER-012** — el formato del número es uno de los parámetros congelados en la ejecución.
- **BR-BILLER-014** — la idempotencia es lo que evita quemar un número al relanzar.
- **BR-BILLER-016** — una factura a devolver toma su número de esta misma secuencia.
