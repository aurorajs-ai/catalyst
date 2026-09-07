---
bounded_contexts:
  - biller
aggregates:
  - biller/customer
  - biller/billing-run
  - biller/billing-run-error
  - biller/billing-run-stage
last_updated: 2026-09-05
keywords:
  - simulación de fallo de facturación
  - billing failure simulation
  - isBillingFailureSimulated
  - utilidad de demo
  - demo-only utility
  - etiquetado visible como demo
  - fallo deliberado
  - deliberate failure
  - dead-letter
  - reintento por cliente
paths:
  - cliter/biller/customer.aurora.yaml
  - backend/src/@app/biller/customer/domain/biller-customer.field-schema.ts
  - backend/src/@app/biller/customer/infrastructure/drizzle/biller-drizzle-customer.schema.ts
  - backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts
  - backend/src/@app/biller/billing-run/application/workers/biller-simulated-failure.error.ts
  - backend/src/@app/biller/billing-run/application/workers/biller-worker-failure-recorder.service.ts
  - frontend/src/app/domains/admin/apps/biller/customer/features/customer-form.component.ts
  - frontend/src/app/domains/admin/apps/biller/customer/customer.columns.ts
  - frontend/public/i18n/biller/es.json
  - frontend/public/i18n/biller/en.json
---

# Reglas de Customer (biller)

> **Glosario**:
>
> - **`isBillingFailureSimulated`**: interruptor booleano sin ningún equivalente en producción.
>   No modela un estado real de facturación; existe únicamente para que el panel de demostración
>   pueda forzar y mostrar cómo se gestiona un fallo de facturación.
> - **Utilidad de demo**: campo que no participa en ninguna decisión de negocio de este change
>   (el motor de facturación que lo consumirá no existe todavía) y que debe quedar visualmente
>   distinguible de un dato real del cliente.
> - **Worker**: proceso que consume trabajos de una cola. La facturación reparte su trabajo en seis
>   colas; el worker de la etapa `CUSTOMER` procesa un cliente por trabajo.
> - **Dead-letter (agotar los reintentos)**: cuando un trabajo falla y ya no le quedan intentos, la
>   cola deja de reintentarlo. Solo entonces el fallo se considera definitivo y se registra.

---

## BR-BILLER-005 — `isBillingFailureSimulated` es una utilidad de demostración sin equivalente en producción, y el panel debe etiquetarla visiblemente como tal, nunca como un estado real de facturación

| Campo     | Valor                                                                    |
| --------- | ------------------------------------------------------------------------- |
| Estado    | `active`                                                                   |
| Severidad | `informational`                                                           |
| Origen    | `openspec/changes/archive/2026-09-04-add-biller-master-data/proposal.md`  |

### Enunciado

`isBillingFailureSimulated` es un booleano de demostración, sin equivalente en producción: cuando
está activo, el futuro motor de facturación hará fallar deliberadamente la ejecución de ese
cliente para poder mostrar el manejo de errores. Por defecto está desactivado en todo cliente
nuevo, y el panel debe presentarlo siempre etiquetado como control de demo, nunca como un estado
real de facturación.

### Casos exhaustivos

| # | Escenario                                                          | Resultado                                                                                                                             |
| - | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 1 | Alta de un customer nuevo sin especificar el campo                    | `isBillingFailureSimulated = false` (default a nivel de columna y de modelo del formulario)                                            |
| 2 | Operador activa el switch desde el panel (`true`)                     | Persistido y leído tal cual; ninguna lógica de este change reacciona al valor — el motor de facturación que lo consumirá es una pieza futura fuera de alcance (`cliter/biller/CONTEXT.md`, "Fuera de alcance") |
| 3 | Panel en español                                                       | El switch se etiqueta "Simular fallo de facturación (demo)" — visiblemente marcado como control de demo, tanto en el formulario como en la columna del listado |
| 4 | Panel en inglés                                                        | Renderiza la clave cruda sin traducir (`IsBillingFailureSimulated`), sin sufijo "(demo)" — el etiquetado visible como control de demo **no se cumple hoy en inglés** |
| 5 | Columna del listado (`customer.columns.ts`)                           | Usa la misma clave de traducción que el formulario, con el mismo resultado por idioma que los casos 3 y 4                              |

> **Nota (gap de traducción, no de esta regla)**: el caso 4 es un hueco de traducción en
> `frontend/public/i18n/biller/en.json`, no una contradicción del código con la regla — el
> requisito "labelled as a demo control" está satisfecho en español y pendiente de traducir en
> inglés. Se documenta aquí porque el hallazgo es directamente relevante para el enunciado; no se
> corrige en esta tarea (fuera del alcance de rellenar reglas de negocio).

### Implementa

