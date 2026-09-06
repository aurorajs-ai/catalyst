---
bounded_contexts:
  - biller
aggregates:
  - biller/invoice
  - biller/invoice-line
  - biller/billing-run
  - biller/billing-run-stage
  - biller/remittance
last_updated: 2026-09-06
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
  - seis conceptos en orden fijo
  - six concepts in a fixed order
  - concepto cero no se emite
  - zero concept not emitted
  - IVA
  - VAT
  - vatRounding
  - vatRate
  - base imponible
  - pre-tax base
  - cuadre total = base + IVA
  - invoice balances
  - criterio refinado
  - refined criterion
paths:
  - cliter/biller/invoice.aurora.yaml
  - cliter/biller/invoice-line.aurora.yaml
  - backend/src/@app/biller/billing-run/application/compose/biller-billing-invoice-composer.service.ts
  - backend/src/@app/biller/billing-run/application/calculate/**
  - backend/src/@app/biller/billing-run/shared/functions/**
  - backend/src/@app/biller/billing-run/domain/biller-billing-parameters.types.ts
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
>   devuelve el borrador de su factura, o `null` si no hay nada que facturar. Es una función pura: no
>   lee repositorio, ni cola, ni reloj, ni configuración — solo su argumento.
> - **Concepto (de factura)**: una línea del resumen, con su texto, su importe neto y sus dos
>   contadores (dispositivos y elementos agregados). La calculadora produce conceptos; el compositor
>   los persiste como `biller_invoice_line`, en el orden en que llegaron.
> - **Base imponible (`netTotal`)**: la suma de los importes netos de las líneas, antes de impuestos.
> - **Redondeo del IVA (`vatRounding`)**: parámetro congelado en la ejecución que decide si el IVA se
>   redondea una sola vez sobre la base (`TOTAL`, por defecto) o línea a línea (`LINE`).
> - **Escala**: los decimales que la columna guarda. En este bounded context los importes son
>   `decimal[12,2]` y los tipos `decimal[5,4]`. Todo importe que la calculadora devuelve viene ya
>   exacto a su escala, porque al persistir pasa por un `number` de JavaScript.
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

- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.ts:40-49` —
  el punto en el que la calculadora devuelve `null` y con ello dispara toda la cascada de esta regla
  (casos 1 y 4). El criterio que se evalúa ahí es hoy el refinado de **BR-BILLER-025** —"no se compuso
  ninguna línea"— en lugar de las cuatro colecciones vacías; ese cambio de condición es exactamente lo
  que anticipa la asunción de arriba, y el invariante que fija esta regla es el mismo.
- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.ts:51` —
  la rama contraria: con al menos un concepto se totaliza y se devuelve el borrador (caso 4).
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

- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.spec.ts:77` —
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
- **BR-BILLER-025** — vive en este mismo archivo y **extiende** esta regla. Lleva el criterio de la
  entrada al resultado: de "sin dispositivos, sin tránsitos, sin servicios y sin cargos pendientes" a
  "no se compuso ninguna línea". Es la refinación que la asunción de arriba anunció; el invariante que
  esta regla fija —sin factura, sin número, sin remesa, pero procesado— no cambia con ella, y el
  enunciado y la tabla de casos de esta regla siguen siendo válidos tal cual.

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

- **Resuelta**: cuando esta regla se escribió, ninguna factura podía llegar a marcarse a devolver,
  porque la calculadora devolvía siempre `toRefund: false` con totales a cero. Las doce reglas de
  cálculo ya existen (`openspec/changes/archive/2026-09-06-add-biller-calculation-rules/`), así que
  el caso es alcanzable: una devolución por baja anticipada mayor que el consumo del mes invierte la
  factura, y esa inversión es lo que enciende la marca. Ver **BR-BILLER-021** para la devolución que
  la produce y **BR-BILLER-024** para el cuadre que decide el signo.

### Implementa

- `cliter/biller/invoice.aurora.yaml:112-117` — `toRefund`, `readonly: true`, `defaultValue: false`,
  con la descripción que declara "keeps its series and number but is excluded from its run's
  remittance" (casos 1 y 5).
- `backend/src/@app/biller/billing-run/application/compose/biller-billing-invoice-composer.service.ts:119` —
  la marca se copia del borrador de la calculadora a la factura; el número se compone igual que
  para cualquier otra (caso 1).
- `backend/src/@app/biller/billing-run/application/calculate/biller-compose-invoice-totals.function.ts:89` —
  donde se decide la marca: `toRefund` es cierto cuando el neto de la factura es **estrictamente**
  negativo, comparado como entero a escala 2 para que un cero exacto no se marque.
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

- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.spec.ts:609` —
  `'inverts the invoice when the early-termination refund outweighs the month consumption'`: el caso
  que produce el negativo, con la marca encendida.
- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.spec.ts:637` —
  `'leaves a positive total unflagged, so the run remittance collects it as usual'`.

El caso 1 (que una factura a devolver conserve serie y número) sigue sin test propio de extremo a
extremo, aunque ya sea alcanzable. El mecanismo que lo garantiza es que el compositor no ramifica
por `toRefund`: la marca se copia después de componer el número, así que la serie no puede depender
de ella.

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

---

## BR-BILLER-023 — El resumen de la factura son seis conceptos en orden fijo, y un concepto cuyo importe es cero no se emite

| Campo      | Valor                                                                                          |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                       |
| Severidad  | `blocking`                                                                                     |
| Origen     | `openspec/changes/archive/2026-09-06-add-biller-calculation-rules/proposal.md`                  |
| Trigger en | biller/invoice (la calculadora compone el borrador)                                             |
| Efecto en  | biller/invoice-line (`concept`, `netAmount`, `deviceCount`, `quantity`, `sourceRef`, `sort`)     |

### Enunciado

El resumen de la factura son seis conceptos, siempre en este orden: la cuota de servicio, la
devolución de cuota, los peajes de autopista, los parkings y zona regulada, los otros servicios y los
cargos adicionales. Un concepto cuyo importe del periodo sale cero **no se emite en absoluto** — no
aparece con importe cero.

El orden lo fija la especificación de la factura impresa, así que es una propiedad del resultado y no
una comodidad de implementación. Dentro del primer concepto la cuota anual precede a la de pago por
uso; dentro del último, los cargos siguen el orden de su `chargedAt` y, a igualdad, de su `id`. Con
eso, dos ejecuciones sobre los mismos datos producen el mismo conjunto de líneas byte a byte, en las
mismas posiciones. Cada concepto informa además de sobre cuántos dispositivos se calculó su importe
(`deviceCount`) y cuántos elementos de origen agregó (`quantity`).

### Diagrama de cascada

```
main(input)
  |
  +--> 1a. cuota anual        (BR-BILLER-019)  --> concepto o null
  +--> 1b. cuota pago por uso (BR-BILLER-020)  --> concepto o null
  +--> 2.  devolucion cuota   (BR-BILLER-021)  --> concepto o null
  +--> 3.  peajes autopistas  (BR-BILLER-022)  --> concepto o null
  +--> 4.  parkings / zona regulada            --> concepto o nada
  +--> 5.  otros servicios                     --> concepto o nada
  +--> 6.  cargos adicionales                  --> 0..N conceptos
  |
  v
se descartan los null  (la regla del cero)
  |
  +--> quedan 0 conceptos --> null: nada que facturar (BR-BILLER-025)
  |
  +--> queda al menos 1
         |
         v
       billerComposeInvoiceTotals: IVA y totales (BR-BILLER-024)
         |
         v
       el compositor persiste el INDICE del array como invoice_line.sort
```

### Casos exhaustivos

| #  | Conceptos con importe en el periodo                                                        | Resultado                                                                                                                                                                                              |
| -- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1  | los seis, con cuota anual y de pago por uso, y dos cargos (08/07 y 20/07)                  | 8 líneas en este orden: cuota anual, cuota de pago por uso, devolución, peajes, parkings, otros servicios, cargo del 08/07, cargo del 20/07                                                              |
| 2  | solo tránsitos de autopista                                                                | Exactamente 1 línea, `Peajes Autopistas`. Ninguna línea de cuota, devolución, servicios ni cargos, ni siquiera a 0,00                                                                                   |
| 3  | los mismos datos entregados en otro orden (tránsitos, servicios, cargos y dispositivos invertidos) | Conjunto de líneas idéntico, en posiciones idénticas: el resultado no depende del orden de llegada                                                                                             |
| 4  | servicios `ORA` y servicios `EESS`/`REST`                                                  | Dos líneas separadas, `Parkings / Zona regulada` y `Otros servicios`, en ese orden y nunca fusionadas en un importe combinado                                                                            |
| 5  | dos cargos pendientes del mismo cliente                                                    | Dos líneas `Cargos adicionales – <concepto>`, una por cargo, cada una con su propio texto, su propio importe y su `sourceRef` apuntando al cargo de origen                                               |
| 6  | tránsitos y abonos que se cancelan exactamente                                             | Ninguna línea de peajes: su importe es cero                                                                                                                                                            |
| 7  | dos dispositivos anuales en su aniversario                                                 | UNA sola línea de cuota anual: todos comparten mes de aniversario, luego ventana cubierta                                                                                                              |
| 8  | un cargo cuyo texto derivado `Cargos adicionales – <concepto>` pasa de 255 caracteres      | La línea se emite con el texto recortado a 255, el ancho de la columna `biller_invoice_line.concept`. El texto íntegro sigue en el cargo de origen                                                       |
| 9  | un cargo de importe 0,00                                                                   | Ninguna línea para ese cargo                                                                                                                                                                           |
| 10 | una línea de servicio o de cargo, cualquiera                                               | `deviceCount: 0`, que la factura impresa muestra como un guion: un servicio no lleva enlace a dispositivo en el contrato de entrada, y un cargo no se atribuye a un conjunto de dispositivos             |

### Implementa

- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.ts:31-38`
  — las siete llamadas de `main()` en el orden normativo, y el `.filter(...)` que descarta los `null`:
  ahí es donde "un concepto cero no se emite" se convierte en "no hay línea" (casos 1, 2, 6 y 9).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-annual-fee-concept.function.ts:57-59`,
  `…/biller-build-pay-per-use-fee-concept.function.ts:50-52`,
  `…/biller-build-refund-concept.function.ts:152-154`,
  `…/biller-build-highway-toll-concept.function.ts:31-33`,
  `…/biller-build-service-concepts.function.ts:41-43` y
  `…/biller-build-charge-concepts.function.ts:44` — la regla del cero aplicada en cada uno de los
  siete productores, cada uno sobre su propio importe (casos 2, 6 y 9).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-service-concepts.function.ts:70-75`
  — los dos conceptos de servicios devueltos en su orden impreso, parkings primero (caso 4).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-service-concepts.function.ts:50`
  — `deviceCount: 0` en las líneas de servicio: `BillerBillingServiceSnapshot` no lleva enlace a
  dispositivo (caso 10).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-charge-concepts.function.ts:15-24`
  y `:42-43` — el desempate por `chargedAt` y luego por `id`, sobre una COPIA del array de entrada:
  lo que hace estable el conjunto de líneas (casos 1, 3 y 5).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-charge-concepts.function.ts:54`
  — el texto derivado recortado a `INVOICE_LINE_CONCEPT_MAX_LENGTH` (caso 8); `:55` — `deviceCount: 0`
  incluso cuando el cargo nombra un dispositivo (caso 10); `:63` — `sourceRef` con el id del cargo
  (caso 5).
- `backend/src/@app/biller/billing-run/application/calculate/biller-compose-invoice-totals.function.ts:61-73`
  — el mapeo respeta el orden en que llegaron los conceptos; no reordena nada (casos 1 y 3).
- `backend/src/@app/biller/billing-run/application/compose/biller-billing-invoice-composer.service.ts:133-146`
  — el compositor persiste el ÍNDICE del array como `sort`, que es lo que convierte el orden del
  borrador en el orden impreso (caso 1).
- `backend/src/@app/biller/billing-run/application/calculate/biller-invoice-concept.types.ts:21`
  — `BillerInvoiceConceptDraft`: el lado NETO de una línea. El impuesto lo añade un único paso
  posterior (BR-BILLER-024), en vez de repartir esa decisión entre los siete productores.

### Tests

- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.spec.ts:323`
  — `'emits the six concepts in the specified order, with the annual fee before the pay-per-use one'`
  (casos 1, 5, 7 y 10, sobre la factura ya compuesta).
- `…/biller-calculate-invoice.service.spec.ts:429` — `'produces an identical line set when the
  transits, services and charges arrive in a different order'` (caso 3).
- `…/biller-calculate-invoice.service.spec.ts:444` — `'emits exactly one line for a month that
  produces only transits, and no zero-amount line'` (caso 2).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-service-concepts.function.spec.ts:53`
  — `'aggregates ORA into Parkings / Zona regulada and the rest into Otros servicios, in that order'`
  (caso 4).
- `…/biller-build-service-concepts.function.spec.ts:81` — `'never merges the two into one combined
  amount'` (caso 4).
- `…/biller-build-service-concepts.function.spec.ts:119` — `'reports deviceCount 0 on both lines,
  because the service snapshot carries no device link'` (caso 10).
- `…/biller-build-service-concepts.function.spec.ts:133` — `'emits only the concept that has
  services'`; `:147` — `'emits no line for a concept whose services sum to exactly zero'`.
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-charge-concepts.function.spec.ts:53`
  — `'turns each charge into its own line, naming its own concept text'` (caso 5).
- `…/biller-build-charge-concepts.function.spec.ts:141` — `'orders the lines by chargedAt, then by id,
  whatever order the data arrived in'` (casos 1 y 3).
- `…/biller-build-charge-concepts.function.spec.ts:117` — `'bounds the derived concept at the invoice
  line column length'` (caso 8).
- `…/biller-build-charge-concepts.function.spec.ts:133` — `'reports a device count of zero even for a
  charge issued against a device'` (caso 10).
- `…/biller-build-charge-concepts.function.spec.ts:159` — `'emits no line for a charge whose amount is
  zero'` (caso 9); `:175` — `'does not mutate the input charges, not even by sorting them in place'`.
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-highway-toll-concept.function.spec.ts:171`
  — `'emits no line when the transits and credits cancel out to exactly zero'` (caso 6).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-annual-fee-concept.function.spec.ts:140`
  — `'sums two annual devices sharing the period into ONE line, counting both devices'` (caso 7);
  `:179` — `'emits no line when the tariffs sum to zero, because a zero concept is not emitted'`.
- `backend/src/@app/biller/billing-run/application/calculate/biller-compose-invoice-totals.function.spec.ts:168`
  — `'preserves the order the concepts arrived in, which the composer persists as the line sort'`
  (caso 1).

### Reglas relacionadas

- **BR-BILLER-019**, **BR-BILLER-020** y **BR-BILLER-021** — viven en `device.md`. Son los tres
  primeros huecos del resumen (cuota anual, cuota de pago por uso y devolución).
- **BR-BILLER-022** — vive en `transit.md`. Es el tercer concepto, `Peajes Autopistas`.
- **BR-BILLER-024** — vive en este mismo archivo. Es el paso siguiente: sobre este conjunto de líneas
  se calculan la base, el IVA y el total.
- **BR-BILLER-025** — vive en este mismo archivo. Es el caso límite de esta regla: si la regla del
  cero deja el conjunto vacío, no hay factura.
- **BR-BILLER-003** — vive en `transit.md`. Es la razón por la que los conceptos 3 y 6 incorporan
  importes en vez de derivarlos.

---

## BR-BILLER-024 — El IVA se calcula sobre la base de la factura, su redondeo lo decide `vatRounding` y el cuadre es total = base + IVA

| Campo      | Valor                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                    |
| Severidad  | `blocking`                                                                                  |
| Origen     | `openspec/changes/archive/2026-09-06-add-biller-calculation-rules/proposal.md`               |
| Trigger en | biller/invoice (la calculadora totaliza el conjunto de líneas)                                |
| Efecto en  | biller/invoice (`netTotal`, `taxTotal`, `grossTotal`) y biller/invoice-line (`taxRate`, `grossAmount`) |

### Enunciado

La base imponible de la factura es la suma de los importes netos de sus líneas; el impuesto es
`parameters.vatRate` aplicado a esa base; y el total bruto es la base más ese impuesto. El cuadre de
la factura es siempre **`total bruto = base + IVA`**.

`parameters.vatRounding` decide **dónde** se redondea a dos decimales: `TOTAL`, el valor por defecto,
redondea una sola vez sobre la base entera; `LINE` redondea el impuesto de cada línea y los suma.
Los dos parámetros se leen de los valores congelados en la ejecución (BR-BILLER-012); este paso no
lee configuración por su cuenta.

Dos consecuencias que se declaran en vez de esconderse:

1. **Toda línea lleva su propio `taxRate` y su propio `grossAmount`, sea cual sea el parámetro**,
   porque el contrato de línea los exige. `vatRounding` mueve el impuesto de la FACTURA, nunca las
   cifras por línea. Bajo `TOTAL`, la suma de los brutos de línea puede diferir del total bruto en
   hasta un céntimo: la factura impresa suma los importes NETOS y muestra una única cifra de IVA, no
   suma nunca los brutos de línea.
2. **La línea de peajes lleva el tipo de la FACTURA, no el de la concesionaria.** Un tránsito llega
   con su propio `taxRate`, que BR-BILLER-003 prohíbe revalorar y que aquí no se toca, pero el resumen
   muestra su suma neta y una sola cifra de IVA sobre la base entera.

Ningún importe monetario se calcula con aritmética de coma flotante: cada operando se convierte en un
entero exacto a su propia escala (céntimos para los importes, diezmilésimas para los tipos), se
multiplican los enteros y se divide de vuelta con un único paso de redondeo, medio alejándose del cero.

### Casos exhaustivos

Salvo indicación en contra, `vatRate` es 0,21.

| #  | Líneas (importe neto)      | `vatRounding` | Resultado                                                                                                                        |
| -- | -------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 1  | 19,96                      | `TOTAL`       | base 19,96, IVA 4,19, total 24,15 — el ejemplo trabajado de la definición de producto                                            |
| 2  | 120,00 + 26,30 + 57,50     | `TOTAL`       | base 203,80, IVA 42,80, total 246,60: la suma de los netos ES la base, exactamente                                               |
| 3  | 0,50 + 0,50                | `TOTAL`       | base 1,00, IVA 0,21, total 1,21 — un único redondeo sobre la base entera                                                          |
| 4  | 0,50 + 0,50                | `LINE`        | base 1,00, IVA 0,22, total 1,22 — 0,105 por línea redondea a 0,11 y se suman: un céntimo de diferencia con el caso 3               |
| 5  | 0,50 + 0,50                | ambos         | Las LÍNEAS son idénticas en los dos casos: bruto 0,61 y 0,61. El parámetro solo mueve el total de la factura                       |
| 6  | 0,50 + 0,50                | `TOTAL`       | La suma de los brutos de línea (1,22) NO coincide con el total bruto (1,21), y el cuadre válido es base + IVA                      |
| 7  | 100,00 con `vatRate` 0,0525 | `TOTAL`       | Las líneas llevan `taxRate: '0.0525'`, exacto a cuatro decimales; el IVA es 5,25                                                  |
| 8  | 22,25 de peajes cuyos tránsitos llegaron con `taxRate` 0,1000 | `TOTAL` | La línea lleva `0.2100`, el tipo de la FACTURA, y el IVA se calcula sobre la base entera                       |
| 9  | −90,00 (una devolución)    | `TOTAL`       | base −90,00, IVA −18,90, total −108,90: el signo se conserva en las tres cifras y en el bruto de la línea                          |
| 10 | conjunto vacío de conceptos | `TOTAL`       | base, IVA y total a 0,00 con cero líneas. Desde `main()` este caso no se alcanza: devuelve `null` antes (BR-BILLER-025)            |
| 11 | base negativa              | `TOTAL`       | La factura se emite con esos totales negativos y se marca a devolver (BR-BILLER-016). Un total de exactamente cero NO se marca      |

### Implementa

- `backend/src/@app/biller/billing-run/application/calculate/biller-compose-invoice-totals.function.ts:56-59`
  — el `taxRate` de la factura, normalizado a la escala 4 de las columnas de tipo (`decimal[5,4]`),
  caso 7.
- `backend/src/@app/biller/billing-run/application/calculate/biller-compose-invoice-totals.function.ts:61-73`
  — cada línea recibe ese mismo `taxRate` y su `grossAmount` = neto más su propio impuesto, con
  independencia de `vatRounding` (casos 5, 6 y 8).
- `backend/src/@app/biller/billing-run/application/calculate/biller-compose-invoice-totals.function.ts:75`
  — `netTotal` es la suma exacta de los netos de línea (caso 2).
- `backend/src/@app/biller/billing-run/application/calculate/biller-compose-invoice-totals.function.ts:77-82`
  — la bifurcación de `vatRounding`: `LINE` suma los impuestos por línea, `TOTAL` (por defecto)
  multiplica la base entera una sola vez (casos 3 y 4).
- `backend/src/@app/biller/billing-run/application/calculate/biller-compose-invoice-totals.function.ts:88`
  — `grossTotal = netTotal + taxTotal`, la identidad de cuadre (casos 1, 6 y 9).
- `backend/src/@app/biller/billing-run/application/calculate/biller-compose-invoice-totals.function.ts:89`
  — `toRefund` se decide sobre el entero de céntimos de `netTotal`, no sobre un `number` (caso 11).
- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.ts:51`
  — el único punto desde el que `main()` totaliza, después de las siete reglas de concepto.
- `backend/src/@app/biller/billing-run/shared/functions/biller-multiply-amount.function.ts:52-74`
  — `billerMultiplyAmount`: la multiplicación exacta de un importe por un tipo o una fracción. Cada
  operando se convierte a entero a su escala, se multiplican, y se divide de vuelta a escala 2 con un
  paso de redondeo nombrado. `0,21 × 19,96` no es representable en binario y `12,34 × 3` aterriza en
  `37.019999999999996`, así que ninguna línea pasa por `Number(a) * Number(b)`.
- `backend/src/@app/biller/billing-run/shared/functions/biller-multiply-amount.function.ts:18-26`
  — `divideRoundingHalfAwayFromZero`: media unidad se redondea alejándose del cero, también en
  negativo (casos 4 y 9).
- `backend/src/@app/biller/billing-run/shared/functions/biller-scaled-integer.function.ts:23-41`
  y `:44-49` — la política de redondeo del bounded context, enunciada UNA vez: cómo una cadena decimal
  se convierte en entero exacto a una escala, y cómo vuelve a cadena de punto fijo.
- `backend/src/@app/biller/billing-run/shared/functions/biller-add-amounts.function.ts:22-28`
  — la suma en céntimos enteros, que es la que no puede derivar sobre un conjunto largo de líneas.
- `backend/src/@app/biller/billing-run/application/compose/biller-billing-invoice-composer.service.ts:116-119`
  y `:140-143` — el único punto donde estos valores pasan por un `number` de JavaScript, al persistir.
  Es lossless porque todo lo que la calculadora devuelve viene YA redondeado a dos decimales (cuatro
  para un tipo): devolver más precisión que la columna es lo que aquí se truncaría en silencio.
- `backend/src/@app/biller/billing-run/domain/biller-billing-parameters.types.ts:13-24`
  — `BillerBillingParameters`, con `vatRate` y `vatRounding`; los cinco parámetros llegan congelados
  desde la ejecución (BR-BILLER-012).

### Tests

- `backend/src/@app/biller/billing-run/application/calculate/biller-compose-invoice-totals.function.spec.ts:41`
  — `'applies the product definition worked example — 19,96 × 0,21 = 4,19'` (caso 1).
- `…/biller-compose-invoice-totals.function.spec.ts:63` — `'sums the lines net amounts to the pre-tax
  base exactly'` (caso 2).
- `…/biller-compose-invoice-totals.function.spec.ts:78` — `'rounds the tax once over the whole base
  under the default TOTAL rounding'` (caso 3).
- `…/biller-compose-invoice-totals.function.spec.ts:94` — `'sums the per-line taxes under LINE
  rounding, which differs from the total-rounded figure by a cent'` (caso 4).
- `…/biller-compose-invoice-totals.function.spec.ts:107` — `'gives every line its own tax regardless of
  vatRounding, so the two agree line by line'` (caso 5).
- `…/biller-compose-invoice-totals.function.spec.ts:118` — `'balances on total = base + tax, never on
  the sum of the lines gross amounts'` (caso 6).
- `…/biller-compose-invoice-totals.function.spec.ts:146` — `'keeps a rate that genuinely uses four
  decimals exact at four decimals'` (caso 7).
- `…/biller-compose-invoice-totals.function.spec.ts:132` — `'carries the invoice own rate on every
  line, at four decimals'` (caso 8).
- `…/biller-compose-invoice-totals.function.spec.ts:156` — `'carries a negative base into a negative
  tax and a negative gross total'` (caso 9).
- `…/biller-compose-invoice-totals.function.spec.ts:185` — `'returns zero totals for an empty concept
  set'` (caso 10).
- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.spec.ts:406`
  — `'balances the invoice on total = base + tax over the composed line set (§4b.5)'` (el cuadre sobre
  una factura completa de ocho líneas).
- `…/biller-calculate-invoice.service.spec.ts:417` — `'shows the invoice own rate on the toll line, not
  the rate the operator delivered'` (caso 8).
- `…/biller-calculate-invoice.service.spec.ts:609` — `'inverts the invoice when the early-termination
  refund outweighs the month consumption'`; `:637` — `'leaves a positive total unflagged, so the run
  remittance collects it as usual'`; `:661` — `'does not flag a total of exactly zero, because nothing
  is owed back'` (caso 11).
- `backend/src/@app/biller/billing-run/shared/functions/biller-multiply-amount.function.spec.ts:43`
  — `'applies a rate to a base — the product definition worked example, 19,96 × 0,21 = 4,19'`; `:49` —
  `'does not drift where IEEE-754 multiplication does'`; `:67` — `'rounds a factor carrying more digits
  than the rate scale to four decimals'`; `:73` — `'rejects a zero divisor and a non-decimal operand,
  instead of yielding NaN or Infinity'`.
- `backend/src/@app/biller/billing-run/shared/functions/biller-add-amounts.function.spec.ts:12`
  — `'does not drift where IEEE-754 addition does'`; `:18` — `'stays exact over a long accumulation
  that doubles cannot represent'`; `:31` — `'rounds a value carrying more digits than the column scale,
  half away from zero'`.

### Reglas relacionadas

- **BR-BILLER-023** — vive en este mismo archivo. Es el paso anterior: produce el conjunto de líneas
  cuya suma es la base.
- **BR-BILLER-012** — vive en `billing-run.md`. `vatRate` y `vatRounding` son dos de los cinco
  parámetros congelados al lanzar la ejecución.
- **BR-BILLER-016** — vive en este mismo archivo. Consume el signo del total que esta regla calcula
  (caso 11).
- **BR-BILLER-003** — vive en `transit.md`. Es la razón por la que el tipo del operador se conserva en
  el tránsito y no se propaga a la línea del resumen.
- **BR-BILLER-022** — vive en `transit.md`. Es la línea afectada por la consecuencia 2 del enunciado.

---

## BR-BILLER-025 — Un cliente cuyo periodo no produce ninguna línea no genera factura (criterio refinado de CN-11, extiende BR-BILLER-015)

| Campo      | Valor                                                                                               |
| ---------- | --------------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                            |
| Severidad  | `blocking`                                                                                          |
| Origen     | `openspec/changes/archive/2026-09-06-add-biller-calculation-rules/proposal.md`                       |
| Trigger en | biller/invoice (la calculadora devuelve `null` porque no compuso ninguna línea)                       |
| Efecto en  | biller/billing-run (`customersOk`, `invoicesCreated`), biller/billing-run-stage (plaza de `INVOICE`)  |

### Enunciado

Un cliente cuyo periodo no produce **ninguna línea** — sin cuota, sin devolución, sin importe de
tránsitos, sin importe de servicios y sin cargos puntuales — no genera factura, no consume número de
factura y no entra en la remesa; y cuenta igual como cliente procesado por la ejecución.

**Esta regla EXTIENDE BR-BILLER-015.** Aquella enunciaba el criterio sobre la **entrada** — "sin
dispositivos, sin tránsitos, sin servicios y sin cargos pendientes" —, que es la aproximación que el
change del pipeline podía implementar. El criterio refinado mira el **resultado**: lo que decide es si
se compuso alguna línea. La diferencia práctica es un cliente que SÍ tiene dispositivos pero cuyo
periodo no produce importe alguno: con el criterio de entrada generaba una factura de líneas vacías;
con el refinado no genera ninguna.

**El invariante que fija BR-BILLER-015 no cambia** — sin factura, sin número, sin entrada en la
remesa, pero procesado igual —; solo se ensancha la condición que lo dispara. La propia nota
`[ASUNCIÓN]` de BR-BILLER-015 lo anticipaba por escrito, así que no hay contradicción entre las dos
reglas: hay una condición vieja y una nueva sobre el mismo invariante.

### Diagrama de cascada

```
las siete reglas de concepto se ejecutan (BR-BILLER-023)
  |
  v
cuantos conceptos NO nulos quedan?
  |
  +--> al menos 1 --> se totaliza (BR-BILLER-024) y se compone la factura
  |
  +--> 0
        |
        v
      la calculadora devuelve null
        |
        +--> NO se abre transaccion: ni factura, ni lineas, ni sello de cargos
        +--> NO se lee la secuencia: no se quema numero (BR-BILLER-017)
        +--> NO se encola trabajo de factura ni de PDF
        |
        v
      etapa CUSTOMER: jobsCompleted +1   |   billing-run: customersOk +1
        |                                     (invoicesCreated SIN tocar)
        v  cliente FRESCO (sin error previo sin resolver)
      etapa INVOICE: se resuelve su plaza reservada
        |
        +--> esa resolucion cierra la etapa --> se liquida la remesa
```

### Casos exhaustivos

| # | Cliente en el periodo                                                                                     | Resultado                                                                                                                                                                 |
| - | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 | Un único dispositivo `ANNUAL` fuera de su mes de aniversario, sin tránsitos, servicios ni cargos           | Ninguna factura, ningún número, ninguna entrada en la remesa; el cliente cuenta como procesado. **Es el caso que el criterio de entrada no veía**: tiene dispositivo        |
| 2 | Sin dispositivos, sin tránsitos, sin servicios ni cargos pendientes                                        | Ninguna factura, exactamente igual que antes de este change: el criterio nuevo coincide con el viejo en todos los casos que el viejo cubría                                |
| 3 | Un único cargo pendiente de 15,00                                                                          | Factura con UNA línea: base 15,00, IVA 3,15, total 18,15. Basta un concepto no nulo para facturar                                                                          |
| 4 | Dispositivo `PAY_PER_USE` con tarifa 0,00, un `CHARGE` de 10,00 y un `CREDIT` de −10,00 que lo cancela      | Ninguna factura: la cuota sale cero por la tarifa, los peajes salen cero por la cancelación, y un concepto cero no es línea (BR-BILLER-023)                                 |
| 5 | Devolución de −25,00 y un cargo de 25,00                                                                   | **SÍ hay factura**, con dos líneas y total 0,00: el criterio cuenta LÍNEAS, no el total. Un total cero no es "nada que facturar"                                            |
| 6 | Cargos que existen pero todos ya facturados (`billedAt` sellado)                                           | Se comporta como el caso 2: la consulta del worker filtra `billedAt` nulo, así que un cargo ya consumido no llega a la calculadora                                          |
| 7 | Ejecución de 7 clientes, 1 de ellos sin ninguna línea                                                      | La ejecución informa 7 clientes procesados y 6 facturas creadas: un lector distingue las dos cifras, que es lo que hace visible una supresión de facturas anómala           |

### Implementa

- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.ts:31-38`
  — las siete llamadas y el `.filter(...)` que descarta los conceptos nulos: el conjunto resultante es
  lo que el criterio mide.
- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.ts:40-49`
  — el criterio en sí: `if (concepts.length === 0) return null;`, con el comentario que declara la
  extensión de BR-BILLER-015 (casos 1, 2, 4 y 5).
- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.ts:51`
  — la rama contraria: con al menos un concepto se totaliza y se devuelve el borrador (casos 3 y 5).
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:125-133`
  — la consulta de cargos filtra `billedAt` nulo, que es lo que hace cierto el caso 6.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:193-225`
  — la transacción entera (factura, líneas, sello de cargos) queda dentro del `if (draft !== null)`:
  con `null` no se abre nada.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:241-246`
  — la etapa `CUSTOMER` se completa y `customersOk` sube igual (casos 1 y 2).
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:248-252`
  — `invoicesCreated` sube **solo** cuando hubo factura (caso 7).
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:253-263`
  — el cliente fresco sin nada que facturar resuelve su propia plaza de `INVOICE` y, si con eso cierra
  la etapa, liquida la remesa.

### Tests

- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.spec.ts:465`
  — `'returns null for a customer whose only device is an annual one OUTSIDE its anniversary month —
  the case the input-based criterion could not see'` (caso 1, el refinamiento en sí).
- `…/biller-calculate-invoice.service.spec.ts:501` — `'returns null for a customer with no device, no
  transit, no service and no charge, exactly as before this change'` (caso 2).
- `…/biller-calculate-invoice.service.spec.ts:511` — `'returns a draft as soon as ONE non-zero concept
  exists'` (caso 3).
- `…/biller-calculate-invoice.service.spec.ts:538` — `'returns null for a device whose concepts all
  cancel to zero, because a zero concept is no line'` (caso 4).
- `…/biller-calculate-invoice.service.spec.ts:661` — `'does not flag a total of exactly zero, because
  nothing is owed back'` (caso 5: dos líneas, total cero, factura emitida).
- `…/biller-calculate-invoice.service.spec.ts:77` — `'returns null for a customer with no billable item
  in the period (CN-11)'` (el test de contrato de la costura, que sobrevive al refinamiento).
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.spec.ts:129`
  — `'writes no invoice but still completes the CUSTOMER stage job when the calculator returns null
  (nothing to bill)'` (el invariante heredado de BR-BILLER-015).
- `…/biller-customer-worker.spec.ts:150` — `'(F5) a FRESH customer (no prior unresolved error) with
  nothing to bill resolves its own reserved INVOICE slot directly'`.
- `…/biller-customer-worker.spec.ts:163` — `'(F5) settles the remittance when resolving its own
  nothing-to-bill INVOICE slot happens to close the stage'`.
- `…/biller-customer-worker.spec.ts:299` — `'enqueues the invoice job and increments the run counters
  when an invoice was actually created'` (el contraste del caso 7).

El caso 6 no tiene test propio en la calculadora, porque su mecanismo vive en el worker: el filtro
`billedAt: { isNull: true }` de
`backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:130` hace que un cargo ya facturado nunca
llegue a la entrada. El mismo filtro está cubierto por el caso 6 de BR-BILLER-015.

### Reglas relacionadas

- **BR-BILLER-015** — vive en este mismo archivo. Esta regla la **extiende**: mismo invariante, criterio
  más ancho. BR-BILLER-015 sigue `active` y su enunciado no cambia; lo que cambia es que la condición
  que lo dispara ahora se mide sobre el resultado y no sobre la entrada.
- **BR-BILLER-023** — vive en este mismo archivo. Es la regla del cero, un nivel más arriba: si ningún
  concepto sobrevive a ella, esta regla se dispara (casos 1 y 4).
- **BR-BILLER-024** — vive en este mismo archivo. Es el paso que NO se ejecuta cuando esta regla se
  dispara.
- **BR-BILLER-013** — vive en `billing-run-stage.md`. La plaza reservada de la etapa `INVOICE` y su
  contabilidad atómica, que es lo que permite que un cliente sin factura cierre su etapa.
- **BR-BILLER-017** — vive en este mismo archivo. No quemar número es parte del invariante: la
  secuencia se lee dentro del compositor, y con `null` no se llega a él.

