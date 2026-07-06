# PRD — Valuation Gap Finder

**Versión:** 1.1 · **Fecha:** 2026-07-03 · **Propietario:** Carlos (Avvale)
**Plataforma base:** **Aurora Catalyst** (aporta de caja: autenticación, permisos, motor de reportes, dashboard con widgets de gráficas/KPIs/tablas; gestión de webhooks pendiente de migrar — ver ADR-010).
**Documentos compañeros (viajan juntos como paquete de contexto):** `valuation-gap-tool-v2.md` (especificación funcional y metodológica), `plantilla-informe-estudio.md` (contrato de salida), `pipeline-estudio-n8n.md` (contrato de entrada y orquestación).

**Propósito de este documento:** que Claude Code pueda abordar el proyecto de principio a fin sin ambigüedad: qué se construye, en qué orden, sobre qué infraestructura, con qué contratos y con qué criterios de aceptación.

**Cambios v1.1:** plataforma Aurora Catalyst como supuesto de partida (G6 resuelto, Fase 8 reformulada como widgets); nueva Fase 3b de **backtesting point-in-time** (gap G9); modelo completo de **decisión humana y post-mortem con datos** (G4 ampliado: tres caminos, seguimiento sombra, taxonomía de salidas, revisión contra benchmark); ADR-009..012.

---

## 1. Visión y objetivos

### 1.1 Visión
Herramienta personal de análisis de inversión que detecta **gaps de valoración** entre el precio de mercado de una empresa y su valor razonable, comparándola contra competencia directa, sector y mercado, con capas de sentimiento en tres niveles, persistiendo cada análisis como snapshot inmutable para construir un histórico de evolución — **tanto del mercado como del juicio del propio usuario**.

### 1.2 Objetivos medibles
- O1: lanzar un estudio completo de cualquier ticker US en < 5 minutos de pipeline, sin intervención.
- O2: todo número de un informe es trazable hasta su cálculo o su fila de origen (cero cifras generadas por LLM).
- O3: dos estudios del mismo ticker separados en el tiempo son comparables (mismo motor versionado o delta explicado).
- O4: coste operativo total < 100 €/mes en el escenario base (FMP Premium + IA + infra existente).
- O5: añadir una fuente de datos nueva no requiere modificar el core (solo un adaptador + registro).
- O6: cambiar el proveedor de IA de una tarea no requiere modificar código de negocio (solo configuración).
- O7: el baremo está **validado por backtesting** point-in-time antes de usarse para decidir (monotonía y spread verificados; umbrales calibrados con datos).
- O8: toda decisión humana queda registrada con su contexto y es **auditable contra resultados** a 6/12/24 meses.

### 1.3 No-objetivos (explícitos)
- NO es un sistema de trading ni ejecuta órdenes.
- NO da recomendaciones de compra/venta: produce clasificaciones, rangos y contexto; la decisión es humana.
- NO es multiusuario ni producto comercial (v1). Restricción dura: la licencia individual de FMP prohíbe redistribuir datos a terceros.
- NO requiere alta disponibilidad: un VPS con fallo ruidoso y backup verificado es el nivel de servicio objetivo.
- NO pretende demostrar alfa estadísticamente significativo (ver §6b): el backtesting valida orden y calibración del baremo, no promete rentabilidad.

### 1.4 Usuario y plataforma
Un único usuario técnico (el propietario), operando desde: dashboard de Aurora Catalyst, Telegram (notificaciones y lanzamiento remoto) y Claude Code (administración vía MCP).
**Frontera plataforma/dominio (ADR-009):** Catalyst provee auth, permisos, reportes y widgets; el dominio (motor, adaptadores, baremo, backtesting) vive en módulos propios. PROHIBIDO implementar lógica de valoración dentro de widgets o plantillas de reporte.

---

## 2. Requisitos funcionales

Numerados para trazabilidad. El detalle metodológico (fórmulas, umbrales, matrices) vive en `valuation-gap-tool-v2.md` y es NORMATIVO.

### 2.1 Análisis y valoración
- **FR-01** Catálogo de KPIs por empresa: múltiplos (PER ttm/fwd, EV/EBITDA, EV/EBIT, EV/Sales, P/FCF, FCF yield, P/B, PEG), deuda (ND/EBITDA, D/E, cobertura de intereses, current ratio), rentabilidad (ROIC, ROE, márgenes, conversión FCF), crecimiento (CAGR 10/5/3y de facturación y BPA), retorno al accionista (dividendo, payout, recompras, dilución/SBC). [spec §1]
- **FR-02** Histórico de 10 años de facturación, deuda, márgenes, FCF y acciones en circulación por empresa y por peer.
- **FR-03** Peer group por empresa: semilla automática (adaptador de peers), curación asistida por IA (solo descarta con motivo, nunca inventa), overrides manuales, hash de composición.
- **FR-04** Baremo de 5 niveles según score compuesto relativo a peers, ajustado por crecimiento y penalizado por deuda, con contraste absoluto contra sector histórico y media de mercado. Umbrales por defecto ±10%/±30%, **recalibrables por backtesting (FR-31)**. [spec §4]
- **FR-05** Rango de valoración justa bear/base/bull a 12 meses + DCF inverso de plausibilidad. [spec §5]
- **FR-06** Cuota de mercado 5 años y deuda relativa 5 años. [spec §7]
- **FR-07** Track record de proyecciones: vintages append-only vs reales; sesgo del consenso y haircut al escenario base. [spec §6]
- **FR-08** Tesis sectorial a 5 años (IA con fuentes), contrastada con la serie de cuota. [spec §6]
- **FR-09** Evaluación de tesis externas: supuestos verificables, apoyo/contradicción con datos, kill criteria. [spec §6]
- **FR-10** Sentimiento en tres niveles con percentiles contra histórico propio, componente idiosincrático, matriz veredicto×sentimiento y divergencias. El sentimiento NUNCA modifica el valor justo. [spec §8]
- **FR-11** Detector de situaciones especiales: spin-offs (Form 10), activismo (13D), reestructuraciones (8-K). [spec §9]
- **FR-12** Índice de valoración media de mercado como referencia absoluta.

