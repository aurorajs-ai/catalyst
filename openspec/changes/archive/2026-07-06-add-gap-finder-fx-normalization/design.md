# Design: add-gap-finder-fx-normalization

## Context

El motor de Fase 3 calcula la cuota de mercado de §7 así (`engine/domain/calculators/market-share.ts`):

```
revenueSharePct = revenue_target / Σ revenue_peer  × 100
```

El problema (G2): esa suma trata todos los `revenue` como si estuvieran en la misma divisa. `annual-financial.revenue` está "en la divisa de reporte de la empresa" (`company.reportingCurrency`) — literal de su propio YAML. Un peer que reporta en JPY aporta un número ~150x mayor que el mismo negocio en USD. El denominador queda dominado por el peer de divisa más "grande" y el `revenueSharePct` deja de significar nada.

El motor es puro y determinista por diseño (design D1 de Fase 3): recibe un `EngineInput` ya ensamblado y no hace I/O. El ensamblador (`engine/application/engine-input.assembler.ts`) es la ÚNICA pieza con I/O y ya posee toda la disciplina point-in-time (`filingDate ≤ asOfDate`). Cualquier solución tiene que respetar esa frontera: el sourcing de datos es del ensamblador/ingesta, la aritmética es del núcleo.

Hoy no existe ninguna fuente de tipos de cambio en el BC. La capacidad `CAPABILITY.MACRO_SERIES` ya está declarada en `source-adapter.port.ts` (catálogo completo por forward-compat) pero ningún adaptador la implementa. FRED (Federal Reserve Economic Data) publica series diarias de FX y es la fuente natural.

Restricción temporal adicional (G1): la tasa correcta para convertir el `revenue` de un ejercicio es la del **cierre fiscal** de ese ejercicio, no la de hoy. Pero `annual-financial` no guarda la fecha de cierre: solo `fiscalYear` (int) y `filingDate` (fecha de publicación, semánticamente distinta — el 10-K se publica meses DESPUÉS del cierre). Necesitamos capturar `fiscalPeriodEnd` — que FMP ya expone en el campo `date` de cada statement (`"2023-09-30"`, "Target fiscal period end").

## Goals / Non-Goals

### Goals

- Corregir G2: la cuota de mercado suma ingresos convertidos a una divisa común configurable.
- Precisión G1: convertir con la tasa AL CIERRE FISCAL de cada ejercicio (point-in-time), no con la de hoy.
- Incorporar FRED como quinta fuente, EXCLUSIVAMENTE como proveedor de FX, clonando el patrón de resiliencia de FMP.
- Preservar el dato crudo en `EngineInput` (revenue + currency + fxRate) para que Fase 3b pueda reproducir con tasas históricas distintas.
- Degradación honesta (FR-18): divisa sin cobertura → se anota y se excluye, nunca se inventa una tasa.
- Mantener el motor puro, determinista y sin I/O; versionar el cambio (`ENGINE_VERSION`).

### Non-Goals

- **Store general de series macro** (tipos de interés, PIB, para tesis sectoriales) → Fase 4. FRED entra aquí solo como FX.
- **Arreglar la mezcla de calendarios fiscales más allá del FX**: dos empresas con cierres en meses distintos se siguen alineando por `fiscalYear` como hoy. Este cambio no toca esa aproximación; solo la divisa.
- **UI / widgets** de ningún tipo.
- **Healthchecks runtime** de FRED (FR-36) — sigue diferido igual que para FMP.
- **Conversión de otros cálculos** que hoy no mezclan divisas entre empresas (múltiplos, DCF): operan sobre ratios o sobre una sola empresa, no suman importes de varias divisas. Fuera de alcance salvo que un test demuestre lo contrario.

## Decisions

### D1 — Separación sourcing (I/O) vs aritmética (pura)

El principio rector. El FX tiene dos mitades y cada una va a su capa:

```
  ┌─────────── SOURCING (I/O) ───────────┐        ┌──── ARITMÉTICA (pura) ────┐
  │                                        │        │                            │
  FRED API ──▶ FredAdapter ──▶ ingesta ──▶ fx_rate (BD)                          │
  (FxRateProvider)   │                        │                                  │
                     │                        ▼                                  │
  FMP statements ──▶ annual_financial (BD) ──▶ EngineInputAssembler ────────────▶ EngineInput
   (+ fiscalPeriodEnd,        (revenue crudo,   (busca fx_rate al cierre           │  { revenue, currency,
      currency)               currency,          fiscal; propaga cruda)            │    fxRate }  ← CRUDO
                              fiscalPeriodEnd)                                     │       │
                                                                                  │       ▼
                                                                          market-share.ts:
                                                                          Σ (revenue · fxRate)
                                                                          en divisa común
```

