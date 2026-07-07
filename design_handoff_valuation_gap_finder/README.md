# Handoff: Valuation Gap Finder — widgets y vistas sobre Aurora Catalyst

## Overview
Prototipo de las 9 vistas del módulo **Valuation Gap Finder** (herramienta de análisis de valoración de acciones para un único analista), diseñado para vivir **dentro del shell existente de Aurora Catalyst**. El shell (navegación, auth, permisos, motor de reportes, sistema de dashboard) ya existe en el producto real: lo entregable son los **widgets y componentes de dominio** que viven dentro.

Idioma UI: **español**, formatos **es-ES**, divisa siempre indicada.

## About the Design Files
Los archivos de este paquete son **referencias de diseño creadas en HTML** — prototipos que muestran el aspecto y comportamiento previstos, **no código de producción para copiar**. La tarea es **recrear estos diseños en el codebase real**: Angular 22+ con **spartan-ng** (componentes `hlm-*`), Tailwind v4 con variables CSS de tema, y ECharts/Unovis para gráficas. El prototipo usa una recreación React del design system solo como vehículo de render; ignora esa mecánica y quédate con el resultado visual y de interacción.

Antes de usar cualquier `hlm-*`, **verificar disponibilidad contra el registry del MCP `spartan-ng-mcp`** (`registry.json`), que es la fuente de verdad del inventario.

## Fidelity
**Alta fidelidad (hifi) en lo visual, primera pasada en densidad.** Colores, tipografía, espaciado, estados e interacciones son los finales (tokens del design system, nunca hex inventados). La densidad es deliberadamente "cómoda"; está previsto compactar V1 y V5 tras validar el flujo. Las variaciones 2–3 de componentes clave (VerdictScale, FairValueRange, DecisionFlow) quedaron pendientes de una siguiente ronda.

## Design system y tokens
Todo se estila con los **tokens semánticos de Aurora Catalyst** (tema neutral, claro/oscuro): `--background`, `--foreground`, `--card`, `--muted`, `--muted-foreground`, `--border`, `--ring`, `--primary`, `--destructive`, `--success`, `--warning`, `--chart-1..5`, `--sidebar*`, `--radius-*`, `--shadow-*`. **No hay ningún color hardcodeado**; los tintes suaves se hacen con `color-mix(in oklch, var(--token) N%, transparent)`.

Reglas de color (obligatorias):
- Verde (`--success`) = infravalorado / positivo. Rojo (`--destructive`) = sobrevalorado / negativo. Ámbar (`--warning`) = advertencia / degradado. Neutro = sin señal.
- El color **solo** transmite semántica financiera. Series no semánticas usan la rampa `--chart-1..5`.

Tipografía: Inter (`--font-sans`) para UI, **JetBrains Mono (`--font-mono`) para TODO dato numérico** con `font-variant-numeric: tabular-nums`. Cuerpo 14px; títulos de página 30px/700 tracking -0.02em; stats grandes 28–32px/700 mono.

Layout del shell (ya existe en el producto, incluido solo como contexto):
- Shell "inset": viewport pintado `var(--sidebar)`; sidebar de 256px **sin bordes** (sin border-right; footer de usuario sin border-top); contenido como tarjeta flotante `margin: 8px 8px 8px 0; border-radius: var(--radius-xl); box-shadow: var(--shadow-sm); background: var(--background)`.
- Header de 64px dentro de la tarjeta (trigger + separador vertical + breadcrumb), sin borde inferior. Padding de contenido ≈ 12px arriba / 28px lados.

Composición de widgets en el dashboard de Catalyst:
- Grid de 12 columnas, gutter 16px. Tamaños: S (4 col, stat), M (6 col), L (8 col, chart), XL (12 col, tabla/cabecera-veredicto).
- Densidades: cómoda (padding 20–24px, filas 48px) por defecto; compacta (16px, filas 40px) solo para tablas largas.
- Tarjetas: `border-radius: var(--radius-xl)` + anillo hairline `0 0 0 1px color-mix(in oklch, var(--foreground) 10%, transparent)` + `var(--shadow-xs)`.

## Estados (todo widget declara los 5)
1. **Normal.**
2. **Cargando** — `hlm-skeleton` con la silueta del contenido real.
3. **Vacío** — patrón empty con título, descripción y una acción (`hlm-button` outline).
4. **Error** — `hlm-alert` destructive + botones «Reintentar» y «Ver salud del sistema».
5. **Degradado** — banner ámbar (fuente caída + timestamp) y los campos afectados como chip «sin dato».