### 2.2 Ciclo de vida del estudio
- **FR-13** Disparadores: manual (UI/webhook/Telegram/MCP), idea capturada, situación especial, re-estudio post-earnings (desfase 2-3 días), **alerta de watchlist (reabre decisión, FR-22)**.
- **FR-14** Ejecución observable: `study_run` con estados y paso actual; polling desde UI.
- **FR-15** Dedupe (estudio < 30 días sin earnings → ofrecer existente salvo `force`) + idempotency key.
- **FR-16** Informe según `plantilla-informe-estudio.md` (NORMATIVO). Regla dura: el LLM no origina cifras.
- **FR-17** Delta automático vs estudio anterior con atribución (precio vs fundamentales vs composición de peers).
- **FR-18** Degradación elegante: peer caído → flag; sentimiento sin volumen → "sin dato", nunca neutro.

### 2.3 Decisión humana y post-mortem (NÚCLEO — G4)

El sistema modela el juicio del analista como datos de primera clase. Toda decisión queda **anclada al `study_id`** que la motivó (reconstruir qué se sabía al decidir) y **todos los caminos siguen generando datos** después de decidir.

- **FR-19** Ingesta de ideas (dataroma scraping, Yellowbrick RSS, cartas manuales/URL) con pre-screening y bandeja de triaje.
- **FR-20** **Decisión con tres desenlaces**, comentario/motivo SIEMPRE obligatorio:
  1. `discard` — no encaja la tesis. Motivo estructurado (categoría + texto libre). Entra en **seguimiento sombra**.
  2. `wait` — encaja pero se espera, con subtipo `wait_kind`: `valuation` (está cara: se registra **rango de interés** [low, high] que dispara alerta) o `timing` (no es su momento: se registra qué se espera). Pasa a watchlist.
  3. `enter` — encaja y es el momento: **precio de entrada y cantidad**; pasa a posición abierta (y a watchlist operativa). Al cierre: **precio de salida, motivo taxonomizado y P/L realizado**.
- **FR-21** Posiciones con **eventos append-only** (`position_event`: entry/add/trim/exit). v1 opera con entrada y salida únicas; el modelo soporta parciales sin migración (ADR-011).
- **FR-22** Watchlist: alertas al entrar el precio en el rango de interés, al activarse un kill criterion medible, o ante earnings. La alerta **reabre la decisión** (con re-estudio sugerido si el último es antiguo o hubo earnings) — nunca auto-ejecuta.
- **FR-23** Kill criteria estructurados donde sea posible (`{criterion, metric, threshold}`) para vigilancia automática contra los datos del sistema; texto libre admitido para criterios no medibles (marcados como manuales).
- **FR-24** **Seguimiento sombra**: para TODA decisión (incluidos descartes y posiciones ya cerradas), un cron registra el retorno del activo a 6/12/24 meses desde la decisión, junto al retorno del benchmark del mismo período. Ventana: 24 meses (ADR-012).
- **FR-25** **`decision_review`**: métricas derivadas por decisión y agregadas — coste de omisión de los descartes (por categoría de motivo), eficacia de las esperas (¿el rango se alcanzó? ¿cuánto escapó por rango avaro?), calidad de entradas/salidas (P/L y **alfa vs benchmark dual**: ETF sectorial + índice de mercado, mismo período), retorno post-venta (¿vendiste pronto?), y hit-rate por cubo del baremo (¿tus entradas en "altamente infravalorada" superan a las demás?).
- **FR-26** Vista de evolución: serie de estudios por ticker; cartera de tesis vivas; panel de post-mortem con las métricas de FR-25.

### 2.4 IA y costes
- **FR-27** **Proveedor de IA intercambiable**: puerto `LlmProvider` con adaptadores (Anthropic, OpenAI mínimo); mapa `tarea → {provider, model, params}` en configuración editable sin redeploy.
- **FR-28** **Contabilidad de consumo**: toda llamada registra provider/modelo/tarea/tokens/coste (tarifario versionado) y run asociado; vista mensual acumulada por proveedor/modelo/tarea (widget Catalyst).
- **FR-29** Presupuesto mensual con umbral de alerta y hard cap (kill switch de tareas no críticas).
- **FR-30** `prompt_version` + `model_id` + `provider` persistidos en cada informe.

### 2.5 Backtesting (NÚCLEO — G9)
- **FR-31** El motor acepta **`asOfDate`**: con fecha pasada, solo usa información pública a esa fecha (point-in-time por **fecha de presentación** del filing — `fillingDate`/`acceptedDate` — nunca por cierre fiscal). El backtest ejecuta **el mismo código del motor de producción**, jamás una implementación paralela.
- **FR-32** Simulación walk-forward: para cada trimestre del período configurado (por defecto 2016-2024) y un universo con **deslistadas incluidas** (anti-sesgo de supervivencia), calcular el baremo y registrar veredictos; medir retorno posterior a 6/12/24 meses vs sector y mercado.
- **FR-33** Métricas de validación (el listón realista, ver §6b): **monotonía** de los 5 cubos, **spread** cubo superior−inferior y su estabilidad por subperíodos, **calibración de umbrales** (los cortes ±10/±30 se ajustan si los datos lo indican; el cambio genera nueva `engine_version`).
- **FR-34** Resultados persistidos (`backtest_run`, `backtest_result`) y comparables entre versiones del motor.

