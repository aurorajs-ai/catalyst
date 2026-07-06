# Valuation Gap Finder — Documento de diseño (v2)

**Objetivo:** herramienta que detecta gaps de valoración entre el precio de mercado de una empresa y su valor razonable, comparándola contra su competencia directa, su sector y el mercado en general, persistiendo cada estudio para construir un histórico de evolución.

**Stack propuesto (reutilizando tu arquitectura existente):** Aurora (API sobre PostgreSQL) como capa de datos y persistencia, n8n como orquestador de pipelines de ingesta y análisis, Claude API para las capas cualitativas (tesis, sector, situaciones especiales, sentimiento), Drizzle (vía introspección `drizzle-kit pull`) para el motor analítico, y FMP como fuente principal de datos financieros.

*Novedades v2: sección 8 (sentimiento de mercado en tres niveles), tabla `sentiment_snapshot` en el modelo de datos, fuentes de sentimiento en 2.4, paso de sentimiento en el flujo del estudio y en el orden de construcción.*

---

## 1. Catálogo de KPIs para valorar una empresa

### 1.1 Múltiplos de valoración (el "precio" del activo)

| KPI | Fórmula | Qué mide | Cuándo usarlo |
|---|---|---|---|
| **PER (P/E trailing)** | Precio / BPA últimos 12m | Años de beneficio que pagas | Empresas rentables y estables. Inútil con beneficios negativos o cíclicos en pico |
| **PER forward (12m vista)** | Precio / BPA estimado próximos 12m | Valoración sobre expectativas | **Clave para la pregunta de "a qué valoración cotiza a 12 meses"**. Usa consenso de analistas |
| **EV/EBITDA** | (Cap. bursátil + Deuda neta) / EBITDA | Valoración neutral a estructura de capital | El mejor múltiplo para comparar peers con distinto apalancamiento |
| **EV/Sales** | Enterprise Value / Facturación | Valoración sobre ingresos | Empresas en crecimiento sin beneficios (SaaS, biotech) |
| **P/FCF** | Precio / Free Cash Flow por acción | Caja real generada | Más difícil de manipular que el BPA. Excelente para calidad |
| **FCF Yield** | FCF / Enterprise Value | Rentabilidad de caja sobre valor total | Comparable contra bonos: si FCF yield > yield del bono a 10 años + prima, atractivo |
| **P/B (Price/Book)** | Precio / Valor contable | Valoración sobre activos | Bancos, aseguradoras, industriales intensivos en capital |
| **PEG** | PER / crecimiento esperado BPA (%) | PER ajustado por crecimiento | PEG < 1 sugiere infravaloración relativa al crecimiento. **Núcleo de la comparación crecimiento activo vs sector** |
| **EV/EBIT** | Enterprise Value / EBIT | Como EV/EBITDA pero penaliza CapEx alto | Mejor que EV/EBITDA en sectores intensivos en inversión |

### 1.2 Endeudamiento y solvencia

| KPI | Fórmula | Umbral orientativo |
|---|---|---|
| **Deuda neta / EBITDA** | (Deuda total − caja) / EBITDA | < 1x muy sano · 1–2.5x normal · 2.5–4x elevado · > 4x alto riesgo (varía por sector: utilities toleran más, tech menos) |
| **Debt/Equity** | Deuda total / Patrimonio neto | < 0.5 conservador · 0.5–1 normal · > 2 apalancado |
| **Cobertura de intereses** | EBIT / Gastos financieros | > 5x cómodo · < 2x zona de peligro |
| **Current ratio** | Activo corriente / Pasivo corriente | > 1.5 sano |
| **Vencimientos de deuda** | Calendario de maturities | Muro de vencimientos a 1-2 años con tipos altos = riesgo de refinanciación |

### 1.3 Rentabilidad y calidad del negocio

| KPI | Fórmula | Por qué importa |
|---|---|---|
| **ROIC** | NOPAT / Capital invertido | El KPI de calidad por excelencia. ROIC sostenido > WACC = creación de valor. ROIC > 15% durante años = probable moat |
| **ROE** | Beneficio neto / Patrimonio | Cuidado: se infla con deuda. Cruzar siempre con D/E |
| **Margen bruto** | Beneficio bruto / Ventas | Poder de fijación de precios. Su estabilidad a 10 años revela el moat |
| **Margen EBITDA / operativo / neto** | — / Ventas | La expansión o compresión de márgenes en el histórico de 10 años es una de las series más informativas |
| **Conversión FCF** | FCF / Beneficio neto | > 80% sostenido = beneficios de calidad. Divergencia persistente = red flag contable |

