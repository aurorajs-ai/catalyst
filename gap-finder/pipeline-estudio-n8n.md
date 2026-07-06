# Pipeline de estudio — contrato del webhook y workflow n8n

## 1. Contrato del webhook

`POST /webhook/study` (n8n, autenticado con header `X-Api-Key`)

```json
// Request
{
  "ticker": "ONDS",                  // obligatorio
  "origin": "manual",                // 'manual' | 'idea' | 'special_situation' | 'requarterly'
  "note": "Compra nueva en dataroma, contrastar el gap",
  "force": false,                    // true = ignora estudio reciente y caché de ingesta
  "peer_overrides": {                // opcional
    "add": ["AVAV"],
    "remove": ["VZ"]
  },
  "idempotency_key": "manual-ONDS-2026-07-02-a3f1"   // evita dobles clics / reentregas
}

// Response inmediata (202 Accepted — el estudio es asíncrono)
{
  "run_id": 248,
  "status": "queued",
  "existing_recent_study": {         // null si no aplica
    "study_id": 512, "study_date": "2026-06-20",
    "verdict": "infravalorada", "earnings_since": false
  }
}
```

Si `existing_recent_study` no es null y `force=false`, el front decide: abrir el existente o relanzar con `force=true`. El webhook en ese caso NO encola (evita gasto accidental de FMP/tokens).

**Seguimiento:** el front hace polling a `GET /study-runs/:id` (endpoint Aurora sobre `study_run`) → `{status, current_step, study_id?, error?}`.

---

## 2. Workflow n8n, nodo a nodo

```
[Webhook] → [Validar] → [Dedupe] → [Crear run] ─┬→ [Ingesta] → [Peers] → [Motor] → [Sentimiento] → [Claude] → [Persistir] → [Delta] → [Notificar]
                                                 └→ (error en cualquier paso) → [Marcar failed + notificar]
```

### Nodo 1 — Validación
- `ticker` existe: `GET /profile/{ticker}` en FMP. Si 404 → 422 inmediato, no se crea run.
- `idempotency_key` no visto en las últimas 24h (query a `study_run`); si visto → devolver el run existente.

### Nodo 2 — Dedupe de estudio
- Último `study` del ticker < 30 días **y** sin earnings entre medias (FMP `earning_calendar`) **y** `force=false` → responder con `existing_recent_study`, fin.

### Nodo 3 — Crear `study_run`
- INSERT con `status='queued'`, `origin`, `note`. A partir de aquí, cada nodo hace `UPDATE study_run SET current_step=…`.

### Nodo 4 — Ingesta (current_step = 'ingesta')
Para el ticker y cada peer (previo nodo 5 si hay overrides; si no, semilla `stock-peers` primero):
- `income-statement?period=annual&limit=10`, `balance-sheet-statement`, `cash-flow-statement` → upsert `financials_annual`
- `key-metrics`, `ratios`, `enterprise-values` → múltiplos actuales
- `analyst-estimates` → INSERT en `analyst_estimates` con `estimate_date = hoy` (el vintage: NUNCA upsert, siempre append)
- **Caché:** si `financials_annual` del ticker tiene `ingested_at` < 7 días y `force=false`, saltar la ingesta de ese ticker (respeta rate limits de FMP; con 1 empresa + 4 peers son ~25 llamadas por estudio sin caché)
- Reintentos: 3 con backoff exponencial por llamada; si un peer falla persistentemente, continuar sin él y anotarlo en el informe (peer group degradado ≠ estudio fallido)

### Nodo 5 — Peers (current_step = 'peers')
- Semilla `stock-peers` + `peer_overrides` del request.
- **Curación con Claude** (llamada corta, JSON out): para cada candidato, `{ticker, keep: bool, reason}` con el perfil y segmento de negocio como contexto. Regla: Claude solo puede DESCARTAR o COMENTAR, nunca inventar peers nuevos — los añadidos vienen del usuario o de una búsqueda verificada.
- Persistir en `peer_group` con `source` y calcular `peer_group_hash` (hash ordenado de tickers) — clave para la comparabilidad entre estudios.
- Mínimo 3 peers válidos; si quedan menos → estudio continúa con flag `peer_group_weak=true` visible en el informe.