### 2.6 Extensibilidad de fuentes
- **FR-35** Toda fuente externa entra por **adaptador** con contrato por capacidad (§4.3). Añadir fuente = paquete adaptador + registro en configuración. Prohibidas llamadas directas a APIs externas desde core/motor.
- **FR-36** Registro de fuentes con estado, prioridad/fallback por capacidad y healthcheck; toda fila con proveniencia (`source`).

### 2.7 Operación
- **FR-37** Notificaciones Telegram: fin/fallo de estudio, alertas de watchlist y kill criteria, presupuesto IA, healthchecks, resultado del restore mensual.
- **FR-38** Crons: sentimiento (mercado diario; sector/activos semanal), ideas, situaciones especiales, re-estudio post-earnings, vintage mensual de estimaciones, **seguimiento sombra (semanal)**, verificación de backup mensual, poda Docker semanal. [pipeline §3]

---

## 3. Requisitos no funcionales

- **NFR-01 Reproducibilidad:** `engine_version`; snapshots inmutables; vintages y eventos de posición append-only; migraciones explícitas (PROHIBIDO `sequelize.sync` en producción).
- **NFR-02 Trazabilidad:** todo dato con origen y timestamp; informes con versiones de motor/prompt/modelo; decisiones ancladas a estudio.
- **NFR-03 Fiabilidad "ruidosa":** todo proceso programado con ping a healthchecks; fallo silencioso = bug P0.
- **NFR-04 Backups:** dump lógico de la BD financiera 2×/día a bucket S3 externo al proveedor del VPS (B2/R2), retención 30 diarios + 12 mensuales; restic cifrado para volúmenes; export nocturno de workflows n8n a git; **restore de verificación mensual automatizado** con queries de cordura y aviso.
- **NFR-05 Seguridad:** Postgres nunca expuesto; **dashboard y API protegidos por la autenticación y permisos de Catalyst (G6 resuelto)**; n8n queda FUERA de Catalyst y mantiene su propia barrera (Basic Auth en Traefik o allowlist de IP); webhook con API key; secretos solo en Coolify secrets + gestor de contraseñas; tokens MCP de mínimo privilegio.
- **NFR-06 Calidad de datos:** validación en frontera de ingesta con cuarentena ruidosa (§4.4).
- **NFR-07 Rendimiento:** estudio < 5 min; dashboard < 1 s por vista; backtest walk-forward puede ser batch nocturno (sin requisito interactivo).
- **NFR-08 Idioma:** UI y narrativas en español; código, esquema y comentarios en inglés.
- **NFR-09 Testing en tres capas:** (a) **corrección** — golden datasets del motor (≥3 empresas con resultados congelados) y fixtures por adaptador; (b) **validez** — backtesting point-in-time (FR-31..34); (c) **prompts** — eval-suite mínima por tarea (≥5 casos con aserciones) para cambiar de modelo con criterio.
- **NFR-10 Licencias:** uso individual de datos FMP; sin endpoints públicos de datos.

---

## 4. Arquitectura

### 4.1 Vista general

```
Fuentes externas ──(adaptadores)──> Ingesta (n8n orquesta, servicio ejecuta)
                                        │ upsert/append (+cuarentena)
                                        ▼
                         PostgreSQL «vgf» (fuente de verdad)
                              ▲                    ▲
        lee/escribe (Drizzle) │                    │ CRUD + plataforma (Aurora Catalyst)
                              │                    │
     Motor (NestJS: baremo, asOfDate,      Catalyst: auth, permisos, motor de
     backtesting, decision_review)         reportes, dashboard de widgets
                              │
                 Capa IA (LlmProvider) ──> Anthropic / OpenAI / …
```

- **Aurora Catalyst:** plataforma (auth, permisos, reportes, widgets) y dueña del esquema vía CLI (Sequelize + migraciones). El informe (`full_report` JSONB) es input directo de su motor de reportes.
- **Drizzle (introspección `drizzle-kit pull`):** motor analítico. Única fuente de verdad del esquema: Catalyst manda; regenerar tras cada migración (`db:pull`).
- **n8n:** orquestación. El cálculo NO vive en nodos Code. Webhooks: en n8n hoy; migrables a la gestión de webhooks de Catalyst cuando esté (ADR-010).
- **NestJS (monolito modular):** `engine` (baremo, rangos, deltas, **asOfDate**), `backtesting`, `ingestion`, `sources`, `ai`, `reports`, `decisions` (decisión/posiciones/sombra/review).

### 4.2 Estructura de repositorio (monorepo pnpm)

```
valuation-gap-finder/
├── apps/
│   ├── api/            # NestJS (engine + backtesting + ingestion + ai + decisions)
│   └── dashboard/      # Widgets y componentes de dominio sobre Aurora Catalyst
├── packages/
│   ├── contracts/      # Tipos, esquemas Zod, puertos, prompts versionados
│   ├── source-adapters/  # fmp/ edgar/ fred/ finra/ marketaux/ cboe/ apewisdom/ dataroma/ _template/
│   ├── llm-adapters/     # anthropic/ openai/ _template/
│   └── db/             # esquema Drizzle introspeccionado + queries analíticas
├── infra/
│   ├── coolify/  ├── n8n/ (workflows JSON versionados)  └── scripts/
├── docs/               # este PRD + 3 documentos compañeros + ADRs
└── .claude/            # settings, skills, harness opsx del propietario
```

Convenciones: OpenSpec (`opsx`) para cambios significativos; conventional commits; CI GitHub Actions → imagen a GHCR (el servidor nunca compila).

### 4.3 Puertos de fuentes (NORMATIVO)