**«Sin dato» es un estado de primera clase**: chip `— sin dato` (fondo `--muted`, píldora), jamás un cero ni celda vacía.

En el prototipo el conmutador «Estado de datos» del header (control solo-prototipo, no implementar) permite ver los 5 estados de cada vista.

## Trazabilidad (transversal)
- Todo número relevante es un **TraceableNumber**: subrayado punteado, hover = fórmula + fuente + timestamp (tooltip), click = drill-down.
- Cada bloque lleva **SourceBadge**: chip mono «fuente · timestamp» (ej. `FMP · 04/07 22:10`).

## Screens / Views

### V1 · Bandeja de triaje
- Propósito: triaje de ideas/alertas en < 10 min.
- Barra superior: contador «N pendientes · triaje estimado ~X min» + select de origen + botón Refrescar.
- Tabla XL (grid `40px 200px 150px 1fr 130px`): **acciones en la PRIMERA columna** como botón ⋯ (horizontal) que abre dropdown (`RowActions` / `hlm-dropdown`): label con el ticker, «Estudiar» (icono lupa), separador, «Descartar…» (rojo, icono papelera). Filas descartadas: opacidad .55, chip «Descartada · categoría» junto al ticker, menú con «Restaurar».
- Columnas: Idea (ticker mono + divisa + nombre muted), Origen (badge Screener/Alerta/Manual + timestamp mono), Pre-screen inline (PER, FCF yield — TraceableNumbers —, semáforo de deuda con punto de color + etiqueta), Prioridad (número mono + microbarra de progreso `--primary`).
- Descartar abre un panel inline bajo la fila (fondo `--muted`): select de categoría (obligatoria: Demasiado cara / No entiendo el negocio / Foso débil / Deuda excesiva / Timing macro) + input de comentario + Confirmar (deshabilitado hasta completar) + Cancelar.
- Pie: nota de que el descarte alimenta el coste de omisión (enlace a V6).

### V2 · Lanzar estudio
- Dos tarjetas lado a lado (`minmax(380px,520px) 1fr`).
- Izquierda — formulario: input de ticker con validación en vivo (✓ verde «Ticker válido — nombre · mercado · divisa» / ✗ roja «No se reconoce…»); aviso ámbar si hay estudio reciente («Ya existe un estudio de hace 12 días» + enlace al informe); chips de peers editables (pill mono; descartado = tachado + motivo en tooltip + icono restaurar; «+ añadir» punteado); textarea «Nota de origen»; botones Lanzar estudio / Cancelar.
- Derecha — **PipelineStepper** vertical de 6 pasos (Datos fundamentales → Peers → Modelo de valoración → Sentimiento → Informe → Control de calidad), cada uno con detalle muted; estados done (check, fondo primary) / active (spinner, anillo ring) / pending (número mono, fondo muted); barra `hlm-progress` agregada; al completar, confirmación verde + botón «Ver informe».
- En el prototipo el pipeline avanza 1 paso/segundo al pulsar Lanzar (simulación).

### V3 · Informe (cabecera-veredicto)
- Cabecera XL: ticker mono 20px + nombre + badges (divisa, «fecha · engine vX.X», SourceBadge) + botones Evolución / Exportar. Grid `1.1fr 1.5fr 1fr`:
  - **VerdictScale**: 5 barras (escala Muy sobrevalorada → Muy infravalorada); la activa más alta (26px vs 10px) y coloreada semánticamente, resto `--muted`. Debajo veredicto 20px/700 en su color + margen de seguridad como TraceableNumber.
  - **FairValueRange**: pista con gradiente destructive→muted→success (25–30% opacidad); dots bear/base/bull (anillo 3px: rojo/foreground/verde) con valores mono debajo; línea vertical `--primary` 2px = precio actual con etiqueta encima; fila de upside «bear −19,4 % · base +22,0 % · bull +53,6 % · divisa: EUR».
  - Deuda: semáforo de 3 puntos + ratio mono TraceableNumber («−0,4x caja neta»).
  - Sentimiento: 3 microbarras (Corto 1m / Medio 6m / Largo 24m) con percentil `pNN` mono; degradado ⇒ una fila «sin dato».
- Fila inferior `1.2fr 1fr`: lista de secciones del informe (renderiza el motor de reportes de Catalyst sobre `full_report`) con contador de palabras; **SentimentMatrix** 3×3 (filas Sobrevalorada/En precio/Infravalorada × columnas Negativo/Neutro/Positivo; celda activa: tinte success 18% + borde success + ticker en 700; nota «zona contrarian»); tarjeta **Δ vs estudio anterior** con atribución por driver (label + delta € mono coloreado por signo).

