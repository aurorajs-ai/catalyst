# Handoff: Módulo de Reportes (Catálogo maestro-detalle + Visor)

> Stack objetivo: **Angular + Spartan UI** (componentes shadcn/Radix sobre Tailwind).
> El archivo `Reportes.dc.html` es una **referencia de diseño en HTML/React** (solo para previsualizar el aspecto y el comportamiento). **No portar React ni los estilos inline literalmente**: recrear con los componentes Spartan/Tailwind del proyecto y sus tokens de tema. Ábrelo en el navegador para inspeccionar medidas, estados y microinteracciones en vivo.

## 0. Contexto
Módulo de **Reportes** de un back-office ("Aurora Catalyst"). Reportes pre-construidos por desarrolladores (agregaciones: sumatorios agrupados por dimensiones). El usuario de negocio **no crea** reportes; los abre, filtra y consulta. Cada reporte produce una tabla de datos agregados (dimensiones de texto + medidas numéricas).

Patrón: **maestro-detalle en una sola pantalla** — catálogo a la izquierda, visor del reporte a la derecha, sin navegar. **No** debe parecer un launchpad/grid de iconos: es un explorador de datos.

**Coherencia obligatoria con la pantalla de Roles** (misma app): misma cabecera de página, mismos márgenes, misma tabla de datos (contenedor, cabeceras, footer de paginación). Las dos capturas de referencia (Reportes y Roles) están descritas abajo; cuando dudes, **replica el patrón de Roles**.

---

## 1. Estructura general de la página (igual que Roles)
De fuera a dentro:

1. **Sidebar** (ya existe en la app — integrarse, no recrear): 248px, "Aurora / Catalyst" arriba, nav "Proyectos" + "Plataforma" (Reportes activo), footer con Soporte + usuario.
2. **Topbar** (~52px, borde inferior): botón toggle-panel a la izquierda, texto "Reportes", y a la derecha iconos de idioma / fullscreen / (tema) + toggle claro-oscuro.
3. **Área de contenido con padding** (`~22px 28px`): NO flush a los bordes. Contiene:
   - **Cabecera de página**: icono (bar-chart, 24px, stroke fuerte) + **"Reportes"** en 26px / weight ~720 / letter-spacing negativo. Idéntico patrón a "👥 Roles".
   - **Explorer**: fila flex con `gap: 18px`, dos columnas → **catálogo** (ancho fijo) + **visor** (flex:1). Ambas ocupan el alto restante (`min-height:0`), cada una con su propio scroll interno.

Desktop-first; ancho mínimo ~1180px (por debajo, scroll horizontal, no deformar).

---

## 2. ⭐ CATÁLOGO DE REPORTES (columna izquierda) — pieza clave
**Contenedor**: panel de ancho fijo **340px** (colapsable), `background: var(--panel)`, **borde 1px + border-radius 12px**, `overflow:hidden`, columna flex. Es UNA sola caja limpia — evitar el efecto "caja dentro de caja" (los ítems de la lista NO llevan borde ni card propia).

### 2.1 Cabecera del panel (flex:none, borde inferior 1px, padding ~14px)
- Fila: **"Catálogo de reportes"** (14px, weight 650) · a la derecha el **recuento** total (12px, muted, tabular-nums) · botón **colapsar** (icono panel-left-close, 28px, fantasma — sin borde, hover con `bg-accent`).
- Debajo: **buscador** (input, alto 34px, borde 1px, radius 8px, icono lupa) con placeholder "Buscar reporte…". Filtra en vivo por **nombre o categoría**.

### 2.2 Lista (scroll vertical, padding ~4px 10px)
Reportes **agrupados por categoría**. Sección **"Favoritos"** siempre arriba (un reporte puede salir en Favoritos y en su categoría).

**Encabezado de grupo** (padding ~0 6px 7px):
- punto cuadrado 7×7 radius 2 con el **color de la categoría** · nombre en **MAYÚSCULAS** (11px, weight 600, letter-spacing .05em, muted) · recuento del grupo (11px, muted2).