```ts
export interface SourceAdapter {
  readonly id: string;
  readonly capabilities: Capability[];
  healthcheck(): Promise<HealthStatus>;
}
export type Capability =
  | 'fundamentals' | 'estimates' | 'quotes' | 'peers' | 'profile'
  | 'news-sentiment' | 'social-sentiment' | 'short-interest'
  | 'insider-trades' | 'macro-series' | 'ideas' | 'filings' | 'etf-flows';

export interface FundamentalsProvider extends SourceAdapter {
  getAnnualFinancials(id: AssetId, years: number, asOf?: Date): Promise<AnnualFinancials[]>;
  // asOf: point-in-time por fillingDate — imprescindible para backtesting (FR-31)
}
export interface EstimatesProvider extends SourceAdapter {
  getEstimates(id: AssetId): Promise<EstimateVintage[]>;   // siempre con estimateDate
}
export interface PeersProvider extends SourceAdapter { getPeers(id: AssetId): Promise<AssetId[]>; }
export interface NewsSentimentProvider extends SourceAdapter {
  getNews(id: AssetId, since: Date): Promise<NewsItem[]>;  // texto crudo SIEMPRE incluido
}
export interface AssetId { ticker: string; cik?: string; isin?: string; exchange?: string; }
```

Reglas: (1) devuelven modelos canónicos (normalización de unidades/divisa/fechas dentro del adaptador; `AnnualFinancials` incluye `fillingDate` cuando la fuente la da); (2) no escriben en BD; (3) errores tipados (`RateLimited`, `NotFound`, `SourceDown`); (4) registro por configuración (`sources.config.ts`: primary/fallback por capacidad); (5) `_template/` como scaffold.

### 4.4 Validación de calidad de datos (G3)
Zod + reglas de dominio en la frontera de ingesta: años contiguos, magnitudes plausibles, saltos >10x → cuarentena (`ingestion_quarantine`) + aviso. Nada corrupto entra en silencio.

### 4.5 Identidad, divisa y calendario (G1, G2)
`company` con `cik`/`isin` + `ticker_history`; el histórico cuelga de `company_id`. Comparaciones en divisa común configurable (FX de FRED a cierre fiscal), declarada en el informe. Años fiscales etiquetados (`fiscal_year_end`); mezclas de calendario anotadas.

### 4.6 Puerto de IA (NORMATIVO — FR-27..30)

```ts
export interface LlmProvider {
  readonly id: string;
  readonly capabilities: { jsonMode: boolean; webSearch: boolean; promptCache: boolean; batch: boolean };
  complete(req: LlmRequest): Promise<LlmResponse>;
  completeJson<T>(req: LlmRequest, schema: ZodSchema<T>): Promise<LlmJsonResponse<T>>;
}
```

Mapa de tareas en BD (`ai_task_config`) editable desde widget; degradación por capacidades (webSearch sin soporte → fallback o adaptador de búsqueda propio; cache/batch = optimizaciones); **middleware de uso obligatorio** (persiste `ai_usage`, consulta presupuesto antes de ejecutar; hard cap ⇒ `BudgetExceeded` en tareas no críticas); tarifario versionado (`ai_price` con `valid_from`); prompts neutrales de proveedor en `contracts/prompts/`, versionados.

### 4.7 Modelo de datos

Base: esquema completo de `valuation-gap-tool-v2.md` §3. AMPLIACIONES v1.1:

```sql
-- Identidad (G1)
ALTER TABLE company ADD COLUMN cik TEXT, ADD COLUMN isin TEXT,
  ADD COLUMN fiscal_year_end TEXT, ADD COLUMN reporting_currency TEXT;
CREATE TABLE ticker_history (company_id INT, ticker TEXT, valid_from DATE, valid_to DATE);
-- financials_annual: añadir filing_date DATE (point-in-time, FR-31)

-- ============ Decisión humana y post-mortem (G4, FR-20..25) ============
CREATE TABLE decision (
  id SERIAL PRIMARY KEY,
  study_id INT NOT NULL REFERENCES study(id),   -- ancla point-in-time del juicio
  company_id INT NOT NULL REFERENCES company(id),
  outcome TEXT NOT NULL,          -- 'discard' | 'wait' | 'enter'
  comment TEXT NOT NULL,          -- SIEMPRE obligatorio
  discard_category TEXT,          -- p.ej. 'debt' | 'moat' | 'valuation' | 'complexity' | 'sector' | 'other'
  wait_kind TEXT,                 -- 'valuation' | 'timing' (si outcome='wait')
  interest_price_low NUMERIC, interest_price_high NUMERIC,  -- rango (wait/valuation)
  own_thesis TEXT,
  kill_criteria JSONB,            -- [{criterion, metric?, threshold?, direction?, auto:boolean, triggered_at?}]
  price_at_decision NUMERIC NOT NULL,           -- base del seguimiento sombra
  benchmark_sector TEXT, benchmark_market TEXT, -- ETF/índice fijados al decidir
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE watchlist_item (
  id SERIAL PRIMARY KEY,
  company_id INT REFERENCES company(id),
  decision_id INT REFERENCES decision(id),
  status TEXT DEFAULT 'waiting',   -- waiting | alerted | converted | archived
  next_earnings DATE, notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE position (
  id SERIAL PRIMARY KEY,
  company_id INT REFERENCES company(id),
  decision_id INT REFERENCES decision(id),      -- la decisión 'enter' que la abre
  status TEXT DEFAULT 'open',      -- open | closed
  opened_at DATE, closed_at DATE,
  exit_reason TEXT,   -- 'thesis_fulfilled' | 'kill_criterion' | 'stop' |
                      -- 'better_opportunity' | 'mistake_admitted' | 'liquidity_need'
  exit_kill_criterion TEXT,        -- cuál, si aplica
  realized_pnl NUMERIC, realized_pnl_pct NUMERIC,
  benchmark_sector_return_pct NUMERIC, benchmark_market_return_pct NUMERIC,
  alpha_vs_sector_pct NUMERIC, alpha_vs_market_pct NUMERIC   -- rellenados al cierre
);

-- Eventos append-only (ADR-011): v1 usa entry+exit; parciales sin migración
CREATE TABLE position_event (
  id SERIAL PRIMARY KEY,
  position_id INT REFERENCES position(id),
  kind TEXT NOT NULL,              -- 'entry' | 'add' | 'trim' | 'exit'
  event_date DATE, price NUMERIC, quantity NUMERIC,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Seguimiento sombra (FR-24): TODA decisión, incluidos descartes y post-venta
CREATE TABLE decision_review (
  decision_id INT REFERENCES decision(id),
  horizon_months INT,              -- 6 | 12 | 24
  asset_return_pct NUMERIC,
  sector_return_pct NUMERIC, market_return_pct NUMERIC,
  alpha_vs_sector_pct NUMERIC, alpha_vs_market_pct NUMERIC,
  range_reached BOOLEAN,           -- para waits: ¿el precio tocó el rango?
  computed_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (decision_id, horizon_months)
);

-- ============ Backtesting (G9, FR-31..34) ============
CREATE TABLE backtest_run (
  id SERIAL PRIMARY KEY, engine_version TEXT, universe TEXT,
  period_start DATE, period_end DATE, rebalance TEXT DEFAULT 'quarterly',
  params JSONB, created_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE backtest_result (
  run_id INT REFERENCES backtest_run(id),
  as_of DATE, company_id INT, verdict TEXT, composite_score NUMERIC,
  fwd_return_6m NUMERIC, fwd_return_12m NUMERIC, fwd_return_24m NUMERIC,
  sector_return_12m NUMERIC, market_return_12m NUMERIC,
  PRIMARY KEY (run_id, as_of, company_id)
);

-- ============ IA (FR-28) y fuentes (FR-36) — sin cambios vs v1.0 ============
CREATE TABLE ai_usage (id SERIAL PRIMARY KEY, called_at TIMESTAMPTZ DEFAULT now(),
  provider TEXT, model TEXT, task TEXT, input_tokens INT, output_tokens INT,
  cached_tokens INT, cost_usd NUMERIC, study_run_id INT NULL, prompt_version TEXT);
CREATE TABLE ai_price (provider TEXT, model TEXT, input_per_mtok NUMERIC,
  output_per_mtok NUMERIC, cached_per_mtok NUMERIC, valid_from DATE);
CREATE TABLE ai_task_config (task TEXT PRIMARY KEY, provider TEXT, model TEXT,
  params JSONB, fallback JSONB);
CREATE TABLE source_registry (id TEXT PRIMARY KEY, capabilities TEXT[],
  active BOOLEAN, last_healthcheck TIMESTAMPTZ, health TEXT);
CREATE TABLE ingestion_quarantine (id SERIAL PRIMARY KEY, source TEXT, payload JSONB,
  rule_violated TEXT, created_at TIMESTAMPTZ DEFAULT now(), resolved BOOLEAN DEFAULT false);
```