- **Sourcing** (obtener tasas, guardarlas, buscarlas por fecha) es I/O → vive en `sources/` (FRED), `ingestion/` (persistencia) y en el ensamblador (lookup). Nada de esto entra al núcleo.
- **Aritmética** (multiplicar `revenue · fxRate` y sumar) es determinista → vive en `engine/domain/calculators/market-share.ts`. El núcleo sigue sin importar NestJS/BD/HTTP.

Esta es la razón de que `fx-rate` sea un agregado (dato persistido) y NO un cálculo en el motor.

### D2 — `EngineInput` transporta dato CRUDO + tasa, no la cifra convertida

`AnnualFinancialsPoint` gana `currency?: string` y `fxRate?: number` (tasa `currency → COMPARISON_CURRENCY` al cierre fiscal de ese punto). `CompanyFinancialsInput` transporta la `currency` de reporte de la empresa. El motor multiplica en el momento de sumar.

**Por qué crudo y no pre-convertido**: si el ensamblador metiera `revenueInUsd` ya multiplicado, perderíamos el `revenue` original y la tasa usada. Fase 3b (backtesting walk-forward, ADR-013) ejecuta ESTE MISMO motor con feeds históricos: necesita poder recalcular con la tasa que regía en la fecha `asOf` del backtest, no con la congelada en un `EngineInput` viejo. Preservar `{ revenue, currency, fxRate }` por separado deja esa puerta abierta sin re-ingerir. Es el mismo principio que ya rige `filingDate` (guardar el hecho, no una interpretación del hecho).

### D3 — Regla point-in-time: tasa al cierre fiscal, día hábil ≤ fecha

La tasa se busca por la fecha `fiscalPeriodEnd` del ejercicio. FRED publica series de días hábiles: fines de semana y festivos no tienen dato. Regla de resolución:

> La tasa aplicable a una fecha `d` es la de la fila `fx_rate` con `date ≤ d` MÁS RECIENTE (para el par base/quote pedido). Nunca una fecha posterior a `d`.

Es la misma disciplina que `filingDate ≤ asOfDate`: nunca contaminar un dato histórico con información del futuro. Un cierre fiscal en sábado usa la tasa del viernes, no la del lunes siguiente. En modo `asOfDate` (backtesting) la regla se compone: la tasa debe cumplir `date ≤ min(fiscalPeriodEnd, asOfDate)` para no filtrar una tasa publicada después de la fecha de conocimiento del backtest.

### D4 — Forma del agregado `fx-rate`

Campos de dominio (además de los obligatorios `id`/`rowId`/timestamps de Aurora):

| Campo | Tipo | Razón |
| --- | --- | --- |
| `baseCurrency` | `varchar(8)` | Divisa de origen (ISO 4217), la que reporta la empresa (p.ej. `EUR`). |
| `quoteCurrency` | `varchar(8)` | Divisa de comparación (p.ej. `USD`). Tasa = cuántas `quote` por 1 `base`. |
| `rateDate` | `date` | Día al que corresponde la tasa (día hábil FRED). Clave del lookup point-in-time. |
| `rate` | `decimal(18,8)` | Tasa de cambio `base → quote`. 8 decimales: los pares FX exigen precisión (no es dinero, es un factor). |
| `source` | `varchar(64)` | Código de la fuente (`fred`), informativo — NO FK, mismo criterio que `annual-financial.source`. |
| `ingestedAt` | `dateTime` | Cuándo lo ingirió gap-finder (auditoría de frescura, igual que `annual-financial`). |

**Índice único compuesto** `(baseCurrency, quoteCurrency, rateDate)`: una sola tasa por par y día. Es la clave natural que hace la persistencia idempotente (D6) y la que sirve el lookup (`WHERE base=.. AND quote=.. AND rateDate <= d ORDER BY rateDate DESC LIMIT 1`). Se declara con `indexFields` (patrón ya usado en `annual-financial` y `market-share`). Naming del índice ≤ 63 chars: abreviar a `gf_fx_rate_base_quote_date`.