### 1.4 Crecimiento

| KPI | Detalle |
|---|---|
| **CAGR facturación 10 años** | Serie principal del histórico. Calcular también CAGR 5y y 3y para detectar aceleración/desaceleración |
| **CAGR BPA 10/5/3 años** | Si crece más que la facturación → expansión de márgenes o recompras |
| **Crecimiento orgánico vs inorgánico** | Separar M&A del crecimiento real (requiere lectura de informes anuales — tarea para Claude API) |
| **Revenue estimates 1-3 años** | Consenso de analistas (FMP endpoint `analyst-estimates`) |
| **Cuota de mercado 5 años** | No existe endpoint directo: se aproxima como facturación de la empresa / suma de facturación del peer group, año a año |

### 1.5 Retorno al accionista

Dividend yield, payout ratio (< 60% sostenible en la mayoría de sectores), recompras netas (evolución del número de acciones a 10 años — dilución constante es un impuesto oculto al accionista) y dilución por stock-based compensation (SBC/Revenue, crítico en tech).

---

## 2. Fuentes de datos

### 2.1 APIs de datos financieros (para el pipeline automatizado)

| Fuente | Qué aporta | Coste | Notas |
|---|---|---|---|
| **FMP (Financial Modeling Prep)** | Estados financieros 10+ años, ratios, múltiplos, estimaciones de analistas, peers, perfiles, precios | Ya en uso | **Fuente principal**. Endpoints clave: `income-statement`, `balance-sheet-statement`, `ratios`, `key-metrics`, `analyst-estimates`, `stock-peers`, `enterprise-values`, `price-target` |
| **SEC EDGAR (gratis)** | 10-K, 10-Q, Form 10 (spin-offs), 13F, Form 4 (insiders), XBRL companyfacts API | Gratis | Fuente primaria de verdad. La API `companyfacts` da series históricas en JSON. Full-text search para detectar spin-offs |
| **yfinance** | Precios, fundamentales básicos, estimaciones | Gratis | Backup/validación cruzada de FMP |
| **Finnhub / EODHD / Alpha Vantage** | Alternativas con estimaciones, fundamentales y sentimiento de noticias | Freemium | Solo si FMP se queda corto en algún dato |
| **FRED** | Macro: tipos, yield 10Y, VIX (`VIXCLS`), spread high yield (`BAMLH0A0HYM2`), inflación | Gratis | Ya integrado. Doble uso: macro y sentimiento de mercado |
| **Damodaran (NYU)** | Datasets sectoriales: múltiplos medios por industria, betas, WACC, márgenes | Gratis (Excel/CSV, actualización anual) | **La mejor referencia para el baremo sectorial y el índice medio de mercado** |

### 2.2 Consulta manual / scraping ligero (validación y contexto)

- **macrotrends.net** — históricos de 10-20 años de facturación, deuda, márgenes en formato visual. Ideal para validar series
- **stockanalysis.com** — fundamentales limpios y gratuitos, buen histórico
- **TIKR / Koyfin** — terminales freemium con estimaciones de consenso y comparables
- **multpl.com** — PER histórico del S&P 500 (Shiller CAPE incluido) para el **índice de valoración media de la bolsa**
- **worldperatio.com / Damodaran** — PER medio por país y sector

### 2.3 Fuentes de ideas de inversión

| Fuente | Uso en el pipeline |
|---|---|
| **dataroma.com** | Compras trimestrales de superinversores (13F agregados). Scrapeable con n8n |
| **whalewisdom.com** | 13F con más detalle: cambios de posición, backtest de carteras. Tiene API de pago |
| **buysidedigest.com/hedge-fund-database** | Cartas trimestrales de fondos — input directo para el módulo de **evaluación de tesis** (sección 6) |
| **joinyellowbrick.com / @joinyellowbrick** | Curación de ideas y research. Monitorizable vía RSS/newsletter → n8n |
| **SEC EDGAR 13F/13D/13G** | La fuente cruda detrás de dataroma/whalewisdom. 13D = posiciones activistas (señal fuerte) |
| **stockspinoffinvesting.com + EDGAR Form 10** | Detección de **spin-offs y splits de negocios** (sección 9) |
| **Reddit/StockTwits (ya integrado), Seeking Alpha, VIC (Value Investors Club)** | Sentimiento retail y tesis largas de calidad |