---

## 5. Infraestructura: instalación y despliegue (runbook)

Servidor: VPS Ionos, 6 vCPU / 8 GB / 240 GB. Ubuntu 24.04 LTS. Wildcard DNS `*.vgf.tudominio.com`.

### 5.1 Coolify desde cero

```bash
# 1. Base (root): actualizar, SSH solo clave, firewall, swap
apt update && apt upgrade -y
ufw allow 22/tcp && ufw allow 80/tcp && ufw allow 443/tcp
ufw allow 8000/tcp        # UI de Coolify SOLO durante el setup
ufw enable
fallocate -l 4G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab

# 2. Instalar Coolify (instala Docker si falta)
curl -fsSL https://cdn.coollabs.io/coolify/install.sh | bash
```

3. `http://IP:8000` → admin → Settings: dominio de instancia (`coolify.vgf.tudominio.com`) → verificar HTTPS → `ufw delete allow 8000/tcp`.
4. Settings → API: habilitar (prerequisito de MCP y CI).
5. Proyecto `valuation-gap-finder`, environment `production`.

### 5.2 MCP oficial de Coolify (solo lectura)
1. Settings → Advanced → **Enable MCP Server**. Endpoint: `https://coolify.vgf.tudominio.com/mcp`.
2. Keys & Tokens → token `mcp-readonly` con permiso **read** únicamente.
3. `claude mcp add --transport http coolify-ro https://coolify.vgf.tudominio.com/mcp --header "Authorization: Bearer <TOKEN_READ>"`
4. Verificar con `/mcp` y `get_infrastructure_overview`. Nota: los datos se limitan al team del token.

### 5.3 MCP comunitario @masonator/coolify-mcp (operación)
1. Token separado `mcp-ops` (escritura, con expiración).
2. `claude mcp add coolify -e COOLIFY_BASE_URL="https://coolify.vgf.tudominio.com" -e COOLIFY_ACCESS_TOKEN="<TOKEN_OPS>" -- npx -y @masonator/coolify-mcp`
3. Política: deploy/restart/logs/envs con confirmación; cualquier acción sobre la BD financiera, plan-antes-de-ejecutar. Ambos MCPs conviven (explorar vs operar). Tokens nunca en repos (scope usuario).

### 5.4 Recursos dentro de Coolify
**a) PostgreSQL 16:** instancia única, DOS bases (`vgf`, `n8n`) con usuarios separados; sin puerto público; `shared_buffers=1GB`; backups Coolify→S3: `vgf` cada 12 h, `n8n` diario.
**b) n8n (one-click):** `N8N_ENCRYPTION_KEY` (custodiar: su pérdida invalida credenciales), `WEBHOOK_URL`, `DB_TYPE=postgresdb` → base `n8n`, `EXECUTIONS_DATA_MAX_AGE=336` + prune; dominio con Basic Auth en Traefik o allowlist; export nocturno de workflows a git.
**c) API NestJS:** build en GitHub Actions → GHCR → Coolify pull (webhook de deploy); dominio `api.…`; healthcheck `/health`; secretos en Coolify.
**d) Dashboard (Catalyst):** imagen Docker propia con **Node sirviendo los estáticos** del build (SPA-fallback a `index.html`), tras Traefik con TLS (ADR-002). La autenticación la aporta Catalyst.
**e) Redis:** NO instalar en v1 (ADR-007).

