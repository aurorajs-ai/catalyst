# Design: add-gap-finder-backtest-runner

## Context

La Fase 3b-i (`add-gap-finder-historical-price`, archivada) dejó el motor con `asOfDate` operativo: el ensamblador resuelve el snapshot de mercado point-in-time desde `historical-price` (`resolveHistoricalSnapshot(companyId, asOfDate)` — la fila `priceDate ≤ asOfDate` más reciente), el `marketSnapshot` del llamante es override opcional, y un target sin precio resoluble degrada a `NOT_RATED` sin fabricar cifra (BR-GAPFINDER-014). El `NOT_RATED` universal de Fase 3 en modo `asOf` quedó LEVANTADO.

Lo que falta es el consumidor: nada recorre el pasado ejecutando el motor corte a corte para medir si el baremo funciona. Esta fase (3b-ii) construye ese runner y el informe que responde el criterio DoD del PRD §6b (núcleo G9, FR-31..34): **¿los 5 buckets de veredicto ordenan sus retornos medios futuros?**

Piezas reales que se reutilizan (NUNCA se reimplementan):

- `EngineInputAssembler.assemble({ ticker, asOfDate })` → `EngineAssembly` (`engine/application/engine-input.assembler.ts`).
- `computeEngineResult(input)` → `EngineResult` (`engine/domain/compute-engine-result.ts`), que ya expone `verdict`, `compositeScore`, `notRated`, `notRatedReason`.
- `resolveHistoricalSnapshot` (3b-i, sirve cualquier fecha pasada) y `IngestionService.ingestHistoricalPriceSeries(companyId, ticker, from, to)` (3b-i, sin ruta HTTP — se construyó precisamente para este runner).
- El agregado `backtest-result` YA tiene todos los campos que el runner necesita: `verdict`, `compositeScore`, `fwdReturn6m/12m/24m`, `sectorReturn12m`, `marketReturn12m`, e índice único `(backtestRunId, asOf, companyId)`.

## Goals

- Recorrer el walk-forward trimestral sobre el universo actual (AAPL + ~9 peers) reutilizando el motor de producción vía `asOfDate`.
- Medir el retorno realizado (`fwdReturn` 6/12/24m) desde precio histórico point-in-time y escribir la fila `backtest-result` COMPLETA de una vez.
- Calcular métricas de monotonía/spread con una calculadora PURA, golden-testable.
- Reportar HONESTAMENTE si los buckets ordenan — o si no.

## Non-Goals

- **Retornos de benchmark** (`sectorReturn12m`/`marketReturn12m`): quedan NULL en v1a (ver D-Benchmark). La monotonía/spread se validan sobre retornos CRUDOS, no sobre alfa.
- **Universo amplio + empresas deslistadas**: v1a corre sobre el universo ACTUAL (un grupo), con sesgo de supervivencia ASUMIDO y reportado. El universo histórico completo es fase posterior.
- **Calibración de umbrales del baremo**: v1a es validate-only. No mueve pesos ni fronteras de veredicto.
- **Cron nocturno (NFR-07)**: el disparo es un endpoint REST inline. El `@Cron` que lo envuelve (patrón `token-retention` de o-auth, scheduler de northwind) es fase posterior.
- **Validación de la parte FORWARD del baremo** (fair-value range, PER fwd): degrada honestamente en `asOf` por escasez de vintages de estimaciones históricas (PRD línea 385); v1a valida la parte TRAILING (múltiplos de peers, `compositeScore`).

## Decisions

### D1 — Reuse seam: assemble + computeEngineResult DIRECTAMENTE, NO ComputeStudyHandler

El runner llama a `assembler.assemble({ ticker, asOfDate })` y a `computeEngineResult(input)` directamente, NO a `ComputeStudyHandler`. Razón: `ComputeStudyHandler` es un composite handler de transporte que (a) lanza `422 UnprocessableEntity` cuando `result.notRated` (línea 63-71 de `compute-study.handler.ts`), y (b) arrastra persistencia/validación de transporte. Para el runner, un resultado `NOT_RATED` es un SKIP normal (empresa sin datos suficientes en ese corte), no un error 422. Saltarse el handler evita el acoplamiento HTTP/persistencia y trata `notRated` como lo que es: una fila que no se escribe. Esto MATERIALIZA ADR-013 (el backtester corre el MISMO motor que producción) sin reimplementar nada.

