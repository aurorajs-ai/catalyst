## Context

El subsistema de reportes (`add-reporting-subsystem`, Complex) está construido
pero **sin archivar**: sus specs viven en su propio change, no en
`openspec/specs/`. Un pase de uso identificó seis fricciones de UI y un defecto de
modelo: la categoría del reporte es un `varchar` libre, incapaz de portar un color
estable ni de ser gestionada como entidad. Este `design.md` fija el **cómo** de un
pase de refinamiento: un aggregate `report_category` (id, name, color) con CRUD
generado, una FK `categoryId` en `report` que sustituye el string, y seis ajustes
de catálogo/visor.

Las decisiones de negocio ya están cerradas (change separado, sin migración,
color por la relación, Complex/Automatic). Aquí se materializan y se justifican;
no se reabren.

Restricciones de partida que condicionan el diseño:

- **No hay tipo `color` en Aurora.** La precedente del proyecto (verificada en
  `blueprint/hub/app.aurora.yaml`) es un hex declarado como
  `type: varchar, maxLength: 8, widget: { type: color-picker }`. Se calca.
- **El subsistema es pre-producción.** No hay datos que migrar más allá del
  reporte de sistema auto-sembrado idempotentemente. `sync({ alter: true })`
  recrea el esquema en dev; producción aún no existe.
- **`au-sort-button` es infraestructura compartida.** Lo consumen Roles y otras
  tablas del proyecto, no solo el visor de reportes. Todo cambio de su glifo es
  global por defecto.
- **El motor `@aurora/report-engine` NO se toca.** Color y categoría son metadatos
  del catálogo (`@app`/`@api` del BC `reporting`), no del motor de agregación.

## Goals / Non-Goals

**Goals:**

- Un aggregate `report_category` gestionable (CRUD list + detail) con `name`
  requerido y `color` hex requerido, generado por `catalyst generate`.
- Una FK `report.categoryId → report_category` que reemplaza el `category`
  string; el catálogo agrupa y colorea por la categoría real.
- El `color` de la categoría viaja por el hilo (handler eager-load de la relación)
  hasta el tinte del icono (13% alpha) y el punto del catálogo; se retira la
  dependencia del mapa hardcodeado del frontend.
- Búsqueda que filtra al teclear (bug de reactividad corregido).
- Colapso del catálogo animado suave, sin bloquear el reflow.
- HoverCard descriptivo disparado solo por el icono del reporte.
- Cabeceras de tabla pulidas según handoff §4 (doble-chevron a la derecha en
  dimensiones; chevron a la izquierda + `tabular-nums` en medidas).
- Columna izquierda del catálogo a alto completo.

**Non-Goals (explícitos):**

- **Migración de datos / SQL de migración** (`tools` BC). No procede: reseed.
- **Cambios en el motor** `report-engine` (whitelist, scoping, result modes).
- **Report builder, sparklines, RLS** — siguen aplazados como en el change base.

## Decisions

### D1 — Change separado con capacidad NUEVA `report-category`, NO deltas `MODIFIED` contra specs sin archivar

**Esta es la decisión estructural que gobierna la forma de los artefactos.**

Las specs del subsistema de reportes (`report-engine`, `report-catalog`,
`report-viewer`) **no están en `openspec/specs/`**: viven exclusivamente en el
change en curso `add-reporting-subsystem`. El parser de OpenSpec exige que un
delta `## MODIFIED Requirements` apunte a una spec **archivada existente** (la que
consolida al hacer `/opsx:archive`). Autorar un `MODIFIED` contra una spec que no
existe en `openspec/specs/` rompería la consolidación y el `--strict`.

Por eso este change:

- Expresa como **requisitos `ADDED` de la capacidad NUEVA `report-category`** todo
  lo que pertenece propiamente a la categoría: el aggregate CRUD (`name`+`color`),
  la relación `report.categoryId`, el borrado del string `category`, y el color de
  categoría dirigido por la relación hasta el catálogo.
- Describe en **prosa** (proposal / este design / tasks) los refinamientos de UI
  que tocan el visor/catálogo existentes (búsqueda, colapso, HoverCard, cabecera,
  alto completo) y el detalle del reemplazo `category` → `categoryId` en el
  aggregate `report`. No se autora un delta `MODIFIED` contra `report-viewer` /
  `report-catalog` porque esas specs no están archivadas.

