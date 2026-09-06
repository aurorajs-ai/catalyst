---
bounded_contexts:
  - biller
aggregates:
  - biller/transit
last_updated: 2026-09-06
keywords:
  - importes sin recalcular
  - amounts not recalculated
  - valorado por la concesionaria
  - stored as delivered
  - agregación sin revalorar
  - aggregates never revalues
  - peajes autopistas
  - highway tolls
  - tránsito de dispositivo dado de baja
  - deregistered device transit
  - la baja detiene la cuota no el consumo
  - deregistration stops the fee not the consumption
  - abono
  - credit
paths:
  - cliter/biller/transit.aurora.yaml
  - backend/src/@app/biller/transit/domain/biller-transit.field-schema.ts
  - backend/src/@app/biller/transit/application/create/**
  - backend/src/@app/biller/billing-run/application/calculate/**
  - backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts
---

# Reglas de Transit (biller)

> **Glosario**:
>
> - **Valorado por la concesionaria**: los cinco importes de un tránsito (`baseAmount`,
>   `discountAmount`, `taxRate`, `netAmount`, `grossAmount`) llegan ya calculados en el fichero de
>   origen de la concesionaria de peaje. El biller no es quien decide esos números.
> - **Agregar sin revalorar**: el biller suma y agrupa tránsitos en periodos de facturación, pero
>   nunca recalcula, redondea ni corrige ninguno de los cinco importes ni el tipo impositivo.
> - **Cuota frente a consumo**: la *cuota* es lo que se paga por tener el dispositivo (BR-BILLER-019,
>   BR-BILLER-020); el *consumo* es lo que se paga por haberlo usado. Dar de baja un dispositivo
>   detiene la cuota; el consumo ya registrado se factura igual.
> - **Concepto (de factura)**: una línea del resumen de la factura, con su texto, su importe neto y
>   sus dos contadores (dispositivos y elementos agregados).

---

## BR-BILLER-003 — Los importes de un tránsito llegan ya valorados por la concesionaria del peaje; el biller los agrega en periodos de facturación pero nunca los recalcula

| Campo     | Valor                                                                    |
| --------- | ------------------------------------------------------------------------- |
| Estado    | `active`                                                                   |
| Severidad | `blocking`                                                                 |
| Origen    | `openspec/changes/archive/2026-09-04-add-biller-master-data/proposal.md`  |

### Enunciado

Un `BillerTransit` persiste `baseAmount`, `discountAmount`, `taxRate`, `netAmount` y
`grossAmount` exactamente como los entrega la concesionaria del peaje, y ninguna operación del
biller los recalcula, redondea ni sobrescribe. El biller agrega tránsitos en periodos de
facturación; nunca los revalora.

### Casos exhaustivos

| # | `eventType` | Escenario                                                                          | Resultado                                                                                                    |
| - | ----------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| 1 | `CHARGE`    | Tránsito creado con `baseAmount = 45.30`, `taxRate = 0.2100`                        | Lectura posterior devuelve los cinco importes byte-idénticos a los recibidos, sin redondeo ni recálculo         |
| 2 | `CREDIT`    | Rebaja o subsidio de autopista, importe negativo (`baseAmount = -12.50`) y `taxRate = 0.0000` | Persistido tal cual, incluido el signo negativo y el tipo cero; no se aplica ninguna corrección de signo        |
| 3 | `CHARGE`    | Importe en el límite de escala declarada (`baseAmount = 1234567890.12`)             | Persistido exacto, sin deriva de coma flotante (la escala `decimal[12,2]` se valida, no se redondea)            |
| 4 | cualquiera  | Los cinco importes no son aritméticamente coherentes entre sí (p. ej. `grossAmount` no equivale a `netAmount` más el tipo aplicado a `baseAmount`) | Persistido tal cual — el biller no valida la coherencia aritmética entre los cinco campos, solo la escala decimal de cada uno por separado |
| 5 | cualquiera  | Se actualiza un campo no monetario del tránsito (`description`, `entry`, `route`)   | Los cinco importes permanecen byte-idénticos; ningún handler los recalcula al tocar otros campos               |

### Implementa

- `cliter/biller/transit.aurora.yaml:60-66` y `:84-118` — declaración de `eventType` y de los
  cinco campos monetarios (`decimal[12,2]` para los cuatro importes, `decimal[5,4]` para
  `taxRate`), cada uno con su descripción "exactly as delivered ... never recomputed or
  overwritten by any biller operation".
- `backend/src/@app/biller/transit/domain/biller-transit.field-schema.ts:74-102` — field schema
  generado: cinco handlers `decimal` independientes, sin ninguna regla cruzada entre campos ni
  transformación de signo o redondeo.
- `backend/src/@app/biller/transit/application/create/biller-create-transit.handler.ts:23-26` y
  `biller-create-transit.service.ts:14-18` — el flujo de creación completo: `@ApplySchema` valida
  la forma de cada campo por su tipo declarado y el servicio pasa el payload directo al
  repositorio Drizzle, sin paso intermedio que calcule o corrija ninguno de los cinco importes.

### Tests

No hay tests ejecutables hoy para `biller/transit` (módulo generado sin lógica de negocio propia
más allá de la declarativa). El contrato está declarado en
`openspec/specs/biller-master-data/spec.md`, requisito "Transit amounts are stored as delivered",
con los escenarios "Stored amounts equal the delivered amounts" y "A credit is stored as a
negative-signed transit" — el artefacto que lo declara formalmente es
`cliter/biller/transit.aurora.yaml:84-118`.

### Reglas relacionadas

- **BR-BILLER-004** — vive en `tariff.md`. Los importes de un tránsito y el importe de una
  tarifa comparten la misma disciplina de precisión decimal (`decimal[12,2]`/`decimal[5,4]`, sin
  `float`), pero por invariantes independientes: uno nunca se recalcula porque llega valorado,
  el otro se edita en vivo desde el panel y las lecturas posteriores lo consumen sin copiarlo.

---

## BR-BILLER-022 — Los tránsitos del periodo se facturan siempre, con independencia de si el dispositivo estaba de alta en la fecha del tránsito o del ciclo

| Campo      | Valor                                                                            |
| ---------- | -------------------------------------------------------------------------------- |
| Estado     | `active`                                                                         |
| Severidad  | `blocking`                                                                       |
| Origen     | `openspec/changes/archive/2026-09-06-add-biller-calculation-rules/proposal.md`    |
| Trigger en | biller/transit (`businessLine = HIGHWAY`, cualquier `eventType`)                  |
| Efecto en  | biller/invoice-line (concepto `Peajes Autopistas`, `netAmount`, `deviceCount`)     |

### Enunciado

Todo tránsito de autopista registrado en el periodo se factura por el `netAmount` que entregó la
concesionaria, con independencia de si su dispositivo estaba de alta en la fecha del tránsito o en la
del ciclo de facturación. Dar de baja un dispositivo detiene su **cuota**, no su **consumo**: el
consumo ya ocurrió y es real.

Ningún importe de tránsito se recalcula, redondea ni cambia de signo al agregarse (implementa
BR-BILLER-003). Un abono de la concesionaria llega ya con importe negativo y se suma tal cual, así que
baja el total sin ningún tratamiento de signo propio. La regla de cálculo no consulta siquiera la
lista de dispositivos del cliente: un tránsito de un `deviceId` que ya no figura entre ellos se
factura igual.

### Diagrama de cascada

```
transit del periodo (businessLine = HIGHWAY)
  |
  +--> el estado del dispositivo NO se consulta
  |      (deregisteredAt, status, presencia en input.devices: irrelevantes)
  |
  v
suma de netAmount tal como los entrego la concesionaria
  |
  +--> deviceCount = deviceId DISTINTOS entre esos transitos
  +--> quantity    = numero de transitos agregados
  |
  v
importe == 0,00?  --> si --> ninguna linea (BR-BILLER-023)
  |
  +--> no --> UNA linea `Peajes Autopistas`
                |
                v
              base imponible de la factura, con el tipo de IVA de la FACTURA
              (no el de la concesionaria) -- BR-BILLER-024
```

### Casos exhaustivos

| # | Tránsitos del periodo                                                      | Situación del dispositivo                            | Resultado                                                                                                                     |
| - | -------------------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| 1 | 3 `HIGHWAY` de 3 dispositivos distintos: 9,90 + 12,35 + 4,05                | los tres de alta                                     | Línea `Peajes Autopistas` de 26,30 con `deviceCount: 3` y `quantity: 3,00`                                                     |
| 2 | 3 `HIGHWAY` del MISMO dispositivo                                          | de alta                                              | `deviceCount: 1` y `quantity: 3,00`: los dos contadores miden cosas distintas — dispositivos que usaron autopista y tránsitos agregados |
| 3 | 3 `CHARGE` (9,90 + 12,35 + 4,05) y 1 `CREDIT` de −4,00                     | de alta                                              | 22,30: el abono baja el total con su propio signo negativo, y ningún importe se altera al entrar                                |
| 4 | 1 `HIGHWAY` de 9,90 y 1 de línea `OTHER` de 50,00                          | de alta                                              | 9,90: solo la línea de negocio `HIGHWAY` entra en este concepto                                                               |
| 5 | 1 `HIGHWAY` de 9,90                                                        | dado de baja meses antes del periodo                 | Se factura 9,90 igual, y ese dispositivo no devenga cuota (BR-BILLER-019, BR-BILLER-020)                                        |
| 6 | 1 `HIGHWAY` de 7,20 con un `deviceId` que ya no figura entre los dispositivos del cliente | el dispositivo no llega a la calculadora | Se factura 7,20 igual: la regla no consulta `input.devices` en ningún momento                                                  |
| 7 | 1 `CHARGE` de 10,00 y 1 `CREDIT` de −10,00                                 | irrelevante                                          | Ninguna línea: el importe sale exactamente cero y un concepto cero no se emite (BR-BILLER-023)                                 |
| 8 | ningún tránsito `HIGHWAY`                                                  | irrelevante                                          | Ninguna línea                                                                                                                 |
| 9 | tránsitos entregados con su propio `taxRate` de 0,1000                     | irrelevante                                          | La línea muestra la suma NETA de esos tránsitos y el tipo de IVA de la FACTURA (0,2100), no el del operador: el IVA se calcula sobre la base entera (BR-BILLER-024) |

### Implementa

- `backend/src/@app/biller/billing-run/application/calculate/biller-build-highway-toll-concept.function.ts:28`
  — el único filtro: `businessLine === 'HIGHWAY'`. No hay condición sobre el dispositivo, ni sobre el
  tipo de evento (casos 3, 4, 5 y 6).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-highway-toll-concept.function.ts:29`
  — `billerAddAmounts` suma los `netAmount` tal como llegaron, en céntimos enteros (casos 1 y 3).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-highway-toll-concept.function.ts:31-33`
  — el importe cero devuelve `null` y no emite línea (casos 7 y 8).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-highway-toll-concept.function.ts:37`
  — `deviceCount` cuenta los `deviceId` DISTINTOS mediante un `Set` (caso 2).
- `backend/src/@app/biller/billing-run/application/calculate/biller-build-highway-toll-concept.function.ts:38`
  — `quantity` cuenta los tránsitos agregados (caso 2).
- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.ts:35`
  — cuarta llamada de `main()`, el tercer concepto del resumen (BR-BILLER-023).
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:105-108`
  — el worker lee TODOS los dispositivos del cliente (`where: { customerId: { eq } }`), sin filtro por
  `status` ni por `deregisteredAt`: por eso la calculadora ve también los dados de baja (caso 5).
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.ts:109-116`
  — los tránsitos se acotan solo por el instante del periodo (`occurredAt` entre sus dos extremos),
  nunca por el ciclo de vida del dispositivo (casos 5 y 6).
- `backend/src/@app/biller/billing-run/application/calculate/biller-compose-invoice-totals.function.ts:61-73`
  — la línea recibe el `taxRate` de la FACTURA, no el que traía cada tránsito (caso 9).
- `cliter/biller/transit.aurora.yaml:67-74` — declaración de `businessLine`, el discriminador que esta
  regla consulta.
- `cliter/biller/device.aurora.yaml:78-86` y `:91-94` — `status` y `deregisteredAt`, con la descripción
  que ya declaraba el invariante: "independent of the transits already recorded against the device" y
  "setting it does not delete or detach the device's transits".

### Tests

- `backend/src/@app/biller/billing-run/application/calculate/biller-build-highway-toll-concept.function.spec.ts:78`
  — `'sums the delivered net amounts and counts the devices that used a highway'` (caso 1).
- `…/biller-build-highway-toll-concept.function.spec.ts:98` — `'counts DISTINCT devices while the
  quantity counts transits'` (caso 2).
- `…/biller-build-highway-toll-concept.function.spec.ts:116` — `'lets a credit lower the total with its
  own negative amount, altering nothing on the way in'` (caso 3).
- `…/biller-build-highway-toll-concept.function.spec.ts:132` — `'excludes transits on another business
  line'` (caso 4).
- `…/biller-build-highway-toll-concept.function.spec.ts:146` — `'bills the transits of a device
  deregistered months earlier, which accrues no fee (CN-10)'` (caso 5).
- `…/biller-build-highway-toll-concept.function.spec.ts:160` — `'bills a transit whose device is not
  among the customer devices at all'` (caso 6).
- `…/biller-build-highway-toll-concept.function.spec.ts:171` — `'emits no line when the transits and
  credits cancel out to exactly zero'` (caso 7).
- `…/biller-build-highway-toll-concept.function.spec.ts:185` — `'emits no line when the period has no
  highway transit'` (caso 8).
- `…/biller-build-highway-toll-concept.function.spec.ts:194` — `'does not mutate the input transits'`
  (la calculadora es pura: recibe la entrada congelada y no la altera).
- `backend/src/@app/biller/billing-run/application/calculate/biller-calculate-invoice.service.spec.ts:417`
  — `'shows the invoice own rate on the toll line, not the rate the operator delivered'` (caso 9).
- `backend/src/@app/biller/billing-run/application/workers/biller-customer-worker.spec.ts:232`
  — `'windows transits, services AND charges by the full last-day instant, independent of the process
  TZ (F1)'` (que la ventana del periodo es lo único que acota los tránsitos).

### Reglas relacionadas

- **BR-BILLER-003** — vive en este mismo archivo. Esta regla la implementa en el momento de agregar:
  los importes se suman como llegaron, sin recalcular, redondear ni corregir el signo.
- **BR-BILLER-019** y **BR-BILLER-020** — viven en `device.md`. Son la otra mitad de la separación que
  esta regla hace explícita: la baja de un dispositivo detiene la cuota y no el consumo.
- **BR-BILLER-023** — vive en `invoice.md`. Fija el hueco de los peajes en el resumen (tercer
  concepto) y que un importe cero no produce línea (casos 7 y 8).
- **BR-BILLER-024** — vive en `invoice.md`. Es la que decide que la línea de peajes lleve el tipo de
  IVA de la factura y no el de la concesionaria (caso 9).

