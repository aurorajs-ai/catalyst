# Design: add-gap-finder-engine

## Context

Fase 3 del PRD. La metodología es NORMATIVA y vive en `gap-finder/valuation-gap-tool-v2.md`: §4 (baremo de 5 pasos), §5 (rango justo + DCF inverso), §6 (track record), §7 (cuota y deuda relativa). El DoD del PRD impone tres restricciones que dictan la arquitectura: cero llamadas externas desde el motor, golden datasets congelados en CI, y `compute(asOfDate)` usando solo filings anteriores a la fecha. Insumos disponibles: financieros 10y con `filingDate`, vintages con `estimateDate`, peer groups (Fase 2a, datos reales en BD dev), y price/marketCap en el wire del `ProfileProvider`.

## Goals / Non-Goals

**Goals:**

- Motor determinista y trazable: cada número del resultado rastreable hasta su fórmula e inputs (gap_breakdown completo, O2 del PRD).
- `asOfDate` de nacimiento: el backtesting de 3b ejecuta ESTE motor sin retrofit (ADR-013).
- Golden datasets como contrato de regresión: cambiar una fórmula rompe un test visiblemente.
- Degradación honesta: peer sin datos, vintage insuficiente, referencia absoluta ausente — resultados parciales con flags, nunca abortos ni ceros silenciosos (FR-18).

**Non-Goals:**

- Backtesting walk-forward, universo con deslistadas, métricas de monotonía/spread (Fase 3b — consume este motor).
- Narrativa, sentimiento en el veredicto (ADR-005: ortogonal), tesis sectorial (Fases 4-6).
- `study_run` asíncrono y orquestación (Fase 5) — el compute es síncrono como la ingesta.
- Fuentes para PER medio de mercado / múltiplos históricos sectoriales (Damodaran): campos null + warning.
- Recalibración de parámetros (Fase 3b la informará; aquí solo el mecanismo de versionado que la hace posible).

## Decisions

### D1 — Núcleo funcional puro + ensamblador con I/O (la arquitectura que el DoD impone)

```
@app/gap-finder/engine/
├── domain/                        # PURO: cero imports de NestJS/BD/HTTP
│   ├── engine-parameters.ts       #   ENGINE_VERSION + pesos/umbrales/k (una unidad)
│   ├── models/                    #   EngineInput, EngineResult, GapBreakdown, FairValueRange…
│   └── calculators/               #   baremo.ts, fair-value.ts, inverse-dcf.ts,
│                                  #   market-share.ts, relative-debt.ts,
│                                  #   estimates-track-record.ts, study-delta.ts
├── application/
│   ├── engine-input.assembler.ts  #   I/O: BD (handlers generados) + ProfileProvider
│   └── compute-study.handler.ts   #   composite: ensambla → calcula → persiste → responde
```

Los calculators son funciones `(input, parameters) → result` sin efectos. El assembler es la ÚNICA pieza que sabe de dónde vienen los datos. Un golden test es: JSON de `EngineInput` congelado → aserción exacta sobre `EngineResult`. Alternativa rechazada: motor orientado a servicios con acceso a repos — posible, pero cada test necesitaría mocks de BD y el requisito point-in-time se dispersaría por N queries en lugar de vivir en un solo lugar.

### D2 — `asOfDate` es semántica del assembler, no del motor

El assembler filtra: financieros con `filingDate ≤ asOfDate` (fecha de conocimiento público, FR-31 — filas con `filingDate` null se EXCLUYEN en modo asOf y se cuentan como degradación), vintages con `estimateDate ≤ asOfDate`, y el marketSnapshot en modo asOf NO puede venir del ProfileProvider (precio de hoy ≠ precio de entonces) → en Fase 3, `compute` con `asOfDate` exige `marketSnapshot` explícito en el request (price/marketCap a esa fecha, provistos por el llamador); el feed de precios históricos es responsabilidad de 3b. Sin `asOfDate`: snapshot en vivo del ProfileProvider. El motor recibe el input ya ensamblado y es temporalmente ciego.

### D3 — Parámetros del baremo: constantes versionadas, una sola unidad con ENGINE_VERSION