### 2.4 Fuentes de sentimiento (los tres niveles de la sección 8)

| Fuente | Nivel | Qué aporta |
|---|---|---|
| **FRED** (`VIXCLS`, `BAMLH0A0HYM2`) | Mercado | VIX diario y spread de crédito high yield — el sentimiento del dinero institucional |
| **CBOE** | Mercado / Activo | Put/call ratio de mercado y por ticker; estructura temporal del VIX (VIX vs VIX3M) |
| **AAII Sentiment Survey** | Mercado | Spread alcistas−bajistas semanal de inversores minoristas. Contrarian en extremos |
| **CNN Fear & Greed** | Mercado | Índice compuesto (momentum, breadth, put/call, junk bonds, safe haven, VIX). Scrapeable |
| **FMP / índices** | Mercado / Sector | Amplitud: % de valores sobre su media de 200 sesiones; fuerza relativa de ETFs sectoriales vs SPY |
| **etfdb / etf.com** | Sector | Flujos de entrada/salida de ETFs sectoriales |
| **Marketaux** (ya integrado) | Sector / Activo | Sentimiento de noticias con scoring, agregable por sector o ticker |
| **StockTwits / Reddit** (ya integrado) | Activo | Ratio bull/bear nativo de StockTwits; volumen de menciones en Reddit |
| **FINRA short interest** | Activo | Short interest sobre float y days-to-cover (publicación quincenal) |
| **FMP `analyst-estimates` / `price-target`** | Activo | Momentum de revisiones: dirección y amplitud de cambios de estimaciones y price targets |
| **SEC Form 4 / openinsider.com** | Activo | Compras y ventas de insiders — compras en pánico = señal contraria potente |

---

## 3. Modelo de datos (PostgreSQL: modelos generados por el CLI de Aurora, migraciones explícitas — no `sync` en producción —, esquema Drizzle regenerado con `drizzle-kit pull`)

El requisito de "persistir datos para obtener histórico de evolución respecto a estudios pasados" define el diseño: cada análisis es un **snapshot inmutable** (`study`), de forma que puedas comparar el estudio de hoy con el de hace 6 meses y ver cómo se ha movido el gap.

