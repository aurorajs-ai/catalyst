---
bounded_contexts:
  - gap-finder
aggregates:
  - gap-finder/company
last_updated: 2026-07-05
keywords:
  - identidad de empresa
  - company identity
  - resolución por ticker
  - ticker resolution
  - companyId
  - cik
  - isin
  - profile
  - perfil perezoso
  - lazy profile
  - G1
  - IdentityResolver
paths:
  - cliter/gap-finder/company.aurora.yaml
  - backend/src/@app/gap-finder/company/**
  - backend/src/@app/gap-finder/ingestion/application/identity-resolver.service.ts
---

# Reglas de GapFinderCompany

> **Glosario**:
>
> - **Identidad G1**: la empresa como entidad estable identificada por `companyId` (UUID); el ticker es mutable en el tiempo (su historial vive en ticker-history) y NUNCA es la clave del histórico.

---

## BR-GAPFINDER-006 — La identidad de una empresa se resuelve por ticker contra company y se enriquece con cik/isin del profile; el histórico cuelga SIEMPRE de companyId, nunca del ticker (G1)

| Campo      | Valor                                                                            |
| ---------- | --------------------------------------------------------------------------------- |
| Estado     | `active`                                                                          |
| Severidad  | `blocking`                                                                        |
| Origen     | `openspec/changes/archive/2026-07-05-add-gap-finder-source-ingestion/proposal.md` |
| Trigger en | gap-finder/company (resolución ticker→companyId al inicio de cada ingesta)        |
| Efecto en  | gap-finder/annual-financial, gap-finder/analyst-estimate, gap-finder/peer-group (todas las FK son companyId) |

### Enunciado

`IdentityResolver` es el único punto donde un ticker se convierte en `companyId`: busca la company por ticker y, si no existe, la crea enriquecida con el profile de la fuente (name, sector, industry, country, cik, isin, fiscalYearEnd, reportingCurrency). Todos los pasos posteriores de la ingesta (financieros, vintages, peer group) consumen la company resuelta — ninguna tabla histórica referencia el ticker.

### Casos exhaustivos

| #   | Estado de la company para el ticker | Comportamiento del resolver                                             | Llamada al profile de la fuente | Resultado                                            |
| --- | ------------------------------------ | ------------------------------------------------------------------------ | -------------------------------- | ------------------------------------------------------ |
| 1   | Existe (find por `ticker` eq)        | Se reutiliza tal cual                                                    | NO — el profile es perezoso      | Cero llamadas a la fuente (imprescindible para la caché) |
| 2   | No existe (`NotFoundException`)      | Se crea con `id: uuid()` + campos del profile (cik/isin/fiscalYearEnd/reportingCurrency) | SÍ — una sola vez     | Company nueva; el histórico colgará de su `companyId`    |
| 3   | El find falla con otro error (BD caída, etc.) | El error se propaga SIN crear                                    | NO                               | Nunca se crea una company duplicada por un fallo técnico |
| 4   | Ticker con distinto casing/espacios  | `buildAssetId` normaliza a mayúsculas y trim antes del find              | —                                | "aapl " y "AAPL" resuelven a la MISMA company            |

### Implementa

- `backend/src/@app/gap-finder/ingestion/application/identity-resolver.service.ts:27-61` — `resolveCompany(assetId, loadProfile, meta)`: find por `{ where: { ticker: { eq } } }` (`:33`), profile perezoso solo en el camino de creación (`:44`), create con `uuid()` + enriquecimiento G1 (`:46`).
- `backend/src/@app/gap-finder/ingestion/application/ingestion.service.ts` — todos los pasos de persistencia usan `company.id`, nunca el ticker.
- `cliter/gap-finder/company.aurora.yaml` — `ticker` único a nivel de BD; `cik`/`isin`/`fiscalYearEnd`/`reportingCurrency` nullable (la ficha puede crearse mínima y enriquecerse).

### Tests

- `backend/src/@app/gap-finder/ingestion/application/identity-resolver.service.spec.ts:'reuses the existing company found by ticker WITHOUT loading the profile (cached path needs zero source calls)'`
- `backend/src/@app/gap-finder/ingestion/application/identity-resolver.service.spec.ts:'creates a new company from the lazily-loaded profile (cik/isin/fiscalYearEnd/reportingCurrency) when none exists (G1)'`
- `backend/src/@app/gap-finder/ingestion/application/identity-resolver.service.spec.ts:'propagates any non-NotFoundException error from the find step without creating'`

### Reglas relacionadas

- **BR-GAPFINDER-007** — el upsert idempotente de financieros usa la clave (companyId, fiscalYear) que esta regla garantiza estable.