`engine-parameters.ts` exporta `ENGINE_VERSION = '1.0.0'` y el objeto de parámetros (pesos EV/EBITDA 0.35, PER fwd 0.30, P/FCF 0.25, EV/Sales 0.10; umbrales ±0.10/±0.30; factor k del ajuste por crecimiento; regla de penalización por deuda ND/EBITDA > mediana peers + 1x). Cambiar CUALQUIER parámetro exige bump de versión en el mismo commit (regla de negocio declarada; el golden test la protege de facto: cambiar un peso rompe el resultado esperado). NO key-value tool: la reproducibilidad (O3: dos estudios comparables ⇒ mismo motor versionado) prohíbe parámetros mutables en runtime.

### D4 — El baremo (§4 NORMATIVO) con sus decisiones de borde

Fiel a los 5 pasos: gap por múltiplo vs MEDIANA de peers (nunca media), ajuste por crecimiento relativo (`gap_adj = gap − k·(CAGR_empresa − CAGR_peers)`), penalización por deuda, media ponderada, clasificación en 5 cubos. Bordes que el spec no cierra y aquí se deciden:

- **Múltiplo no computable** (denominador ≤ 0: EBITDA negativo, sin beneficios): ese múltiplo se EXCLUYE del score y su peso se redistribuye proporcionalmente entre los computables; si computan < 2 múltiplos → veredicto `NOT_RATED` (nuevo estado del resultado, NO un veredicto del enum de study — el study no se persiste con score inválido; el resultado lo explica). EV/Sales sube de peso solo implícitamente por redistribución (la nota del spec "EV/Sales pesa más si no hay beneficios" se materializa así).
- **Mediana de peers con < 3 peers válidos por múltiplo**: flag `peerGroupWeak` (umbral del PRD, pipeline §nodo 5) — se calcula igual pero el resultado lo declara.
- **CAGR**: 10/5/3 años sobre revenue y EPS; con < 3 años de datos, CAGR de esa ventana = null y el ajuste usa la mejor ventana disponible (documentado en el breakdown).

### D5 — Rango justo y DCF inverso (§5)

`fairValue = EPS_est_12m × PER_justo` con PER_justo por escenario: bear = mediana peers − ajuste deuda; base = mediana ajustada por diferencial de crecimiento (mismo k); bull = percentil 75 de peers gated por calidad (ROIC > mediana peers Y CAGR > peers — la condición "solo si ROIC y crecimiento lo justifican" del spec, materializada). Sin estimates (EPS_est null) → rango null con razón, veredicto del baremo intacto (el rango es capa aparte). DCF inverso: crecimiento de FCF a 10 años implícito en el precio actual (resolución numérica por bisección sobre la fórmula de descuento; WACC como parámetro versionado con default documentado) comparado contra el CAGR histórico → flag de plausibilidad en tres niveles (plausible / exigente / implausible).

### D6 — Cuota, deuda relativa, track record, delta

- **Cuota (§7)**: `revenue_empresa / Σ revenue_peer_group` por año fiscal (5y), calculada sobre los peers CON dato ese año (composición anotada); persiste en `market_share` con `peerGroupHash` = sha1 de los tickers activos ordenados (la huella de comparabilidad que Fase 2a dejó sin poblar). Pendiente de la serie como señal.
- **Deuda relativa (§7)**: serie 5y de ND/EBITDA propio vs mediana de peers año a año.
- **Track record (§6)**: por vintage con horizonte cumplido (target_fiscal_year con real disponible), desviación = (real − estimado)/estimado; sesgo medio del consenso y haircut sugerido al escenario base. Con < 2 vintages evaluables → `insufficientData: true` y haircut 0 (el dataset se construye con el tiempo — cron mensual de Fase 5).
- **Delta**: contra el último study previo del mismo company — Δ score/veredicto/upside y atribución: cuánto del movimiento viene de precio (fundamentales constantes), de fundamentales (nuevo año fiscal/vintage), o de composición (peerGroupHash distinto ⇒ comparabilidad rota, se declara). Guardado en el resultado y en `fullReport.delta_vs_previous` del study nuevo.

### D7 — Persistencia: el flow escribe study + market_share vía handlers generados

`ComputeStudyHandler`: assembler → calculators → persistencia (create de `study` con todos los campos cuantitativos + `fullReport` JSONB parcial según el contrato de `plantilla-informe-estudio.md` — secciones cuantitativas pobladas, narrativas null; create/upsert de `market_share` por año) → respuesta con el `EngineResult`. En modo `asOfDate` el study NO se persiste por defecto (es una consulta contrafactual, no un estudio del histórico; 3b persistirá en `backtest_result`) — flag explícito `persist: false` implícito con asOfDate, documentado en el contrato. BR-GAPFINDER-004 (snapshot inmutable): siempre create, jamás update.