```sql
-- Empresas y peer groups
CREATE TABLE company (
  id SERIAL PRIMARY KEY,
  ticker TEXT UNIQUE NOT NULL,
  name TEXT, sector TEXT, industry TEXT, country TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE peer_group (
  id SERIAL PRIMARY KEY,
  company_id INT REFERENCES company(id),      -- empresa objetivo
  peer_company_id INT REFERENCES company(id), -- competidor directo
  source TEXT,          -- 'fmp_stock_peers' | 'manual' | 'claude_research'
  active BOOLEAN DEFAULT true
);

-- Series históricas anuales (10 años) — se refrescan, no son snapshot
CREATE TABLE financials_annual (
  company_id INT REFERENCES company(id),
  fiscal_year INT,
  revenue NUMERIC, ebitda NUMERIC, ebit NUMERIC, net_income NUMERIC,
  fcf NUMERIC, total_debt NUMERIC, net_debt NUMERIC, cash NUMERIC,
  equity NUMERIC, shares_outstanding NUMERIC,
  gross_margin NUMERIC, ebitda_margin NUMERIC, net_margin NUMERIC,
  roic NUMERIC, roe NUMERIC,
  source TEXT, ingested_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (company_id, fiscal_year)
);

-- Estimaciones de analistas: guardar CADA vintage para poder evaluar
-- después si las proyecciones pasadas se cumplieron
CREATE TABLE analyst_estimates (
  id SERIAL PRIMARY KEY,
  company_id INT REFERENCES company(id),
  target_fiscal_year INT,          -- año que se estima
  estimate_date DATE,              -- cuándo se hizo la estimación (vintage)
  revenue_est NUMERIC, eps_est NUMERIC,
  revenue_est_high NUMERIC, revenue_est_low NUMERIC,
  n_analysts INT, source TEXT
);

-- Snapshots de sentimiento en tres niveles (serie temporal, se acumula)
CREATE TABLE sentiment_snapshot (
  id SERIAL PRIMARY KEY,
  scope TEXT NOT NULL,        -- 'market' | 'sector' | 'asset'
  scope_key TEXT NOT NULL,    -- 'SP500' | ticker del ETF sectorial | ticker
  snapshot_date DATE DEFAULT CURRENT_DATE,
  -- indicadores crudos (NULL si no aplican al scope)
  vix NUMERIC, vix_term_ratio NUMERIC, put_call NUMERIC,
  aaii_spread NUMERIC, hy_spread NUMERIC, breadth_pct_above_200ma NUMERIC,
  rel_strength_3m NUMERIC, etf_flows_1m NUMERIC,
  news_sentiment NUMERIC, social_bull_ratio NUMERIC, mention_volume INT,
  short_interest_pct NUMERIC, days_to_cover NUMERIC, iv_rank NUMERIC,
  revision_ratio NUMERIC,     -- revisiones al alza / (alza + baja)
  insider_net_buys INT,
  -- normalización
  composite_score NUMERIC,    -- score compuesto del nivel
  percentile_1y NUMERIC,      -- percentil del composite vs su propio histórico
  raw JSONB,
  UNIQUE (scope, scope_key, snapshot_date)
);

-- Ejecuciones de estudio (estado observable del pipeline)
CREATE TABLE study_run (
  id SERIAL PRIMARY KEY,
  ticker TEXT NOT NULL,
  origin TEXT,              -- 'manual' | 'idea' | 'special_situation' | 'requarterly'
  note TEXT,                -- por qué se estudia (contexto para el histórico)
  status TEXT DEFAULT 'queued',   -- queued | running | done | failed
  current_step TEXT,        -- 'ingesta' | 'peers' | 'calculo' | 'sentimiento' | 'analisis_ia' | 'persistencia'
  study_id INT,             -- se rellena al terminar
  error TEXT,
  started_at TIMESTAMPTZ DEFAULT now(),
  finished_at TIMESTAMPTZ
);

-- Snapshot de estudio: el corazón del histórico de evolución
CREATE TABLE study (
  id SERIAL PRIMARY KEY,
  company_id INT REFERENCES company(id),
  study_date DATE DEFAULT CURRENT_DATE,
  price NUMERIC, market_cap NUMERIC, enterprise_value NUMERIC,
  -- múltiplos en el momento del estudio
  pe_ttm NUMERIC, pe_fwd NUMERIC, ev_ebitda NUMERIC, ev_sales NUMERIC,
  p_fcf NUMERIC, peg NUMERIC, fcf_yield NUMERIC,
  net_debt_ebitda NUMERIC, debt_equity NUMERIC, interest_coverage NUMERIC,
  -- comparativa
  peer_median_pe_fwd NUMERIC, peer_median_ev_ebitda NUMERIC,
  peer_median_net_debt_ebitda NUMERIC,
  sector_avg_pe NUMERIC, market_avg_pe NUMERIC,   -- índice bolsa (S&P/Stoxx)
  -- sentimiento (referencia a los snapshots del día del estudio)
  market_sentiment_pct NUMERIC,   -- percentil 1y del composite de mercado
  sector_sentiment_pct NUMERIC,
  asset_sentiment_pct NUMERIC,
  sentiment_context TEXT,         -- interpretación (matriz valoración x sentimiento)
  -- resultado
  composite_score NUMERIC,              -- score del baremo
  verdict TEXT,                          -- 'altamente_sobrevalorada' ... 'altamente_infravalorada'
  fair_value_low NUMERIC, fair_value_base NUMERIC, fair_value_high NUMERIC,
  upside_base_pct NUMERIC,
  thesis_summary TEXT,                   -- salida de Claude
  sector_outlook TEXT,                   -- tesis sectorial a 5 años
  full_report JSONB                      -- informe completo estructurado
);

-- Cuota de mercado aproximada (revenue share dentro del peer group)
CREATE TABLE market_share (
  company_id INT REFERENCES company(id),
  peer_group_hash TEXT,     -- identifica la composición del grupo usado
  fiscal_year INT,
  revenue_share_pct NUMERIC,
  PRIMARY KEY (company_id, peer_group_hash, fiscal_year)
);

-- Situaciones especiales detectadas (spin-offs, reestructuraciones)
CREATE TABLE special_situation (
  id SERIAL PRIMARY KEY,
  company_id INT REFERENCES company(id),
  type TEXT,        -- 'spinoff' | 'divestiture' | 'restructuring' | 'activist_13d'
  detected_date DATE, event_date DATE,
  source_url TEXT, summary TEXT, status TEXT
);

-- Ideas capturadas de fuentes externas (dataroma, whalewisdom, cartas...)
CREATE TABLE investment_idea (
  id SERIAL PRIMARY KEY,
  ticker TEXT, source TEXT, investor TEXT,
  action TEXT,      -- 'new_buy' | 'add' | 'trim' | 'exit'
  captured_at TIMESTAMPTZ DEFAULT now(),
  raw JSONB, studied BOOLEAN DEFAULT false
);
```