`nameField`/`displayField` para el CRUD: `rateDate` (o una composición base-quote; a decidir en el YAML). `excludedOperations` como el resto de agregados del BC (count/getRaw/max/min/sum/updateAndIncrement/upsert) salvo que la ingesta necesite `upsert` — ojo, la persistencia idempotente puede requerir un find-or-update, se resolverá al escribir el YAML según lo que exponga el CRUD generado.

### D5 — Degradación honesta ante divisa sin cobertura FRED (FR-18)

Algunas divisas no tienen serie diaria estándar en FRED (caso citado: TWD para TSM). Cuando el ensamblador no encuentra tasa para el par `(reportingCurrency, COMPARISON_CURRENCY)` de un peer:

- Ese peer se **excluye** del cálculo de `revenueSharePct` de ese año (como ya se excluye un peer sin `revenue`).
- Se **anota** en la composición (`peersIncluded` no lo lista; se puede añadir un motivo por peer/año).
- **NUNCA** se fabrica una tasa (ni 1.0, ni la de otra divisa, ni interpolada de un año vecino con criterio distinto al día-hábil-≤-fecha).

Si el propio target no tiene cobertura FX, su `revenueSharePct` no es calculable ese año → `revenueSharePct: null` con razón, exactamente como el degrade ya existente cuando no hay peers con datos.

### D6 — Persistencia FX idempotente

La ingesta escribe `fx_rate` idempotentemente por `(baseCurrency, quoteCurrency, rateDate)`: si la fila ya existe, no se duplica (y opcionalmente se refresca `rate`/`ingestedAt`). Mismo espíritu que la idempotencia de `annual-financial` por `(companyId, fiscalYear)` (BR-GAPFINDER-007). Re-ingerir el mismo ticker no acumula tasas duplicadas.

### D7 — Bump de `ENGINE_VERSION` + regeneración de golden

`ENGINE_VERSION` es hoy `'1.0.0'`. Introducir aritmética de FX en `market-share.ts` CAMBIA la salida del motor para cualquier empresa con peers en otra divisa → los golden datasets de Fase 3 dejarán de cuadrar. BR-GAPFINDER-010 exige que cualquier cambio de fórmula/parámetro vaya con bump de versión Y regeneración del golden EN EL MISMO COMMIT. Se bumpea a `1.1.0` (cambio de metodología, no fix de bug de implementación) y se recongela cada golden con sus tasas FX incorporadas. Los golden dejan de ser "sin FX" — hay que congelar tasas FX explícitas en las fixtures para que el resultado siga siendo determinista y calculado a mano.

### D8 (RESUELVE EL OPEN) — Momento del disparo de las llamadas FX dentro de la ingesta

El proposal deja abierto CUÁNDO se resuelven/persisten las tasas FX. Dos opciones:

**Opción A — paso dentro de la ingesta de cada empresa.** Tras ingerir los `annual-financial` de una empresa, y conocida su `reportingCurrency`, un sub-paso resuelve las tasas FX que faltan para esa divisa en las fechas de cierre de sus ejercicios, y las persiste. Se ejecuta N veces (target + peers).
- *Pro*: cada empresa deja su FX resuelto en la misma pasada; localidad (la divisa se acaba de leer del profile).
- *Contra*: llamadas FRED intercaladas con las de FMP; el mismo par `(EUR, USD)` se pide varias veces si varios peers reportan en EUR (mitigable con caché en memoria por request, pero la lógica se dispersa por el bucle de peers).

**Opción B — flujo FX separado, tras completar identidad+financieros de todas las empresas.** La ingesta primero resuelve target + peers (como hoy). Al final, un paso ÚNICO reúne el conjunto de `(divisa, fechas de cierre)` distintas de todo el grupo y resuelve/persiste las tasas que falten en una sola tanda.
- *Pro*: deduplica pares por naturaleza (un `Set` de divisas × fechas); separa claramente el sourcing FX del de fundamentales (más fácil de testear y de degradar); una sola sección FRED en el resumen de respuesta.
- *Contra*: un segundo recorrido sobre los datos ya en memoria/BD; el "resumen por empresa" gana una fase que no es por-empresa.

**Recomendación: Opción B.** El FX es una dimensión transversal al grupo (todas las empresas comparten `COMPARISON_CURRENCY`, y varias comparten `reportingCurrency`), no una propiedad por-empresa como sus financieros. Resolverlo en un paso final deduplica los pares de forma natural, mantiene el bucle de ingesta de empresas intacto (menos riesgo de regresión sobre el flujo probado de 2a/3) y produce una unidad testeable y degradable por sí sola ("resolver FX del grupo") que encaja con el degrade de D5. Complace HR-FLOWS-001 igual que A: el dispatch sigue en el composite handler.