- `cliter/biller/customer.aurora.yaml:99-103` — declaración de `isBillingFailureSimulated`
  (`type: boolean`, `defaultValue: false`) con la descripción "Demonstration-only utility with no
  production equivalent ... Defaults to off on every new customer and must be labelled in the
  panel as a demo control, never presented as a real billing state".
- `backend/src/@app/biller/customer/domain/biller-customer.field-schema.ts:107-111` — field
  schema generado: handler `boolean` simple, sin transformación.
- `backend/src/@app/biller/customer/infrastructure/drizzle/biller-drizzle-customer.schema.ts:35` —
  columna Drizzle con `.default(false)` (caso 1).
- `frontend/src/app/domains/admin/apps/biller/customer/features/customer-form.component.ts:305-310`
  (control `hlm-switch` con la clave de traducción `biller.customer.IsBillingFailureSimulated`) y
  `:343,362` (el modelo del formulario inicializa `isBillingFailureSimulated: init?.isBillingFailureSimulated ?? false`, reforzando el default también en el cliente).
- `frontend/src/app/domains/admin/apps/biller/customer/customer.columns.ts:189-194` — la columna
  del listado usa la misma clave de traducción.
- `frontend/public/i18n/biller/es.json:18` — `"IsBillingFailureSimulated": "Simular fallo de
  facturación (demo)"` (caso 3).
- `frontend/public/i18n/biller/en.json:18` — `"IsBillingFailureSimulated": "IsBillingFailureSimulated"`
  (caso 4: la clave sin traducir).

### Tests

No hay tests ejecutables hoy para `biller/customer`. El contrato está declarado en
`openspec/specs/biller-master-data/spec.md` únicamente por la descripción del campo en el YAML
del agregado (no hay un requisito dedicado en `spec.md` para este campo) — el artefacto que lo
declara formalmente es `cliter/biller/customer.aurora.yaml:99-103`.

### Reglas relacionadas

- **BR-BILLER-008** — la extiende: el motor de facturación que el caso 2 daba por futuro ya existe,
  y es quien reacciona al valor del interruptor.
- **BR-BILLER-026** — la extiende: lleva la obligación de etiquetado desde el formulario, que es lo
  único que cubría la tabla de casos de esta regla, hasta la pantalla donde se ve el resultado del
  interruptor — la lista de errores sin resolver de una ejecución.

---

## BR-BILLER-008 — El motor de facturación hace fallar deliberadamente al cliente cuyo interruptor de simulación está activo (extiende BR-BILLER-005)

| Campo      | Valor                                                                            |
| ---------- | -------------------------------------------------------------------------------- |
| Estado     | `active`                                                                         |
| Severidad  | `informational`                                                                  |
| Origen     | `openspec/changes/archive/2026-09-05-add-biller-billing-run-pipeline/proposal.md` |
| Trigger en | biller/customer (`isBillingFailureSimulated`)                                    |
| Efecto en  | biller/billing-run-error (fila de error), biller/billing-run-stage (`jobsFailed`, `jobsPending`), biller/billing-run (`customersFailed`, `state`) |

### Enunciado

Cuando un cliente tiene activo `isBillingFailureSimulated`, el worker de la etapa `CUSTOMER` lanza
`BillerSimulatedFailureError` antes de leer ningún dato de ese cliente, de forma que solo ese
cliente agota sus reintentos y queda registrado como error de la ejecución. El resto de clientes
del mismo mes se factura con normalidad y la ejecución termina en `COMPLETED_WITH_ERRORS`, nunca
en `FAILED`.

### Diagrama de cascada

```
cliente con isBillingFailureSimulated = true
  |
  v
worker CUSTOMER lanza BillerSimulatedFailureError (antes de leer datos)
  |
  +--> quedan reintentos --> la cola reintenta; no se escribe nada
  |
  v  reintentos agotados (dead-letter)
  |
  +--> billing-run-error: fila nueva (etapa, cliente, jobId, intentos, mensaje)
  +--> billing-run-stage CUSTOMER: jobsFailed +1, jobsPending -1
  +--> billing-run-stage INVOICE: se resuelve la plaza reservada (solo el 1er dead-letter)
  +--> billing-run: customersFailed +1
  |
  v
todas las etapas cerradas --> billing-run: COMPLETED_WITH_ERRORS
```

### Casos exhaustivos

