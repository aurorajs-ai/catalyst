---
bounded_contexts:
  - biller
aggregates:
  - biller/transit
last_updated: 2026-09-04
keywords:
  - importes sin recalcular
  - amounts not recalculated
  - valorado por la concesionaria
  - stored as delivered
  - agregación sin revalorar
  - aggregates never revalues
paths:
  - cliter/biller/transit.aurora.yaml
  - backend/src/@app/biller/transit/domain/biller-transit.field-schema.ts
  - backend/src/@app/biller/transit/application/create/**
---

# Reglas de Transit (biller)

> **Glosario**:
>
> - **Valorado por la concesionaria**: los cinco importes de un tránsito (`baseAmount`,
>   `discountAmount`, `taxRate`, `netAmount`, `grossAmount`) llegan ya calculados en el fichero de
>   origen de la concesionaria de peaje. El biller no es quien decide esos números.
> - **Agregar sin revalorar**: el biller suma y agrupa tránsitos en periodos de facturación, pero
>   nunca recalcula, redondea ni corrige ninguno de los cinco importes ni el tipo impositivo.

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