**Ítem de reporte** (esto es lo que había que arreglar — ahora es una **fila de lista**, no una card):
- Botón full-width, `display:flex; align-items:center; gap:10px`, padding `9px 10px`, **radius 8px**, **sin borde**.
- **Icono** 30×30, radius 8, fondo = color de categoría al **13% alpha**, glyph de gráfico (line-chart) en color de categoría.
- **Bloque de texto** (flex:1, min-width:0, columna, gap 2px):
  - **Nombre** (13.5px, weight 600, `fg`, truncado con ellipsis en una línea).
  - **Meta** (11.5px, muted2, tabular-nums, una línea, ellipsis): punto 6×6 con color de categoría + `"{nº filas} filas · {última actualización}"` (p.ej. "1.842 filas · hace 2 h").
- **Estrella de favorito** a la derecha (flex:none, 15px; hit-area con padding 3px + radius 6 + hover `bg-card-hover`). Rellena dorada `#f5b301` si favorito; contorno `muted2` si no. Click hace `stopPropagation` (togglea sin seleccionar el reporte).
- **Estados del ítem**:
  - hover → `background: var(--card-hover)`.
  - **seleccionado** → `background: var(--sel)` + **acento fino de 2px a la izquierda** vía `box-shadow: inset 2px 0 0 {color categoría}` (queda dentro del radius, no se sale). Sin cambio de borde.
  - **NO** transicionar `background` (el cambio de tema con variables deja el color anterior "pegado"); dejar el cambio instantáneo.

### 2.3 Hover card descriptiva (Spartan HoverCard)
Al pasar el ratón sobre un ítem, tras **~320ms**, popover flotante a la derecha (position fixed, 296px, radius 12, sombra fuerte, fade-up .14s): icono + nombre, badge de categoría, **descripción** (12.5px, muted, line-height 1.55), separador, y grid 2-col con **Frecuencia / Filas / Actualizado**. Se mantiene si el cursor entra en el popover; cierra ~160ms tras salir. Es la forma de mostrar la descripción larga sin recargar la fila.

### 2.4 Colapsado
Botón (topbar o cabecera del panel) → el panel pasa a un **rail de 52px**: botón expandir + etiqueta vertical "CATÁLOGO · {N}". El visor ocupa el ancho liberado. Implementar con `width` **+ `min-width` + `max-width`** (si no, el flex item no se encoge por `min-width:auto`). **No** animar el ancho con `transition` (la transición queda "running" y bloquea el reflow → no colapsa).

---

## 3. ⭐ CABECERA DEL REPORTE (parte superior del visor) — pieza clave
Va encima de la tabla, **sin caja** (flota sobre el contenido, igual que el título+toolbar flotan sobre la tabla en Roles). Dos filas:

### 3.1 Fila título + acciones (space-between, align-items:flex-start)
**Izquierda** (min-width:0):
- **Título del reporte** (20px, weight 680, letter-spacing negativo). En sistema es el id del cubo, p.ej. `reporting.iam.accounts-by-role (system)`.
- **Descripción** (13px, muted, line-height 1.5, max-width ~640px) justo debajo.
- **Fila de metadatos** (margin-top ~11px, flex wrap, gap `7px 16px`):
  - **badge de categoría** (pill: fondo color categoría 13% alpha, texto color categoría, 11.5px weight 600).
  - **frecuencia** (icono refresh 13px + texto muted 12.5px), p.ej. "Diaria".
  - **última actualización** (icono reloj + "Actualizado hace 2 h").
  - *(el propietario/responsable se retiró del diseño — no incluirlo).*

**Derecha** (flex:none, gap 8px):
- Botón **"Columnas"** (secundario: borde 1px, `bg-input`, icono columns) → dropdown con checkbox por columna (mostrar/ocultar; check azul `#2563eb`).
- Botón **"Exportar"** (primario: `bg-primary` / texto `primary-fg`, icono download) → dropdown "Exportar a CSV / a Excel / Copiar al portapapeles" → toast efímero (abajo-centro, ~1.9s).
- Ambos botones alto 34px, radius 8 — mismo estilo que los botones de la toolbar de Roles.