### D9 — `COMPARISON_CURRENCY` por entorno, default USD

La divisa común es configurable por variable de entorno `COMPARISON_CURRENCY` (default `USD`). No es un parámetro del baremo (no afecta pesos/umbrales), así que NO forma parte de `ENGINE_VERSION`: es un dato del ensamblado, análogo a `asOfDate`. Cambiarla implica re-resolver FX, no re-versionar el motor. Se lee donde ya se leen las envs del BC.

### D10 (ENMIENDA — hallazgo del smoke) — La divisa es por ESTADO financiero (`reportedCurrency`), no de la empresa

El diseño original hiló la divisa desde `company.reportingCurrency`. El smoke real (task 9.2) demostró que esa fuente es INCORRECTA para ADRs: `company.reportingCurrency` se toma del campo `currency` del **profile** de FMP, que para SONY/TSM (cotizados en NYSE) es la **divisa de cotización (USD)**, no la de sus estados financieros (JPY/TWD). Con `{USD}` como único set, `resolveGroupFxRates` resuelve 0 pares (output correcto para input erróneo) y market-share sigue mezclando divisas (AAPL salió con 2,34% de cuota, real ~25-30%). La feature era un no-op sobre datos reales.

Decisión: la divisa autoritativa es **por estado financiero**. FMP la expone en `income-statement.reportedCurrency` (presente en el fixture, hoy sin mapear). Se captura `reportedCurrency` en cada fila de `annual-financial` (nueva columna) y el ensamblador hila la divisa desde ahí — no desde el profile. `company.reportingCurrency` puede quedar como pista/fallback, pero la verdad es la del estado. Ventaja colateral: `force` re-fetchea los financieros, así que el backfill corrige la divisa solo (el profile es lazy y no se refrescaba). El campo `AnnualFinancialsPoint.currency` del modelo del motor ya existía; solo cambia su fuente.

## Risks / Trade-offs

- **Cobertura FRED incompleta** → algunas divisas exóticas degradan peers reales (TWD/TSM). Mitigación: el degrade es honesto y anotado (D5); es un resultado válido, no un fallo. Riesgo aceptado: una cuota calculada sobre menos peers es mejor que una cuota con números basura.
- **`fiscalPeriodEnd` como `timestamptz` bajo el capó**: el YAML de `annual-financial` ya documenta que el CLI mapea `date → timestamptz`, y que las comparaciones point-in-time exigen normalizar a un instante canónico (medianoche UTC). `fiscalPeriodEnd` hereda exactamente este gotcha — el escritor debe normalizar igual que ya se hace con `filingDate`.
- **Backfill obligatorio**: AAPL + peers ya en BD no tienen `fiscalPeriodEnd` ni FX. Sin re-ingesta, el motor degradaría todo por falta de tasa. Mitigación: la re-ingesta es una tarea explícita del plan; el backfill usa el `force` ya existente en la ingesta.
- **Deuda relativa (§7 ND/EBITDA)**: el ratio ND/EBITDA es adimensional (misma divisa arriba y abajo dentro de una empresa), así que la MEDIANA entre empresas NO necesita FX. Se asume; si un test demuestra que la comparación de niveles absolutos de deuda entre empresas mezcla divisas, se ampliaría el alcance. Hoy fuera de alcance.
- **Precisión decimal**: `rate` como `decimal(18,8)`; el `fxRate` cruza a `number` (float) en `EngineInput` como el resto de numéricos del motor. Los golden se calculan a mano con la tasa congelada, así que la reproducibilidad no depende de la precisión de red — depende de la fixture.
- **Doble fuente de "cierre fiscal"**: `fiscalYear` (año) y `fiscalPeriodEnd` (fecha exacta) coexisten. Redundancia deliberada: `fiscalYear` sigue siendo la clave natural y el eje de alineación entre empresas; `fiscalPeriodEnd` es solo la fecha para el lookup FX. No se elimina ni se deriva uno del otro.
- **Clave de FRED como secreto nuevo**: `FRED_API_KEY` amplía la superficie de config sensible. Mitigación: patrón SOPS idéntico a `FMP_API_KEY`, adaptador inerte sin clave (no rompe boot), y el gate `/security-review` cubre la nueva env + el egress a FRED.
