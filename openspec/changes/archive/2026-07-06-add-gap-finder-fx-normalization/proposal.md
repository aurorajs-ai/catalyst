# Proposal: add-gap-finder-fx-normalization

## Why

La Fase 3 dejó el motor de valoración funcionando, pero arrastra un bug silencioso (G2): la cuota de mercado de §7 SUMA los ingresos de los peers sin convertir divisas. Un peer que reporta en TWD o EUR se suma como si fueran USD, y el `revenueSharePct` resultante es basura numérica (una empresa que reporta en yenes infla su denominador ~150x). El motor promete "todo número rastreable hasta su cálculo" y hoy incumple esa promesa en cuanto el peer group mezcla divisas.

Arreglarlo bien exige dos piezas que hoy no existen:

- **G2 — normalización de divisa**: convertir cada ingreso a una divisa común ANTES de sumar. Eso requiere tipos de cambio, y hoy el BC no tiene ninguna fuente que los provea.
- **G1 — precisión temporal**: el tipo de cambio correcto no es el de hoy, es el del **cierre fiscal** de cada ejercicio (misma disciplina point-in-time que ya aplica `asOfDate` sobre `filingDate`: nunca contaminar un dato histórico con una cifra del presente). Y para saber la fecha de cierre fiscal exacta necesitamos capturarla — hoy `annual-financial` solo guarda `fiscalYear` (el año), no el día de cierre.

La Fase 2b incorpora **FRED** (Federal Reserve Economic Data) como quinta fuente, entrando EXCLUSIVAMENTE como proveedor de tipos de cambio. El store general de series macro (tipos de interés, PIB para tesis sectoriales) se **difiere a Fase 4** — meterlo aquí sería sobre-diseñar.

## What Changes

- **Nueva fuente FRED como proveedor de FX** (`sources/infrastructure/adapters/fred/`): clon 1:1 del patrón FMP de 2a — `FRED_API_KEY` desde entorno (adaptador inerte sin la clave, no rompe el boot), timeouts explícitos, retry con backoff exponencial en 429/5xx, y mapeo a los errores tipados existentes (`SourceRateLimitedError`/`SourceNotFoundError`/`SourceDownError`). FRED entra **solo** como FX; ninguna otra capacidad.
- **Nuevo puerto `FxRateProvider`** en `sources/infrastructure/ports/`, con su token Symbol, reutilizando la capacidad `CAPABILITY.MACRO_SERIES` ya declarada en `source-adapter.port.ts`. Nuevo modelo canónico `CanonicalFxRate` en `sources/domain/models`.
- **Nuevo agregado `fx-rate`** (vía `catalyst generate`): divisa base, divisa cotizada, fecha, tasa — el store point-in-time de tipos de cambio que el ensamblador consulta. La ARITMÉTICA de FX (multiplicar) NO vive aquí: vive en el motor puro. El SOURCING de FX (I/O → BD) sí.
- **Separación sourcing / aritmética** (la síntesis arquitectónica): FRED → ingesta → tabla `fx-rate` → el ensamblador lee la tasa al cierre fiscal → la mete cruda en `EngineInput` → `market-share.ts` multiplica. El motor sigue siendo determinista y sin I/O.
- **`EngineInput` lleva dato CRUDO + tasa** (no la cifra ya convertida): `AnnualFinancialsPoint` gana `currency` y `fxRate`, y `CompanyFinancialsInput` transporta la divisa. Preservar el dato crudo permite que el backtesting de Fase 3b reproduzca con tasas históricas distintas sin re-ingerir.
- **`fiscalPeriodEnd` en `annual-financial`** (G1): capturado del campo `date` del statement de FMP (fin de periodo fiscal, p.ej. `"2023-09-30"`), distinto de `filingDate` (fecha de publicación) y de `fiscalYear` (el año). El ensamblador busca la tasa FX en ESA fecha exacta.
- **Regla de búsqueda point-in-time**: la tasa del día hábil inmediatamente anterior o igual al cierre fiscal (fines de semana y festivos degradan hacia atrás), misma disciplina que `filingDate ≤ asOfDate`.
- **Degradación honesta (FR-18)**: divisas sin cobertura FRED (p.ej. TWD para TSM — FRED no publica serie diaria estándar) → se DEGRADA ese peer del cálculo de cuota y se anota, NUNCA se fabrica una tasa.
- **`market-share.ts` — el fix**: `revenue · fxRate` antes de sumar; el denominador pasa a ser Σ (revenue_peer · fxRate_peer) en la divisa común.
- **`ENGINE_VERSION` bump + regeneración de golden datasets** en el mismo commit (la salida del motor cambia; BR-GAPFINDER-010), y **re-ingesta (backfill)** de AAPL + peers ya en BD para poblar `fiscalPeriodEnd` + FX.
- **`COMPARISON_CURRENCY=USD`** (variable de entorno, abierta en design.md).

**Fuera de alcance**: el store general de series macro (tipos de interés, PIB — Fase 4); arreglar la mezcla de calendarios fiscales MÁS ALLÁ del FX (dos empresas con cierres distintos siguen alineándose por `fiscalYear`, eso no cambia); cualquier UI; healthchecks runtime de FRED (FR-36, sigue diferido como con FMP).

## Capabilities

### New Capabilities

- `gap-finder-fx-normalization`: el sourcing point-in-time de tipos de cambio y la conversión a divisa común — FRED como proveedor FX, el agregado `fx-rate` con persistencia idempotente, la resolución de la tasa al cierre fiscal (día hábil ≤ fecha), la degradación honesta de divisas sin cobertura y la divisa de comparación configurable.

### Modified Capabilities

