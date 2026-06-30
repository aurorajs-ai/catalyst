# Handoff: Módulo de Reportes (Catálogo maestro-detalle + Visor)

## Overview
Módulo de **Reportes** para una aplicación de administración empresarial (back-office), parte de la plataforma "Aurora Catalyst". Permite a un usuario de negocio **explorar y consultar** reportes pre-construidos (agregaciones de datos: sumatorios agrupados por dimensiones). El usuario no crea reportes; los abre, filtra y consulta. Cada reporte produce una tabla de datos agregados (dimensiones de texto + medidas numéricas).

El patrón principal es **maestro-detalle en una sola pantalla**: a la izquierda el catálogo de reportes (agrupado por categoría + favoritos), a la derecha el visor del reporte seleccionado (metadatos + filtros + tabla), sin navegar a otra pantalla. Explícitamente **no** debe parecer un "launchpad" / grid de iconos: es un explorador de datos, denso e informativo.

## About the Design Files
El archivo `Reportes.dc.html` de este paquete es una **referencia de diseño creada en HTML/React** — un prototipo que muestra el aspecto y el comportamiento deseados, **no código de producción para copiar tal cual**.

El stack objetivo del usuario es **Angular + Spartan UI** (componentes basados en shadcn/Radix sobre Tailwind). La tarea es **recrear este diseño en ese entorno**, usando los componentes Spartan/Tailwind ya existentes (Card, Input, Button, Select, Table, Badge, HoverCard, Skeleton, Tabs, Tooltip, etc.) y los patrones del proyecto. El prototipo está hecho con React + estilos inline solo como vehículo de previsualización; **no** se debe portar React ni los estilos inline literalmente.

> Nota: el prototipo usa CSS custom properties (`--bg`, `--fg`, `--border`…) definidas en JS para el theming claro/oscuro. En Angular/Tailwind esto se mapea a los tokens del tema de Spartan (`bg-background`, `text-foreground`, `border-border`, `text-muted-foreground`, etc.), no a estas variables concretas.

## Fidelity
**Alta fidelidad (hifi)** en layout, jerarquía, espaciado, estados e interacciones. Los colores neutros y la tipografía deben mapearse a los **tokens del design system del proyecto (Spartan/Tailwind)**, no a los hex exactos del prototipo (que son una aproximación de la paleta neutral zinc de shadcn). Los **colores de categoría** sí son intencionales (ver Design Tokens). Reproducir la estructura, densidad y comportamiento con fidelidad.

## Screens / Views

### 1. Shell de la aplicación
- **Layout**: fila flex a pantalla completa (`height: 100vh`), ancho mínimo ~1180px (desktop-first; por debajo hace scroll horizontal).
  - **Sidebar** fijo a la izquierda, 248px, borde derecho 1px. Cabecera de marca (logo 36px + "Aurora / Catalyst"), nav con secciones "Proyectos" y "Plataforma" (HUB > Launchpad, Aplicaciones, **Reportes** activo), footer con Soporte + usuario. *Este sidebar ya existe en la app del usuario; integrarse en él, no recrearlo.*
  - **Main** a la derecha: topbar 52px (botón toggle de listado, breadcrumb "Reportes", a la derecha iconos de idioma/fullscreen y **toggle de tema claro/oscuro**) + el explorador maestro-detalle ocupando el resto.

### 2. Panel maestro — Catálogo de reportes (izquierda)
- **Layout**: columna flex, 376px de ancho fijo (colapsable, ver Interacciones). Fondo = superficie de panel (ligeramente distinta del fondo principal), borde derecho 1px.
  - **Cabecera** (padding 18px): título "Catálogo de reportes" (19px, weight 680) + badge con el recuento total (pill con borde) + botón colapsar (icono panel, 30px). Subtítulo muted 13px. **Buscador**: input con icono de lupa, alto 36px, borde 1px, radius 8px. Filtra por nombre o categoría (no por responsable).
  - **Lista** (scroll vertical, padding 10px): reportes **agrupados por categoría**. Encabezado de grupo = punto de color de categoría (7×7, radius 2) + nombre en mayúsculas 11px weight 600 + recuento. Sección **"Favoritos"** arriba del todo (punto dorado) con los reportes marcados; un mismo reporte puede aparecer en Favoritos y en su categoría.
  - **Card de reporte** (botón, padding 9–10px, radius 10px, borde transparente; hover = fondo `card-hover`; seleccionado = fondo `sel` + borde `border-strong` + barra de acento izquierda de 3px con el color de la categoría vía `box-shadow: inset 3px 0 0 <color>`):
    - Fila 1: icono 28px (cuadrado redondeado, fondo = color categoría al 13% alpha, glyph de gráfico de barras en color categoría) + **nombre** (13.5px, weight 600, truncado con ellipsis) + **estrella de favorito** (15px; rellena dorada `#f5b301` si favorito, contorno `muted2` si no; click hace stopPropagation y togglea sin seleccionar).
    - Fila 2 (sangrada 33px): **badge de categoría** (pill, fondo color categoría 13% alpha, texto color categoría, 11px weight 600).
    - Fila 3 (sangrada 33px): badge **nº de filas** (icono tabla + "1.842 filas", tabular-nums, muted2 11.5px) + badge **última actualización** (icono reloj + "hace 2 h").
  - **Hover card** (estilo Spartan HoverCard): al pasar el ratón sobre una card, tras ~320ms aparece un popover flotante (position fixed, 296px, radius 12, sombra fuerte, fade-up 0.14s) a la derecha de la card con: icono + nombre, badge de categoría, **descripción** (12.5px line-height 1.55 muted), separador, y grid 2-col de metadatos: Frecuencia, Filas, Actualizado. Se mantiene abierto si el ratón entra en el popover; cierra ~160ms tras salir. Esta es la forma de mostrar la descripción sin recargar la card.

