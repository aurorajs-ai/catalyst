---
bounded_contexts:
  - biller
aggregates:
  - biller/device
last_updated: 2026-09-17
keywords:
  - aniversario de la cuota anual
  - annual fee anniversary
  - deliveredAt
  - fecha de entrega
  - independiente de createdAt
  - independent of createdAt and registeredAt
  - tariffId obligatorio
  - mandatory tariffId
  - sin prorrateo
  - no proration
  - sin foreign key en base de datos
  - no database foreign key
  - cuota anual
  - annual fee
  - cuota de pago por uso
  - pay-per-use fee
  - devolución por baja anticipada
  - early termination refund
  - prorrateo por meses enteros
  - whole month proration
  - mes de la baja consumido
  - cancellation month consumed
  - prorationBase
paths:
  - cliter/biller/device.aurora.yaml
  - backend/src/@app/biller/device/domain/biller-device.field-schema.ts
  - backend/src/@app/biller/device/application/create/**
  - backend/src/@app/biller/device/application/update/**
  - backend/src/@app/biller/tariff/application/delete/**
  - backend/src/@api/biller/device/graphql/biller-device.graphql
  - frontend/src/app/domains/admin/apps/biller/device/features/device-form.component.ts
  - backend/src/@app/biller/billing-run/application/calculate/**
  - backend/src/@app/biller/billing-run/shared/functions/**
---

# Reglas de Device (biller)

> **Glosario**:
>
> - **Aniversario de la cuota anual**: el mes y día en que un dispositivo en modo `ANNUAL` factura
>   su cuota completa, sin prorrateo. Es un dato de negocio, no un cálculo derivado de ninguna
>   marca temporal de auditoría.
> - **`deliveredAt`**: fecha de entrega física del dispositivo al cliente. Es el único campo que
>   fija el aniversario; se declara en el YAML del agregado y se persiste sin transformación.
> - **Concepto (de factura)**: una línea del resumen de la factura, con su texto, su importe neto y
>   sus dos contadores (dispositivos y elementos agregados). Las reglas de cálculo producen conceptos;
>   el compositor los persiste como `biller_invoice_line`.
> - **Ventana de suscripción**: el intervalo cerrado `[deliveredAt, deregisteredAt]` durante el cual
>   un dispositivo devenga cuota. Un `deregisteredAt` nulo la deja abierta.
> - **Devengar**: que la cuota nazca como obligación en ese periodo. Es distinto de cobrarla: lo que
>   la regla decide es si el periodo lleva línea de cuota o no.
> - **Prorratear**: repartir un importe anual en la fracción realmente consumida. En este motor solo
>   se prorratea al DEVOLVER (BR-BILLER-021); al cobrar nunca.
> - **Base de proración (`prorationBase`)**: parámetro congelado en la ejecución que elige la unidad
>   del prorrateo, `MONTHLY` (meses enteros, por defecto) o `DAILY` (días naturales).

---

## BR-BILLER-001 — El aniversario de la cuota anual de un dispositivo es su fecha de entrega (`deliveredAt`), nunca la fecha de creación del registro ni la de alta del cliente

| Campo     | Valor                                                                    |
| --------- | ------------------------------------------------------------------------- |
| Estado    | `active`                                                                   |
| Severidad | `blocking`                                                                 |
| Origen    | `openspec/changes/archive/2026-09-04-add-biller-master-data/proposal.md`  |

### Enunciado

El aniversario de la cuota anual de un `BillerDevice` es su `deliveredAt`: la fecha de entrega
física del dispositivo, capturada una sola vez y ajena a cualquier otra marca temporal. Ni la
fecha de creación del registro (`createdAt`, gestionada automáticamente por el sistema) ni la
fecha de alta del cliente (`customer.registeredAt`) intervienen en su cálculo, y editar cualquier
otro campo del dispositivo (matrícula, tarifa, estado) no lo modifica.

### Casos exhaustivos

| # | Escenario                                                                          | Resultado                                                                                                          |
| - | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| 1 | Dispositivo entregado a mitad de año (`deliveredAt = 2026-05-15`)                   | El aniversario reportado es mayo, en cualquier lectura y sea cual sea el periodo de facturación en curso            |
| 2 | Dispositivo creado en el sistema mucho después de su entrega real (importación histórica: `createdAt` ≫ `deliveredAt`) | `deliveredAt` conserva la fecha real de entrega; `createdAt` no participa en el cálculo del aniversario             |
| 3 | Cliente con `registeredAt` distinto de la fecha de entrega de su dispositivo        | El aniversario usa `device.deliveredAt`, nunca `customer.registeredAt`                                              |
| 4 | Edición de `licensePlate`, `tariffId` o `status` tras el alta                       | `deliveredAt` no cambia (payload parcial: los campos no incluidos en el update no se tocan)                        |
| 5 | Dispositivo en `feeMode = PAY_PER_USE`                                              | Resuelto: el motor ya existe y **no** usa el aniversario para esta modalidad. `deliveredAt` se sigue exigiendo (`nullable: false`) y acota la obligación de cuota igual que en `ANNUAL`, pero lo que decide si se cobra el mes es un tránsito de autopista, no la fecha. Ver **BR-BILLER-020** |

### Implementa

- `cliter/biller/device.aurora.yaml:113-120` — declaración de `deliveredAt` (`type: date`,
  `nullable: false`) con la descripción que fija la semántica: "this is the annual-fee
  anniversary ... and stays fixed across every later edit to licence plate, tariff or status".
- `backend/src/@app/biller/device/domain/biller-device.field-schema.ts:76-80` — field schema
  generado: handler de tipo `date` sin `format`/`sanitize` que transforme o recalcule el valor.
- `frontend/src/app/domains/admin/apps/biller/device/features/device-form.component.ts:334` — el
  modelo del formulario inicializa `deliveredAt` únicamente desde el registro existente
  (`init?.deliveredAt ?? null`), nunca desde `createdAt` ni desde datos del cliente.

### Tests

No hay tests ejecutables hoy para `biller/device` (módulo generado sin lógica de negocio propia
más allá de la declarativa) — verificado con `find backend/src/@app/biller/device -name
"*.spec.ts"` (sin resultados). El contrato está declarado en
`openspec/specs/biller-master-data/spec.md`, requisito "The annual fee anniversary is the device
delivery date", con los escenarios "The anniversary survives edits to unrelated fields" y "A
device delivered mid-year keeps that month as its anniversary" — el artefacto que lo declara
formalmente es `cliter/biller/device.aurora.yaml:113-120`.

### Reglas relacionadas

- **BR-BILLER-002** — derogada, vive en `promotion.md`. El agregado `promotion` que esa regla
  describía fue eliminado por el change `simplify-biller-tariff-model` (colapsado en `tariff`);
  su sucesora es **BR-BILLER-006**, que vive en `tariff.md` y describe el mismo invariante —la
  ventana de vigencia cerrada— ahora como `tariff.validFrom`/`validTo`. Es ese invariante, junto
  con el aniversario del dispositivo que describe esta regla, el que el futuro motor de
  facturación consumirá para decidir cargos.
- **BR-BILLER-004** — vive en `tariff.md`. El importe que se cobrará en el aniversario lo fija la
  tarifa asignada (`device.tariffId`), no este agregado.

---

## BR-BILLER-007 — Todo dispositivo factura contra exactamente una tarifa, y el cambio de tarifa se alinea siempre al aniversario de cobro del dispositivo, sin prorrateo ni historial de asignación

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-09-05-simplify-biller-tariff-model/proposal.md` |

### Enunciado

Todo `BillerDevice` factura contra exactamente una tarifa: `tariffId` es obligatorio en el YAML
del agregado, en el schema Drizzle, en el input de creación GraphQL y en el formulario del panel —
ninguna capa admite un device sin tarifa. Un cambio de tarifa se alinea siempre con el aniversario
de cobro del dispositivo (`deliveredAt`, BR-BILLER-001), por lo que no hay prorrateo ni historial
de asignaciones anteriores, como explicó Emilio Calvo en la misma reunión de alcance: «justamente
hacemos este cambio en la misma fecha en que le toca cobrar la cuota, con lo cual no hay
prorrateo». Como consecuencia del lado de escritura, ninguna tarifa todavía referenciada por un
device puede eliminarse, ni por id ni en lote.

### Diagrama de cascada

```
DELETE tariff(id)
  │
  ▼
getDevicesService.main({ where: { tariffId: { eq: id } } })
  │
  ├─ devices.length > 0 ──▶ ConflictException (la tarifa NO se borra)
  └─ devices.length === 0 ──▶ deleteByIdService.main(id)  (se borra)

DELETE tariffs(queryStatement, constraint)
  │
  ▼
assertNoBulkDeleteBypassKey sobre AMBOS argumentos
  │  (limit / offset / aggregation presentes en cualquiera de los dos)
  ├─ sí ──▶ BadRequestException (ni siquiera se consulta qué tarifas matchean)
  └─ no ──▶ getService.main(...) → tariffs
              │
              ▼
            getDevicesService.main({ where: { tariffId: { in: tariffs.map(id) } } })
              │
              ├─ devices.length > 0 ──▶ ConflictException (NINGUNA tarifa del lote se borra)
              └─ devices.length === 0 ──▶ deleteService.main(...)  (se borra el lote completo)
```

### Casos exhaustivos

| # | Escenario                                                                                  | Resultado                                                                                                    |
| - | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 1 | Se crea un device sin especificar `tariffId`                                                  | Rechazado — `tariffId` es `nullable: false` en el YAML, `.notNull()` en Drizzle y `tariffId: ID!` en el input GraphQL de creación; el formulario del panel también lo marca `required` |
| 2 | Se cambia el `tariffId` de un device ya existente                                             | El cambio se aplica en la misma fecha del aniversario de cobro (`deliveredAt`); no se prorratea ningún importe ni se guarda un histórico de asignaciones anteriores |
| 3 | Se intenta eliminar por id (`deleteById`) una tarifa referenciada por al menos un device       | Rechazada con `ConflictException`; la tarifa permanece intacta                                                |
| 4 | Se intenta eliminar en lote (`delete`) un conjunto de tarifas donde al menos una está referenciada | Rechazado el lote completo con `ConflictException`; ninguna tarifa del lote se borra, ni siquiera las no referenciadas |
| 5 | Se elimina (por id o en lote) una tarifa que ningún device referencia                         | Se borra correctamente                                                                                          |
| 6 | El borrado en lote lleva `limit`, `offset` o `aggregation` en `queryStatement` o en `constraint` | Rechazado con `BadRequestException` antes de consultar nada: el repositorio compila solo el `where` en el DELETE, así que esas claves nunca acotarían de verdad el borrado |
| 7 | (invariante estructural, no ligado a un escenario de escritura)                                | No existe foreign key en base de datos para `device.tariffId` (`avoidConstraint: true`); el invariante vive únicamente en la capa de aplicación — en los dos handlers de borrado de tarifa, no en un constraint de PostgreSQL |

### Implementa

- `cliter/biller/device.aurora.yaml:53-69` — declaración de `tariffId` (`nullable: false`,
  relación `many-to-one` con `avoidConstraint: true`, caso 1 y 7).
- `backend/src/@app/biller/device/infrastructure/drizzle/biller-drizzle-device.schema.ts:23` —
  columna `tariffId: uuid('tariff_id').notNull()`, sin `.references(...)` (caso 1 y 7).
- `backend/src/@api/biller/device/graphql/biller-device.graphql:90` — `tariffId: ID!` en
  `BillerCreateDeviceInput` (caso 1).
- `frontend/src/app/domains/admin/apps/biller/device/features/device-form.component.ts:345` —
  `required(path.tariffId)` en el schema de `signalForm` (caso 1).
- `backend/src/@app/biller/tariff/application/delete/biller-delete-tariff-by-id.handler.ts:38-49`
  — el guard: consulta `getDevicesService.main({ where: { tariffId: { eq: id } } })` y lanza
  `ConflictException` si `referencingDevices.length > 0` (caso 3).
- `backend/src/@app/biller/tariff/application/delete/biller-delete-tariffs.handler.ts:16-38` y
  `:40-51` — `BULK_DELETE_UNSUPPORTED_KEYS` y `assertNoBulkDeleteBypassKey`, invocada sobre
  `queryStatement` y `constraint` en `:69-70` antes de tocar cualquier servicio (caso 6); `:74-87`
  — el mismo guard de referencia por lote, con `ConflictException` si `referencingDevices.length >
  0` (caso 4).

### Tests

- `backend/src/@app/biller/tariff/application/delete/biller-delete-tariff-by-id.handler.spec.ts` —
  3 tests: `'throws NotFoundException when the tariff does not exist'`, `'deletes a tariff
  referenced by no device'` (caso 5) y `'refuses to delete a tariff referenced by one or more
  devices, and leaves it intact'` (caso 3).
- `backend/src/@app/biller/tariff/application/delete/biller-delete-tariffs.handler.spec.ts` — 9
  tests, entre ellos: `'deletes tariffs referenced by no device'` (caso 5), `'refuses to delete a
  batch when at least one matched tariff is still referenced by a device'` (caso 4), los seis
  `'rejects a queryStatement/constraint carrying limit/offset/aggregation...'` (caso 6) y
  `'skips the device check when no tariff matches the query'`.

No hay test ejecutable hoy para el caso 1 (rechazo de un device sin `tariffId`) ni para el caso 2
(alineación al aniversario, ausencia de prorrateo e historial): son módulos generados sin lógica de
negocio propia en ese punto — verificado con `find backend/src/@app/biller/device -name
"*.spec.ts"` (sin resultados). El contrato está declarado en `cliter/biller/device.aurora.yaml:53-69`
y en la descripción del módulo (`cliter/biller/device.aurora.yaml:13`, "bills against exactly one
tariff from the tariff master").

### Reglas relacionadas

- **BR-BILLER-001** — vive en este mismo archivo. El aniversario (`deliveredAt`) que fija CUÁNDO
  se cobra es independiente de QUÉ tarifa se cobra, pero esta regla (007) es la que ata el cambio
  de tarifa a esa misma fecha, sin crear un evento de prorrateo intermedio.
- **BR-BILLER-006** — vive en `tariff.md`. Es el agregado `tariff` que esta regla obliga a
  referenciar; la unicidad de `code` y el hecho de que varios devices compartan una tarifa (casos
  6-7 de esa regla) son la razón por la que el borrado aquí debe comprobar referencias antes de
  ejecutarse.

---

## BR-BILLER-019 — La cuota anual se cobra íntegra en el mes del aniversario del dispositivo y solo en ese mes, sin prorrateo al cobrar

| Campo      | Valor                                                                                    |
| ---------- | ---------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                 |
| Severidad  | `blocking`                                                                               |
| Origen     | `openspec/changes/archive/2026-09-06-add-biller-calculation-rules/proposal.md`            |
| Trigger en | biller/device (`feeMode = ANNUAL`, `deliveredAt`, `deregisteredAt`)                       |
| Efecto en  | biller/invoice-line (concepto `Cuota de Servicio (anual MM/AAAA – MM/AAAA)`, `netAmount`) |

### Enunciado

Un dispositivo en modo `ANNUAL` se cobra el `feeAmount` completo de su tarifa una sola vez al año:
en el periodo cuyo mes coincide con el mes de su `deliveredAt` (el **aniversario**, BR-BILLER-001).
En cualquier otro mes ese dispositivo no aporta cuota alguna, y en el mes del aniversario la cuota
nunca se prorratea — un dispositivo dado de baja a mitad de ese mes paga la cuota entera.

Solo se compara el **mes**, no el día. Eso tiene dos consecuencias que conviene tener presentes: un
dispositivo entregado el 29 de febrero no necesita ningún ajuste de año bisiesto, y lo que impide
cobrar a un dispositivo entregado en un julio *posterior* no es la comparación de meses sino la
ventana de suscripción (`deliveredAt` … `deregisteredAt`), que es lo que acota el año.

### Diagrama de cascada

```
device.feeMode = ANNUAL
  |
  v
mes(deliveredAt) == mes(period)?
  |
  +--> no  --> ninguna linea de cuota para este dispositivo
  |
  +--> si
         |
         v
       la ventana de suscripcion solapa el periodo?
         |
         +--> no  --> ninguna linea (CN-2)
         |
         +--> si  --> se suma tariff.feeAmount ENTERO
                        |
                        v
                      UNA linea `Cuota de Servicio (anual MM/AAAA - MM/AAAA)`
                        |
                        v
                      base imponible de la factura (BR-BILLER-024)
```

### Casos exhaustivos

| #  | `deliveredAt`                                                  | Periodo  | `deregisteredAt` | Resultado                                                                                                                                                                       |
| -- | -------------------------------------------------------------- | -------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1  | `2020-07-15`, tarifa 120,00                                    | `202607` | `null`           | Línea `Cuota de Servicio (anual 07/2026 – 06/2027)` por 120,00 íntegros, sin reducción por los 14 días del mes ya transcurridos                                                   |
| 2  | `2020-07-15`                                                   | `202606` | `null`           | Ninguna línea de cuota: el mes anterior al aniversario no cobra                                                                                                                  |
| 3  | `2020-07-15`                                                   | `202608` | `null`           | Ninguna línea de cuota: el mes posterior tampoco                                                                                                                                 |
| 4  | `2026-07-20`                                                   | `202607` | `null`           | 120,00 íntegros — el primer aniversario es la propia fecha de entrega                                                                                                             |
| 5  | `2020-07-15`                                                   | `202607` | `2026-07-10`     | 120,00 íntegros: no existe prorrateo al cobrar, ni siquiera con la baja dentro del mes (CN-2)                                                                                    |
| 6  | `2020-07-15`                                                   | `202607` | `2026-06-30`     | Ninguna línea: la obligación se cerró antes de que el periodo empezara                                                                                                           |
| 7  | `2027-07-05`                                                   | `202607` | `null`           | Ninguna línea: el mes coincide, pero la obligación aún no se había abierto                                                                                                       |
| 8  | dos dispositivos: `2020-07-15` (120,00) y `2022-07-02` (45,50) | `202607` | `null`           | UNA sola línea de 165,50 con `deviceCount: 2`: todo dispositivo anual cobrado en un mismo periodo comparte mes de aniversario, luego comparte la misma ventana de doce meses      |
| 9  | `2020-07-15` con `feeMode = PAY_PER_USE`                       | `202607` | `null`           | Ninguna línea de cuota anual: su cuota la decide BR-BILLER-020                                                                                                                    |
| 10 | `2020-07-15`, tarifa 0,00                                      | `202607` | `null`           | Ninguna línea: el importe sale cero y un concepto cero no se emite (BR-BILLER-023)                                                                                               |
| 11 | `2020-02-29`                                                   | `202602` | `null`           | Se cobra en febrero de cualquier año: al comparar solo el mes, el 29 de febrero no necesita ajuste alguno                                                                         |

### Implementa

- `backend/src/@app/biller/billing-run/application/calculate/biller-build-annual-fee-concept.function.ts:49`
  — `input.period.slice(4, 6)` extrae el mes del periodo, que es lo único que se compara.
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-annual-fee-concept.function.ts:51-56`
  — el filtro con los tres requisitos: `feeMode === 'ANNUAL'`, mes de `deliveredAt` igual al del
  periodo (casos 2, 3, 9 y 11) y ventana de suscripción abierta (casos 5, 6 y 7).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-annual-fee-concept.function.ts:58`
  — `billerAddAmounts` suma el `feeAmount` de cada dispositivo cobrado en céntimos enteros, nunca
  como `number` de JavaScript (caso 8).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-annual-fee-concept.function.ts:60-62`
  — el importe cero devuelve `null` y no emite línea (caso 10).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-annual-fee-concept.function.ts:14-23`
  y `:65` — `coveredWindow` compone la ventana de doce meses que la factura impresa muestra dentro
  del texto del concepto, arrancando en el mes del propio periodo (caso 1).
- `backend/src/@app/biller/billing-run/application/calculate/biller-device-accrues-fee-in-period.function.ts:23-27`
  — el predicado de CN-2, compartido con la cuota de pago por uso: la obligación se abre en
  `deliveredAt` y se cierra en `deregisteredAt`, ambos extremos incluidos, comparando cadenas
  `YYYY-MM-DD` (cuyo orden lexicográfico ES su orden cronológico).
- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.ts:35`
  — primera de las siete llamadas de `main()`, en el orden fijo del resumen (BR-BILLER-023).
- `cliter/biller/device.aurora.yaml:70-81` — declaración de `feeMode`, con la descripción que fija la
  semántica: "ANNUAL: charged its full yearly fee on the `deliveredAt` anniversary, no proration".
- `cliter/biller/device.aurora.yaml:113-120` — declaración de `deliveredAt` como aniversario de la
  cuota anual.

### Tests

- `backend/src/@app/biller/billing-run/application/calculate/biller-build-annual-fee-concept.function.spec.ts:61`
  — `'charges the whole year in the anniversary month, with no reduction for the days elapsed'`
  (caso 1).
- `…/biller-build-annual-fee-concept.function.spec.ts:75` — `'names the twelve-month window the fee
  covers, starting at the period own month'` (caso 1, el texto impreso).
- `…/biller-build-annual-fee-concept.function.spec.ts:90` — `'charges no fee in the month before and
  the month after the anniversary'` (casos 2 y 3).
- `…/biller-build-annual-fee-concept.function.spec.ts:108` — `'charges the full annual fee in the
  delivery month itself, the first anniversary'` (caso 4).
- `…/biller-build-annual-fee-concept.function.spec.ts:116` — `'charges in full a device deregistered
  inside the period (CN-2, no proration on charge)'` (caso 5).
- `…/biller-build-annual-fee-concept.function.spec.ts:124` — `'charges nothing for a device
  deregistered before the period (CN-2)'` (caso 6).
- `…/biller-build-annual-fee-concept.function.spec.ts:132` — `'charges nothing for a device delivered
  after the period, anniversary month or not'` (caso 7).
- `…/biller-build-annual-fee-concept.function.spec.ts:140` — `'sums two annual devices sharing the
  period into ONE line, counting both devices'` (caso 8).
- `…/biller-build-annual-fee-concept.function.spec.ts:169` — `'ignores a pay-per-use device even in
  its own anniversary month'` (caso 9).
- `…/biller-build-annual-fee-concept.function.spec.ts:179` — `'emits no line when the tariffs sum to
  zero, because a zero concept is not emitted'` (caso 10).
- `backend/src/@app/biller/billing-run/application/calculate/biller-device-accrues-fee-in-period.function.spec.ts:46`
  — `'accrues for a device delivered exactly on the first and on the last day of the period'`; y
  `:64`, `:70`, `:76`, `:83` y `:89` para el resto de fronteras de la ventana (casos 5, 6 y 7).

El caso 11 (aniversario en 29 de febrero) no tiene fila propia en la tabla de esta función: queda
cubierto por el código, que solo compara el mes, y por
`backend/src/@app/biller/billing-run/application/calculate/biller-build-refund-concept.function.spec.ts:227`
— `'counts a 29 February anniversary from the first of February, like every other month'`, que fija
esa misma alineación al mes en la regla hermana.

### Reglas relacionadas

- **BR-BILLER-001** — vive en este mismo archivo. Es la que fija que el aniversario ES `deliveredAt`;
  esta regla es su consecuencia en el cálculo de la factura.
- **BR-BILLER-006** (en `tariff.md`) y **BR-BILLER-007** (en este archivo) — el importe cobrado es el
  `feeAmount` de la tarifa tal cual, porque la tarifa YA lleva el descuento comercial (006) y un
  dispositivo referencia exactamente una tarifa sin historial de asignación (007).
- **BR-BILLER-020** — vive en este mismo archivo. El otro modo de cuota: mensual y disparada por el
  uso. Las dos cuotas son dos líneas distintas y nunca se fusionan.
- **BR-BILLER-021** — vive en este mismo archivo. La única proración del motor deshace parte de la
  cuota que ESTA regla cobró, y cuenta su año desde el primer día del mismo mes de aniversario.
- **BR-BILLER-023** — vive en `invoice.md`. Es la que decide que un importe cero no produce línea
  (caso 10) y el lugar que la cuota ocupa dentro del resumen.

---

## BR-BILLER-020 — La cuota de pago por uso se devenga como cuota mensual solo en el mes con al menos un tránsito de autopista del dispositivo

| Campo      | Valor                                                                                |
| ---------- | ------------------------------------------------------------------------------------ |
| Estado     | `active`                                                                             |
| Severidad  | `blocking`                                                                           |
| Origen     | `openspec/changes/archive/2026-09-06-add-biller-calculation-rules/proposal.md`        |
| Trigger en | biller/transit (`businessLine = HIGHWAY` y `eventType = CHARGE`) sobre biller/device  |
| Efecto en  | biller/invoice-line (concepto `Cuota de Servicio`, `netAmount`)                       |

### Enunciado

Un dispositivo en modo `PAY_PER_USE` devenga el `feeAmount` de su tarifa como cuota **mensual**, y
solo en los periodos en los que ESE dispositivo registró al menos un tránsito que sea a la vez de
línea de negocio `HIGHWAY` y de tipo de evento `CHARGE`. Un mes sin ninguno de esos tránsitos no
devenga cuota.

La cuota es **plana**: un tránsito y treinta cuestan lo mismo, porque el tránsito *dispara* la cuota,
no la tarifa. Los servicios puntuales (parking, carburante, restaurante) nunca la disparan, por
muchos que consuma el cliente: se facturan por su cuenta como consumo. Un abono de autopista
(`CREDIT`) también se factura, dentro de `Peajes Autopistas`, pero por sí solo no hace facturable el
mes — un mes cuyo único movimiento de autopista es una rebaja no es un mes de uso.

### Diagrama de cascada

```
transit(businessLine = HIGHWAY, eventType = CHARGE)
  |
  v
conjunto de deviceId que usaron autopista este periodo
  |
  v
device.feeMode = PAY_PER_USE  Y  su id esta en el conjunto?
  |
  +--> no  --> ninguna linea de cuota para este dispositivo
  |
  +--> si
         |
         v
       la ventana de suscripcion solapa el periodo?
         |
         +--> no  --> ninguna linea (CN-2)
         |
         +--> si  --> se suma tariff.feeAmount ENTERO (sin prorrateo)
                        |
                        v
                      UNA linea `Cuota de Servicio`, SIN sufijo de ventana
                        |
                        v
                      base imponible de la factura (BR-BILLER-024)
```

### Casos exhaustivos

| #  | Tránsitos del dispositivo en el periodo                       | Situación del dispositivo                     | Resultado                                                                                                             |
| -- | ------------------------------------------------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| 1  | 1 tránsito `HIGHWAY` + `CHARGE`                               | `PAY_PER_USE`, de alta, tarifa 3,50           | Línea `Cuota de Servicio` (sin sufijo de ventana) por 3,50                                                             |
| 2  | 3 tránsitos `HIGHWAY` + `CHARGE`                              | igual                                          | La MISMA línea de 3,50: la cuota es plana, no se multiplica por tránsitos                                              |
| 3  | ninguno                                                       | igual                                          | Ninguna línea de cuota                                                                                                |
| 4  | 1 tránsito de línea `OTHER`                                   | igual                                          | Ninguna línea: solo la autopista dispara la cuota                                                                     |
| 5  | ninguno de autopista, pero el cliente consumió servicios      | igual                                          | Los servicios se facturan (BR-BILLER-023, conceptos 4 y 5) y la cuota NO se devenga                                    |
| 6  | 1 tránsito `HIGHWAY` + `CREDIT` (−4,00) y ningún `CHARGE`     | igual                                          | El abono se factura dentro de `Peajes Autopistas` y la cuota NO se devenga (asunción 3 del diseño)                     |
| 7  | 1 `HIGHWAY` + `CREDIT` y 1 `HIGHWAY` + `CHARGE`               | igual                                          | Se devenga la cuota: basta UN cargo de autopista, el abono acompañante no la anula                                     |
| 8  | 1 tránsito `HIGHWAY` + `CHARGE` de OTRO dispositivo           | igual                                          | Ninguna línea para este dispositivo: el tránsito debe ser suyo                                                        |
| 9  | ambos dispositivos con tránsito de autopista                  | dos `PAY_PER_USE`, tarifas 3,50 y 4,25         | UNA sola línea de 7,75 con `deviceCount: 2`                                                                            |
| 10 | solo uno de los dos con tránsito                              | dos `PAY_PER_USE`, tarifa 3,50 cada uno        | Se cobra 3,50 con `deviceCount: 1`: paga el que viajó                                                                 |
| 11 | 1 tránsito `HIGHWAY` + `CHARGE`                               | `feeMode = ANNUAL`                             | Esta regla lo ignora; su cuota la decide BR-BILLER-019                                                                 |
| 12 | tránsitos de autopista, muchos                                | `deregisteredAt` anterior al periodo           | Ninguna cuota (CN-2), y sus tránsitos se facturan igual (BR-BILLER-022)                                                |
| 13 | 1 tránsito `HIGHWAY` + `CHARGE`                               | `deregisteredAt` dentro del periodo            | Cuota íntegra, sin prorrateo: la única proración del motor es la devolución de BR-BILLER-021                            |
| 14 | 1 tránsito `HIGHWAY` + `CHARGE`                               | tarifa 0,00                                    | Ninguna línea: el importe sale cero y un concepto cero no se emite (BR-BILLER-023)                                     |
| 15 | 1 tránsito `HIGHWAY` + `CHARGE` de un dispositivo de pago por uso, y otro dispositivo anual en su aniversario | dos dispositivos, un modo cada uno | DOS líneas distintas: la anual con su ventana cubierta y la de pago por uso sin ella; nunca se fusionan en una sola     |

### Asunciones a verificar

- **[ASUNCIÓN]**: el disparador exige las DOS condiciones (`HIGHWAY` **y** `CHARGE`), que es como lo
  enuncia literalmente la definición de producto (§4.1, "solo tránsitos de autopista
  `id_linea_negocio = 1`, `tipo_evento = 1`"). La descripción del campo `businessLine` en
  `cliter/biller/transit.aurora.yaml:81-92` es más laxa — dice solo "at least one HIGHWAY transit" —
  y debería estrecharse la próxima vez que se toque ese agregado. Las dos lecturas solo difieren en
  el caso 6: un mes con abono de autopista y ningún cargo. Se implementó la NARROWER a propósito
  (asunción 3 del `design.md`).
- **[ASUNCIÓN]**: la ventana `payPerUseFrom` / `payPerUseTo` del dispositivo **no se lee**. Esas
  columnas existen en el agregado, pero el worker no las proyecta en el `BillerBillingDeviceSnapshot`
  que recibe la calculadora, así que la decisión la toman el `feeMode` más el tránsito de autopista,
  y la ventana de suscripción de CN-2 la acota. Leerlas exigiría cambiar el contrato de entrada
  (asunción 4 del `design.md`).

### Implementa

- `backend/src/@app/biller/billing-run/application/calculate/biller-build-pay-per-use-fee-concept.function.ts:37-41`
  — el conjunto (`Set`) de los `deviceId` que registraron un tránsito `HIGHWAY` **y** `CHARGE` en el
  periodo: el disparador de la regla (casos 4, 6 y 7).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-pay-per-use-fee-concept.function.ts:43-48`
  — el filtro con los tres requisitos: `feeMode === 'PAY_PER_USE'` (caso 11), pertenencia a ese
  conjunto (casos 3, 8 y 10) y ventana de suscripción abierta (casos 12 y 13).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-pay-per-use-fee-concept.function.ts:50`
  — la suma exacta de los `feeAmount`, en céntimos enteros (caso 9).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-pay-per-use-fee-concept.function.ts:52-54`
  — el importe cero devuelve `null` (caso 14).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-pay-per-use-fee-concept.function.ts:57`
  — el concepto es `Cuota de Servicio` **sin** sufijo de ventana, porque cubre el mes que se factura:
  es lo que impide compartir línea con la cuota anual (caso 15).
- `backend/src/@app/biller/billing-run/application/calculate/biller-device-accrues-fee-in-period.function.ts:23-27`
  — el mismo predicado de CN-2 que usa la cuota anual, sin prorrateo al cobrar (casos 12 y 13).
- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.ts:36`
  — segunda llamada de `main()`, inmediatamente después de la cuota anual (BR-BILLER-023).
- `cliter/biller/transit.aurora.yaml:70-80` — declaración de `eventType` (`CHARGE` / `CREDIT`).
- `cliter/biller/transit.aurora.yaml:81-92` — declaración de `businessLine` (`HIGHWAY` / `OTHER`), el
  discriminador del que esta regla depende.
- `cliter/biller/device.aurora.yaml:70-81` — declaración de `feeMode`, el discriminador de primer
  nivel entre los dos modos de cuota.

### Tests

- `backend/src/@app/biller/billing-run/application/calculate/biller-build-pay-per-use-fee-concept.function.spec.ts:94`
  — `'charges the monthly fee in a month with a highway transit'` (caso 1).
- `…/biller-build-pay-per-use-fee-concept.function.spec.ts:106` — `'charges the same single fee
  whatever the number of transits'` (caso 2).
- `…/biller-build-pay-per-use-fee-concept.function.spec.ts:123` — `'charges nothing in a month with
  no highway transit at all'` (caso 3).
- `…/biller-build-pay-per-use-fee-concept.function.spec.ts:127` — `'charges nothing when the only
  transits are on another business line'` (caso 4).
- `…/biller-build-pay-per-use-fee-concept.function.spec.ts:135` — `'charges nothing when the customer
  consumed only one-off services — services never trigger it'` (caso 5).
- `…/biller-build-pay-per-use-fee-concept.function.spec.ts:148` — `'charges nothing when the only
  highway movement is a CREDIT rebate (design assumption 3)'` (caso 6).
- `…/biller-build-pay-per-use-fee-concept.function.spec.ts:159` — `'charges the fee when a highway
  credit accompanies a highway charge'` (caso 7).
- `…/biller-build-pay-per-use-fee-concept.function.spec.ts:172` — `'charges nothing when the highway
  transit belongs to a different device'` (caso 8).
- `…/biller-build-pay-per-use-fee-concept.function.spec.ts:183` — `'sums the fees of two pay-per-use
  devices that both used a highway, into ONE line'` (caso 9).
- `…/biller-build-pay-per-use-fee-concept.function.spec.ts:215` — `'charges only the device that
  travelled when its sibling did not'` (caso 10).
- `…/biller-build-pay-per-use-fee-concept.function.spec.ts:227` — `'ignores an annual device that used
  a highway'` (caso 11).
- `…/biller-build-pay-per-use-fee-concept.function.spec.ts:235` — `'charges nothing for a device
  deregistered before the period, however much it travelled (CN-2)'` (caso 12).
- `…/biller-build-pay-per-use-fee-concept.function.spec.ts:246` — `'charges in full a device
  deregistered inside the period'` (caso 13).
- `…/biller-build-pay-per-use-fee-concept.function.spec.ts:257` — `'emits no line when the tariffs sum
  to zero, because a zero concept is not emitted'` (caso 14).
- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.spec.ts:323`
  — `'emits the six concepts in the specified order, with the annual fee before the pay-per-use one'`
  (caso 15, sobre la factura ya compuesta).

### Reglas relacionadas

- **BR-BILLER-019** — vive en este mismo archivo. El modo de cuota alternativo. Un dispositivo tiene
  exactamente uno de los dos, y las dos cuotas son dos líneas separadas.
- **BR-BILLER-022** — vive en `transit.md`. El mismo tránsito hace dos cosas independientes: dispara
  esta cuota (solo si el dispositivo está de alta) y se factura como consumo (siempre).
- **BR-BILLER-003** — vive en `transit.md`. El importe del tránsito no interviene en esta cuota: aquí
  el tránsito solo cuenta como señal de uso.
- **BR-BILLER-023** — vive en `invoice.md`. Fija el orden del resumen y que un importe cero no se
  emite (caso 14).

---

## BR-BILLER-021 — La devolución por baja anticipada prorratea por meses enteros y no devuelve el mes de la baja

| Campo      | Valor                                                                                         |
| ---------- | --------------------------------------------------------------------------------------------- |
| Estado     | `active`                                                                                      |
| Severidad  | `blocking`                                                                                    |
| Origen     | `openspec/changes/archive/2026-09-06-add-biller-calculation-rules/proposal.md`                 |
| Trigger en | biller/device (`feeMode = ANNUAL` con `deregisteredAt` dentro del periodo)                     |
| Efecto en  | biller/invoice-line (concepto `Devolución cuota (prorrateo dd/mm/aaaa – dd/mm/aaaa)`, negativo) |

### Enunciado

Un dispositivo en modo `ANNUAL` dado de baja antes de completar el año que se le cobró produce, en
el periodo de su baja y solo en ese, un concepto **negativo** por la fracción no consumida de su
cuota: `feeAmount × (meses no consumidos / 12)`. El **año** se abre el primer día del MES del
aniversario, y tanto el mes del aniversario como el mes de la baja se consideran **consumidos**.

Esta es la **única proración** del motor de facturación: al cobrar nunca se prorratea nada
(BR-BILLER-019, BR-BILLER-020). `parameters.prorationBase` elige la unidad y se lee de los parámetros
congelados en la ejecución (BR-BILLER-012): `MONTHLY`, el valor por defecto, cuenta meses enteros
como acabamos de describir; `DAILY` cuenta los días naturales estrictamente posteriores a la baja
sobre los días que contiene la ventana anual, de modo que un año bisiesto divide por 366.

> **Desviación deliberada respecto al ejemplo de la definición de producto.** El ejemplo ilustrativo
> de producto dice que un dispositivo con aniversario en enero y baja en marzo devuelve "mar→dic",
> es decir **diez** doceavos. El propietario de producto decidió meses enteros con el mes de la baja
> consumido, lo que da **nueve** doceavos (abril a diciembre). El ejemplo es el texto antiguo; la
> decisión es la posterior. Queda escrito aquí para que nadie rederive la aritmética del ejemplo y
> abra un defecto (ver `design.md` D6 del change de origen).

> **El año se alinea al MES del aniversario, no a la fecha del aniversario.** Fue un defecto medido:
> derivar el año de la fecha ponía esta regla y la del cobro un año de diferencia siempre que la baja
> cayera antes, dentro del mes del aniversario, del día de la entrega. La regla del cobro abría un
> año nuevo mientras la devolución creía que el anterior estaba casi consumido, así que un
> dispositivo entregado el día 15 y dado de baja el día 10 se cobraba un año entero y no se le
> devolvía nada. Ahora las dos reglas arrancan el mismo día: el primero del mes del aniversario.

### Diagrama de cascada

```
device.feeMode = ANNUAL  y  deregisteredAt dentro de [periodStart, periodEnd]
  |
  v
A = primer dia del MES del aniversario, en o antes de deregisteredAt
  |
  v
prorationBase?
  |
  +--> MONTHLY --> consumidos = meses enteros(A -> baja) + 1
  |                 no consumidos = 12 - consumidos
  |                 importe = -feeAmount * no consumidos / 12
  |                 ventana = primer dia del mes siguiente a la baja  ..  fin del ano
  |
  +--> DAILY   --> importe = -feeAmount * dias(baja+1 -> fin del ano) / dias(A -> fin del ano)
                    ventana = dia siguiente a la baja  ..  fin del ano
  |
  v
importe == 0,00?  --> si --> ninguna linea (BR-BILLER-023)
  |
  +--> no --> UNA linea negativa `Devolucion cuota (prorrateo ...)`
                |
                v
              base imponible negativa posible
                |
                v
              factura marcada a devolver y excluida de la remesa (BR-BILLER-016)
```

### Casos exhaustivos

Salvo indicación en contra, la tarifa es de 120,00 y `prorationBase` es `MONTHLY`.

| #  | `deliveredAt`                                             | `deregisteredAt`          | Periodo  | Base     | Resultado                                                                                                                     |
| -- | --------------------------------------------------------- | ------------------------- | -------- | -------- | ----------------------------------------------------------------------------------------------------------------------------- |
| 1  | `2020-01-01`                                              | `2026-03-15`              | `202603` | `MONTHLY`| −90,00 (nueve doceavos), ventana `01/04/2026 – 31/12/2026`: marzo, el mes de la baja, se consume                                |
| 2  | `2020-03-10`                                              | `2026-03-20`              | `202603` | `MONTHLY`| −110,00 (once doceavos), ventana `01/04/2026 – 28/02/2027`: el mes del aniversario también se consume                           |
| 3  | `2025-01-15`                                              | `2027-01-10`              | `202701` | `MONTHLY`| −110,00: la baja cae antes del día de entrega dentro del mes del aniversario, y el año se abre igualmente el 01/01/2027         |
| 4  | `2024-05-15`                                              | `2026-05-01`              | `202605` | `MONTHLY`| −110,00: baja el PRIMER día del mes del aniversario, la frontera exacta en la que se apoya la alineación al mes                 |
| 5  | `2020-01-01`                                              | `2026-12-05`              | `202612` | `MONTHLY`| Ninguna línea: cero meses no consumidos, importe cero, y un concepto cero no se emite (BR-BILLER-023)                           |
| 6  | `2020-01-01`                                              | `2026-03-15`              | `202604` | `MONTHLY`| Ninguna línea: la devolución aparece solo en el periodo que contiene la baja, por reciente que sea                              |
| 7  | `2020-01-01`                                              | `null`                    | `202603` | `MONTHLY`| Ninguna línea: el dispositivo sigue de alta                                                                                    |
| 8  | `2020-01-01` con `feeMode = PAY_PER_USE`                  | `2026-03-15`              | `202603` | `MONTHLY`| Ninguna línea: la devolución revierte una cuota ANUAL ya cobrada, y la de pago por uso cubre solo su mes                        |
| 9  | `2020-01-01`, tarifa 100,00                               | `2026-05-20`              | `202605` | `MONTHLY`| −58,33: siete doceavos de 100,00 son 58,3333…, redondeados en UN único paso a dos decimales                                    |
| 10 | `2020-02-29`                                              | `2026-05-15`              | `202605` | `MONTHLY`| −80,00: el año se cuenta desde el 01/02, así que se consumen febrero, marzo, abril y mayo — cuatro meses — y vuelven ocho       |
| 11 | dos dispositivos: `2020-01-01` (120,00) y `2021-02-10` (60,00) | `2026-03-15` y `2026-03-20` | `202603` | `MONTHLY`| UNA sola línea de −140,00 con `deviceCount: 2`, cuya ventana impresa abarca la más amplia de las dos: `01/04/2026 – 31/01/2027` |
| 12 | dos dispositivos: `2020-01-01` (120,00) y `2025-05-01` (tarifa 0,00) | `2026-03-15` y `2026-03-31` | `202603` | `MONTHLY`| −90,00 con `deviceCount: 1`: el dispositivo que no devuelve dinero no infla el contador, la cantidad ni la ventana impresa      |
| 13 | `2020-01-01`                                              | `2026-03-15`              | `202603` | `DAILY`  | −95,67: 291 días de 365. La ventana impresa abre el día siguiente a la baja, `16/03/2026 – 31/12/2026`                          |
| 14 | `2020-01-01`                                              | `2024-03-15`              | `202403` | `DAILY`  | −95,41: los mismos 291 días sobre una ventana anual bisiesta dividen por 366, un céntimo visible menos                          |
| 15 | `2020-01-01`                                              | `2026-12-31`              | `202612` | `DAILY`  | Ninguna línea: cero días no consumidos                                                                                        |

### Asunciones a verificar

- **[ASUNCIÓN]**: la devolución usa el `feeAmount` **actual** de la tarifa del dispositivo, no el
  importe realmente facturado un año antes. La entrada de la calculadora no lleva historial de
  facturas — verificado: `BillerBillingInput` no tiene ningún miembro de facturas y la costura no lee
  ningún repositorio. En el único modelo que el sistema admite las dos cifras coinciden, porque
  BR-BILLER-007 da a cada dispositivo exactamente una tarifa sin historial de asignación; solo
  diferirían si el precio de la propia tarifa se editó entre el cobro y la baja.

### Implementa

- `backend/src/@app/biller/billing-run/application/calculate/biller-build-refund-concept.function.ts:40-47`
  — `annualPeriodStart`: el inicio del año cobrado, alineado al MES del aniversario. La comparación
  `monthStartThisYear <= deregisteredAt` es la que hace ciertos los casos 3 y 4.
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-refund-concept.function.ts:50-52`
  — `firstDayOfAnniversaryMonth`: `YYYY-MM-01` con el mes de `deliveredAt`, que es lo que hace
  irrelevante el 29 de febrero (caso 10).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-refund-concept.function.ts:96-97`
  — `MONTHLY`: `consumedMonths = meses enteros + 1` (el mes de la baja se consume) y
  `unconsumedMonths = 12 − consumedMonths` (casos 1 y 2).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-refund-concept.function.ts:99-101`
  — cero o menos meses no consumidos devuelve `null` (caso 5).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-refund-concept.function.ts:104-106`
  — el importe negativo y la ventana `MONTHLY`, que abre en el primer día del mes siguiente a la baja.
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-refund-concept.function.ts:80-93`
  — la rama `DAILY`: días estrictamente posteriores a la baja sobre los días de la ventana anual, con
  la ventana impresa abriendo el día siguiente (casos 13, 14 y 15).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-refund-concept.function.ts:136-143`
  — solo entran los dispositivos `ANNUAL` cuya `deregisteredAt` cae dentro del periodo (casos 6, 7 y 8).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-refund-concept.function.ts:150`
  — la regla del cero aplicada un nivel más abajo: un dispositivo cuyo importe redondea a cero se
  descarta antes de contarlo (caso 12).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-refund-concept.function.ts:152-156`
  — la suma de las devoluciones y el descarte de la línea entera si sale cero.
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-refund-concept.function.ts:158-162`
  — la ventana impresa: la apertura más temprana y el cierre más tardío de las devoluciones que
  entran en la línea (caso 11).
- `backend/src/@app/biller/billing-run/shared/functions/biller-calendar-arithmetic.function.ts:105-111`
  — `billerCountWholeMonths`: la diferencia de meses menos uno cuando el día del mes aún no ha
  llegado. Es la aritmética del caso `MONTHLY`.
- `backend/src/@app/biller/billing-run/shared/functions/biller-calendar-arithmetic.function.ts:114-118`
  — `billerCountDaysInclusive`: los días de una ventana cerrada, cero si está vacía (caso 15).
- `backend/src/@app/biller/billing-run/shared/functions/biller-calendar-arithmetic.function.ts:121-123`
  y `:126-135` — `billerAddDaysToDate` y `billerFirstDayOfNextMonth`, con las que se construyen las
  dos ventanas impresas. Ningún objeto `Date` se construye en todo el fichero: la conversión
  días-desde-fecha es aritmética entera, para no reabrir el defecto de zona horaria que ya se midió.
- `backend/src/@app/biller/billing-run/shared/functions/biller-multiply-amount.function.ts:52-74`
  — `billerMultiplyAmount(amount, factor, divisor)`: cada operando se convierte en un entero exacto a
  su propia escala, se multiplican los enteros y se divide de vuelta a dos decimales en UN solo paso
  de redondeo (caso 9).
- `backend/src/@app/biller/billing-run/shared/functions/biller-multiply-amount.function.ts:18-26`
  — `divideRoundingHalfAwayFromZero`: media unidad se redondea alejándose del cero, también en
  negativo. Un `Math.round(a / b)` haría cada devolución un céntimo más barata que el cobro que
  revierte.
- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.ts:37`
  — tercera llamada de `main()`, justo detrás de las dos cuotas (BR-BILLER-023).

### Tests

- `backend/src/@app/biller/billing-run/application/calculate/biller-build-refund-concept.function.spec.ts:78`
  — `'refunds nine twelfths for a January anniversary deregistered in March, because March itself is
  consumed'` (caso 1, y la desviación respecto al ejemplo de producto).
- `…/biller-build-refund-concept.function.spec.ts:95` — `'refunds eleven twelfths for a deregistration
  in the anniversary month of a later year'` (caso 2).
- `…/biller-build-refund-concept.function.spec.ts:113` — `'refunds eleven twelfths when the
  cancellation falls EARLIER in the anniversary month than the delivery day'` (caso 3: el defecto
  medido de la alineación al mes).
- `…/biller-build-refund-concept.function.spec.ts:287` — `'refunds eleven twelfths for a cancellation
  on the FIRST day of the anniversary month'` (caso 4).
- `…/biller-build-refund-concept.function.spec.ts:138` — `'prints a window that spans exactly the
  months it refunds'` (la coherencia entre el importe y el texto impreso).
- `…/biller-build-refund-concept.function.spec.ts:153` — `'emits NO line for a deregistration in the
  twelfth month, because zero months are unconsumed'` (caso 5).
- `…/biller-build-refund-concept.function.spec.ts:179` — `'refunds only in the period containing the
  deregistration, however recent it was'` (caso 6).
- `…/biller-build-refund-concept.function.spec.ts:192` — `'refunds nothing for a device that is still
  registered'` (caso 7).
- `…/biller-build-refund-concept.function.spec.ts:168` — `'refunds nothing for a pay-per-use device —
  the refund reverses an ANNUAL fee only'` (caso 8).
- `…/biller-build-refund-concept.function.spec.ts:200` — `'lands a fraction that does not divide
  evenly on an exact cent, rounded at one step'` (caso 9).
- `…/biller-build-refund-concept.function.spec.ts:227` — `'counts a 29 February anniversary from the
  first of February, like every other month'` (caso 10).
- `…/biller-build-refund-concept.function.spec.ts:250` — `'sums two devices deregistered in the same
  period into ONE line covering both windows'` (caso 11).
- `…/biller-build-refund-concept.function.spec.ts:306` — `'counts only the devices whose refund
  carries money'` (caso 12).
- `…/biller-build-refund-concept.function.spec.ts:358` — `'refunds the calendar days after the
  deregistration over the days of the annual window'` (caso 13).
- `…/biller-build-refund-concept.function.spec.ts:378` — `'divides a leap annual window by 366, so the
  same 291 days refund less'` (caso 14).
- `…/biller-build-refund-concept.function.spec.ts:410` — `'emits NO line for a deregistration on the
  last day of the annual window'` (caso 15).
- `…/biller-build-refund-concept.function.spec.ts:394` — `'produces a different amount from MONTHLY
  for the SAME deregistration, each from its own frozen parameter (BR-BILLER-012)'` (que la base de
  proración se lee del parámetro congelado y no de la configuración).
- `backend/src/@app/biller/billing-run/shared/functions/biller-calendar-arithmetic.function.spec.ts:28`
  — `'does not count a month that has not completed, comparing the day of the month'`; `:40` —
  `'counts eleven whole months for a leap-day anniversary one day short of a year'`; `:52` —
  `'counts a whole non-leap year as 365 days and a leap year as 366'`; `:62` — `'counts zero for an
  empty window, because a device deregistered on the last day of its year refunds nothing'`; `:81` —
  `'opens the refunded window on the first day after the consumed month (design D6)'`.
- `backend/src/@app/biller/billing-run/shared/functions/biller-multiply-amount.function.spec.ts:18`
  — `'rounds a fraction that does not divide evenly half away from zero, at a single step'`; `:28` —
  `'keeps the sign of a negative amount and rounds its ties away from zero too'`; `:56` — `'divides by
  the day count of an annual window, leap year included'`.
- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.spec.ts:609`
  — `'inverts the invoice when the early-termination refund outweighs the month consumption'` (la
  cascada hasta la marca de devolución, BR-BILLER-016).

### Reglas relacionadas

- **BR-BILLER-019** — vive en este mismo archivo. Es el cobro que esta regla revierte en parte, y la
  razón por la que el año arranca en el primer día del mes del aniversario: las dos reglas tienen que
  arrancar el mismo día.
- **BR-BILLER-001** — vive en este mismo archivo. El aniversario del que se deriva el mes.
- **BR-BILLER-007** — vive en este mismo archivo. Una tarifa por dispositivo sin historial de
  asignación es lo que sostiene la asunción de arriba.
- **BR-BILLER-012** — vive en `billing-run.md`. `prorationBase` es uno de los cinco parámetros
  congelados al lanzar la ejecución; esta regla no lee configuración por su cuenta.
- **BR-BILLER-016** — vive en `invoice.md`. Esta devolución es el primer concepto capaz de superar el
  consumo del mes, así que es lo que hace alcanzable una factura de total negativo.
- **BR-BILLER-023** — vive en `invoice.md`. Fija el hueco de la devolución en el resumen (segundo
  concepto) y que un importe cero no produce línea (casos 5 y 15).