### 3.2 Barra de filtros (margin ~14px arriba y abajo, SIN borde inferior)
`flex` con gap 10px, wrap:
- Selector de **rango de fechas** (botón con icono calendario, "1 ene – 29 jun 2026", chevron).
- **Select de estado** (alto 34, borde 1px, chevron propio): "Todos los estados / Activos / Completados / Con incidencia".
- espaciador flexible.
- Botón **"Aplicar"** (secundario, icono filter) → dispara estado de carga ~750ms y repinta.

> Nota de coherencia: en Roles la toolbar es search + [Nuevo Rol][Filtros][Columnas][Exportar]. Aquí, al ser maestro-detalle, las acciones (Columnas/Exportar) van arriba-derecha de la cabecera del reporte y los filtros propios del reporte en su barra. Mantener **el mismo estilo de botón, alturas y radios** que Roles.

---

## 4. Tabla del visor (igual que la tabla de Roles)
**Contenedor**: caja `flex:1`, **borde 1px + radius 12px**, `overflow:hidden`, `background: var(--card)`, columna flex → zona scrollable (tabla) + footer fijo. Los estados vacío/carga/error/amplio viven **dentro** de esta caja (mantiene el marco).

**Tabla** (`width:100%; border-collapse:collapse`):
- **Columnas dinámicas** por reporte. **Dimensiones** (texto) a la **izquierda**; **medidas** (números) a la **derecha**, formateadas es-ES con separador de miles y unidad (€, %), `tabular-nums`.
- **Header** sticky (`top:0`), `background: var(--th)`, borde inferior 1px, 12px weight 600 muted, padding `11px 16px`. Cada cabecera es **ordenable** (click alterna asc/desc) y muestra el **icono doble-chevron** (chevrons-up-down, ~13px, muted2) — en las medidas el icono va a la izquierda del label (header alineado a la derecha). *(Como en Roles, el orden activo no se resalta fuerte; el doble-chevron es solo la señal de "ordenable".)*
- **Filas**: padding celda `11px 16px` (`8px 16px` en densidad compacta), 13.5px, borde inferior 1px, hover `bg-card-hover`. Medidas con weight 500 + tabular-nums.

**Footer de paginación (calcado de Roles)** — `space-between`, padding `10px 16px`, borde superior 1px, `background: var(--th)`:
- **Izquierda**: `"{total} fila(s)"` (12.5px muted, tabular-nums). *(Roles muestra "0 de N fila(s) seleccionada(s)" porque su tabla tiene selección; aquí la tabla es de solo lectura, así que basta el total — misma posición y ritmo visual.)*
- **Derecha** (gap 16px): "Filas por página" + **select** (10/25/50/100, default **50**, alto 30, radius 7) · "Página x de y" · **4 botones** de navegación 30×30 radius 7: primera « / anterior ‹ / siguiente › / última » (deshabilitados en extremos: muted2, opacity ~.45).

---

## 5. Estados (todos dentro del marco de la tabla)
1. **Normal**: catálogo + reporte abierto con tabla.
2. **Sin selección**: panel derecho con prompt centrado "Selecciona un reporte" (icono + texto). No hay caja de tabla.
3. **Cargando**: skeleton (cabecera + ~8 filas con shimmer 1.4s). Se activa al pulsar Aplicar/Reintentar (~750ms).
4. **Resultado demasiado amplio**: bloque centrado (icono ámbar) "Resultado demasiado amplio" + explicación del límite (50.000 filas) + botones "Añadir filtro" / "Agrupar más".
5. **Error de ejecución**: bloque centrado (icono rojo) "No se pudo ejecutar el reporte" + code `ERR_QUERY_TIMEOUT · 504` + "Reintentar".
6. **Sin acceso**: catálogo vacío ("Sin reportes disponibles / contacta con un administrador") y panel derecho con icono candado.

> El control flotante "Estado (demo)" abajo-derecha del prototipo es **solo para la demo** — no va en producción. En real cada estado deriva del resultado de la petición (idle/loading/ok/too-large/error/403) y de si hay reporte seleccionado.

---