Cuando `add-reporting-subsystem` se archive, sus specs entrarán en
`openspec/specs/` y este refinamiento habrá quedado registrado como capacidad
`report-category` + prosa; la consolidación es coherente y sin conflicto de
parser. **Alternativa considerada — extender `add-reporting-subsystem`
(rechazada):** habría mezclado un pase de refinamiento en un change ya
implementado y forecast de PRs cerrado, y no resuelve el problema del parser (las
specs seguirían sin archivar). Un change propio es más limpio y auditable.

### D2 — Sin migración: esquema fresco + reseed (no SQL de migración vía `tools`)

El subsistema es **pre-producción**: sin archivar, sin desplegar. El único dato
persistido es el/los reporte(s) de sistema que el seed
(`reporting-system-reports.seed.ts`) inserta de forma **idempotente** al arranque.
No hay filas de usuario que preservar.

Por tanto **no se diseña una migración**: se cambia el YAML (borrar `category`
string, añadir `categoryId` FK + nuevo aggregate), se regenera, y en dev
`sync({ alter: true })` recrea las tablas. El seed pasa a sembrar primero las
filas de `report_category` (colores del handoff §7 + una para `IAM`) y luego
resolver el nombre de categoría del cubo a su `categoryId` UUID.

**Nota de operador (documentar en `blueprint/reporting/CONTEXT.md`):** un
desarrollador con un esquema `reporting` local existente debe **dropear esas
tablas una vez** (`report`, `report_favorite`, y las nuevas) para que
`sync({ alter: true })` las recree con la FK. `alter` no siempre reconcilia el
cambio de una columna `varchar` a una FK con constraint; el drop-and-recreate es
el camino seguro en pre-producción. **No** se usa el BC `tools`
(migrations/procedures): eso es para evolución de esquema en entornos con datos
reales que preservar, que aquí no aplica.

**Alternativa considerada — migración declarativa vía `tools` (rechazada):**
diseñar un `.sql` de migración (drop column `category`, add `categoryId`, backfill)
sería sobre-ingeniería para cero datos de producción; añade una pieza que mantener
y probar sin ganancia. Se rechaza conscientemente; si el subsistema llegara a
producción antes de este refinamiento, se reevaluaría.

### D3 — `report_category` es un aggregate CRUD generado; el color usa la precedente `color-picker`

`report_category` es un aggregate **gestionado** normal (list + detail), generado
por `catalyst generate reporting`. No hay lógica custom en su forma estándar; es
la razón por la que **TDD no aplica a su scaffold** (ver Migration Plan / tasks).

Campos (más `id`, `rowId`, timestamps mandatorios):

- `name` — `varchar`, requerido. Nombre visible de la categoría; unidad de
  agrupación del catálogo (unicidad declarada como `BR-REPORT-CATEGORY`).
- `color` — `varchar, maxLength: 8, widget: { type: color-picker }`, requerido.
  **Calca `hub/app.aurora.yaml`** (verificado: `hub` declara así su hex de tarjeta
  de app). No hay tipo `color` en Aurora; el hex se guarda como varchar corto y el
  widget `color-picker` da la UX. La **validación de formato `#rrggbb`** es
  concern de regla de negocio (`BR-REPORT-CATEGORY`), no del YAML.

**Relación** (sintaxis canónica child-declara-FK, verificada contra
`business-partner-portal/purchase-invoice-header.aurora.yaml`):

- **Hijo** (`report.aurora.yaml`): `categoryId` `type: id`, `nullable: false`,
  `index: index`, con bloque `relationship: { type: many-to-one, field: category,
  relationshipName: reports, aggregateName: ReportingReportCategory, modulePath:
  reporting/report-category, key: id }`. Se **elimina** el campo `category`
  (varchar) actual.
- **Padre** (`report-category.aurora.yaml`): propiedad inversa `reports`
  `type: relationship`, one-to-many hacia `Report` (`modulePath: reporting/report`,
  `key: categoryId`). Nunca se declaran ambos lados con FK; el padre es solo
  navegación (regla de `catalyst-schema`).

**Reuso del color-picker en frontend:** el detail/form generado de
`report_category` para el campo `color` reutiliza el componente existente
`frontend/src/@aurora/components/color-picker/color-picker.component.ts`
(`<au-color-picker>`, variante `selector`, 16 presets con colores de marca). NO es
un CVA (sin `formControlName`); se cablea con `[value]`+`(valueChange)` o Signal
Forms `[formField]`. Si el codegen no lo emite por defecto para `color-picker`,
es una edición puntual del detail generado (`.origin` reconcilia).

### D4 — El color viaja por la relación (eager-load), NO por el mapa hardcodeado