### V4 · Evolución del ticker
- Chart L: línea de precio 10 años (ECharts; serie `--chart-2`, área 8%, sin símbolos) con markPoints: estudios (círculo 9px, color del veredicto, etiqueta S1–S4 mono), decisiones (rombo, `--foreground`, «Entrada»), earnings (punto 5px muted sin etiqueta). Leyenda propia arriba a la derecha. Escalonar etiquetas (top/bottom/right) para evitar colisiones; grid con margen derecho ≥44px.
- Comparador: dos selects de estudio + tabla `160px 1fr 1fr 120px` (Veredicto, Valor base, Rango bear–bull, Precio en la fecha, Sentimiento) con columna Δ mono coloreada por signo.

### V5 · Decisiones y watchlist
- **DecisionFlow** (tarjeta XL): contexto del informe + 3 tarjetas-botón excluyentes (Descartar / Esperar / Entrar — esta última con label verde). La elegida: fondo `--muted` + borde `--ring`. Cada rama abre un panel inline con campos obligatorios:
  - Descartar: categoría (select) + comentario (input) obligatorios.
  - Esperar: rango de interés mín–máx **o** motivo de timing (InterestRangeInput).
  - Entrar: precio + cantidad; nota «los kill criteria pasan a vigilancia automática».
  - Confirmar deshabilitado hasta validar; al confirmar, línea de confirmación verde (en producción: `hlm-toast`).
- **WatchlistCard** (grid auto-fit minmax(300px,1fr)): ticker + días en espera + badge «En rango» (verde) / «Fuera de rango» (muted); mini-pista con banda del rango (success 45%) + marcador de precio `--primary` + etiqueta mono; fila «rango X–Y € / distancia»; **KillCriteriaCard** compacta (punto verde=ok / ámbar=alerta + texto).
- Posiciones abiertas (tabla XL): ticker, entrada (precio × uds mono), actual, P/L latente (% 600 coloreado + absoluto muted), kill criteria (punto + resumen), botón «Cerrar posición» → panel inline con **ExitReasonPicker** (taxonomía cerrada: Tesis cumplida / Kill criteria activado / Mejor oportunidad / Error de tesis reconocido / Necesidad de liquidez) + Confirmar/Cancelar.

### V6 · Post-mortem («espejo del analista» — honesto, no complaciente)
- Fila 1 `1.3fr 1fr 1fr`: **OmissionCostCard** (barras horizontales ECharts: retorno 12m post-descarte por categoría; rojo = te costó, verde = descarte acertado; etiquetas mono con signo); Eficacia de esperas (stat 5/9 + desglose alcanzados-ejecutados / alcanzados-sin-ejecutar (ámbar) / escapados al alza (rojo) + nota cruda «2 veces llegó tu precio y no entraste»); P/L y alfa (stat +8,7 % verde + **AlphaBadge** contra benchmark dual: S&P 500 TR (EUR) y MSCI World (EUR), en pp, siempre nombrando benchmark y divisa + caveat de muestra pequeña).
- Fila 2 `1fr 1.3fr`: Retorno post-venta 90 días (stat + lectura honesta); Hit-rate por cubo del baremo (5 microbarras con % y n; color: ≥60 verde, ≥50 chart-2, <50 ámbar).

### V7 · Costes de IA
- Fila de 3 stats S: gasto del mes (mono grande, «de X € presupuestados»), coste medio por estudio (+delta verde vs mes anterior), presupuesto con `hlm-progress` + **marcador de umbral al 80%** (línea ámbar sobre la barra) y campana de aviso.
- Fila `1.3fr 1fr`: barras apiladas mensuales por proveedor (ECharts, `--chart-1..5`, leyenda arriba, tooltip con €); selector **tarea → proveedor/modelo** editable (4 tareas, cada una con coste mensual + unitario mono y un select de modelo; «el cambio aplica a los estudios siguientes»).

### V8 · Salud del sistema
- Grid `1.4fr 1fr`. Izquierda: tabla de fuentes (nombre + tipo, último check, latencia mono, badge Éxito/Degradado/Caído con punto); tabla de crons (nombre, expresión cron mono, última ejecución, badge). Derecha: tarjeta Backups (último dump con fecha/tamaño + **último restore verificado** + nota «Un backup sin restore verificado no cuenta como backup»); tarjeta Disco (`hlm-progress` + «48,6 / 80 GB · 61 %»).
- En modo degradado la fuente caída pasa a «Caído», check antiguo, latencia «—».

