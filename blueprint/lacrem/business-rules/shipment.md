---
bounded_contexts:
  - lacrem
aggregates:
  - lacrem/shipment
last_updated: 2026-06-17
keywords:
  - sincronización de stock
  - stock sync
  - agrupación por centro y material
  - grouping by center and material
  - WERKS
  - MATERIAL
  - suma de cantidades
  - quantity sum
  - descarte de centro vacío
  - empty center discard
  - reintentos
  - retry policy
  - Shipment
  - SAP Datasphere
  - Lacrem API
  - log write-once
paths:
  - blueprint/lacrem/shipment.module.yaml
  - backend/src/@app/lacrem/shared/services/lacrem-stock.mapper.ts
  - backend/src/@app/lacrem/shared/services/lacrem-shipment-sync.service.ts
  - backend/src/@app/lacrem/shared/services/lacrem-stock.scheduler.ts
---

# Reglas de LacremShipment

---

## BR-LACREM-SHIPMENT-001 — La sincronización agrupa los registros de SAP por centro+material y suma las cantidades

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `informational`                                                        |
| Origen    | `openspec/changes/archive/2026-06-17-add-lacrem-stock-sync/proposal.md` |

### Enunciado

Durante la sincronización, los registros recibidos de SAP Datasphere se agrupan por la clave
compuesta centro + material (`WERKS` + `MATERIAL`). Para cada grupo, las tres cantidades —libre
utilización, calidad y bloqueado— se **suman**, de modo que la API de Lacrem recibe un único
registro por par centro+material con las cantidades agregadas.

### Casos exhaustivos

| #   | Entrada                                          | Resultado                                                  |
| --- | ------------------------------------------------ | ---------------------------------------------------------- |
| 1   | N registros con el mismo `WERKS` + `MATERIAL`     | 1 registro; cada cantidad = suma de las N de ese grupo     |
| 2   | Registros con distinto `WERKS` o distinto `MATERIAL` | Registros independientes (no se mezclan entre sí)        |
| 3   | Una cantidad ausente o `null` en un registro      | Se trata como `0` al sumar                                 |

### Implementa

- `backend/src/@app/lacrem/shared/services/lacrem-stock.mapper.ts` — `LacremStockMapper.toLacremFormat()`: agrupa con la clave `` `${WERKS}__${MATERIAL}` `` y acumula `cantidad_libre_utilizacion`, `cantidad_calidad` y `cantidad_bloqueado` por grupo.

### Tests

- `backend/src/@app/lacrem/shared/services/lacrem-stock.mapper.spec.ts` — verifica la suma de cantidades al agrupar registros con la misma clave.

---

## BR-LACREM-SHIPMENT-002 — Los registros con centro (WERKS) vacío se descartan y no se envían a Lacrem

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `informational`                                                        |
| Origen    | `openspec/changes/archive/2026-06-17-add-lacrem-stock-sync/proposal.md` |

### Enunciado

Los registros de SAP cuyo centro (`WERKS`) esté vacío o ausente se descartan durante la
transformación y **no** se envían a la API de Lacrem.

### Casos exhaustivos

| #   | Entrada                          | Resultado                                          |
| --- | -------------------------------- | -------------------------------------------------- |
| 1   | `WERKS` vacío (`''`) o ausente   | Registro descartado; no llega a Lacrem             |
| 2   | `WERKS` con valor                | Registro incluido (y agrupado según BR-LACREM-SHIPMENT-001) |

### Implementa

- `backend/src/@app/lacrem/shared/services/lacrem-stock.mapper.ts` — `LacremStockMapper.toLacremFormat()`: guarda `if (!item.WERKS) continue` antes de agrupar.

### Tests

- `backend/src/@app/lacrem/shared/services/lacrem-stock.mapper.spec.ts` — verifica que los registros con `WERKS` vacío no aparecen en la salida.

---

## BR-LACREM-SHIPMENT-003 — Un envío fallido se reintenta hasta 3 veces con 15 minutos de espera

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `informational`                                                        |
| Origen    | `openspec/changes/archive/2026-06-17-add-lacrem-stock-sync/proposal.md` |

### Enunciado

Un ciclo de sincronización fallido se reintenta hasta **3 intentos** en total, con **15 minutos**
de espera entre intentos. Cada intento —éxito o fallo— se registra como un `Shipment` con su
estado y su número de intento; tras agotar los 3 intentos, el error se propaga.

### Casos exhaustivos

| #   | Situación                              | Resultado                                                              |
| --- | -------------------------------------- | ---------------------------------------------------------------------- |
| 1   | El intento `i` (con `i` < 3) falla      | Se crea un `Shipment` `FAIL`, se espera 15 min y se reintenta          |
| 2   | Un intento termina con éxito            | Se crea un `Shipment` `SUCCESS` y el ciclo termina                     |
| 3   | Los 3 intentos fallan                   | 3 `Shipment` `FAIL`; el error se propaga tras el último intento        |

### Implementa

- `backend/src/@app/lacrem/shared/services/lacrem-shipment-sync.service.ts` — `MAX_RETRIES = 3`, espera de 15 min entre intentos y creación de un `Shipment` por intento vía `LacremCreateShipmentHandler`.

### Tests

- `backend/src/@app/lacrem/shared/services/lacrem-shipment-sync.service.spec.ts` — verifica la secuencia de reintentos (con fake timers), la creación de un `Shipment` por intento y la propagación del error tras los 3 intentos.