Hoy el frontend colorea leyendo `CATEGORY_COLORS` — un `Record<string,string>`
hardcodeado en `report-viewer.types.ts` keyed por nombre de categoría (`Ventas`,
`Finanzas`, …). Eso es frágil: acopla el color a un string exacto y no refleja lo
que un administrador configure en `report_category`.

Con la FK, el color pasa a ser un **dato del dominio**: cada `report_category`
tiene su `color`. El flujo correcto:

1. **Backend** — el handler de catálogo
   (`reporting-get-reporting-catalog-report.handler.ts`) hace **eager-load de la
   relación `category`** (añadir el `include` de Sequelize en la query). Recordar
   el gotcha del proyecto: la selección de campos GraphQL sola NO dispara el
   eager-load; el handler debe pasar `include` explícito. Así `category.color`
   llega en la respuesta del catálogo. La lógica de agrupación por lo demás no
   cambia (sigue agrupando client-side).
2. **Frontend** — `categoryColor(...)` deja de leer `CATEGORY_COLORS` y usa el
   `color` que viene con cada reporte (vía su `category` relacionada). El tinte del
   icono sigue siendo `color + '21'` (13% alpha, como hoy y como manda handoff §7);
   el glifo sigue `lucideBarChart2`. El punto del catálogo, hoy solo en cabeceras
   de grupo, se pinta también por reporte con el color de su categoría.
3. **`CATEGORY_COLORS`** queda como **fallback** para reportes sin categoría (o se
   retira si todos la tienen tras el reseed). `FAVORITES_COLOR` (`#f5b301`) se
   mantiene: la estrella de favorito no es una categoría.

**Alternativa considerada — mantener el mapa y solo añadir la FK (rechazada):**
dejaría dos fuentes de verdad para el color (la fila de BD y el mapa TS),
divergiendo en cuanto un administrador editara una categoría. El propósito del
frente A es precisamente que el color sea gestionable; el mapa hardcodeado lo
contradice.

### D5 — Cabecera de tabla: cambio GLOBAL de `au-sort-button` (con verificación de Roles), no una variante scoped

El handoff §4 pide para el visor: **dimensiones** con doble-chevron
`chevrons-up-down` a la DERECHA de un label alineado a la izquierda; **medidas**
con chevron a la IZQUIERDA de un label alineado a la derecha, `tabular-nums`. Hoy
`au-sort-button` (verificado en
`@aurora/components/data-table/components/sort-button.component.ts`) usa
`lucideArrowUpDown` (flecha simple, no doble-chevron) siempre a la derecha
(`ml-1`), con `!justify-end` cuando `align === 'right'`.

`au-sort-button` es **infra compartida**: Roles y otras tablas la consumen. Dos
caminos:

- **(a) Cambiar el glifo globalmente** — el doble-chevron y la lógica de lado
  pasan a ser el estilo de TODAS las tablas.
- **(b) Variante scoped** — un header alternativo solo para el visor de reportes.

**Decisión: (a), cambio global**, con salvaguarda. El handoff §1 dice
explícitamente "igual que la tabla de Roles" y §4 "igual que Roles" — la intención
es **consistencia de plataforma**, no un visor especial. Duplicar el sort-button
en una variante reporte-only crearía dos convenciones de cabecera que el próximo
lector tendría que distinguir (justo el antipatrón que `catalyst-project-structure`
combate para flows). El cambio: sustituir `lucideArrowUpDown` por
`chevrons-up-down` (doble-chevron) y aplicar la regla de lado (icono a la derecha
del label en align izquierdo; a la izquierda del label en align derecho) +
`tabular-nums` en medidas.

**Salvaguarda obligatoria (para reviewer/apply):** el cambio de glifo altera Roles
y toda tabla existente. El apply DEBE verificar visualmente que **Roles sigue
correcto** tras el cambio (la tabla de Roles ya usa `au-sort-button`); un test DOM
existente (`data-table.component.spec.ts`) cubre el `!justify-end` — no romperlo.
Si en algún caso el doble-chevron rompiera el look de Roles, se reevalúa (b) para
ese caso. Se documenta como riesgo abajo.

**Nota TanStack (memoria del proyecto):** el `default minSize:20` y el quirk de
pinning no aplican aquí (solo tocamos glifo/alineación del header, no anchos ni
orden de columnas).

### D6 — Colapso animado sin `transition` sobre `width` (gotcha handoff §2.4)