### Nodo 6 — Motor de cálculo (current_step = 'calculo')
- Llamada HTTP al servicio NestJS (Drizzle) `POST /engine/compute` con `{ticker, peer_group_hash, run_id}` — el cálculo NO vive en nodos Code de n8n: vive en código versionado, testeado y con `engine_version`.
- Devuelve el JSON de `gap_breakdown`, baremo, rango de valoración, cuota 5y, deuda relativa, track record de estimaciones.

### Nodo 7 — Sentimiento (current_step = 'sentimiento')
- Lee los `sentiment_snapshot` más recientes de los tres niveles (mercado, ETF del sector, ticker). Si el del activo tiene > 7 días o no existe, lo calcula on-demand (Marketaux + StockTwits + FINRA + revisiones).
- Motor calcula percentiles, idiosincrático y celda de la matriz. Claude NO interviene aún.

### Nodo 8 — Capa Claude (current_step = 'analisis_ia')
Tres llamadas separadas (mejor trazabilidad y reintento granular que una sola):
1. **Tesis sectorial** (con web search habilitado): JSON `{cagr_5y_est, drivers[], risks[], positioning}`.
2. **Tesis externa** (solo si `origin='idea'` y hay texto fuente): JSON según sección 10 de la plantilla.
3. **Narrativa + sentiment_context**: recibe TODO el JSON del motor y redacta resumen ejecutivo, comentarios de secciones y contexto de sentimiento. Instrucción dura en el prompt: prohibido introducir cifras que no estén en el input; toda cifra citada debe existir en el JSON.
- Guardar `prompt_version` en el informe.

### Nodo 9 — Persistencia (current_step = 'persistencia')
- INSERT en `study` con todos los campos + `full_report` JSONB ensamblado.
- UPDATE `study_run` → `status='done'`, `study_id`, `finished_at`.
- Si `origin='idea'`: marcar `investment_idea.studied=true`.

### Nodo 10 — Delta vs estudio anterior
- Si existe estudio previo del ticker: calcular Δ score, Δ veredicto, Δ upside, Δ sentimiento + atribución (precio vs fundamentales vs composición de peers — comparar `peer_group_hash`). Guardar en `full_report.delta_vs_previous`.

### Nodo 11 — Notificación
- Push al canal elegido (Telegram/Slack/email vía n8n) con la cabecera del veredicto y link al informe.

### Manejo de errores (rama común)
- Cualquier excepción no recuperable → `study_run.status='failed'`, `error` con paso y causa, notificación. Los datos ya ingeridos NO se borran (la ingesta es idempotente por upsert, salvo vintages que son append) — el reintento del run reaprovecha la caché.

---

## 3. Workflows auxiliares (cron)

| Workflow | Frecuencia | Hace |
|---|---|---|
| `sentiment-market` | Diario 07:00 | FRED (VIX, HY spread) + CBOE + amplitud → `sentiment_snapshot(scope='market')` |
| `sentiment-sector` | Semanal | Fuerza relativa y flujos de ETFs sectoriales en seguimiento; noticias agregadas |
| `sentiment-assets` | Semanal | Activos en watchlist/cartera: noticias, social, short interest, revisiones, insiders |
| `ideas-dataroma` | Semanal (post-13F: diario 2 semanas) | Scraping compras → `investment_idea` + pre-screen |
| `ideas-yellowbrick` | Diario | RSS/newsletter → `investment_idea` |
| `special-situations` | Semanal | EDGAR full-text (Form 10, 13D, 8-K keywords) → `special_situation` |
| `requarterly` | Diario | ¿Algún ticker de watchlist/cartera publicó earnings hace 2-3 días? → dispara `/webhook/study` con `origin='requarterly'` |
| `estimates-vintage` | Mensual | Append de vintage de `analyst-estimates` para watchlist/cartera (construye el dataset de track record) |

El desfase de 2-3 días en `requarterly` es deliberado: da tiempo a que FMP incorpore el nuevo trimestre y a que los analistas publiquen las primeras revisiones post-earnings, que alimentan el sentimiento del activo.