### 5.5 Backups y verificación (NFR-04)
1. Bucket S3 EXTERNO a Ionos (B2/R2) registrado en Coolify Storage.
2. Backups nativos de ambas bases (retención 30d + mensuales).
3. `restic` (cifrado) en cron del host → mismo bucket, prefijo `restic/`: `/data/coolify` + volumen n8n.
4. Workflow n8n mensual `backup-verify`: descarga último dump → Postgres efímero → `pg_restore` → queries de cordura (recuentos de `study`, `analyst_estimates`, `sentiment_snapshot`, `decision`; fechas máximas) → Telegram.
5. Ping a healthchecks.io en todo job programado.
6. `docker system prune -af` semanal; alerta de disco al 80%.

---

## 6. Fases de desarrollo (con criterios de aceptación)

> Cada fase termina con: código en main, CI verde, desplegado, demo verificable. Los DoD son literales. Flujo: opsx por cambio significativo.

**Fase 0 — Infraestructura (runbook §5).**
DoD: Coolify con TLS; ambos MCPs verificados; Postgres con dos bases y backup externo; **restore de prueba ejecutado con éxito ANTES de continuar**; n8n con encryption key custodiada; healthchecks activos.

**Fase 1 — Esquema y esqueleto sobre Catalyst.**
Monorepo; esquema completo (spec §3 + §4.7) vía CLI de Catalyst + migraciones explícitas; `db:pull` de Drizzle; auth/permisos de Catalyst activos delante de todo; `/health`.
DoD: migración inicial en prod; CRUD de `study_run` protegido por Catalyst; introspección regenerable con un comando.

**Fase 2 — Puertos y primer adaptador (FMP) + ingesta.**
Contratos de fuentes; adaptador FMP (fundamentals con `filling_date`, estimates, peers, profile, quotes) con fixtures; ingesta con cuarentena; caché 7 días; identidad G1 y normalización G2. Prueba del patrón: añadir FRED desde `_template/` sin tocar core.
DoD: ingesta ticker+peers → 10 años + vintage; fixture corrupta acaba en cuarentena con aviso; FRED integrado solo con adaptador+config.

**Fase 3 — Motor de cálculo.**
Baremo, rangos, cuota, deuda relativa, track record, delta; **parámetro `asOfDate` desde el diseño** (no retrofit); `engine_version`; golden dataset (≥3 empresas congeladas).
DoD: `POST /engine/compute` trazable; golden tests en CI; cero llamadas externas desde el motor; `compute(asOfDate=2019-03-31)` devuelve resultado usando solo filings presentados antes de esa fecha (test con fixtures).

**Fase 3b — Backtesting (G9).**
Feed point-in-time; walk-forward trimestral sobre universo con deslistadas; métricas de monotonía/spread/calibración; persistencia y comparativa entre `engine_version`; informe de calibración.
Metodología (NORMATIVA): mismo motor de producción; fecha de conocimiento = `filling_date`; anti-supervivencia (incluir delisted — verificar endpoint FMP y plan); cuidado con datos reformulados (preferir as-reported); **anti-sobreajuste**: si se recalibran pesos/umbrales, separar período de ajuste y período de validación no mirado. Limitación asumida y documentada: los vintages históricos de estimaciones son escasos ⇒ el backtest v1 valida la parte trailing del baremo; la parte forward se valida con vintages propios acumulados.
DoD: backtest 2016-2024 ejecutado; informe muestra monotonía y spread por subperíodos; si los umbrales cambian, nueva `engine_version` con ADR; los cinco cubos ORDENAN en el período de validación (criterio de aprobación del baremo — si no ordenan, se itera el baremo antes de seguir).

**Fase 4 — Capa de IA intercambiable + costes.**
`LlmProvider` + adaptadores Anthropic/OpenAI; `ai_task_config/ai_usage/ai_price`; middleware de presupuesto; prompts versionados; eval-suite (≥5 casos/tarea).
DoD: cambio de proveedor de `narrative` editando una fila, sin redeploy; toda llamada en `ai_usage` con coste; `BudgetExceeded` verificable en test.

**Fase 5 — Pipeline de estudio end-to-end (n8n).**
Según `pipeline-estudio-n8n.md` (NORMATIVO); workflows exportados a `infra/n8n/`.
DoD: `POST /webhook/study {ticker}` → informe + notificación < 5 min; peer caído degrada; idempotencia verificada.

**Fase 6 — Sentimiento (3 niveles).**
Adaptadores FRED/CBOE/FMP-social/Marketaux/FINRA/ApeWisdom/EDGAR-Form4; crons; percentiles, idiosincrático, matriz, divergencias; scoring propio de titulares (texto crudo persistido).
DoD: `sentiment_snapshot` acumulando; estudio con bloque de sentimiento; bajo volumen ⇒ "sin dato" verificable.

**Fase 7 — Decisiones, watchlist y post-mortem (G4).**
Máquina de estados de decisión (FR-20): formularios de los tres desenlaces con comentario obligatorio; `position` + `position_event`; alertas de rango/kill-criteria/earnings que **reabren decisión**; cron de seguimiento sombra; `decision_review` con métricas FR-25; scrapers de ideas + detector EDGAR + bandeja de triaje.
DoD: decidir sobre un estudio persiste todo el contexto; alerta de rango llega por Telegram y abre flujo de re-decisión; un descarte de prueba muestra su coste de omisión al simular el cron; cerrar una posición calcula P/L y alfa dual automáticamente.

