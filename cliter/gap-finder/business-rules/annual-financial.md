---
bounded_contexts:
  - gap-finder
aggregates:
  - gap-finder/annual-financial
last_updated: 2026-07-05
keywords:
  - financieros anuales
  - annual financials
  - ingesta idempotente
  - idempotent ingestion
  - upsert por año fiscal
  - upsert by fiscal year
  - caché de 7 días
  - 7-day cache
  - ingestedAt
  - force
  - lecturas antes de escrituras
  - reads then writes
  - filingDate
paths:
  - cliter/gap-finder/annual-financial.aurora.yaml
  - backend/src/@app/gap-finder/annual-financial/**
  - backend/src/@app/gap-finder/ingestion/application/ingestion.service.ts
---

# Reglas de GapFinderAnnualFinancial

> **Glosario**:
>
> - **Fresh**: company cuyo `max(ingestedAt)` de financieros tiene menos de 7 días — la ingesta la salta salvo `force`.
> - **Lecturas-antes-de-escrituras**: todo el I/O contra la fuente se resuelve antes de la primera escritura; un fallo de fuente a mitad de empresa no persiste nada.

---

## BR-GAPFINDER-007 — La ingesta de financieros es idempotente por (companyId, fiscalYear) y respeta la caché de 7 días salvo force explícito

| Campo      | Valor                                                                            |
| ---------- | --------------------------------------------------------------------------------- |
| Estado     | `active`                                                                          |
| Severidad  | `blocking`                                                                        |
| Origen     | `openspec/changes/archive/2026-07-05-add-gap-finder-source-ingestion/proposal.md` |

### Enunciado

Re-ingerir una empresa nunca duplica años fiscales: cada fila limpia se upsertea por la clave natural (companyId, fiscalYear) — update by id si el año existe, insert si no — y una company fresh (financieros con menos de 7 días) se salta por completo (cero llamadas a la fuente) salvo `force` explícito. La unidad por empresa está estructurada lecturas-antes-de-escrituras: una ingesta parcial es imposible por construcción.

### Casos exhaustivos

| #   | Estado previo                                        | `force` | Comportamiento                                                          | Resultado                                                    |
| --- | ----------------------------------------------------- | ------- | ------------------------------------------------------------------------ | -------------------------------------------------------------- |
| 1   | Sin filas para la company                              | no      | Refetch; insert por cada año limpio                                      | Filas nuevas con `filingDate`, `source` e `ingestedAt` frescos  |
| 2   | Filas con `ingestedAt` < 7 días                        | no      | Skip total — ni profile, ni fundamentals, ni estimates                    | `status: cached` en el resumen; cero llamadas a la fuente       |
| 3   | Filas con `ingestedAt` < 7 días                        | sí      | Refetch completo                                                          | Años existentes → update by id; años nuevos → insert            |
| 4   | Filas con `ingestedAt` ≥ 7 días (incluida la frontera exacta) | no | Refetch (freshness es estrictamente < 7 días)                             | Upsert idempotente como en el caso 3                            |
| 5   | Año fiscal ya existente en el refetch                  | —       | `updateAnnualFinancialByIdHandler` con el id existente                    | Nunca una segunda fila para el mismo (companyId, fiscalYear)    |
| 6   | La fuente falla a mitad de empresa (p. ej. estimates)  | —       | Lecturas-antes-de-escrituras: nada se ha persistido aún                    | Cero writes de esa empresa; el próximo run la re-ingiere         |
| 7   | Inserción concurrente del mismo (companyId, fiscalYear) | —      | El uniqueIndex compuesto de BD rechaza el duplicado                        | Integridad garantizada también fuera del flujo de ingesta       |

### Implementa

- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.ts:41` — `CACHE_TTL_MS` (7 días, constante del servicio); `:152` — gate de caché (`!force && isFresh`); `:195` — `isFresh` por `max(ingestedAt) < TTL` estricto; `:166-173` — fases READ/WRITE (lecturas-antes-de-escrituras); `:248-294` — `upsertFinancials`: mapa `existingByYear` y decisión update-by-id vs create por `fiscalYear`.
- `backend/src/@app/gap-finder/annual-financial/infrastructure/drizzle/gap-finder-drizzle-annual-financial.schema.ts:50` — `uniqueIndex('gf_annual_financial_company_year')` sobre (company_id, fiscal_year): la última línea de defensa en BD.
- `cliter/gap-finder/annual-financial.aurora.yaml` — declara el índice único compuesto y los campos `filingDate`/`source`/`ingestedAt`.

### Tests

- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.spec.ts:'upserts idempotently on (companyId, fiscalYear): existing rows update by id, new rows create'`
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.spec.ts:'skips a company whose latest ingestedAt is under 7 days old (no source call, summary cached)'`
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.spec.ts:'force bypasses the 7-day cache and refetches'`
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.spec.ts:'refetches when the latest ingestedAt is older than 7 days'`
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.spec.ts:'refetches at the EXACT 7-day boundary — freshness is strictly under 7 days (F8d)'`
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.spec.ts:'a TARGET source failure between reads persists NOTHING — all reads complete before any write (G1)'`
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.spec.ts:'a company with fresh financials and ZERO analystEstimate rows is still CACHED — a micro-cap without analysts must not refetch forever (G1)'`

### Reglas relacionadas

- **BR-GAPFINDER-003** — contraste deliberado: las estimaciones NUNCA se upsertean (append-only); los financieros sí.
- **BR-GAPFINDER-005** — solo las filas limpias que deja la cuarentena llegan al upsert.
- **BR-GAPFINDER-006** — la clave (companyId, fiscalYear) depende de la identidad estable que garantiza G1.
