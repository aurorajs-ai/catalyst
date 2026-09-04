---
bounded_contexts:
  - biller
aggregates:
  - biller/promotion
last_updated: 2026-09-05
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
| Estado    | `derogated`                                                                   |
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

- `openspec/changes/archive/2026-09-04-add-biller-master-data/specs/biller-master-data/spec.md:210-221`
  — el requisito "Promotion validity window semantics" que declaró originalmente esta semántica
  sobre `startsAt`/`endsAt`/`isActive`. El propio agregado `promotion` (antes en
  cliter/biller/promotion.aurora.yaml y backend/src/@app/biller/promotion/, ambos eliminados) ya
  no existe: el change `simplify-biller-tariff-model` lo eliminó porque el cliente retiró el
  modelo de descuento por reglas y colapsó `promotion` en `tariff`.
- `backend/src/database/migrations/drizzle/20260904195613_simplify-biller-tariff-model/migration.sql`
  — la migración que ejecuta el `DROP TABLE "biller_promotion"`; es el punto donde el intervalo
  cerrado que esta regla describe deja de tener un agregado que lo persista.
- El sucesor formal del invariante es **BR-BILLER-006**, en `cliter/biller/business-rules/tariff.md`,
  sostenido por `cliter/biller/tariff.aurora.yaml` (`validFrom`/`validTo`) y por el requisito
  "Tariff master: the named, coded, priced plan" de `openspec/specs/biller-master-data/spec.md`.

### Tests

No hay tests ejecutables hoy para `biller/promotion` — el agregado fue eliminado por
`simplify-biller-tariff-model`. El contrato histórico está declarado en
`openspec/changes/archive/2026-09-04-add-biller-master-data/specs/biller-master-data/spec.md`,
requisito "Promotion validity window semantics", con los escenarios "A null end date means an
open window" y "Both boundary dates are inside the window" — el artefacto que lo declaraba
formalmente (cliter/biller/promotion.aurora.yaml:78-90) ya no existe; su sucesor es
`cliter/biller/tariff.aurora.yaml` (`validFrom`/`validTo`).

### Reglas relacionadas

- **BR-BILLER-001** — vive en `device.md`. Comparte con esta regla el mismo destino futuro: el
  motor de facturación que aún no existe en este change consumirá ambos invariantes para decidir
  cargos y descuentos.

### Derogación

Derogada el 2026-09-05 a partir del cambio archivado `openspec/changes/archive/2026-09-05-simplify-biller-tariff-model/`. La regla se conserva como entrada histórica; su identificador no se reutiliza.
