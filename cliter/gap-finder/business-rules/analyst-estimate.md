---
bounded_contexts:
  - gap-finder
aggregates:
  - gap-finder/analyst-estimate
last_updated: 2026-07-05
keywords:
  - vintages de estimaciones
  - estimate vintages
  - append-only
  - estimateDate
  - ADR-004
  - consenso de analistas
  - analyst consensus
  - insert nunca update
  - insert never update
  - backtesting de proyecciones
  - forecast backtesting
paths:
  - cliter/gap-finder/analyst-estimate.aurora.yaml
  - backend/src/@app/gap-finder/analyst-estimate/**
  - backend/src/@app/gap-finder/ingestion/application/ingestion.service.ts
---

# Reglas de GapFinderAnalystEstimate

> **Glosario**:
>
> - **Vintage**: la captura de una estimación en una fecha concreta (`estimateDate`). Un vintage cubre varios años objetivo (`targetFiscalYear`), una fila por año.

---

## BR-GAPFINDER-003 — Los vintages de estimaciones son append-only: cada captura es una fila nueva con su estimateDate, nunca un upsert (ADR-004 del PRD)

| Campo     | Valor                                                               |
| --------- | ------------------------------------------------------------------- |
| Estado    | `active`                                                            |
| Severidad | `blocking`                                                          |
| Origen    | `openspec/changes/archive/2026-07-05-add-gap-finder-bc/proposal.md` |

### Enunciado

Cada captura de estimaciones de analistas se INSERTA como filas nuevas con su propio `estimateDate`; un vintage existente jamás se muta. Solo conservando cada vintage se puede evaluar después si las proyecciones de hace 6 o 12 meses se cumplieron (insumo de decision-review y backtest-result en fases posteriores).

### Casos exhaustivos

| #   | Escenario                                                      | Comportamiento de la ingesta                                            | Resultado                                                        |
| --- | -------------------------------------------------------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| 1   | Primera ingesta de un ticker                                    | `insertVintages` hace un `create` por fila de estimación                 | N filas nuevas con `estimateDate` = hoy                            |
| 2   | Re-ingesta (`force`) del mismo ticker otro día                  | De nuevo SOLO `create` — nunca busca ni actualiza vintages previos       | Los vintages anteriores quedan intactos; se acumulan filas nuevas  |
| 3   | Re-ingesta el MISMO día                                         | También inserta filas nuevas (mismo `estimateDate`)                      | Duplicados del día aceptados: el contrato no declara dedup por día |
| 4   | Mutación bulk (`update`/`upsert`/`updateAndIncrement`) vía API  | Endpoints excluidos del esquema                                          | Imposible: no existen                                              |
| 5   | `updateById` vía API generada                                   | Existe por limitación del CLI (nota D6 del YAML)                          | Convención de datos: NO usarse; la ingesta jamás lo invoca         |

### Implementa

- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.ts:296` — `insertVintages`: por cada vintage leído de la fuente ejecuta `createAnalystEstimateHandler.main({ id: uuid(), ... })`; el servicio ni siquiera inyecta un handler de update de este agregado.
- `cliter/gap-finder/analyst-estimate.aurora.yaml:117-126` — `excludedOperations` elimina `update`, `updateAndIncrement` y `upsert` de la API generada.
- `backend/src/@app/gap-finder/sources/infrastructure/adapters/fmp/mappers/fmp-estimates.mapper.ts` — el `estimateDate` lo estampa la ingesta (hoy), no el wire: el `date` de FMP es el año objetivo, no la fecha de captura.

### Tests

- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.spec.ts:'estimate vintages are ALWAYS inserted, never updated (ADR-004), even when re-ingesting'`
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.spec.ts:'a company whose source has no estimates ingests normally with estimateRows 0 (G1)'` — cero estimaciones en la fuente = cero inserts, nunca un borrado o mutación de las existentes.

### Reglas relacionadas

- **BR-GAPFINDER-002** — mismo patrón append-only (ADR-011) en eventos de posición.
- **BR-GAPFINDER-007** — contraste deliberado: los financieros SÍ se upsertean por (companyId, fiscalYear); las estimaciones nunca.