### D8 — Flow REST (HR-FLOWS-001)

`POST /api/gap-finder/engine/compute` con `@Auth('gapFinder.engine.create')`, body `{ ticker, asOfDate?, marketSnapshot? (obligatorio con asOfDate), force? }`. Validación en el composite handler (patrón establecido en 2a: `assertValidInput`, sin class-validator). Errores tipados → HTTP: company sin ingerir → 404 con indicación de ingerir primero; datos insuficientes para score → 422 con el detalle NOT_RATED. Permisos `gapFinder.engine.access/create` en el seed.

### D9 — Test strategy (TDD MANDATORIO; la matemática es el terreno ideal)

Runner scoped: `cd backend && npx jest --testPathPatterns=gap-finder` (forma verificada; la de pnpm con `--` no funciona con Jest 30). Red→green por calculator con valores calculados A MANO (lección del gate de 2a: golden values, no recomputar la implementación en el test):

- **Baremo**: casos por paso (gap bruto, ajuste crecimiento con k conocido, penalización deuda, redistribución de pesos con múltiplo no computable, NOT_RATED con < 2, los 5 cubos en sus umbrales EXACTOS ±10/±30).
- **Fair value + DCF inverso**: escenarios bear/base/bull a mano; bisección convergiendo sobre un caso con solución conocida; sin estimates → null con razón.
- **Cuota/deuda/track record/delta**: series sintéticas pequeñas con resultados a mano; insufficientData; atribución del delta por cada causa aislada.
- **Golden datasets (≥3)**: EngineInput JSON congelado de 3 perfiles distintos (large-cap completa tipo AAPL desde datos reales de BD; empresa sin beneficios → redistribución; micro-cap sin estimates → rango null) con EngineResult exacto esperado — el candado de regresión del DoD.
- **asOfDate**: fixture con filings a ambos lados de la fecha → el assembler excluye los posteriores (test del DoD literal).
- **Assembler**: repos/provider mockeados — filtros point-in-time, hash estable, exclusión de filingDate null en modo asOf.
- **Handler**: service/assembler mockeados — validación, mapeo de errores, no-persistencia con asOfDate. Controller por review + e2e smoke (401/403, patrón de 2a).

## Risks / Trade-offs

- [Fórmulas con criterio abierto (WACC del DCF, k del ajuste)] → parámetros versionados con defaults documentados en el propio fichero; 3b los calibrará con datos — el mecanismo de versión ya lo soporta.
- [Redistribución de pesos inventa metodología no escrita en el spec] → decisión documentada en D4 y en el breakdown del resultado (el informe muestra qué múltiplos entraron con qué peso efectivo); alternativa (score con hueco) rompería la comparabilidad entre empresas con distinto perfil.
- [marketSnapshot manual con asOfDate = puerta a inconsistencias] → aceptado para Fase 3 (el único llamador con asOfDate será 3b, que traerá su feed de precios); el contrato lo exige explícito para que nadie compute contrafactuales con el precio de hoy por accidente.
- [El delta depende de studies previos que hoy no existen] → primer estudio de cada ticker: delta null con razón "first study" — camino cubierto por test.
- [Golden desde datos reales de BD puede contener erratas de FMP] → el golden congela input Y output juntos: su valor es detectar CAMBIOS del motor, no validar a FMP; el caso real se complementa con los 2 sintéticos diseñados a mano.

## Migration Plan

Sin cambios de esquema. Merge → boot siembra permisos `gapFinder.engine.*` → smoke manual: `POST /engine/compute {ticker: AAPL}` sobre los datos ya ingeridos → study persistido consultable por el CRUD de Fase 1. Rollback: revertir commit; studies creados quedan como datos históricos válidos.

## Open Questions

- Precisión decimal del score compuesto en el breakdown intermedio (el study guarda [10,4]; ¿los pasos intermedios del gap_breakdown en fullReport con más precisión para auditoría?) → se decide al escribir el contrato de fullReport; irrelevante para la arquitectura.
- ¿La bisección del DCF inverso con qué tolerancia/iteraciones máximas? → constante junto a los parámetros; el test de convergencia la fija.