Hoy el `<aside>` del catálogo (verificado, líneas 119-120) togglea
`[style.min-width]`/`[style.max-width]` por el signal `collapsed()` — sin `width`,
sin `transition`: colapsa **instantáneo**. El handoff §2.4 avisa: hay que usar
`width` + `min-width` + `max-width` (si no, el flex item no encoge por
`min-width:auto`), pero **NO animar el ancho con `transition`** porque la
transición queda "running" y **bloquea el reflow** → no colapsa.

Técnicas evaluadas para animar suave SIN caer en el gotcha:

- **(a) `grid-template-columns` en un contenedor CSS grid** — envolver
  maestro+detalle en un grid de dos columnas y animar
  `grid-template-columns: 376px 1fr` ↔ `54px 1fr` con `transition:
  grid-template-columns`. Las columnas track SÍ animan de forma fiable y el reflow
  no se bloquea (la propiedad animada es del contenedor, no el `width` del flex
  item conflictivo). El panel interior usa `overflow: hidden` para recortar el
  contenido durante la animación.
- **(b) `transform: translateX` / escala** — desliza el panel; barato pero no
  reflowa el detalle (el detalle no gana el ancho liberado durante la animación),
  y complica el rail de 54px con contenido visible.

**Decisión: (a), animar `grid-template-columns`.** Es la técnica que anima el
ancho de forma real (el detalle gana el espacio liberado) sin tocar el `width` del
flex item que dispara el gotcha del handoff. El signal `collapsed()` conmuta la
clase del grid contenedor; el `transition` vive en `grid-template-columns`, nunca
en `width`. Se respeta también el aviso del handoff sobre no poner `transition`
en propiedades cuyo valor dependa del cambio de tema (variables).

### D7 — Búsqueda: `query` string plano → `signal` (fix targeted, YAGNI)

**Root cause (verificado, línea 521):** `protected query = ''` es una propiedad
de clase plana; `filteredReports = computed(() => ...this.query...)` (línea 587)
lee esa propiedad, pero un `computed` de Angular solo se re-ejecuta cuando cambia
un **signal** que lee. Una propiedad plana no notifica → el filtrado nunca se
recomputa al teclear. Por eso "buscar por texto o tipo no funciona".

**Fix:** convertir `query` en `signal('')` y actualizar el binding `[(ngModel)]`
para que escriba el signal (o migrar a `[ngModel]`+`(ngModelChange)` que llame
`query.set(...)`). El `computed` de filtrado pasa a leer `this.query()` y se
recomputa en cada pulsación.

**YAGNI (solution mode):** es un fix de una línea de reactividad sobre el campo
afectado. NO se introduce debounce genérico, ni un pipe de búsqueda reutilizable,
ni un loop defensivo. Si en el futuro se quiere debounce, es otra decisión.

### D8 — HoverCard solo sobre el icono; alto completo de la columna izquierda

- **HoverCard (verificado, líneas 249/336):** `hlmHoverCardTrigger` está hoy sobre
  el botón de toda la fila. Se **mueve al elemento del icono** del reporte
  únicamente, de modo que la descripción aparezca solo al pasar por el icono, no
  al pasar por cualquier parte de la card. openDelay ~320ms / closeDelay ~160ms se
  mantienen (handoff §2.3). El contenido del popover (nombre, badge categoría,
  descripción, grid de metadatos) no cambia.
- **Alto completo:** la columna izquierda del catálogo debe ocupar SIEMPRE el alto
  disponible (`h-full` / `min-h-0` en la cadena flex/grid según convenga, con la
  lista en `overflow-y: auto`). Es un ajuste de layout CSS; hoy el panel no
  garantiza el alto completo en todos los estados.

Ambos son cambios de template/CSS: **no llevan lógica hand-written testeable con
un failing test** — no se fabricará TDD teatro para ellos (ver Migration Plan).

## Risks / Trade-offs

- **[Cambio global de `au-sort-button` puede alterar el look de Roles]** (D5): el
  doble-chevron y la regla de lado aplican a TODAS las tablas. Mitigación: el apply
  verifica Roles visualmente y no rompe el test DOM `!justify-end`; si rompe el
  look, fallback a variante scoped para ese caso.
- **[`sync({ alter: true })` puede no reconciliar `varchar` → FK]** (D2): el
  cambio de la columna `category` a una FK con constraint no siempre lo aplica
  `alter`. Mitigación: nota de operador documentada — dropear tablas `reporting`
  locales una vez; es pre-producción, sin datos que perder.
