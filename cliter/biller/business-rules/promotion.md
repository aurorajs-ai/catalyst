---
bounded_contexts:
  - biller
aggregates:
  - biller/promotion
last_updated: 2026-09-04
keywords:
  - ventana de vigencia
  - validity window
  - endsAt nulo vigencia abierta
  - open-ended validity
  - intervalo cerrado
  - closed interval inclusive bounds
paths:
  - cliter/biller/promotion.aurora.yaml
  - backend/src/@app/biller/promotion/domain/biller-promotion.field-schema.ts
  - backend/src/@app/biller/promotion/application/create/**
  - backend/src/@app/biller/promotion/application/update/**
---

# Reglas de Promotion (biller)

> **Glosario**:
>
> - **Ventana de vigencia**: el intervalo `[startsAt, endsAt]` durante el cual una promoción
>   puede aplicarse. Cerrado en ambos extremos: el propio `startsAt` y el propio `endsAt`
>   cuentan como dentro de la ventana.
> - **Vigencia abierta**: `endsAt = null`. No significa "la promoción nunca aplica", significa
>   "la ventana no tiene fin conocido".

---

## BR-BILLER-002 — La ventana de vigencia de una promoción es el intervalo cerrado `[startsAt, endsAt]`, y un `endsAt` nulo significa vigencia abierta sin fin

| Campo     | Valor                                                                    |
| --------- | ------------------------------------------------------------------------- |
| Estado    | `active`                                                                   |
| Severidad | `blocking`                                                                 |
| Origen    | `openspec/changes/archive/2026-09-04-add-biller-master-data/proposal.md`  |

### Enunciado

Una promoción se considera aplicable cuando está marcada activa (`isActive = true`) y la fecha de
facturación cae dentro del intervalo `[startsAt, endsAt]`, cerrado en ambos extremos: tanto el
día exacto de `startsAt` como el de `endsAt` (cuando existe) cuentan como dentro de la ventana. Un
`endsAt` nulo no significa que la promoción nunca aplique: significa que la ventana no tiene fin,
y cualquier fecha igual o posterior a `startsAt` cae dentro de ella.

### Casos exhaustivos

| # | `startsAt` | `endsAt`     | Fecha de facturación | `isActive` | Resultado                                                    |
| - | ---------- | ------------ | --------------------- | ---------- | -------------------------------------------------------------- |
| 1 | 2026-01-01 | 2026-06-30   | 2026-01-01            | true       | Dentro (límite de inicio, inclusive)                            |
| 2 | 2026-01-01 | 2026-06-30   | 2026-06-30            | true       | Dentro (límite de fin, inclusive)                                |
| 3 | 2026-01-01 | 2026-06-30   | 2025-12-31            | true       | Fuera (anterior al inicio)                                      |
| 4 | 2026-01-01 | 2026-06-30   | 2026-07-01            | true       | Fuera (posterior al fin)                                        |
| 5 | 2026-01-01 | `null`       | 2030-01-01            | true       | Dentro (ventana abierta: sin `endsAt`, cualquier fecha posterior a `startsAt` vale) |
| 6 | 2026-01-01 | `null`       | 2026-06-15            | false      | No aplicable — `isActive` en `false` anula el resto, la fecha esté o no dentro de la ventana |
| 7 | (sentinel de origen `2099-12-31` en el dato fuente) | — | — | — | **[VERIFICAR caso 7]**: `promotion.aurora.yaml` declara que ese sentinel se resuelve a `endsAt = null` "at import time", pero el import de datos está fuera de alcance de este change (`CONTEXT.md`, "Fuera de alcance"); el código de importación no existe todavía para verificar la resolución real |

### Implementa

- `cliter/biller/promotion.aurora.yaml:78-90` — declaración de `startsAt` (`nullable: false`),
  `endsAt` (`nullable: true`, "Null means the window has no end") e `isActive`
  (`defaultValue: true`); la descripción del agregado (línea 16) fija explícitamente la semántica
  del intervalo cerrado.
- `backend/src/@app/biller/promotion/domain/biller-promotion.field-schema.ts:62-76` — field
  schema generado: `startsAt`/`endsAt` como handlers `date` independientes (sin regla cruzada que
  valide `startsAt <= endsAt`), `isActive` como `boolean` simple.
- No existe hoy ningún handler que calcule "aplicable" — verificado que ningún archivo de
  `application/create/` ni `application/update/` de `biller/promotion` referencia `startsAt` ni
  `endsAt` (grep sin resultados): el intervalo cerrado es, por ahora, un contrato de datos para el
  futuro motor de facturación, no una computación activa en este código.

### Tests

No hay tests ejecutables hoy para `biller/promotion`. El contrato está declarado en
`openspec/specs/biller-master-data/spec.md`, requisito "Promotion validity window semantics", con
los escenarios "A null end date means an open window" y "Both boundary dates are inside the
window" — el artefacto que lo declara formalmente es `cliter/biller/promotion.aurora.yaml:78-90`.

### Reglas relacionadas

- **BR-BILLER-001** — vive en `device.md`. Comparte con esta regla el mismo destino futuro: el
  motor de facturación que aún no existe en este change consumirá ambos invariantes para decidir
  cargos y descuentos.