### V9 · Backtesting
- Grid `1.3fr 1fr`. Izquierda: **diana de monotonía** — barras por cubo de veredicto (ECharts; rampa destructive→muted→success; valores mono encima; badge «Monotónica» verde junto al título — si no lo es, badge rojo «No monotónica»; metadatos `engine v1.3 · n = 240 · 2016–2026`).
- Derecha: Spread Q5−Q1 por subperíodo (microbarras + valor pp mono + lectura «2020–22 se comprime…»); Comparativa de engine_versions (tabla v1.2 vs v1.3: monotonía, spread, hit-rate, n; la mejor en verde 600; badge «v1.3 en producción desde…»).

## Interactions & Behavior
- **⌘K / Ctrl+K** abre el lanzador global (`hlm-command`): input de búsqueda + lista de vistas filtrable; Esc cierra; clic fuera cierra. Overlay `oklch(0 0 0 / .45)`, panel 520px radius-xl shadow-lg.
- Navegación entre vistas por sidebar, comando, y enlaces cruzados (triaje→V2/V6, informe→V4, aviso V2→V3, post-mortem→V9).
- Transiciones 120–180ms ease; fade-in de vista 180ms (opacity + translateY 4px). Sin animación decorativa.
- Hover de fila = wash `--muted`; focus = ring 3px `--ring`; disabled = 50% opacidad.
- Validaciones: todos los «Confirmar» deshabilitados hasta que su rama esté completa (ver V1/V5).
- ECharts: re-renderizar al cambiar tema (los tokens hay que resolverlos a valores computados en runtime; canvas no lee `var()`). Resize on window resize.

## State Management
- `view` (v1–v9), `estadoDatos` (normal/cargando/vacío/error/degradado — en producción derivado de las queries, no un switch).
- V1: set de descartes {id → categoría}, fila en edición de descarte, categoría/comentario.
- V2: ticker, validez, peers activos/descartados {ticker → motivo}, paso del pipeline (−1 = sin lanzar, 0–5, 6 = completo).
- V4: par de estudios seleccionados.
- V5: rama de decisión elegida, campos por rama, posición cerrándose, motivo de salida, cierres {id → motivo}.
- Datos: estudios (`full_report`), decisiones, watchlist, posiciones, telemetría — vía servicios de Catalyst.

## Design Tokens
Sin valores absolutos propios: todo sale de `styles.css`/`tokens/` del design system (OKLCH, tema neutral + `.dark`). Claves usadas: colores semánticos + `--chart-1..5` + `--sidebar*`; radios `--radius-sm/md/lg/xl` (6/8/12/14px); sombras `--shadow-xs/sm/lg`; tipos `--text-xs/sm/lg/3xl`; fuentes `--font-sans` (Inter) / `--font-mono` (JetBrains Mono).

## Assets
- Iconos: **Lucide** (2px stroke, 16–18px). Nombres usados: inbox, rocket, file-chart-column, chart-line, list-checks, history, coins, activity, flask-conical, search, command, panel-left, ellipsis (⋯ de RowActions), circle-check, circle-x, clock-alert, triangle-alert, loader-circle, check, chevron-right, archive-x, clock, log-in, database-backup, shield-check, bell, x, rotate-ccw.
- Sin imágenes raster ni logos nuevos. Sin emoji.

## Capturas
En `capturas/` hay una imagen por vista (estado normal, tema claro, 1440px aprox.). Son referencia visual; ante discrepancia con el prototipo HTML, manda el HTML.

## Files
- `Valuation Gap Finder.dc.html` — prototipo navegable (9 vistas + estados + ⌘K + gráficas ECharts). Abrir en navegador.
- `Anotaciones y componentes.dc.html` — mapa vista→hlm-*, inventario de 12 componentes de dominio (props/estados) y guía de dataviz. **Leer junto con este README.**
- `PRD-appendix-prompt.md` — el brief original (Apéndice A del PRD v1.1).
- `capturas/01..09-*.png` — captura de cada vista V1–V9.
- Design system: los prototipos referencian `_ds/aurora-catalyst-design-system-.../` (tokens + bundle). Para verlos renderizados hace falta esa carpeta en la misma raíz; en el producto real equivale al spartan-ng + `styles.css` multi-tema ya existentes.

## Inventario de componentes de dominio (resumen — detalle en «Anotaciones y componentes»)
VerdictScale · FairValueRange · SentimentMatrix · TraceableNumber · SourceBadge · PipelineStepper · DecisionFlow · InterestRangeInput · KillCriteriaCard · ExitReasonPicker · OmissionCostCard · AlphaBadge (+ DebtTrafficLight, PriceStudyChart, StudyComparator, WatchlistCard, TaskModelSelector, MonotonicityChart como composiciones de vista).