- **[Eager-load olvidado → `color` no llega y el catálogo pierde color]** (D4):
  gotcha del proyecto (la selección GraphQL sola no dispara el include).
  Mitigación: el handler pasa `include` explícito de la relación `category`; un
  test del handler verifica que la respuesta trae `category.color`.
- **[`CATEGORY_COLORS` retirado deja reportes sin color si falta categoría]** (D4):
  mitigación: mantener el mapa como fallback (o `#71717a` System por defecto) hasta
  confirmar que todo reporte tiene `categoryId` no nulo tras el reseed.
- **[Regeneración del catálogo/seed produce `.origin`]** (HR-CODEGEN-001): el
  handler y el seed llevan header generado; tras `catalyst generate` puede
  aparecer `.origin`. Mitigación: reconciliar con `catalyst origin diff/accept`
  preservando la edición del `include` y del seed (three-way merge).

## Migration Plan

Cambio **aditivo + un reemplazo de campo**, sin migración de datos (D2). Orden
**schema-first** obligatorio (la YAML es la fuente de la verdad):

1. **YAML** — crear `blueprint/reporting/report-category.aurora.yaml` (aggregate con
   `name`, `color` color-picker, inverso `reports`); editar
   `blueprint/reporting/report.aurora.yaml` (borrar `category` string, añadir
   `categoryId` FK). Actualizar `blueprint/reporting/CONTEXT.md` con la nota de
   operador (drop-and-recreate en dev).
2. **`catalyst generate reporting`** — scaffold del CRUD `report_category`
   (backend `@app`/`@api`, frontend), regen de `report` y de `@api/graphql.ts`.
   Reconciliar `.origin` (preservar handler catálogo + seed). **TDD NO aplica** a
   este scaffold generado.
3. **Editar generado hand-written** — handler de catálogo: `include` de la relación
   `category` (TDD: failing test que exige `category.color` en la respuesta antes
   de añadir el `include`); seed: sembrar categorías (§7 + `IAM`) y resolver
   nombre → `categoryId` (TDD: failing test de idempotencia + resolución de FK).
4. **Frontend** — (a) `query` → signal (fix reactividad; test de que filtrar por
   texto reduce la lista — TDD ligero, es lógica); (b) `categoryColor` por el wire
   (test de que usa `color` de la relación, no el mapa); (c) colapso animado por
   `grid-template-columns` (CSS, sin TDD); (d) HoverCard al icono (template, sin
   TDD); (e) alto completo (CSS, sin TDD); reuso `au-color-picker` en el form de
   `report_category` (generado + edición puntual).
5. **`au-sort-button`** — doble-chevron + regla de lado + `tabular-nums` (D5).
   Verificar Roles. Si el header gana lógica de lado no trivial → TDD; si es
   sustitución de glifo + binding de clase → cubierto por el test DOM existente +
   code-review.
6. **i18n** — `report-category` labels en `reporting/{es,en}.json`.
7. **Gates Complex**: `judgment-day` (dual review en contexto fresco) sobre el
   diff completo antes del PR. **`/security-review` NO se dispara** (superficie de
   seguridad intacta: CRUD generado con `@Auth` estándar, sin raw SQL nuevo, sin
   secretos, fix de búsqueda puro frontend). Test runners:
   `pnpm --filter aurora-back test -- <spec>` / `pnpm --filter aurora-front test -- <spec>`.
8. **Post-archive**: `/business-rules:promote` cristaliza las
   `BR-REPORT-CATEGORY` (color hex válido; nombre único).

**Rollback**: revertir la YAML (restaurar `category` string, quitar `categoryId` y
el aggregate), regenerar y reseedear. Sin datos que revertir (pre-producción).

## Open Questions

- **Color de la categoría `IAM`** — el handoff §7 no lista `IAM`; el único cubo
  real la usa. Propuesta: reutilizar el System/genérico `#71717a`, o asignarle un
  tono propio (p. ej. índigo) si se quiere distinguirla del genérico. A confirmar
  con diseño; no bloquea (se siembra con un valor sensato y se ajusta).
- **¿`categoryId` nullable o not-null?** — la briefing dice `nullable: false`. Si
  todo reporte debe tener categoría, not-null es correcto y elimina el fallback de
  color. Confirmar que el reseed asigna categoría a TODO reporte de sistema antes
  de fijar not-null (si no, el seed fallaría por constraint).
- **¿Retirar `CATEGORY_COLORS` o dejarlo como fallback?** — depende de la anterior:
  con `categoryId` not-null y reseed completo, se puede retirar; si se quiere
  defensa, se deja como fallback. Decisión de bajo riesgo, a fijar en apply.