### D2 — NOT_RATED es SKIP, no fallo

Cuando `computeEngineResult` devuelve `notRated: true` para un `(asOf, company)`, el runner NO escribe fila y continúa. Es el caso esperado en cortes tempranos (pocos peers con precio histórico, financials aún sin `filingDate ≤ asOf`). Un run entero de skips NO es un `FAILED`: el run termina `DONE` con las filas que sí se pudieron computar, y el informe declara la cobertura (cuántos cortes×empresas produjeron resultado). `FAILED` se reserva para errores de infraestructura (BD caída, excepción no controlada).

### D3 — Escritura de fila COMPLETA en un solo create (sin pase de patch)

Para 2016-2024 TODOS los horizontes (`asOf+6m`, `asOf+12m`, `asOf+24m`) están en el PASADO respecto a hoy (2026), así que el retorno realizado se puede medir en el MISMO momento en que se computa el veredicto. El runner escribe `verdict` + `compositeScore` + `fwdReturn6m/12m/24m` en un único create de `backtest-result`. Esto SIMPLIFICA respecto a la convención de "live-forward tracking" del esquema (`fwdReturn*` nullable, rellenados vía `updateById` cuando el horizonte madura): esa convención es para runs cuyo `asOf` es reciente; para un backtest puramente histórico no aplica. Se documenta la simplificación; el esquema no cambia (los campos nullable admiten valor).

### D4 — Función pura de generación de fechas walk-forward

`gap-finder-expand-walk-forward-dates(periodStart, periodEnd, rebalance)` (o nombre equivalente `<bc>-<verb>-<noun>.function.ts`) vive en `engine/shared/functions/`, familia de `gap-finder-compute-peer-group-hash`. Pura: sin DI, sin decoradores; expande el rango por cadencia (QUARTERLY) a un array de fechas `asOf` ISO. Testeable a mano (borde de fin de trimestre, rango vacío, un solo trimestre). Sigue la regla de placement: consumida por varios módulos del BC → `@app/gap-finder/engine/shared/functions/` con sus dos barrels (o el barrel único existente de `engine/shared/functions/`).

### D5 — Helper de retorno realizado (query DSL sobre historical-price)

`fwdReturn = price(asOf+H) / price(asOf) − 1`. El helper resuelve DOS precios point-in-time desde `historical-price` (la fila `priceDate ≤ fecha` más reciente, MISMO patrón que `resolveHistoricalSnapshot`): el precio en `asOf` y el precio en `asOf+H`. Query DSL: `where { companyId: { eq }, priceDate: { lte } }`, `order [{ field: priceDate, dir: desc }]`, `limit 1`. Si falta cualquiera de los dos precios (horizonte sin cubrir en el backfill, empresa sin serie), el `fwdReturn` de ese horizonte queda NULL — degradación honesta, nunca un retorno fabricado.

### D6 — Métricas como calculadora PURA, no en un handler

`computeBacktestMetrics(rows)` vive en `engine/domain` (familia de `calculators/shared/statistics.ts`), pura y golden-testable. Devuelve: media de `fwdReturn` por BUCKET de veredicto (5 niveles — eje primario del DoD), quintiles de `compositeScore` (vista continua), spread top-bottom (mejor quintil/bucket − peor), y estabilidad por subperíodo (la ordenación se sostiene troceando el período). NO se embebe en un handler ni en el runner: el runner la INVOCA con las filas ya escritas. Golden test con monotonía calculada A MANO (nunca recomputada desde la implementación — lección del gate de 2b).

### D7 — Persistencia del informe: backtest-run.params (jsonb)

El informe de métricas se DEVUELVE por el endpoint y se PERSISTE en `backtest-run.params` (jsonb ya existente) bajo una clave (`report`/`metrics`), junto a los parámetros de entrada del run. Razón: `params` es JSON libre pensado para hacer el run reproducible; guardar ahí el informe calculado hace el run auto-descriptivo sin añadir columna (mecánico, no fuerza decisión de esquema — resuelto según la escalación del brief). El agregado `backtest-result` conserva la matriz cruda; `params.report` es el resumen agregado.

### D8 — Bloque de estado de backtest-run que espeja study-run

Se añaden a `backtest-run.aurora.yaml` (mecánico, mismo shape que `study-run`):

