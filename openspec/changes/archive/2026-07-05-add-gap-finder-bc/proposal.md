# Proposal: add-gap-finder-bc

## Why

El producto **Valuation Gap Finder** (PRD v1.1 en `gap-finder/PRD-valuation-gap-finder-v1.1.md`, con especificación metodológica NORMATIVA en `gap-finder/valuation-gap-tool-v2.md`) necesita su base de datos y sus módulos CRUD como primer entregable (Fase 1 del PRD). Sin el esquema no hay motor de cálculo, ni ingesta, ni decisiones: todo lo demás cuelga de estas tablas. Catalyst es el dueño del esquema (ADR-001 del PRD) y su CLI genera los módulos backend + frontend a partir de los YAML.

## What Changes

- Nuevo bounded context **`gap-finder`** en `cliter/gap-finder/` con **23 schemas `*.aurora.yaml`**, adaptación directa del modelo SQL del PRD (spec v2 §3 + PRD §4.7) al formato Catalyst.
- Generación con `catalyst generate` de los **23 módulos backend** (`backend/src/@app/gap-finder/`, GraphQL + REST, Drizzle) y los **23 módulos frontend** (list + detail en `frontend/src/app/domains/admin/bounded-contexts/gap-finder/`), todos protegidos por OAuth/IAM (`hasOAuth: true`).
- `CONTEXT.md` del BC documentando dominio, módulos y relación con los documentos normativos del PRD.
- Reglas de adaptación (cerradas en exploración):
  - PKs compuestas del PRD (`annual-financial`, `market-share`, `decision-review`, `backtest-result`) → `id` uuid + índice único compuesto vía `indexFields` (primer uso en el proyecto).
  - `SERIAL`/INT → uuid; FKs con `type: id` + bloque `relationship`; navegaciones inversas con `type: relationship`.
  - Discriminadores TEXT → `enum` (outcome, waitKind, verdict, status, scope, exitReason, origin, kind, type, health…).
  - NUMERIC → `decimal`: magnitudes absolutas `[18, 2]`, ratios/múltiplos/percentiles `[10, 4]`, porcentajes `[8, 4]`.
  - `hasTenant: false` (producto monousuario), `hasAuditing: true`.

**Fuera de alcance** (fases posteriores del PRD, cada una su propio change): motor de cálculo (baremo, asOfDate), adaptadores de fuentes (FMP/FRED/…), capa de IA, runner de backtesting, pipeline n8n, widgets de dashboard.

## Capabilities

### New Capabilities

- `gap-finder-analysis-data`: identidad de empresas y datos financieros de análisis — company (con cik/isin/fiscalYearEnd/reportingCurrency), ticker-history, peer-group (pivot con metadata), annual-financial (con filingDate point-in-time), analyst-estimate (vintages append-only), market-share, sentiment-snapshot (serie temporal de 3 niveles).
- `gap-finder-study-lifecycle`: ciclo de vida del estudio — study-run (ejecución observable), study (snapshot inmutable con fullReport JSONB), special-situation, investment-idea.
- `gap-finder-decision-tracking`: decisión humana y post-mortem (G4) — decision (tres desenlaces, comentario obligatorio, anclada a study), watchlist-item, position, position-event (append-only), decision-review (seguimiento sombra 6/12/24m).
- `gap-finder-backtesting-data`: persistencia de backtesting (G9) — backtest-run, backtest-result (walk-forward por trimestre/empresa).
- `gap-finder-ai-operations`: operación de IA y fuentes — ai-usage (contabilidad de consumo), ai-price (tarifario versionado), ai-task-config (mapa tarea→proveedor), source-registry, ingestion-quarantine.

### Modified Capabilities

_None_ — BC nuevo, ninguna capability existente cambia sus requisitos.

## Business rules affected

Ninguna regla existente se toca (BC nuevo; el catálogo no tiene reglas para `gap-finder` y ninguna regla cross-BC gobierna estos paths).

### Nuevas

- BR-GAPFINDER en `gap-finder/decision` — Toda decisión exige comentario y queda anclada al estudio (study) que la motivó
- BR-GAPFINDER en `gap-finder/position-event` — Los eventos de posición son append-only: nunca se actualizan ni se borran (ADR-011 del PRD)
- BR-GAPFINDER en `gap-finder/analyst-estimate` — Los vintages de estimaciones son append-only: cada captura es una fila nueva con su estimateDate, nunca un upsert (ADR-004 del PRD)
- BR-GAPFINDER en `gap-finder/study` — Cada estudio es un snapshot inmutable; la evolución se lee comparando estudios, no editándolos

## Harness rules applicable

- **HR-CODEGEN-001** (blocking) — COMPLY: todo el código de este change nace de `catalyst generate`; no se crean módulos paralelos y cualquier ajuste posterior se hace sobre el generado (`.origin` reconcilia).
- **HR-MODULES-001** (blocking) — COMPLY: el módulo del BC lo registra el codegen en el module graph; ningún shadow module.
- **HR-FLOWS-001** (blocking) — COMPLY: no hay flujos hand-written en esta fase; solo CRUD generado.
- **HR-ACL-001** (blocking) — COMPLY: sin código ACL manual; los tipos canónicos vienen de `@api/graphql` regenerado.
- **HR-BARRELS-001** (informational) — COMPLY: los barrels los emite el generador según su convención.
- **HR-BARRELS-002** (blocking) — COMPLY: no se toca `@bridges/`.
- **HR-MODES-001** (informational) — COMPLY: sesión en Solution mode; generación estándar sin generalizaciones al framework.
- HR-BRIDGES-001, HR-MODGRAPH-001, HR-PORTS-001 — no gobiernan ningún path tocado.

## Impact

- **Nuevo código**: `cliter/gap-finder/` (23 YAML + CONTEXT.md), `backend/src/@app/gap-finder/` (generado), `frontend/src/app/domains/admin/bounded-contexts/gap-finder/` (generado), navegación/i18n del frontend, permisos IAM del BC (seeds generados; la asignación rol↔permiso es manual vía panel IAM, como en el resto de BCs).
- **Regenerados**: `backend/src/@api/graphql` (tipos), esquema Drizzle mergeado, índice de permisos.
- **Base de datos**: 23 tablas nuevas vía migración SQL declarativa del tool `migrations` (el codegen no emite DDL — ver Migration Plan del design); sin impacto en tablas existentes.
- **Dependencias**: ninguna nueva; todo usa el stack existente (NestJS, Drizzle, Angular, Spartan).
- **Riesgo señalado**: primer uso de `indexFields` (índice único compuesto) en el proyecto — verificar la salida del codegen para esas 4 tablas durante el apply.