Con esto, la evolución respecto a estudios pasados es una simple query: `SELECT study_date, composite_score, verdict, upside_base_pct FROM study WHERE company_id = X ORDER BY study_date`. Y como `sentiment_snapshot` es serie temporal acumulativa, también puedes cruzar cómo evolucionó el gap contra cómo evolucionó el sentimiento.

---

## 4. Metodología del baremo (5 niveles)

El veredicto no debe salir de un solo múltiplo. Score compuesto relativo al peer group, ajustado por crecimiento y deuda:

**Paso 1 — Descuento/prima por múltiplo.** Para cada múltiplo m ∈ {PER fwd, EV/EBITDA, EV/Sales, P/FCF}: `gap_m = (múltiplo_empresa − mediana_peers) / mediana_peers`. Usar mediana, no media (los outliers destrozan la media en grupos pequeños).

**Paso 2 — Ajuste por crecimiento.** Una empresa que crece al doble que sus peers *merece* prima. Ajustar con crecimiento relativo: `gap_ajustado = gap_m − k × (CAGR_empresa − CAGR_peers)`, o directamente comparar PEG contra PEG mediano de peers. Sin este ajuste el baremo penalizaría sistemáticamente a las de mayor calidad.

**Paso 3 — Penalización por deuda.** Si `Deuda neta/EBITDA empresa > mediana peers + 1x`, penalizar el score (la deuda comprime el múltiplo que el mercado está dispuesto a pagar, y con razón).

**Paso 4 — Score compuesto.** Media ponderada de los gaps ajustados (sugerencia: EV/EBITDA 35%, PER fwd 30%, P/FCF 25%, EV/Sales 10% — EV/Sales solo pesa más si no hay beneficios). Resultado: % de descuento (−) o prima (+) frente a peers.

**Paso 5 — Clasificación:**

| Score compuesto | Veredicto |
|---|---|
| > +30% | Altamente sobrevalorada |
| +10% a +30% | Sobrevalorada |
| −10% a +10% | En la media |
| −30% a −10% | Infravalorada |
| < −30% | Altamente infravalorada |

**Capa de contraste absoluto:** el score relativo puede engañar si *todo el peer group* está caro. Por eso cada estudio guarda también la comparación contra el **PER medio del mercado** (S&P 500 vía multpl.com, o Stoxx 600 para Europa) y contra el **múltiplo medio histórico del propio sector** (datasets de Damodaran). Si empresa < peers pero peers >> media histórica del sector, el informe debe advertirlo.

**El sentimiento NUNCA entra en el baremo** — es un eje separado (sección 8) que contextualiza el veredicto, no lo modifica.

---

## 5. Rango de valoración justa y pregunta de los 12 meses

Para responder "a qué valoración cotiza el activo a 12 meses vista, si su deuda es alta o baja, y un rango de valoración justo con el crecimiento esperado":

1. **Valoración forward:** PER fwd = precio actual / BPA estimado 12m (consenso FMP). Idem EV/EBITDA fwd.
2. **Deuda:** clasificar Deuda neta/EBITDA contra los umbrales de la sección 1.2 **y** contra la mediana del peer group (una utility a 3.5x es normal; una tech a 3.5x es alarmante).
3. **Rango justo por múltiplos:** `Fair value = BPA_est_12m × PER_justo`, donde PER_justo se estima en tres escenarios:
   - **Bear:** mediana de peers − ajuste por deuda si aplica
   - **Base:** mediana de peers ajustada por diferencial de crecimiento (paso 2 del baremo)
   - **Bull:** percentil 75 de peers, aplicable solo si ROIC y crecimiento lo justifican