**Fase 8 — Dashboard sobre Catalyst.**
Vistas como **widgets de Catalyst** (KPIs/gráficas/tablas de caja) + componentes de dominio propios (Apéndice A): triaje, lanzar estudio, informe (vía motor de reportes de Catalyst sobre `full_report`), evolución, watchlist/decisiones/post-mortem, costes de IA, salud del sistema, resultados de backtesting.
DoD: flujo completo usable sin tocar n8n ni SQL; todo tras auth de Catalyst; build vía GHCR.

**Fase 9 — Endurecimiento.**
Restore mensual automatizado; export n8n a git; pruning; alertas de disco; runbook de recuperación; revisión de seguridad; ADRs al día.
DoD: simulacro de desastre documentado — restaurar TODO en servidor limpio siguiendo solo `docs/` en < 4 h.

---

## 6b. Nota metodológica sobre el listón del backtesting

"¿Dónde está lo correcto?" — el listón realista NO es demostrar alfa (fuera del alcance de cualquier validación casera honesta), sino tres propiedades verificables: (1) **monotonía** — los cinco cubos del baremo ordenan los retornos futuros medios; (2) **spread positivo y estable** entre cubo superior e inferior a través de subperíodos; (3) **umbrales calibrados con datos** en lugar de arbitrarios. Un baremo que ordena consistentemente es una herramienta útil de priorización aunque no sea una máquina de alfa; un baremo que no ordena es ruido con interfaz bonita, y hay que saberlo ANTES de fiarse de él. El sistema de decisión humana (§2.3) es el segundo espejo: valida al analista igual que el backtest valida al baremo.

---

## 7. Análisis de gaps incorporados

| # | Gap | Resolución |
|---|---|---|
| G1 | Identidad del activo (tickers cambian, deslistadas) | §4.5: CIK/ISIN + `ticker_history`; histórico sobre `company_id` |
| G2 | Divisas y años fiscales heterogéneos | §4.5: divisa común + FX FRED; `fiscal_year_end` etiquetado |
| G3 | Calidad de datos de proveedores | §4.4: Zod + cuarentena ruidosa |
| G4 | **El juicio del analista sin modelo de datos.** El sistema modelaba lo analizado pero no lo decidido: sin `decision/watchlist/position` no hay re-estudio dirigido, ni alertas de rango, ni memoria de descartes, ni vigilancia de kill criteria, ni forma de auditar los propios errores | §2.3 + §4.7: máquina de estados de tres desenlaces, seguimiento sombra universal (incl. descartes y post-venta), taxonomía de salidas, `decision_review` con alfa vs benchmark dual |
| G5 | Coste de IA sin contabilidad ni límites | §4.6: `ai_usage`, tarifario versionado, presupuesto con kill switch |
| G6 | Autenticación del dashboard | **Resuelto por Aurora Catalyst** (auth + permisos de caja). Persiste solo para n8n, que queda fuera de la plataforma (NFR-05) |
| G7 | Testing del motor y de prompts | NFR-09: golden datasets + fixtures + eval-suite |
| G8 | Licencia FMP individual | §1.3/NFR-10: monousuario, sin datos públicos |
| G9 | **Validez del baremo sin comprobar.** Los golden tests prueban que el código calcula lo diseñado; nada probaba que lo diseñado sirva | Fase 3b + §6b: backtesting point-in-time (asOfDate, filling_date, anti-supervivencia, anti-sobreajuste) con listón de monotonía/spread/calibración |

Riesgos abiertos (aceptados, con mitigación): scrapers (healthchecks + adaptadores sustituibles); endpoint social FMP legacy (verificar versión estable; fallback ApeWisdom + scoring propio); servidor único (fallo ruidoso + restore verificado); precios de IA cambiantes (tarifario versionado + presupuesto); gestión de webhooks de Catalyst pendiente (ADR-010: n8n como titular hasta migración).

---

## 8. Apéndice A — Prompt de diseño de interfaz (para Claude con foco en diseño)

> Copiar el bloque completo. Los tokens/temas existen en el `styles.css` multi-tema del propietario. El inventario exacto de componentes hlm-* debe contrastarse contra el MCP `spartan-ng-mcp` del propietario (registry.json), que es la fuente de verdad.

