## Context

El componente compartido `<au-data-table>` (`frontend/src/@aurora/components/data-table/components/data-table.component.ts`) es la piedra angular de TODOS los listados de la aplicación. Hoy presenta tres limitaciones de UX:

1. **Sin sticky horizontal**: las columnas `actions` (size 50) y `select` (size 40) scrollean junto al resto cuando el viewport es estrecho. La única "stickiness" actual es vertical (`thead.sticky.top-0.z-10`).
2. **Scroll horizontal monolítico**: el wrapper `<div class="overflow-auto">` desplaza la tabla entera; las columnas críticas (acciones, selección) se pierden de vista.
3. **Layout inestable al paginar**: `table-layout: auto` por defecto + `width` aplicado SÓLO en `<th>` (no en `<td>`) hacen que el browser remida cada columna según el contenido de la página actual. Resultado: la tabla "salta" entre páginas.

Las tres limitaciones tienen causas distintas pero se resuelven de forma coordinada. La declaración de columnas hoy se replica a mano en cada list-component (~7 lugares en `iam/`), todos siguiendo la convención implícita `id: 'actions'` y `id: 'select'`.

Stack relevante: TanStack Angular Table, Spartan UI (`hlmTable`), Tailwind. El componente usa `<table>` HTML nativo (no virtual scroll), `[style.width.px]` en TH para columnas con `size !== 150`.

## Goals / Non-Goals

**Goals:**
- Resolver los tres dolores listados sin romper la API pública del componente.
- Mantener el patrón declarativo: el host declara columnas en `DataTableColumnDef`; el componente decide cómo renderizarlas.
- Ofrecer una API explícita (`sticky: 'left' | 'right'`) en lugar de magia por convención sobre `id`.
- Distinguir columnas rígidas (sólo `size`) y elásticas (`size` + `minSize`) reutilizando lo que TanStack ya expone — no inventar campos nuevos.
- Soportar múltiples stickies contiguas en el mismo lado (offsets acumulados automáticos).
- Mantener accesibilidad: tooltip nativo (`title`) en celdas truncadas, sin JavaScript adicional.

**Non-Goals:**
- Cambios en el codegen del CLI (`aurora-catalyst-cli`). Va en proposal separado.
- Soporte para column pinning interactivo (drag para fijar columnas). Aquí se declara estáticamente.
- Resize manual de columnas. Fuera de scope.
- Virtual scroll. Sigue siendo `<table>` HTML nativo.
- Reescribir las cells custom existentes (`BooleanCellComponent`, etc.) — sólo se documenta el mecanismo de override.

## Decisions

### D1. Sticky lado: ambas columnas a la izquierda

Tanto `actions` como `select` se anclan al borde izquierdo, manteniendo el orden actual del array `[actions, select, ...data]`.

**Por qué no derecha**: en escritorio ancho la tabla cabe entera y el sticky es transparente; sólo se nota en estrecho. Mantener el orden actual evita migrar 7 list-components y la convención visual de Aurora coloca acciones al inicio.

**Alternativa descartada**: checkbox izquierda + actions derecha (patrón Material/Ant). Se descartó por coste de migración del orden de columnas y porque el patrón actual del repo ya está establecido.

### D2. API: `sticky` top-level en `DataTableColumnDef`

```ts
export type DataTableColumnDef<T> = ColumnDef<T> & {
  // ...campos existentes
  readonly sticky?: 'left' | 'right';
};
```

**Por qué top-level y no en `meta`**: el repo ya añade `label`, `sortable`, `filterable`, `exportable`, `searchable`, `relation` como propiedades top-level. Coherencia con ese patrón. Type-safe, descubrible vía autocomplete.

**Trade-off**: dentro de `data-table.component.ts`, TanStack expone `column.columnDef` con el tipo base `ColumnDef<T>`. Para leer `sticky` hay que castear `as DataTableColumnDef<T>` — exactamente como ya se hace implícitamente para `label`, `sortable`, etc. Aceptable.

### D3. Estrategia de layout: `fixed` + `width: 100%` + `min-width` total

```css
table {
  width: 100%;             /* se estira para llenar el wrapper */
  min-width: <calculado>;  /* nunca colapsa por debajo de la suma de mins */
  table-layout: fixed;     /* respeta widths declarados, no remide */
}
```

El `min-width` es la suma de `minSize` (o `size` si la columna es rígida) de todas las columnas visibles. Se calcula en el componente vía `computed` sobre `getVisibleHeaders()`.