4. **Validación cruzada con DCF inverso:** en lugar de un DCF clásico (muy sensible a supuestos), calcular qué crecimiento de FCF a 10 años está *implícito* en el precio actual y preguntar: ¿es plausible dado el histórico y el crecimiento del sector? Si el precio implica crecer al 20% anual y la empresa nunca ha superado el 8%, ahí está el gap (en tu contra).

---

## 6. Módulos cualitativos (Claude API)

**Evaluación de tesis.** Input: carta de inversor (buysidedigest), artículo de Yellowbrick o tesis propia + los datos cuantitativos del estudio. Prompt: extraer (a) la afirmación central de la tesis, (b) los supuestos verificables, (c) qué datos del estudio la apoyan o contradicen, (d) qué tendría que pasar para que se cumpla y (e) qué la invalidaría (kill criteria). Salida JSON → `study.thesis_summary`.

**Tesis sectorial a 5 años.** Input: datos del sector (crecimiento agregado de facturación del peer group, múltiplos sectoriales de Damodaran, informes vía web search). Prompt: estimar CAGR del sector a 5 años, drivers y riesgos, y comparar la tasa de crecimiento del activo contra la del sector completo — **una empresa creciendo al 15% en un sector que crece al 3% está ganando cuota (verificable contra la tabla `market_share`); una creciendo al 5% en un sector al 12% la está perdiendo aunque el 5% parezca sano.**

**Cumplimiento de proyecciones pasadas.** Query pura sobre `analyst_estimates` (vintages) vs `financials_annual` (reales): `desviación = (real − estimado) / estimado` por año. Con 5 años de vintages obtienes el *track record* de credibilidad: si el consenso sobreestimó ingresos 4 de los últimos 5 años, descuenta las estimaciones actuales en tu escenario base. Desde el despliegue, los snapshots trimestrales propios construyen este dataset de forma nativa.

**Interpretación de sentimiento.** Input: los tres percentiles de sentimiento + veredicto del baremo. Prompt: aplicar la matriz de la sección 8.4, redactar el `sentiment_context` (2-3 frases) y señalar divergencias (sección 8.5) si las hay.

---

## 7. Cuota de mercado y endeudamiento relativo (5 años)

Ambos son derivados directos de `financials_annual` una vez tienes el peer group cargado:

- **Cuota:** `revenue_empresa_año / Σ revenue_peer_group_año`, calculado para cada uno de los últimos 5 años → tabla `market_share`. La *pendiente* de esta serie es la señal: cuota creciente + múltiplo por debajo de peers es el patrón de gap más interesante.
- **Endeudamiento relativo:** serie de Deuda neta/EBITDA de la empresa vs mediana de peers, año a año. Detecta tanto desapalancamientos silenciosos (catalizador de re-rating) como apalancamientos progresivos (riesgo).

---

## 8. Sentimiento de mercado (tres niveles)

**Principio de diseño: el sentimiento no modifica el valor justo.** Es un eje ortogonal al baremo que cumple tres funciones: explicar *por qué* existe el gap, estimar el *timing* de su cierre, y detectar configuraciones de riesgo u oportunidad. Contaminar la valoración con sentimiento destruye la comparabilidad entre estudios (el activo "valdría" distinto según el humor del mercado, que es exactamente lo que la herramienta intenta arbitrar).

### 8.1 Nivel mercado general

| Indicador | Fuente | Lectura |
|---|---|---|
| **VIX** y estructura temporal (VIX/VIX3M) | FRED `VIXCLS`, CBOE | Miedo implícito en opciones. Ratio > 1 (backwardation) = estrés agudo |
| **Spread high yield** | FRED `BAMLH0A0HYM2` | El sentimiento del crédito institucional — el más fiable de la lista. Ensanchamiento = risk-off real |
| **Put/call ratio** | CBOE | Extremos altos = pánico (contrarian alcista); extremos bajos = complacencia |
| **AAII bull-bear spread** | AAII (semanal) | Minoristas. Solo informativo en extremos, y en sentido contrario |
| **Amplitud** (% valores > MA200) | FMP / cálculo propio | < 20% = capitulación amplia; > 80% = euforia amplia |
| **Fear & Greed (CNN)** | Scraping | Compuesto útil como resumen visual; no añade información sobre sus componentes |