## 6. Estado (referencia)
`selectedId` (o null → "sin selección") · `query` · `favorites: Set` · `sortKey`/`sortDir` · `page` · `rowsPerPage` (10/25/50/100, def 50) · `hidden: Set` (columnas ocultas) · `statusFilter` · `listCollapsed` · `hoverId` (+ posición) · UI: `colMenuOpen`/`exportOpen`/`toast` · tema. En real, por reporte: esquema de columnas (dimensión vs medida con formato) + filas agregadas provistas por el backend.

## 7. Design tokens
**Colores de categoría (intencionales, ambos temas):** Ventas `#f97316` · Finanzas `#16a34a` · RRHH `#8b5cf6` · Operaciones `#3b82f6` · Marketing `#ec4899` · System/genérico gris `#71717a`. Favorito/estrella `#f5b301`. Tints = mismo color al **13% alpha**. Check de columnas `#2563eb`. Estados: ámbar `#f59e0b`, rojo `#ef4444`, verde toast `#22c55e`.

**Neutros — mapear a los tokens del tema Spartan del proyecto** (`bg-background`, `bg-card`, `bg-muted`, `text-foreground`, `text-muted-foreground`, `border`, etc.). Valores de referencia del prototipo:
- **Claro**: bg `#fff`, panel `#fafafa`/`#fbfbfc`, card `#fff`, hover/accent `#f4f4f5`, sel `#f4f4f5`, border `#e6e6e9`, border-strong `#d4d4d8`, fg `#0a0a0b`, muted `#52525b`, muted2 `#a1a1aa`, primary `#18181b` / primary-fg `#fafafa`, th `#fafafa`.
- **Oscuro**: bg `#0a0a0a`, sidebar `#000`, panel `#0c0c0d`, card `#161618`, hover/accent/sel `#1c1c1f`, border `#27272a`, border-strong `#3f3f46`, fg `#fafafa`, muted `#a1a1aa`, muted2 `#6e6e78`, primary `#fafafa` / primary-fg `#0a0a0a`, th `#141416`.

> El prototipo tiene un tweak **"Esquema de superficie"** (Plano / Sutil / Contraste) que escalona el fondo de sidebar → catálogo → visor para probar contraste entre zonas. En Angular = variantes de los tokens de fondo de cada zona; elige un nivel y fíjalo. Otros tweaks: tema inicial, densidad (cómoda/compacta → padding de fila y celda), mostrar/ocultar sección Favoritos.

**Tipografía**: system-ui. Título de página 26/720; título de reporte 20/680; nombres de lista 13.5/600; cuerpo 13–14; meta 11.5–12.5; etiquetas mayúsculas 11/600 (.05em). Números con `tabular-nums`.
**Radius**: cajas/panel/tabla 12; inputs/botones/ítems 7–8; pills 999; iconos 8. **Padding**: contenido de página 22×28; panel 14; celda 11×16.
**Sombras**: menús `0 12px 32px rgba(0,0,0,.18)`; hover card `0 16px 44px rgba(0,0,0,.28)`; toast `0 12px 32px rgba(0,0,0,.22)`.

## 8. Assets
- **Iconos**: SVG estilo **Lucide** (stroke). Usar la librería del proyecto (lucide-angular). Necesarios: bar-chart, line-chart, search, star, clock, refresh-cw, columns, download, calendar, filter, chevrons-up-down (orden), chevron-left/right + chevrons-left/right (paginación), panel-left(-close), sun, moon, alert-triangle, x-circle, lock, check.
- **Logo de marca**: placeholder; usar el real de Aurora Catalyst.
- **Datos**: el prototipo genera datos deterministas de ejemplo (12 reportes en 5 categorías + esquemas variados). En producción vienen del backend.

## 9. Archivos
- `Reportes.dc.html` — prototipo completo (shell + cabecera de página + catálogo maestro + visor con cabecera/filtros/tabla/footer + 6 estados + claro/oscuro + colapsar + hover card + tweaks). La lógica (esquemas, generación de datos, formateo es-ES, orden/paginación, theming) está en la clase `Component` al final; el markup arriba.
