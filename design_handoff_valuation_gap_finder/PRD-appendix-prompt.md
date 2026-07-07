# Prompt de diseño — Valuation Gap Finder (Apéndice A del PRD v1.1)

> Brief original que definió este trabajo. Se conserva como referencia de requisitos.

Diseñar los WIDGETS y COMPONENTES DE DOMINIO de "Valuation Gap Finder" sobre el shell existente de Aurora Catalyst (que ya aporta: navegación, autenticación, permisos, motor de reportes y un sistema de dashboard con widgets de KPIs, gráficas y tablas). NO diseñar el shell: diseñar lo que vive dentro.

## Stack obligatorio
- Angular 22+ con Spartan UI (puerto de shadcn/ui para Angular): EXCLUSIVAMENTE componentes helm (hlm-*): hlm-card, hlm-table, hlm-tabs, hlm-badge, hlm-button, hlm-dialog, hlm-sheet, hlm-command, hlm-toast/sonner, hlm-skeleton, hlm-select, hlm-input, hlm-switch, hlm-tooltip, hlm-alert, hlm-progress. Verificar disponibilidad contra el registry del MCP spartan-ng-mcp antes de usar.
- Tailwind v4 con variables CSS de tema (multi-tema existente, claro/oscuro): NO inventar hex; tokens semánticos (background, foreground, card, muted, accent, destructive, border, ring, chart-1..5).
- Gráficas: Unovis o ECharts theme-aware (tokens chart-*).
- Sans del tema para UI; MONOESPACIADA para todo dato numérico, decimales alineados.

## Principios
1. Densidad calmada; jerarquía por tipografía y espaciado.
2. Color = semántica financiera y nada más: verde=infravalorado/positivo, rojo=sobrevalorado/negativo, ámbar=advertencia, neutro=sin señal.
3. Todo número relevante: hover=fórmula/origen, click=drill-down; badge de fuente y timestamp (trazabilidad visible).
4. "Sin dato" es un estado de primera clase, jamás un cero.
5. hlm-command como lanzador global de teclado.

## Vistas (con estados: cargando, vacío, error, degradado)
- V1 Bandeja de triaje: ideas/alertas priorizadas con pre-screen inline y badge de origen; acciones descartar-con-motivo / estudiar. Triaje en <10 min.
- V2 Lanzar estudio: validación de ticker, aviso de estudio reciente, chips de peers editables (descartados con strikethrough+motivo), nota de origen, stepper de progreso del pipeline.
- V3 Informe: cabecera-veredicto (escala de 5 posiciones, rango bear/base/bull con precio posicionado, semáforo de deuda, 3 percentiles de sentimiento); secciones de la plantilla; matriz de sentimiento 3x3 con celda activa; delta vs anterior con atribución. (Se renderiza vía motor de reportes de Catalyst sobre full_report.)
- V4 Evolución del ticker: estudios sobre el precio; anotaciones de earnings y decisiones; comparador entre dos estudios.
- V5 Decisiones y watchlist: FLUJO DE DECISIÓN de tres desenlaces (descartar con categoría+comentario obligatorio / esperar con rango de interés o motivo de timing / entrar con precio y cantidad); tarjetas de watchlist con rango vs precio actual y kill criteria por estado; posiciones abiertas con P/L latente y kill criteria vigilados; cierre con taxonomía de salida.
- V6 Post-mortem: coste de omisión de descartes (por categoría de motivo), eficacia de esperas (rangos alcanzados vs escapados), P/L y ALFA vs benchmark dual de posiciones, retorno post-venta, hit-rate por cubo del baremo. Es la vista "espejo del analista": diseñarla honesta, no complaciente.
- V7 Costes de IA: acumulado mensual apilado por proveedor/modelo, desglose por tarea, presupuesto con umbral, selector tarea→proveedor/modelo editable.
- V8 Salud del sistema: fuentes (registry + healthchecks), crons, backups (último dump + último restore verificado), disco.
- V9 Backtesting: monotonía de cubos (retorno medio por veredicto), spread por subperíodos, comparativa entre engine_versions.

## Entregables
1. Sistema de composición de widgets dentro del dashboard de Catalyst (tamaños, densidades, grid).
2. Mockup de cada vista con anotaciones de componentes hlm-* y widgets Catalyst usados.
3. Inventario de componentes de dominio a crear: VerdictScale, FairValueRange, SentimentMatrix, KillCriteriaCard, TraceableNumber, SourceBadge, PipelineStepper, DecisionFlow (3 desenlaces), InterestRangeInput, ExitReasonPicker, OmissionCostCard, AlphaBadge — con props y estados.
4. Guía de dataviz: líneas 10y, barras apiladas (costes), slope/bump (cuota), dot-range (bear/base/bull), diana de monotonía (backtesting); color con chart-*.

Idioma UI: español. Formatos es-ES. Divisa de comparación siempre indicada.