- `gap-finder-source-ports`: se añade el contrato `FxRateProvider` (con token) y el modelo canónico `CanonicalFxRate` a los puertos intra-BC; FRED se registra como fuente en el registry junto a FMP.
- `gap-finder-fmp-adapter`: el adaptador FMP ahora captura `fiscalPeriodEnd` (del `date` del statement) y `currency` (divisa reportada) en `CanonicalAnnualFinancials`.
- `gap-finder-ingestion`: la ingesta persiste `fiscalPeriodEnd`, y resuelve + persiste (idempotente) las tasas FX necesarias para las divisas del target y sus peers.
- `gap-finder-engine-assembly`: el ensamblador propaga `reportingCurrency` y resuelve la `fxRate` point-in-time al cierre fiscal de cada punto anual, metiéndola cruda en el `EngineInput`.
- `gap-finder-engine-core`: la cuota de mercado de §7 suma ingresos **normalizados a divisa común** (`revenue · fxRate`); mezclar divisas sin convertir deja de ser posible. Cambia la salida → exige bump de `ENGINE_VERSION`.

## Business rules affected

- **BR-GAPFINDER-011** (`gap-finder/market-share`, comparabilidad por `peerGroupHash`) — `mantiene`: la nueva regla de normalización es ORTOGONAL al hash; el hash sigue midiendo composición del grupo, la normalización mide en qué divisa se comparan los ingresos. Se relacionan (ambas gobiernan cuándo dos cuotas son comparables) pero no se contradicen.
- **BR-GAPFINDER-010** (`gap-finder/study`, determinismo + `engineVersion`) — `mantiene`: introducir aritmética de FX cambia la salida del motor, así que la regla EXIGE bump de `ENGINE_VERSION` y regeneración de golden en el mismo commit. Este cambio la respeta al pie de la letra.
- **BR-GAPFINDER-007** (`gap-finder/annual-financial`, ingesta idempotente por `(companyId, fiscalYear)`) — `mantiene`: `fiscalPeriodEnd` es una columna más que se refresca en el upsert existente; no cambia la clave natural ni la idempotencia.

### Nuevas

- BR-GAPFINDER-013 en `gap-finder/market-share` — La comparación multi-divisa se hace en una divisa común configurable (`COMPARISON_CURRENCY`, USD por defecto), convirtiendo cada ingreso por su tipo de cambio AL CIERRE FISCAL de ese ejercicio (día hábil ≤ fecha, nunca la tasa de hoy sobre un dato histórico); una divisa sin cobertura de la fuente FX se DEGRADA del cálculo y se anota, jamás se fabrica una tasa (relaciona con BR-GAPFINDER-011 sobre comparabilidad y con la regla de honestidad FR-18).

## Harness rules applicable

- **HR-FLOWS-001** (blocking) — COMPLY: la ingesta ya es composite handler + controller fino; el sourcing de FX se añade dentro del flujo existente, sin duplicar dispatch.
- **HR-CODEGEN-001** (blocking) — COMPLY: `FredProviders` y el seeder del registry se registran en el `gap-finder.module.ts` generado por barrel-and-spread (bloque MANUALLY MAINTAINED, patrón del BC); `fx-rate` y `annual-financial` se regeneran con `catalyst generate`.
- **HR-MODULES-001** (blocking) — COMPLY: sin shadow modules; FRED vive dentro del BC gap-finder como el adaptador FMP.
- **HR-ACL-001** (blocking) — COMPLY: `CanonicalFxRate` es modelo de dominio propio; sin double casts sobre la wire shape de FRED.
- **HR-BRIDGES-001 / HR-PORTS-001** (blocking) — COMPLY: el puerto `FxRateProvider` vive en `@app/gap-finder/sources/infrastructure/ports/` (intra-BC, no en `@bridges`) porque no hay consumidor cross-BC — mismo criterio que los puertos de fuentes de 2a.
- **HR-MODES-001** (informational) — COMPLY: Solution mode; solo se añade la matemática y el sourcing que el bug exige.

## Impact

- **Nuevo código** (hand-written, TDD): adaptador FRED + cliente HTTP + mappers + wire types (`sources/infrastructure/adapters/fred/`), puerto `FxRateProvider` + token, `CanonicalFxRate`, `FredSourceRegistrySeeder`, la resolución FX point-in-time en el ensamblador.
- **Codegen** (`catalyst generate`): nuevo agregado `fx-rate` (CRUD completo); regeneración de `annual-financial` tras añadir `fiscalPeriodEnd`.
- **Editado**: `annual-financial.aurora.yaml` (+`fiscalPeriodEnd`), FMP adapter/mapper/wire-types (captura de fecha + divisa), `ingestion.service.ts`/`ingest-ticker.handler.ts` (resolver + persistir FX), `engine-input.assembler.ts` (propaga divisa + lookup FX), `company-financials-input.model.ts` (+`currency`+`fxRate`), `market-share.ts` (el fix), `engine-parameters.ts` (`ENGINE_VERSION` bump), golden fixtures (congelar tasas FX), README del engine, `gap-finder.module.ts` (registro FRED), `blueprint/gap-finder/CONTEXT.md` (estado Fase 2b).
- **Base de datos**: tabla nueva `gap_finder_fx_rate`; columna nueva `fiscal_period_end` en `gap_finder_annual_financial`. Backfill: re-ingesta de las empresas ya cargadas para poblar ambos.
- **Dependencias**: ninguna nueva de runtime (FRED se consume por el `HttpService` ya presente).
- **Seguridad**: nueva clave `FRED_API_KEY` (secreto de entorno, patrón SOPS como `FMP_API_KEY`) y nueva llamada saliente a la API de FRED → el gate `/security-review` aplica sobre esa superficie (config sensible + egress nuevo). Sin endpoints públicos nuevos.