| # | Interruptor del cliente | Momento del intento                             | Resultado                                                                                                                                              |
| - | ----------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1 | `false` (valor por defecto) | Cualquiera                                   | El worker sigue su curso normal: reúne dispositivos, tránsitos, servicios y cargos, llama a la calculadora y factura al cliente                        |
| 2 | `true`                  | Quedan reintentos                                | Lanza `BillerSimulatedFailureError` sin haber leído ningún dato del cliente; la cola reintenta con su backoff; no se escribe fila de error y `jobsFailed` no se mueve |
| 3 | `true`                  | Reintentos agotados (primer dead-letter)         | Se escribe una fila `billing-run-error` con la etapa `CUSTOMER`, el cliente, el id del trabajo, el número de intentos y el mensaje; `jobsFailed` +1 y `jobsPending` -1 en la etapa `CUSTOMER`; `customersFailed` +1 en la ejecución |
| 4 | `true`                  | Reintentos agotados (primer dead-letter)         | Además se resuelve la plaza reservada de este cliente en la etapa `INVOICE` — nunca producirá factura — y, si esa resolución cierra la etapa, se liquida la remesa |
| 5 | `true`                  | Reintentos agotados (segundo dead-letter del mismo cliente, tras un reintento manual) | Igual que el caso 3, pero la plaza de `INVOICE` **no** se vuelve a resolver: ya se resolvió en el primer dead-letter y decrementarla dos veces corrompería el contador |
| 6 | `true` en 1 de 7 clientes | Fin de la ejecución                            | Los otros seis clientes se facturan; la ejecución alcanza `COMPLETED_WITH_ERRORS`, nunca `FAILED`                                                       |
| 7 | El operador lo apaga y reintenta ese cliente | Reintento                     | El worker ya no lanza; el cliente se factura dentro de la **misma** ejecución; su fila de error queda `isResolved: true` con `retriedAt`, y si era el único error pendiente la ejecución pasa a `COMPLETED` |
| 8 | El operador reintenta **sin** apagarlo | Reintento                          | Vuelve a lanzar y vuelve a agotar reintentos: se comporta como el caso 5                                                                               |

### Implementa

- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:89-91` — la
  comprobación del interruptor y el `throw`, colocados antes de la primera lectura de datos (la
  primera consulta está en `:105`), para que el fallo simulado no dependa de que el cliente tenga
  datos.
- `backend/src/@app/biller/billing-run/application/workers/biller-simulated-failure.error.ts:7-11` —
  la clase del error: un `Error` corriente, sin trato especial en la cola.
- `backend/src/@app/biller/billing-run/application/workers/biller-worker-failure-recorder.service.ts:64-68` —
  un intento con reintentos pendientes no registra nada (caso 2).
- `backend/src/@app/biller/billing-run/application/workers/biller-worker-failure-recorder.service.ts:70-83` —
  el dead-letter escribe la fila de `billing-run-error` y decrementa la etapa con `failJob` (caso 3).
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:302-304` — lee
  los errores sin resolver **antes** de registrar el de este intento, que es lo que distingue el
  primer dead-letter del segundo (casos 4 y 5).
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:320-333` —
  resuelve la plaza reservada de `INVOICE` solo en el primer dead-letter, y liquida la remesa si
  esa resolución cierra la etapa.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:335-336` —
  `customersFailed` +1 y comprobación de cierre de la ejecución.
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-rollup.service.ts:85-97` —
  la ejecución termina en `COMPLETED_WITH_ERRORS` porque alguna etapa cerró con fallos (caso 6).
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:271-285` — el
  reintento que sí funciona marca el error como resuelto y pide cerrar la ejecución (caso 7).
- `cliter/biller/customer.aurora.yaml:99-103` — el campo que dispara todo esto.

### Tests

- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.spec.ts:110` —
  `'throws BillerSimulatedFailureError and persists nothing for a customer whose simulated-failure switch is on'`.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.spec.ts:347` —
  `"(F5) resolves this customer's INVOICE slot on its FIRST dead-letter (no prior unresolved error existed)"`.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.spec.ts:361` —
  `'(F5) does NOT resolve the INVOICE slot again on a SECOND dead-letter of the same customer (already resolved by the first)'`.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.spec.ts:374` —
  `'increments customersFailed and asks the rollup service to check completion once attempts are exhausted'`.
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.spec.ts:386` —
  `'does nothing while attempts remain (an intermediate attempt, not a dead-letter)'`.
- `backend/src/@app/biller/billing-run/application/workers/biller-worker-failure-recorder.service.spec.ts:29` —
  `'records nothing for an attempt that still has retries remaining'`.
- `backend/src/@app/biller/billing-run/application/workers/biller-worker-failure-recorder.service.spec.ts:48` —
  `'writes one error row and increments the stage failed count once retries are exhausted'`.
- `backend/src/@app/biller/billing-run/shared/services/biller-billing-run-rollup.service.spec.ts:137` —
  `'moves the run to COMPLETED_WITH_ERRORS when any stage closed with at least one failure'`.

### Reglas relacionadas

- **BR-BILLER-005** — la regla que esta extiende: describía el interruptor como utilidad de demo
  cuyo consumidor era una pieza futura. Esa pieza es el motor descrito aquí.
- **BR-BILLER-011** — el fallo de este cliente no invalida el mes y su reintento reutiliza el mismo
  identificador de ejecución.
