# Plantilla del informe de estudio

Contrato de salida de cada estudio. Se genera en dos formatos desde el mismo contenido: el JSON estructurado (`study.full_report`) que consume el dashboard, y la narrativa Markdown que redacta Claude como último paso. Regla general: **los números los produce el motor de cálculo, Claude solo los interpreta** — ningún dato numérico del informe debe originarse en el LLM.

---

## 0. Cabecera de veredicto (lo primero que se ve)

| Campo | Origen |
|---|---|
| Ticker, nombre, sector, fecha del estudio, origen y nota | `study`, `study_run` |
| **Veredicto** (5 niveles) + score compuesto | Motor de cálculo (baremo) |
| **Rango de valoración** bear / base / bull + upside base % | Motor de cálculo |
| Precio actual, market cap, EV | FMP en el momento del estudio |
| Semáforo de deuda (bajo / normal / elevado / alto riesgo) | Motor (umbrales 1.2 + relativo a peers) |
| Percentiles de sentimiento (mercado / sector / activo) | `sentiment_snapshot` |

Ejemplo de cabecera renderizada:

> **ONDS · Ondas Holdings** — estudio del 02/07/2026 (manual: "compra nueva en dataroma")
> **Veredicto: INFRAVALORADA** · score −18% vs peers · Rango justo: 4.10 / 5.60 / 7.20 (precio 4.35, upside base +29%)
> Deuda: ELEVADA (ND/EBITDA 3.1x vs 1.4x peers) · Sentimiento: mercado P45 · sector P62 · activo P8

## 1. Resumen ejecutivo (6-10 líneas, Claude)

Qué explica el gap, cuál es el riesgo dominante, qué tendría que pasar para que se cierre. Prohibido introducir cifras que no estén en el JSON del motor.

## 2. El gap, descompuesto

Tabla múltiplo a múltiplo: valor de la empresa, mediana de peers, gap bruto, ajuste por crecimiento, gap ajustado y peso en el score. Es la trazabilidad completa del veredicto — cualquier número de la cabecera debe poder rastrearse hasta aquí.

| Múltiplo | Empresa | Mediana peers | Gap bruto | Ajuste crecimiento | Gap ajustado | Peso |
|---|---|---|---|---|---|---|
| EV/EBITDA | — | — | — | — | — | 35% |
| PER fwd | — | — | — | — | — | 30% |
| P/FCF | — | — | — | — | — | 25% |
| EV/Sales | — | — | — | — | — | 10% |

Más las dos referencias absolutas: múltiplo del sector vs su media histórica (Damodaran) y PER medio del mercado — con advertencia explícita si el peer group entero cotiza caro respecto a su historia.

## 3. Fundamentales a 10 años

Series de `financials_annual`: facturación, EBITDA y margen, FCF, deuda neta, acciones en circulación (dilución), ROIC. En el dashboard son gráficos; en el informe narrativo, Claude comenta pendientes e inflexiones (¿los márgenes se expanden o comprimen? ¿la dilución es crónica?), no los valores uno a uno.

## 4. Comparativa de peers

Tabla de peers con múltiplos, crecimiento, deuda y ROIC. Incluye la **justificación de composición**: qué peers propuso FMP, cuáles descartó la curación (con motivo, ej. "VZ: telecom generalista, no comparable con defensa/drones") y cuáles se añadieron a mano. El `peer_group_hash` queda registrado — dos estudios solo son comparables si se sabe si el grupo cambió.

## 5. Deuda en detalle

ND/EBITDA propio vs peers (serie 5 años), cobertura de intereses, calendario de vencimientos si es material. Respuesta explícita a la pregunta de la spec: **¿el ratio de deuda es alto o bajo?** — siempre con la doble vara: absoluta (umbrales) y relativa (peers).

## 6. Crecimiento, cuota y proyecciones

CAGR 10/5/3 años de facturación y BPA; cuota de mercado 5 años dentro del peer group (tabla `market_share`) con su pendiente; estimaciones de consenso a 1-3 años; y crecimiento del activo vs crecimiento estimado del sector (de la tesis sectorial).

## 7. Track record de proyecciones

Vintages de `analyst_estimates` vs reales: desviación por año, sesgo medio del consenso sobre este activo, y la corrección que ello impone al escenario base ("el consenso sobreestimó ingresos 4 de 5 años, media +9%: el escenario base descuenta las estimaciones actuales un 5-10%").

## 8. Contexto de sentimiento

Los tres percentiles con sus componentes principales, el componente idiosincrático (activo − sector), la celda de la matriz veredicto × sentimiento que aplica y su lectura, y las **divergencias activas** si las hay (precio vs revisiones, insiders, short interest). Cierre obligatorio del bloque: recordatorio de que el sentimiento es contexto y timing, no ajusta el rango de valoración, y que fuera de extremos (P10-P90) no hay señal.

## 9. Tesis sectorial a 5 años (Claude)

CAGR estimado del sector con sus fuentes, 2-3 drivers, 2-3 riesgos, y el posicionamiento del activo: ¿gana o pierde cuota contra ese telón de fondo? Contrastado con la serie de `market_share` — si la tesis dice "gana cuota" y la serie dice lo contrario, el informe lo señala como contradicción, no lo esconde.

## 10. Evaluación de tesis externa (si el origen es una carta/idea)

Afirmación central, supuestos verificables, qué datos del estudio la apoyan o contradicen, catalizadores esperados y kill criteria propuestos. Si no hay tesis externa, la sección propone kill criteria genéricos derivados del análisis (los que el usuario editará al decidir).

## 11. Evolución vs estudio anterior (si existe)

Δ precio, Δ score, Δ veredicto, Δ upside, Δ sentimiento — y la atribución: qué parte del movimiento del gap viene de precio, qué parte de fundamentales (nuevo año fiscal, revisiones) y qué parte de composición del peer group. La pregunta que responde: **¿se está cumpliendo la tesis o se está deteriorando el negocio?**

## 12. Apéndice de datos

Volcado de las tablas fuente usadas (JSON), timestamps de ingesta, versión del motor de cálculo y del prompt de Claude (para reproducibilidad), coste de la ejecución (llamadas FMP, tokens).

---

## Esquema del `full_report` (JSONB)

```json
{
  "version": "2.0",
  "engine_version": "…", "prompt_version": "…",
  "header": { "ticker": "…", "verdict": "…", "composite_score": 0,
              "fair_value": {"bear": 0, "base": 0, "bull": 0}, "upside_base_pct": 0,
              "debt_flag": "…", "sentiment": {"market_pct": 0, "sector_pct": 0, "asset_pct": 0} },
  "gap_breakdown": [ {"multiple": "ev_ebitda", "company": 0, "peer_median": 0,
                      "raw_gap": 0, "growth_adj": 0, "adj_gap": 0, "weight": 0.35} ],
  "absolute_context": { "sector_multiple_vs_history": {}, "market_pe": 0, "warning": null },
  "fundamentals_10y": { "series": {} },
  "peers": { "hash": "…", "members": [], "rejected": [{"ticker": "VZ", "reason": "…"}] },
  "debt": {}, "growth": {}, "market_share_5y": [],
  "estimates_track_record": { "by_year": [], "consensus_bias_pct": 0, "base_case_haircut_pct": 0 },
  "sentiment": { "levels": {}, "idiosyncratic": 0, "matrix_cell": "…",
                 "divergences": [], "context": "…" },
  "sector_thesis": { "cagr_5y_est": 0, "drivers": [], "risks": [], "positioning": "…" },
  "external_thesis": null,
  "delta_vs_previous": null,
  "narrative_md": "…"
}
```