### 8.2 Nivel sector

| Indicador | Fuente | Lectura |
|---|---|---|
| **Fuerza relativa** ETF sectorial vs SPY (3 y 6 meses) | FMP precios | El momentum relativo *es* sentimiento revelado — dinero votando |
| **Flujos del ETF sectorial** (1 mes) | etfdb / etf.com | Entradas/salidas netas: convicción, no opinión |
| **Sentimiento de noticias agregado** | Marketaux (por sector) | Media del score de noticias de los tickers del sector |
| **Amplitud de revisiones** | FMP estimaciones (agregado peers) | % de empresas del sector con revisiones al alza — sentimiento del sell-side |

### 8.3 Nivel activo

| Indicador | Fuente | Lectura |
|---|---|---|
| **Sentimiento de noticias** | Marketaux / Finnhub | Score y su tendencia 30-90 días |
| **Social** | StockTwits (bull/bear nativo), Reddit (menciones) | Volumen de menciones importa tanto como el signo: pico de menciones = atención, no dirección |
| **Short interest** % float + days-to-cover | FINRA (quincenal) | > 15-20% del float = apuesta bajista seria; combinado con infravaloración, potencial squeeze pero también advertencia: alguien informado disiente |
| **IV rank y put/call del ticker** | CBOE / proveedores de opciones | Miedo específico del activo, aislado del mercado |
| **Momentum de revisiones** | FMP `analyst-estimates`, `price-target` | Dirección de los últimos 90 días de estimaciones y targets — el sentimiento sell-side es lento pero pegajoso |
| **Insiders (Form 4)** | SEC EDGAR / openinsider | Compras netas de insiders en medio de pesimismo = una de las señales contrarias más potentes. Las ventas son ruido (mil motivos); las compras solo tienen uno |

### 8.4 Normalización y matriz de impacto

**Normalización:** cada indicador se convierte en **percentil contra su propio histórico de 1-3 años** (nunca umbrales absolutos: VIX 20 significa cosas distintas en distintas épocas). El composite de cada nivel es la media de percentiles (dirección homogénea: 0 = pánico extremo, 100 = euforia extrema). Regla de lectura: **solo hay señal en los extremos** (percentil < 10 o > 90); la zona 20-80 es ruido y el informe lo dice explícitamente.

**Aislamiento de lo idiosincrático:** `sentimiento_idiosincrático ≈ percentil_activo − percentil_sector`. Si el activo está en percentil 5 pero el sector en percentil 8 y el mercado en 12, no hay información específica del activo — es la marea. Este ajuste evita leer un gap que se amplía en un risk-off general como fallo de la tesis.

**Matriz veredicto × sentimiento del activo (el `sentiment_context` del estudio):**

| | Sentimiento en pánico (< P10) | Sentimiento neutro | Sentimiento en euforia (> P90) |
|---|---|---|---|
| **Infravalorada** | Configuración contrarian clásica. Verificar que el pesimismo NO esté justificado en fundamentales (deuda, márgenes, track record de estimaciones). Sin catalizador, el gap puede persistir mucho tiempo | El gap tiene poca explicación emocional: buscarla en fundamentales o en cobertura escasa (small caps olvidadas) | Anómalo: barata Y querida. Revisar si el baremo falla (peers mal elegidos) o si es una oportunidad de libro |
| **En la media** | Vigilar: si el pánico persiste, puede *crear* el gap. Candidata a watchlist con precio de activación | Sin interés | Riesgo de que la euforia infle el múltiplo: candidata a revisión si se posee |
| **Sobrevalorada** | Anómalo: cara Y odiada. Suele indicar peers mal elegidos o transición del negocio que el baremo no captura | La prima necesita justificación en calidad (ROIC, moat) o es riesgo puro | Zona de máximo riesgo: prima de valoración + euforia = todo lo bueno ya está en precio |

### 8.5 Divergencias (las señales más valiosas)