**Por qué fixed y no auto**: única forma de garantizar estabilidad al paginar. Con `auto`, las celdas remiden la columna al contenido; con `fixed`, el header determina los anchos y los TD obedecen.

**Trade-off**: con `fixed`, los TD no pueden ensanchar la columna → contenido largo se trunca. Mitigado con D5 (truncate + tooltip).

**Alternativa descartada**: `table-layout: auto` + `min-width` total en la tabla. Resuelve el scroll horizontal pero NO el "jump" al paginar. Insuficiente para Goal 1 punto 3.

### D4. Distinción rígida/elástica vía `size`/`minSize`

- **Rígida**: declara sólo `size`. Ancho fijo. La columna ni crece ni se encoge. Ejemplos: `actions`, `select`, booleans, fechas, IDs cortos, números, badges de status.
- **Elástica**: declara `size` (preferido) y `minSize` (mínimo). Crece para absorber el espacio sobrante en viewport ancho; se reduce hasta `minSize` y trunca cuando hay scroll horizontal. Ejemplos: `name`, `email`, `description`, URLs.

Ambos campos ya existen en `ColumnDef` de TanStack — no se añaden nuevos.

**Por qué reutilizar y no nuevos campos**: simplicidad. La presencia de `minSize` distinto de `size` es la señal natural de elasticidad. Mantenerlo dentro del vocabulario de TanStack reduce ruido en la API.

### D5. Truncate por defecto en TD elásticos + tooltip nativo

Aplicado vía clases Tailwind (`truncate` = `overflow-hidden text-ellipsis whitespace-nowrap`) en el `<td>` de columnas elásticas. La detección "es elástica" es: `colDef.minSize !== undefined && colDef.minSize < (colDef.size ?? 150)`.

Tooltip vía `[attr.title]` con el texto resuelto del cell renderer. Cuando el contenido cabe, el browser no muestra el tooltip — coste cero. Cuando trunca, hover muestra el contenido completo.

**Override para cells custom**: las cells que necesiten `overflow: visible` (un menú flotante, un popover, un select con dropdown) declaran `meta: { overflow: 'visible' }` en su columnDef. El componente lee ese meta y omite el truncate en ese TD. Tooltip se omite también (no aplica).

**Trade-off**: el override depende de un flag adicional en `meta`. Mantenerlo en `meta` (no top-level) porque es un detalle de presentación sólo relevante para el subset de cells custom — no merece la promoción a top-level.

### D6. Offsets acumulados para múltiples stickies contiguas

Con `[actions(50), select(40), ...data]` y ambas sticky-left:
- `actions` → `left: 0`
- `select` → `left: 50` (suma del width de actions)

Algoritmo: recorrer columnas visibles, mantener acumuladores `cumulativeLeft` y `cumulativeRight`. Para cada columna sticky, asignar el offset actual y luego sumar su width al acumulador correspondiente. Aplicado a TH y TD por igual.

Implementación con `computed()` sobre `table().getVisibleHeaders()` para que sea reactivo al toggle de columnas (el offset cambia si una sticky-left intermedia se oculta).

**Trade-off**: si una columna sticky depende del width de OTRA sticky con `minSize` (elástica), el offset puede ser inexacto en viewport estrecho porque la columna previa se redujo. **Mitigación**: por convención, columnas sticky son SIEMPRE rígidas (sólo `size`). Documentar como restricción.

### D7. Z-index layering

Tres capas:
- Header sticky vertical (existente): `z-10` en `<thead>`.
- Body cell sticky horizontal: `z-5` en `<td>` con `sticky`.
- Header cell sticky horizontal **y** vertical (intersección): `z-15` en `<th>` con `sticky`.

**Por qué**: la celda intersección (header de columna sticky) debe estar por encima de TODO para que el cruce entre scroll vertical y horizontal no quede oculto.

Valores Tailwind disponibles: `z-0`, `z-10`, `z-20`, `z-30`. Adaptar a `z-10` (body sticky), `z-20` (thead vertical sticky), `z-30` (intersección). Reservar `z-30` para esa intersección.

### D8. Background opaco en celdas sticky

Las celdas sticky deben ser opacas para no dejar ver el contenido scrolleado por debajo. Aplicar `bg-background` (variable Tailwind del tema) en TH/TD sticky. El `<thead>` ya usa `bg-muted`; las celdas sticky horizontales toman `bg-background` para diferenciar visualmente y mantener contraste.