### 3. Panel detalle — Visor de reporte (derecha)
- **Layout**: columna flex, flex:1, fondo principal.
  - **Cabecera del visor** (padding 18px 24px): fila superior con, a la izquierda, **título** (20px weight 680) + **descripción** (13px muted, max 640px) + fila de metadatos (badge categoría, frecuencia con icono refresh, "Actualizado hace 2 h" con icono reloj); a la derecha, botones **"Columnas"** (con icono) y **"Exportar"** (primary). Debajo, **barra de filtros** (borde inferior): selector de rango de fechas (botón con icono calendario "1 ene – 29 jun 2026"), select de estado, espaciador, y botón **"Aplicar"**.
  - **Tabla de datos** (scroll, ancho 100%, border-collapse):
    - **Columnas dinámicas**: cada reporte tiene columnas distintas según su esquema.
    - **Dimensiones** (texto) alineadas a la **izquierda**; **medidas** (números) a la **derecha**, formateadas con separador de miles es-ES y unidad (€, %), tabular-nums.
    - **Header** sticky (top 0), fondo `th`, borde inferior; **ordenable** por columna al hacer click (indicador ↑/↓). Padding celda 10–14px, fila con hover `card-hover`, borde inferior 1px.
    - **Paginación**: 8 filas por página. Footer (borde superior): "Mostrando 1–8 de 56 filas" + "Página x de y" + botones prev/next (deshabilitados en extremos, opacity .5).
  - **Menú "Columnas"**: dropdown (radius 10, sombra) con checkbox por columna para mostrar/ocultar (check azul `#2563eb`).
  - **Menú "Exportar"**: dropdown con "Exportar a CSV", "Exportar a Excel", "Copiar al portapapeles" → muestran un **toast** (abajo centro, 1.9s).

## Estados a representar
1. **Normal poblado**: catálogo con categorías + un reporte abierto con su tabla.
2. **Sin selección**: ningún reporte elegido → panel derecho con prompt centrado "Selecciona un reporte" (icono + texto).
3. **Cargando**: skeleton de la tabla (cabecera + ~8 filas con shimmer animado). Se activa al pulsar "Aplicar"/"Reintentar" durante ~750ms.
4. **Resultado demasiado amplio**: banner centrado (icono ámbar) "Resultado demasiado amplio" + explicación del límite (50.000 filas) + botones "Añadir filtro" / "Agrupar más". (Los reportes tienen tope de filas.)
5. **Error de ejecución**: banner centrado (icono rojo) "No se pudo ejecutar el reporte" + código `ERR_QUERY_TIMEOUT · 504` + botón "Reintentar".
6. **Sin acceso / sin permiso**: catálogo vacío con mensaje "Sin reportes disponibles / contacta con un administrador" y panel derecho equivalente con icono de candado.

> En el prototipo estos estados se conmutan con un control flotante "Estado (demo)" abajo a la derecha — **eso es solo para la demo**, no forma parte del producto. En la implementación real, cada estado deriva del resultado de la petición (loading / ok / too-large / error / 403) y de si hay reporte seleccionado.

## Interactions & Behavior
- **Seleccionar reporte**: click en la card → se carga en el panel derecho; resetea orden y página.
- **Favorito**: click en la estrella (stopPropagation) togglea; los favoritos aparecen en la sección superior.
- **Buscar**: filtra la lista en vivo por nombre/categoría; sin resultados → "Sin resultados para «…»".
- **Colapsar listado**: botón en la cabecera del panel y en la topbar. Colapsado → el panel maestro pasa a un **rail de 54px** (botón expandir + etiqueta vertical "CATÁLOGO · N"), y el visor ocupa el ancho liberado. (Importante: usar `min-width`/`max-width` además de `width`, o el flex item no se encoge por `min-width:auto`; **no** animar el ancho con transition — provocaba que la transición quedara "running" y bloqueara el reflow.)
- **Hover card**: open delay ~320ms, close delay ~160ms, se mantiene si el cursor entra en el popover (replicable con el componente HoverCard de Spartan, `openDelay`/`closeDelay`).
- **Ordenar tabla**: click en cabecera de columna alterna asc/desc.
- **Paginar**: prev/next, 8 por página.
- **Mostrar/ocultar columnas**: menú con checkboxes.
- **Exportar**: menú → toast efímero (en real: descarga CSV/Excel).
- **Aplicar filtros**: dispara estado de carga breve y luego repinta.
- **Tema claro/oscuro**: toggle en topbar (en real: usa el theming del proyecto).
- **Transiciones**: hover/active de botones y cards inmediatos; popover y menús con `fadeUp` 0.12–0.14s; skeleton `shimmer` 1.4s lineal infinito. **Evitar** `transition` sobre propiedades cuyo valor depende del cambio de tema vía variables (causaba que la celda seleccionada conservara el color del tema anterior).

