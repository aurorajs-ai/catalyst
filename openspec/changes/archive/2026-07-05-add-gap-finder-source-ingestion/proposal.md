# Proposal: add-gap-finder-source-ingestion

## Why

La Fase 1 del Valuation Gap Finder (change `add-gap-finder-bc`, gate aprobado) dejó las 23 tablas y su CRUD, pero vacías: el motor de cálculo (Fase 3) no puede existir sin datos. Esta Fase 2a construye la entrada de datos del producto — los puertos de fuentes (§4.3 del PRD, NORMATIVO), el adaptador FMP y el servicio de ingesta — de forma **sustituible** (O5: añadir una fuente nueva no toca el core) y **desconfiada** (G3: nada corrupto entra en silencio; cuarentena ruidosa).

## What Changes

- **Puertos de fuentes por capacidad** (intra-BC, patrón `sap-integration`): `SourceAdapter` base + `FundamentalsProvider` (con `asOf` point-in-time por `filingDate` — imprescindible para el backtesting de Fase 3b), `EstimatesProvider` (siempre con `estimateDate`), `PeersProvider`, `ProfileProvider` — interfaces + Symbol tokens en `infrastructure/ports/` del BC. Los adaptadores devuelven modelos canónicos, NO escriben en BD, errores tipados (`RateLimited`, `NotFound`, `SourceDown`).
- **Adaptador FMP** en `infrastructure/adapters/fmp/`: `@nestjs/axios` HttpService (patrón único de HTTP saliente del repo), backoff exponencial ante 429, `FMP_API_KEY` por env (patrón `SAP_CONNECTION_*`), fixtures JSON por endpoint para tests (NFR-09 — primer precedente de fixtures HTTP en el repo).
- **Servicio de ingesta** (`application/`): dado ticker + peers → resolución de identidad G1 (ticker→company, creando la ficha con cik/isin del profile si no existe) → 10 años de `annualFinancial` (upsert idempotente, con `filingDate` y `source`) → vintage append-only de `analystEstimate` (ADR-004) → registro del peer group semilla. Caché de 7 días por `ingestedAt` (skip si fresco y sin `force`), sin Redis (ADR-007).
- **Cuarentena G3**: validación en frontera (años contiguos, magnitudes plausibles, saltos >10x) → fila en `ingestionQuarantine` con `ruleViolated` + payload íntegro; el peer caído degrada, no aborta (FR-18).
- **Disparador REST** (HR-FLOWS-001): composite handler + controller REST protegido por Auth (`gapFinder.ingestion.*`), contrato pensado para el n8n de Fase 5. GraphQL diferido a demanda de UI.
- **TDD activo**: todo el código de este change es hand-written — runner `pnpm --filter aurora-back test`, red→green→refactor obligatorio.

**Fuera de alcance** (change 2b posterior): adaptador FRED desde template, normalización de divisa G2 (FX), prueba del patrón "añadir fuente sin tocar core", healthchecks del `sourceRegistry` (FR-36 runtime), crons de refresco.

## Capabilities

### New Capabilities

- `gap-finder-source-ports`: los contratos de fuentes por capacidad (§4.3) como puertos intra-BC con tokens, modelos canónicos de dominio y errores tipados; el registro FMP en `sourceRegistry` como fila seed.
- `gap-finder-fmp-adapter`: implementación FMP de los puertos (fundamentals 10y con filingDate, estimates con estimateDate, peers, profile), resiliencia (backoff 429, errores tipados) y fixtures de test por endpoint.
- `gap-finder-ingestion`: el servicio de ingesta orquestando identidad G1 → financieros → vintages → peer group, con cuarentena G3, caché 7 días, degradación por peer y el endpoint REST que lo dispara.

### Modified Capabilities

_None_ — las capabilities de Fase 1 (`gap-finder-analysis-data` etc.) no cambian sus requisitos; esta fase las puebla.

## Business rules affected

Ninguna regla existente del catálogo se toca (las 4 declaradas en `add-gap-finder-bc` siguen pendientes de promote — este change las respeta: vintages append-only, decisión anclada).

### Nuevas

- BR-GAPFINDER en `gap-finder/ingestion-quarantine` — Todo dato rechazado en la frontera de ingesta se cuarentena con su regla violada y payload íntegro; el descarte silencioso está prohibido (G3)
- BR-GAPFINDER en `gap-finder/company` — La identidad de una empresa se resuelve por ticker contra company y se enriquece con cik/isin del profile; el histórico cuelga SIEMPRE de companyId, nunca del ticker (G1)
- BR-GAPFINDER en `gap-finder/annual-financial` — La ingesta de financieros es idempotente por (companyId, fiscalYear) y respeta la caché de 7 días salvo force explícito

## Harness rules applicable

- **HR-FLOWS-001** (blocking) — COMPLY: el flujo de ingesta hand-written sigue composite handler + transports finos; el dispatch vive en el handler, nunca duplicado en el controller.
- **HR-CODEGEN-001** (blocking) — COMPLY: el registro de las piezas hand-written se hace editando el módulo generado del BC (patrón "MANUALLY MAINTAINED" de sap-integration); nada de módulos paralelos.
- **HR-MODULES-001** (blocking) — COMPLY: sin shadow modules; el BC module generado es el único punto de registro.
- **HR-ACL-001** (blocking) — COMPLY: modelos canónicos de los puertos tipados de verdad; ningún `as unknown as`.
- **HR-BARRELS-001** (informational) — COMPLY: consumo por barrels; ojo al ciclo conocido (import deep al fichero hoja si un barrel lo cierra).
- **HR-MODES-001** (informational) — COMPLY: Solution mode; solo los 4 puertos que FMP implementa hoy (news-sentiment, macro-series, etc. llegan con sus fases).
- HR-BRIDGES-001, HR-PORTS-001, HR-MODGRAPH-001, HR-BARRELS-002 — no gobiernan los paths tocados (puertos intra-BC, no @bridges ni @aurora).

## Impact

- **Nuevo código** (hand-written, TDD): `backend/src/@app/gap-finder/sources/` (ports, adapters/fmp, modelos canónicos), `backend/src/@app/gap-finder/ingestion/` (servicio, validación/cuarentena, composite handler), controller REST en `@api/gap-finder/`, fixtures en el árbol de tests, seed/registro de FMP en `sourceRegistry`.
- **Editado**: `backend/src/@api/gap-finder/gap-finder.module.ts` (registro hand-written, comentario MANUALLY MAINTAINED), permisos IAM nuevos (`gapFinder.ingestion.*`) vía seed, env de referencia (`FMP_API_KEY`).
- **Base de datos**: sin cambios de esquema — este change puebla tablas de Fase 1.
- **Dependencias**: ninguna nueva (`@nestjs/axios` ya está en el repo). Sin Redis (ADR-007).
- **Seguridad**: endpoint nuevo protegido por Auth+permisos → **gate `/security-review` aplica** (superficie: endpoint público nuevo + secreto en env).