## Risks / Trade-offs

- **[Riesgo] El cambio a `table-layout: fixed` puede degradar listados que dependían del autosizing**. Algunas columnas data podrían no tener `size` declarado y dependían de que el browser midiera al contenido. → **Mitigación**: durante la migración, auditar cada list-component y declarar `size`/`minSize` apropiados. La heurística por tipo (string=200/120, email=240/140, etc.) está documentada en el briefing memoria.

- **[Riesgo] Cells custom con dropdowns/popovers (cualquier cosa con `position: absolute` que escape al TD) pueden quedar clipped por `overflow: hidden`** del truncate. → **Mitigación**: mecanismo de override `meta: { overflow: 'visible' }` documentado en D5. Auditar `BooleanCellComponent` y `*ListActionsCell` para ver si necesitan el override.

- **[Riesgo] El `[attr.title]` requiere conocer el texto renderizado**. Para cells que devuelven HTML o componentes (no string puro), no tenemos texto plano. → **Mitigación**: extraer texto plano del HTML (`element.textContent`) o exponer un campo opcional en `DataTableColumnDef`: `tooltip?: (row: T) => string`. Decisión: empezar con `textContent` automático; promover a campo explícito sólo si aparecen casos donde el texto resulta engañoso.

- **[Riesgo] Soporte `sticky` en navegadores**: `position: sticky` en TH/TD dentro de `<table>` históricamente tuvo bugs (Safari, Edge antiguo). → **Mitigación**: verificado que `<table>` con `border-collapse: separate` (Spartan/Tailwind defaults) hace funcionar sticky en TH/TD en navegadores actuales (Chrome 110+, Safari 16+, Firefox 110+). Documentar mínimo soportado.

- **[Trade-off] `min-width` calculado dinámicamente**: cada cambio de visibilidad de columnas dispara un recalc. → Cost is minimal — `computed()` sobre signals de TanStack ya cachea, y `getVisibleHeaders()` es O(n) con n ≤ ~20 columnas. Aceptable.

- **[Trade-off] Migración manual de 7 list-components**: trabajo mecánico pero no automatizable sin codegen. → Aceptado. El proposal de codegen en `aurora-catalyst-cli` previene la regresión en futuras regeneraciones.

## Migration Plan

**Orden de ejecución** (en una sola PR):

1. Modificar `types.ts`: añadir `sticky?: 'left' | 'right'` a `DataTableColumnDef`.
2. Modificar `data-table.component.ts`:
   - Aplicar `table-layout: fixed`, `width: 100%`, `min-width` calculado.
   - Calcular offsets sticky con `computed()`.
   - Aplicar clases sticky + offsets + z-index a TH/TD.
   - Aplicar truncate + tooltip a TD elásticos (con override por `meta.overflow`).
3. Migrar los 7 list-components: añadir `sticky: 'left'` a `actions` y `select`; declarar `minSize` en columnas elásticas.
4. Actualizar `data-table.stories.ts` con tres casos (pocas, muchas, estrecho).
5. QA manual: paginación sin saltos, scroll horizontal correcto, sticky funcional, tooltip en truncadas, toggle de columnas recalcula offsets.

**Rollback**: revertir el commit. La API es retrocompatible (todos los nuevos campos son opcionales), por lo que un consumidor externo que no los declare seguirá funcionando — el único cambio efectivo sería el `table-layout: fixed`, que sí impacta a todos. Si el rollback es necesario por un bug en producción, revertir es seguro.

**Sin feature flag**: el cambio es puramente UI, low-risk, y la verificación manual cubre los 7 listados afectados. Un flag añade complejidad innecesaria.

## Open Questions

- **¿Truncate también en `<th>`?** El header puede contener un sort-button o texto traducido largo. Decisión tentativa: aplicar truncate también en TH de columnas elásticas, con tooltip nativo. Verificar visualmente durante implementación; si el sort-button colapsa de forma fea, ajustar.

- **¿`tooltip` como campo explícito o `textContent` automático?** Empezar con extracción automática (`element.textContent`) en TD elásticos. Promover a campo opcional sólo si aparece un caso de cell donde el texto plano resulte engañoso (ej. una cell que muestra un badge de color con texto interno irrelevante).

- **¿Las cells custom existentes necesitan override?** Auditar durante implementación: `BooleanCellComponent` (probablemente no — emite un icono inline), `*ListActionsCell` (probablemente sí — abre un menú dropdown). Documentar en tasks.