## State Management
- `theme`: 'dark' | 'light'.
- `query`: texto del buscador.
- `selectedId`: id del reporte abierto (o null → estado "sin selección").
- `favorites`: Set de ids favoritos.
- `sortKey` / `sortDir`: orden de la tabla.
- `page`: página actual (reset a 0 al cambiar de reporte u orden).
- `hidden`: Set de keys de columnas ocultas.
- `statusFilter`: valor del select de estado.
- `listCollapsed`: boolean (rail vs panel completo).
- `hoverId` + posición: reporte cuyo hover card está abierto.
- UI: `colMenuOpen`, `exportOpen`, `toast`.
- **Estado de ejecución** (en real): per-reporte → idle/loading/ok/too-large/error/forbidden, derivado de la petición de datos. Cada reporte expone su esquema de columnas (dimensiones vs medidas con formato) y sus filas agregadas; las columnas y el formateo numérico son dinámicos por reporte.

## Design Tokens
**Colores de categoría (intencionales, se mantienen en ambos temas):**
- Ventas `#f97316` · Finanzas `#16a34a` · RRHH `#8b5cf6` · Operaciones `#3b82f6` · Marketing `#ec4899`
- Favoritos / estrella: `#f5b301`
- Tints de categoría: el mismo color al **13% alpha** para fondos de icono/badge.
- Acento de check de columnas: `#2563eb`.
- Acentos de estado: ámbar `#f59e0b` (resultado amplio), rojo `#ef4444` (error), verde `#22c55e` (toast ok).

**Neutros — mapear a tokens del proyecto (Spartan/Tailwind). Valores de referencia del prototipo:**
- Tema claro: bg `#ffffff`, panel `#fafafa`, card `#ffffff`, hover/accent `#f4f4f5`, border `#e6e6e9`, border-strong `#d4d4d8`, foreground `#0a0a0b`, muted `#52525b`, muted2 `#a1a1aa`, primary `#18181b` / texto primary `#fafafa`.
- Tema oscuro: bg `#0a0a0a`, sidebar `#000000`, panel `#0c0c0d`, card `#161618`, hover/accent `#1c1c1f`, border `#27272a`, border-strong `#3f3f46`, foreground `#fafafa`, muted `#a1a1aa`, muted2 `#6e6e78`, primary `#fafafa` / texto primary `#0a0a0a`.

**Tipografía:** stack del sistema (system-ui). Tamaños: títulos 19–20px/680, cuerpo 13–14px, metadatos 11.5–12.5px, etiquetas mayúsculas 10.5–11px/600 letter-spacing .04–.05em. Medidas numéricas con `font-variant-numeric: tabular-nums`.

**Radius:** cards/inputs/botones 7–10px; popover/menús 10–12px; pills 999px; iconos 8px.
**Spacing:** padding de panel 18px; padding de celda 10×14px (7×14 en modo compacto); gaps 6–16px.
**Sombras:** menús `0 12px 32px rgba(0,0,0,.18)`; hover card `0 16px 44px rgba(0,0,0,.28)`; toast `0 12px 32px rgba(0,0,0,.22)`.

**Tweaks/props del prototipo** (orientativos): `defaultTheme` (Oscuro/Claro), `density` (Cómoda/Compacta → padding de card y celda), `favoritesSection` (mostrar/ocultar la sección Favoritos).

## Assets
- **Iconos**: todos son SVG inline estilo **Lucide** (stroke). En el proyecto usar la librería de iconos existente (lucide-angular o equivalente): grid/dashboard, box, layers, shield, lock, list, chart-bars, star, search, clock, table/grid, chevrons, download, columns (panel-split), calendar, filter, sun, moon, refresh-cw, alert-triangle, x-circle, panel-left, settings, languages, maximize.
- **Logo de marca**: placeholder (glyph "command"). Usar el logo real de Aurora Catalyst.
- **Datos**: el prototipo genera datos de ejemplo deterministas (12 reportes en 5 categorías, esquemas de columnas variados). En producción provienen del backend.
- No se usan imágenes rasterizadas ni fuentes externas.

## Files
- `Reportes.dc.html` — prototipo completo (shell + maestro-detalle + visor + 6 estados + tema claro/oscuro + colapsar + hover card). Abrir en navegador para inspeccionar. La lógica (esquemas de reportes, generación de datos, formateo es-ES, orden/paginación, theming) está en el bloque de clase `Component` al final del archivo; el markup está en el template superior.