El cruce de series temporales — posible porque `sentiment_snapshot` se acumula a diario/semanalmente — detecta divergencias que ningún dato puntual muestra:

- **Precio cae + revisiones de estimaciones estables o al alza** → el mercado castiga algo que el sell-side no ve deteriorarse: gap potencialmente emocional
- **Precio cae + insiders comprando** → los que más saben disienten del pánico
- **Precio sube + short interest creciendo** → alguien informado acumula la apuesta contraria: revisar la tesis bajista antes de celebrar
- **Sentimiento del activo mejora desde extremo negativo + gap de valoración aún abierto** → el mejor timing de entrada que esta herramienta puede señalar
- **Gap se amplía + sentimiento de mercado en pánico generalizado** → sistémico, no idiosincrático: la tesis no se ha roto, la marea bajó

### 8.6 Pipeline

n8n diario (mercado) y semanal (sector + activos en watchlist/cartera): ingesta de indicadores → cálculo de percentiles contra histórico → `sentiment_snapshot`. En cada estudio, el paso "sentimiento" lee los snapshots más recientes de los tres niveles, calcula el componente idiosincrático, aplica la matriz y Claude redacta el `sentiment_context`.

---

## 9. Detector de situaciones especiales

Pipeline n8n semanal:

1. **Spin-offs:** EDGAR full-text search sobre filings **Form 10** y 8-K con términos "spin-off", "separation", "divestiture" + scraping de stockspinoffinvesting.com. Los spin-offs donde la matriz se queda el negocio eficiente y escinde el deficiente (o viceversa) generan ventas forzadas de índices y son terreno clásico de infravaloración (Greenblatt).
2. **Activismo:** filings 13D nuevos (posición >5% con intención activa).
3. **Reestructuraciones:** 8-K con "restructuring", "strategic alternatives", "review of strategic options".

Cada detección → `special_situation` + notificación → estudio completo bajo demanda.

---

## 10. Flujo completo por estudio (orquestación n8n)

1. **Trigger:** manual (`POST /webhook/study` con `{ticker, origin, note, force?}` → `study_run`), o automático desde `investment_idea` (nueva compra de superinversor) o `special_situation`.
2. **Ingesta:** FMP → 10 años de `financials_annual` (empresa + peers), estimaciones → `analyst_estimates`, múltiplos actuales.
3. **Peer group:** FMP `stock-peers` como semilla + validación/curación con Claude (los peers de API a veces son malos comparables) → `peer_group`.
4. **Cálculo:** cuota de mercado 5y, deuda relativa 5y, score del baremo, rango de valoración justa, contraste vs índice de mercado.
5. **Sentimiento:** lectura de `sentiment_snapshot` (tres niveles, snapshot del día), componente idiosincrático, matriz veredicto × sentimiento → `sentiment_context`.
6. **Capa Claude:** tesis sectorial 5y, evaluación de tesis externa si existe, cumplimiento de proyecciones pasadas, narrativa del informe.
7. **Persistencia:** snapshot completo en `study` (incluido `full_report` JSONB).
8. **Evolución:** comparación automática con el último estudio previo del mismo ticker: Δ score, Δ veredicto, Δ upside, Δ sentimiento, y qué lo explica (¿se movió el precio, los fundamentales o solo el humor del mercado? — esa distinción es exactamente donde viven los gaps).

---

## 11. Orden de construcción sugerido

1. Esquema PostgreSQL (modelos vía CLI de Aurora, migraciones explícitas) + endpoints Aurora + `drizzle-kit pull` para el motor analítico.
2. Pipeline de ingesta FMP → `financials_annual` + `analyst_estimates` para 1 ticker + peers.
3. Motor de cálculo del baremo + snapshot en `study` (puro SQL/TypeScript con Drizzle, sin IA).
4. Informe con Claude API (narrativa + tesis sectorial) sobre el snapshot.
5. Pipeline de sentimiento nivel mercado (FRED + CBOE + AAII son las fuentes más fáciles) → `sentiment_snapshot`; después sector y activo.
6. Ingesta de ideas (dataroma vía scraping n8n, RSS de Yellowbrick).
7. Detector de spin-offs/13D sobre EDGAR.
8. Dashboard de evolución de estudios (Angular/Spartan + Unovis/ECharts).
