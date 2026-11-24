# Proposal: add-gap-finder-engine

## Why

Las Fases 1 y 2a dejaron el esquema y la ingesta funcionando (AAPL + 9 peers reales en BD), pero el producto aún no responde su pregunta central: ¿está esta empresa infravalorada o sobrevalorada, y cuánto? La Fase 3 del PRD construye el **motor de cálculo** — el corazón metodológico del Valuation Gap Finder (spec funcional §4-§7, NORMATIVO) — del que dependen el backtesting (3b), los informes (5) y las decisiones (7).

## What Changes

- **Núcleo de cálculo puro** (`@app/gap-finder/engine/`): funciones sin I/O que implementan el baremo de 5 niveles (§4: gap por múltiplo vs mediana de peers → ajuste por crecimiento → penalización por deuda → score compuesto ponderado → veredicto), el rango de valoración justa bear/base/bull con validación por DCF inverso (§5), la cuota de mercado y deuda relativa a 5 años (§7), el track record de proyecciones vintages-vs-reales (§6) y el delta vs estudio anterior con atribución (precio vs fundamentales vs composición de peers).
- **`EngineInputAssembler`**: la única pieza con I/O — ensambla el `EngineInput` desde BD (financieros filtrados por `filingDate ≤ asOfDate`, vintages por `estimateDate ≤ asOfDate`, peer group activo + hash de composición) y el snapshot de mercado (price/marketCap del `ProfileProvider` — llamada externa FUERA del motor). **`asOfDate` es la semántica del ensamblador**: el motor puro no sabe qué día es (ADR-013: el backtesting de 3b ejecuta este mismo motor con otro ensamblado).
- **Flow REST** `POST /api/gap-finder/engine/compute` (HR-FLOWS-001): composite handler que ensambla → calcula → **persiste el study snapshot** (campos de IA null — nullables por diseño de Fase 1), las filas de `market_share` con su `peerGroupHash`, y devuelve el `EngineResult` completo (gap_breakdown trazable: DoD "todo número rastreable hasta su cálculo").
- **`engineVersion` versionado**: constante en código junto a los parámetros del baremo (pesos 35/30/25/10, umbrales ±10/±30, factor k de crecimiento) — parámetros ⊂ versión; recalibrar = nueva versión (FR-04/ADR-013).
- **Golden datasets** (NFR-09): ≥3 empresas con `EngineInput` congelado como fixtures y resultado exacto esperado; test específico de `asOfDate` (con fecha pasada solo usa filings anteriores).
- **TDD estricto**: todo hand-written; matemática pura = terreno ideal de red→green.

**Fuera de alcance**: backtesting walk-forward (Fase 3b), narrativa IA y sentimiento en el informe (Fases 4-6), orquestación n8n (5), widgets (8), fuentes para referencias absolutas de mercado/sector (los campos quedan null con advertencia honesta — FR-18).

## Capabilities

### New Capabilities

- `gap-finder-engine-core`: el núcleo puro — baremo §4, rango §5 + DCF inverso, cuota/deuda relativa §7, track record §6, delta con atribución; parámetros versionados y determinismo (mismo input → mismo output).
- `gap-finder-engine-assembly`: el ensamblador point-in-time — `EngineInput` desde BD con semántica `asOfDate` por `filingDate`/`estimateDate`, hash de composición del peer group, snapshot de mercado.
- `gap-finder-engine-flow`: el disparador REST protegido que computa, persiste el study + market_share y devuelve el resultado trazable.

### Modified Capabilities

_None_ — las capabilities de Fases 1-2a no cambian requisitos; el motor las consume.

## Business rules affected

- **BR-GAPFINDER-004** (`gap-finder/study`, snapshot inmutable) — `mantiene`: el motor SIEMPRE crea un study nuevo, jamás edita uno existente; es el primer código que materializa la regla.
- **BR-GAPFINDER-007** (`gap-finder/annual-financial`) — `mantiene`: el motor solo LEE financieros; no toca la ingesta.
- **BR-GAPFINDER-003** (`gap-finder/analyst-estimate`) — `mantiene`: los vintages se leen para el track record, nunca se mutan.

### Nuevas

- BR-GAPFINDER en `gap-finder/study` — El veredicto y el score de un estudio son deterministas y reproducibles: mismo EngineInput + misma engineVersion ⇒ mismo resultado; los parámetros del baremo forman parte de la versión
- BR-GAPFINDER en `gap-finder/market-share` — La cuota de mercado solo es comparable dentro del mismo peerGroupHash; el motor calcula el hash como huella de la composición ordenada del grupo
- BR-GAPFINDER en `gap-finder/study` — El sentimiento nunca modifica el valor justo ni el score del baremo (ADR-005): es contexto ortogonal que fases posteriores anotan sobre el estudio

## Harness rules applicable

- **HR-FLOWS-001** (blocking) — COMPLY: composite handler `ComputeStudyHandler` + controller REST fino; dispatch solo en el handler.
- **HR-CODEGEN-001** (blocking) — COMPLY: registro de piezas hand-written en el módulo generado (bloque MANUALLY MAINTAINED, patrón ya establecido en el BC).
- **HR-MODULES-001** (blocking) — COMPLY: sin shadow modules.
- **HR-ACL-001** (blocking) — COMPLY: tipos de dominio propios para EngineInput/EngineResult; sin double casts.
- **HR-BARRELS-001** (informational) — COMPLY: barrels con el cuidado ya conocido de ciclos.
- **HR-MODES-001** (informational) — COMPLY: Solution mode; solo la matemática que el PRD exige.
- HR-BRIDGES-001, HR-PORTS-001, HR-MODGRAPH-001, HR-BARRELS-002 — no gobiernan los paths tocados.

## Impact

- **Nuevo código** (hand-written, TDD): `backend/src/@app/gap-finder/engine/` (domain: cálculo puro + parámetros versionados; application: assembler + composite handler), controller REST en `@api/gap-finder/`, golden fixtures, permisos `gapFinder.engine.*` en el seed.
- **Editado**: `gap-finder.module.ts` (registro MANUALLY MAINTAINED), `blueprint/gap-finder/CONTEXT.md` (estado Fase 3).
- **Base de datos**: sin cambios de esquema — el motor escribe en `study` y `market_share` (tablas de Fase 1) por sus handlers generados.
- **Dependencias**: ninguna nueva.
- **Seguridad**: endpoint nuevo protegido por Auth+permisos → gate `/security-review` aplica (superficie: endpoint público nuevo; sin secretos nuevos, sin llamadas salientes nuevas — el ProfileProvider ya existe y está gateado).