- `status`: enum `QUEUED/RUNNING/DONE/FAILED`, `defaultValue: QUEUED`, `index: index`, `indexName: gap_finder_backtest_run_status`.
- `currentStep`: **varchar** (no enum) — cursor de progreso del walk-forward (p.ej. "2018-Q1 · 12/320"). DIVERGE de `study-run.currentStep`, que es un enum de pasos de PIPELINE fijos (INGESTION/PEERS/...): un backtest no tiene pasos fijos, tiene un cursor `(trimestre, empresa)` que avanza. Nullable (NULL fuera de RUNNING). Decisión mecánica documentada aquí.
- `error`: `text` nullable — traza del error que abortó el run (solo en FAILED).
- `startedAt`: `dateTime`. En `study-run` es `nullable: false`; aquí se declara igual (todo run nace con marca de arranque).
- `finishedAt`: `dateTime` nullable (transición a DONE/FAILED).

Se regenera con `catalyst generate --force` sobre `backtest-run`. **Gotcha conocido (3b-i)**: la gen colapsó silenciosamente el seed (`gap-finder.seed.ts`). Tras generar: verificar integridad del seed, re-aplicar la identidad `row_id` si se cae, rechazar/reparar un seed colapsado. Es una guarda de tarea, no opcional.

### D9 — Sin bump de ENGINE_VERSION

El runner CONSUME el motor puro; `engine/domain/` no se toca, `ENGINE_VERSION` sigue `1.1.0` y los goldens del motor no se regeneran. Contraste explícito con la Fase 2b (que SÍ bumpeó porque cambió la aritmética de cuota de mercado): aquí no cambia ninguna fórmula, solo se ejecuta la existente retrospectivamente. `compositeScore` y `verdict` de una fila `backtest-result` son producto directo del motor 1.1.0.

### D10 — Honestidad del criterio de aprobación

El DoD es "los 5 buckets de veredicto ORDENAN sus retornos medios en el período de validación". Si NO ordenan, es un hallazgo VÁLIDO (el baremo necesita iterar), NO un fallo del runner. Ni el runner ni la calculadora ni el informe se construyen para forzar la ordenación: `computeBacktestMetrics` calcula la monotonía OBSERVADA y el informe la presenta tal cual. Un backtest que muestra buckets desordenados es un backtest ÚTIL — ha hecho su trabajo. El gate de judgment-day debe verificar que no hay ningún sesgo que "ayude" a los datos a ordenar.

### D-Benchmark — sectorReturn12m / marketReturn12m NULL en v1a (diferido)

Los campos de benchmark quedan NULL. Razón triple: (1) la barra del §6b es explícitamente NO alfa — es "¿ordena el baremo los retornos crudos?"; (2) `historical-price` está keyeado por `companyId`, y un ETF/índice NO es una `GapFinderCompany` — modelar el benchmark como serie-de-precios-sin-empresa es una decisión de modelo que pertenece a la fase de decisión humana (FR-24/25, shadow tracking, que YA declara esos campos de benchmark); (3) la monotonía/spread se validan perfectamente sobre retornos crudos. Meter benchmark aquí sería alcance robado a otra fase.

## Risks

- **Muestra fina + sesgo de supervivencia → señal PRELIMINAR**: un solo grupo (~10 empresas actuales, todas supervivientes) sobre ~36 trimestres da pocos puntos por bucket. La ordenación observada es una SEÑAL preliminar, no validación estadística. El informe DEBE decirlo en voz alta (cobertura, n por bucket, caveat de supervivencia). Mitigación: es alcance v1a explícito; el universo amplio + deslistadas es fase posterior.
- **Ventana de backfill +24m**: el backfill de `historical-price` debe cubrir `periodStart..periodEnd+24m` para que maduren los `fwdReturn24m` de los últimos cortes. Si el backfill se queda corto, esos horizontes salen NULL (degradación honesta, no error), pero se pierde cobertura. Mitigación: la tarea de smoke fija la ventana explícitamente.
- **Gotcha de codegen (seed colapsado)**: `catalyst generate --force` sobre `backtest-run` puede colapsar `gap-finder.seed.ts` (observado en 3b-i). Mitigación: guarda de integridad del seed en la tarea de codegen (verificar, reparar, rechazar).
- **Parte forward del baremo no validada**: los vintages de estimaciones históricas son escasos (PRD línea 385) → fair-value range / PER fwd degradan en `asOf`. v1a valida solo la parte trailing. Mitigación: documentado como limitación asumida, no como bug.