```
Eres un diseñador de producto senior especializado en herramientas financieras densas
en datos. Diseña los WIDGETS y COMPONENTES DE DOMINIO de "Valuation Gap Finder" sobre
el shell existente de Aurora Catalyst (que ya aporta: navegación, autenticación,
permisos, motor de reportes y un sistema de dashboard con widgets de KPIs, gráficas
y tablas). NO diseñes el shell: diseña lo que vive dentro.

STACK OBLIGATORIO
- Angular 20+ con Spartan UI (puerto de shadcn/ui para Angular sobre primitivas
  Radix-style): EXCLUSIVAMENTE componentes helm (hlm-*): hlm-card, hlm-table,
  hlm-tabs, hlm-badge, hlm-button, hlm-dialog, hlm-sheet, hlm-command,
  hlm-toast/sonner, hlm-skeleton, hlm-select, hlm-input, hlm-switch, hlm-tooltip,
  hlm-alert, hlm-progress. Verificar disponibilidad contra el registry del MCP
  spartan-ng-mcp antes de usar.
- Tailwind v4 con variables CSS de tema (multi-tema existente, claro/oscuro +
  variantes TweakCN): NO inventes hex; tokens semánticos (background, foreground,
  card, muted, accent, destructive, border, ring, chart-1..5).
- Gráficas: Unovis o ECharts theme-aware (tokens chart-*).
- Sans del tema para UI; MONOESPACIADA para todo dato numérico, decimales alineados.

PRINCIPIOS
1. Densidad calmada; jerarquía por tipografía y espaciado.
2. Color = semántica financiera y nada más: verde=infravalorado/positivo,
   rojo=sobrevalorado/negativo, ámbar=advertencia, neutro=sin señal.
3. Todo número relevante: hover=fórmula/origen, click=drill-down; badge de fuente
   y timestamp (trazabilidad visible).
4. "Sin dato" es un estado de primera clase, jamás un cero.
5. hlm-command como lanzador global de teclado.

VISTAS (con estados: cargando, vacío, error, degradado)
V1 Bandeja de triaje: ideas/alertas priorizadas con pre-screen inline y badge de
   origen; acciones descartar-con-motivo / estudiar. Triaje en <10 min.
V2 Lanzar estudio: validación de ticker, aviso de estudio reciente, chips de peers
   editables (descartados con strikethrough+motivo), nota de origen, stepper de
   progreso del pipeline.
V3 Informe: cabecera-veredicto (escala de 5 posiciones, rango bear/base/bull con
   precio posicionado, semáforo de deuda, 3 percentiles de sentimiento); secciones
   de la plantilla; matriz de sentimiento 3x3 con celda activa; delta vs anterior
   con atribución. (Se renderiza vía motor de reportes de Catalyst sobre full_report.)
V4 Evolución del ticker: estudios sobre el precio; anotaciones de earnings y
   decisiones; comparador entre dos estudios.
V5 Decisiones y watchlist: FLUJO DE DECISIÓN de tres desenlaces (descartar con
   categoría+comentario obligatorio / esperar con rango de interés o motivo de
   timing / entrar con precio y cantidad); tarjetas de watchlist con rango vs precio
   actual y kill criteria por estado; posiciones abiertas con P/L latente y kill
   criteria vigilados; cierre con taxonomía de salida.
V6 Post-mortem: coste de omisión de descartes (por categoría de motivo), eficacia
   de esperas (rangos alcanzados vs escapados), P/L y ALFA vs benchmark dual de
   posiciones, retorno post-venta, hit-rate por cubo del baremo. Es la vista
   "espejo del analista": diseñarla honesta, no complaciente.
V7 Costes de IA: acumulado mensual apilado por proveedor/modelo, desglose por
   tarea, presupuesto con umbral, selector tarea→proveedor/modelo editable.
V8 Salud del sistema: fuentes (registry + healthchecks), crons, backups (último
   dump + último restore verificado), disco.
V9 Backtesting: monotonía de cubos (retorno medio por veredicto), spread por
   subperíodos, comparativa entre engine_versions.

ENTREGABLES
1) Sistema de composición de widgets dentro del dashboard de Catalyst (tamaños,
   densidades, grid).
2) Mockup de cada vista con anotaciones de componentes hlm-* y widgets Catalyst usados.
3) Inventario de componentes de dominio a crear: VerdictScale, FairValueRange,
   SentimentMatrix, KillCriteriaCard, TraceableNumber, SourceBadge, PipelineStepper,
   DecisionFlow (3 desenlaces), InterestRangeInput, ExitReasonPicker,
   OmissionCostCard, AlphaBadge — con props y estados.
4) Guía de dataviz: líneas 10y, barras apiladas (costes), slope/bump (cuota),
   dot-range (bear/base/bull), diana de monotonía (backtesting); color con chart-*.
Idioma UI: español. Formatos es-ES. Divisa de comparación siempre indicada.
```

## 9. Apéndice B — Variables de entorno de referencia (sin valores)

```
# api (NestJS)
DATABASE_URL=                 # postgres://…/vgf
FMP_API_KEY=  FRED_API_KEY=  MARKETAUX_API_TOKEN=
ANTHROPIC_API_KEY=  OPENAI_API_KEY=
TELEGRAM_BOT_TOKEN=  TELEGRAM_CHAT_ID=
STUDY_WEBHOOK_API_KEY=
AI_MONTHLY_BUDGET_USD=
COMPARISON_CURRENCY=USD
SHADOW_TRACKING_MONTHS=24     # ADR-012

# n8n
N8N_ENCRYPTION_KEY=           # ¡custodiar!
WEBHOOK_URL=https://n8n.vgf.tudominio.com/
EXECUTIONS_DATA_MAX_AGE=336
```

## 10. Apéndice C — Decisiones de arquitectura (ADR resumidas)

- ADR-001 Aurora Catalyst (Sequelize) dueño del esquema; Drizzle por introspección para analítica; nunca `sync` en producción.
- ADR-002 Estáticos Angular servidos por contenedor Node propio tras Traefik (pipeline GHCR unificado).
- ADR-003 Cálculo numérico fuera del LLM y fuera de n8n: NestJS versionado.
- ADR-004 Vintages de estimaciones append-only.
- ADR-005 Sentimiento como eje ortogonal: jamás ajusta el valor justo.
- ADR-006 Fuentes y LLMs tras puertos; configuración sobre código.
- ADR-007 Sin Redis/colas dedicadas en v1 (`study_run` + polling).
- ADR-008 Builds solo en CI (GitHub Actions → GHCR); el servidor solo ejecuta.
- ADR-009 Frontera plataforma/dominio: Catalyst = auth/permisos/reportes/widgets; el baremo y toda lógica de valoración viven en módulos de dominio, nunca en widgets ni plantillas.
- ADR-010 Webhooks: n8n como titular del `POST /webhook/study`; migración a la gestión de webhooks de Catalyst cuando esté disponible (decisión diferida, no bloquea Fase 5).
- ADR-011 Posiciones con `position_event` append-only; v1 opera entrada+salida únicas; compras/ventas parciales habilitadas sin migración.
- ADR-012 Seguimiento sombra a 6/12/24 meses (ventana 24m), benchmark dual (ETF sectorial + índice de mercado) fijado en el momento de la decisión.
- ADR-013 El backtest ejecuta el motor de producción con `asOfDate`; prohibida una implementación paralela. Recalibración de umbrales ⇒ nueva `engine_version` + período de validación no usado en el ajuste.
