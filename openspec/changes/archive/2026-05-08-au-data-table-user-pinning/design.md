## Context

El change archivado `au-data-table-sticky-responsive` introdujo sticky horizontal declarativo (`DataTableColumnDef.sticky: 'left' | 'right'`) y un cálculo manual de offsets acumulados (`stickyOffsets` computed signal). Funciona, pero tiene dos límites:

1. **El botón candado del `<au-column-toggle>` está renderizado pero es código muerto** — `toggleSticky()` cambia un signal local que no se propaga al `<au-data-table>`. La UI sugiere capacidad de pinear en runtime, pero clickear no hace nada visible.
2. **El reorden manual de columnas (drag & drop del toggle)** puede romper la convención visual: si el usuario arrastra una columna no-sticky entre dos sticky, el render queda con el invariante violado (sticky discontinuas) y los offsets calculados a mano se vuelven inconsistentes.

TanStack Table tiene **column pinning nativo** que (a) garantiza el invariante "pinned columns are contiguous on the chosen edge" reordenando automáticamente, (b) expone `column.getStart('left')` y `column.getAfter('right')` como offsets ya calculados, y (c) integra con visibility y column order de forma coherente. Migrar elimina código manual y desbloquea el sticky user-driven sin inventar mecanismo paralelo.

Stack relevante: `@tanstack/angular-table` (column pinning disponible vía `enableColumnPinning: true` y `state.columnPinning: { left: string[], right: string[] }`), Angular CDK `DragDropModule` (ya usado en `<au-column-toggle>`), `localStorage` (no usado todavía en el componente).

## Goals / Non-Goals

**Goals:**
- Hacer funcional el candado del column-toggle: clickearlo cambia el pinning de la columna en runtime y el `<au-data-table>` lo refleja inmediatamente.
- Garantizar el invariante "pinned columns son contiguas en la zona elegida" automáticamente.
- Reducir código custom: eliminar `stickyOffsets` manual, sustituir por `column.getStart('left')` nativo.
- Preservar la API pública (`sticky: 'left' | 'right'` en columnDef) — los list-components y `*.columns.ts` NO cambian.
- Persistir el estado del usuario (pinning + visibility + order) entre sesiones por route+tableId.
- Diferenciar visualmente "lock duro" (declarado por dev) de "lock blando" (añadido por user en runtime).
- Restringir drag & drop a su zona (sticky / scroll) — la transición entre zonas SOLO ocurre vía candado.

**Non-Goals:**
- Sticky-right user-driven. El candado del toggle SOLO opera sobre sticky-left. `sticky: 'right'` declarativo se preserva pero hoy nadie lo usa.
- Resize de columnas. Fuera de scope.
- Multi-instancia con persistencia compartida cross-tab. La persistencia es por pestaña (localStorage estándar; sin sync entre tabs).
- Hard cap del número de stickies. Solo soft warning.
- Cambios en el codegen del CLI. La API que ven los devs no cambia.

## Decisions

### D1. Column pinning nativo de TanStack en lugar de mecanismo custom

```ts
// Habilitar en useDataTable / usePaginatedDataTable:
useReactiveTable({
  ...,
  enableColumnPinning: true,
  initialState: {
    columnPinning: deriveInitialPinning(columns),
  },
});

// helper:
function deriveInitialPinning<T>(columns: DataTableColumnDef<T>[]): ColumnPinningState {
  const left: string[] = [];
  const right: string[] = [];
  for (const col of columns) {
    if (col.sticky === 'left' && col.id) left.push(col.id);
    if (col.sticky === 'right' && col.id) right.push(col.id);
  }
  return { left, right };
}
```

**Por qué:** TanStack pinning ya garantiza el invariante de contigüidad y expone offsets pre-calculados. Mantener un mecanismo paralelo duplica trabajo y abre divergencia entre dos sources of truth.

**Alternativa descartada:** mantener `stickyOffsets` y añadir un `Set<string>` de "user-overrides" que sume al declarado. Pro: cero refactor del data-table. Con: dos sources of truth que reconciliar a mano + el reorden de columnas tendría que escribirse desde cero.

### D2. `DataTableColumnDef.sticky` se preserva como API pública pero pierde su rol en runtime

```ts
// ANTES: data-table.component.ts leía colDef.sticky en cada render
const colDef = column.columnDef as DataTableColumnDef<T>;
if (colDef.sticky === 'left') { ... }

// DESPUÉS: lee del pinning state (origen único)
column.getIsPinned();        // 'left' | 'right' | false
column.getStart('left');     // offset en px (acumulado)
column.getAfter('right');    // offset desde el lado derecho
```

`colDef.sticky` SOLO se usa al construir `initialState.columnPinning` en el composable. Tras eso, el state vive en TanStack.

**Trade-off:** si el dev cambia `sticky` en runtime (cambiando el array de columnas pasado al composable), el cambio NO surte efecto a menos que se re-cree la tabla. Hoy nadie hace eso — los `*.columns.ts` son estáticos. Aceptable.

### D3. Lock duro vs lock blando

Una columna con `sticky: 'left' | 'right'` declarado en `colDef` es **lock duro**: el user NO puede despinearla desde el toggle. Una columna añadida por el user en runtime es **lock blando**: clickeable on/off.

UI:
```
LOCK DURO (declarado)
  ┌──────────────────┐
  │ ☐ Acciones  ⋮ 🔒• │  ← icono lock con punto pequeño
  └──────────────────┘     pointer-events: none, opacity 0.7
                           tooltip: "Always pinned"

LOCK BLANDO (user)
  ┌──────────────────┐
  │ ☑ Email     ⋮ 🔒  │  ← icono lock normal, clickeable
  └──────────────────┘     hover bg accent

NO PINNED
  ┌──────────────────┐
  │ ☑ Estado    ⋮ 🔓  │  ← icono unlock, clickeable
  └──────────────────┘
```

**Implementación:** el `ColumnToggleItem` gana `canUnpin: boolean` además de `sticky`/`canHide`. `canUnpin = !originalDeclaredSticky`. Set inicial deriva de un snapshot del columnDef original al instanciar el toggle.

**Por qué:** preserva la intención del dev. El sticky declarado existe por una razón (UX core); el user puede AÑADIR pinning, no QUITAR el de sistema.

**Alternativa descartada:** permitir quitarlo con confirmación. Más fricción y más complejidad de UI.

### D4. Dos `cdkDropList` independientes en el toggle

```html
<!-- Zona sticky (arriba) -->
<div cdkDropList (cdkDropListDropped)="onDropSticky($event)">
  @for (item of stickyItems(); track item.key) {
    <div cdkDrag>...</div>
  }
</div>

<!-- Separador visible -->
<div class="border-t my-1.5 mx-2 opacity-50"></div>

<!-- Zona scroll (abajo) -->
<div cdkDropList (cdkDropListDropped)="onDropScroll($event)">
  @for (item of scrollItems(); track item.key) {
    <div cdkDrag>...</div>
  }
</div>
```

**Sin `cdkDropListConnectedTo`** entre las dos listas → CDK bloquea drops cross-zone automáticamente.

`stickyItems()` y `scrollItems()` son `computed` derivados del state pinning + column order:
- `stickyItems` = pinned-left items en su orden actual.
- `scrollItems` = no-pinned items en su orden actual.

**Drop handlers:** cada uno actualiza el orden DENTRO de su zona reescribiendo `setColumnOrder` con el array combinado `[...stickyOrder, ...scrollOrder]`. TanStack respeta el order pero MANTIENE el invariante (pinned siempre primero).

**Por qué dos listas en lugar de una con guards:** el guard runtime requiere intercept de drag events; CDK no lo hace fácilmente. Dos listas independientes es el patrón canónico de CDK para zonas drop disjuntas.

### D5. Toggle ↔ pinning bidireccional

El candado en el item:
```ts
toggleSticky(key: string) {
  const column = this.table().getColumn(key);
  if (!column) return;
  const item = this.toggleItems().find(i => i.key === key);
  if (!item?.canUnpin && column.getIsPinned() === 'left') return;  // lock duro
  column.pin(column.getIsPinned() === 'left' ? false : 'left');
  // setColumnPinning emite a TanStack → useDataTable propaga estado → data-table re-renderiza.
}
```

El `effect()` que sincroniza `toggleItems` con `table` ahora también lee `column.getIsPinned()` para reflejar cambios de pinning hechos por otros canales (ej. `reset()` o restauración de localStorage).

### D6. Persistencia en `localStorage`

Schema:
```ts
interface PersistedTableState {
  columnPinning: { left: string[]; right: string[] };
  columnVisibility: Record<string, boolean>;
  columnOrder: string[];
}

// key:
const storageKey = `au-data-table-state:${route}:${tableId}`;
```

`tableId` es un input nuevo del column-toggle (default = pathname). Permite que dos tablas en la misma route tengan estados separados.

`reset()` → borra la entrada de storage Y restablece desde `initialState`.

**Trade-offs:**
- localStorage es síncrono y limitado (~5MB) — sobrado para esto.
- Sin sync cross-tab. Aceptable; el usuario raramente abre dos pestañas con la misma tabla activa.
- Si el user cambia el array de columnas declaradas (e.g. dev añade una nueva columna en código), las claves persistidas siguen igual — la nueva columna aparece con visibility default y al final del order. **Mitigación:** versión del schema almacenada (`version: 1`); si cambia, se descarta el storage. Decisión: empezar SIN versión y añadirla solo si surge necesidad.

### D7. Soft warning cuando pinned width > 50% viewport

```ts
protected readonly pinnedWidthRatio = computed(() => {
  const pinned = this.table().getLeftLeafColumns();
  const totalPinned = pinned.reduce((acc, c) => acc + c.getSize(), 0);
  const viewport = this.wrapperRef()?.nativeElement.clientWidth ?? 0;
  return viewport > 0 ? totalPinned / viewport : 0;
});

protected readonly showPinningWarning = computed(() => this.pinnedWidthRatio() > 0.5);
```

UI: badge sutil junto al título "Manage Columns" del popover: "⚠ Pinned columns ocupan 60% del viewport". No bloquea ninguna acción; solo advierte.

**Por qué soft:** un hard cap es paternalista; quizás el user TIENE razones válidas. Soft warning informa sin bloquear.

### D8. Reset behavior

`reset()` actual: vuelve `toggleItems` a `defaultItems` y aplica visibility + order.

`reset()` nuevo:
1. Borra la entrada de localStorage.
2. Reinicia el table state: `setColumnPinning(initialPinning)`, `setColumnVisibility({})`, `setColumnOrder(defaultOrder)`.
3. El `effect()` de sincronización refleja todo en `toggleItems`.

## Risks / Trade-offs

- **[Riesgo] Migración a column pinning rompe el binding actual de stickyOffsets** — el `data-table.component` se reescribe en su lógica de offsets. → **Mitigación:** los tests visuales actuales (DOM-verified pixel-perfect) sirven de regression. Tras migrar verificamos manualmente que `column.getStart('left')` produce los mismos offsets que `stickyOffsets` calculaba.

- **[Riesgo] Column order interactúa con pinning** — `setColumnOrder([...all])` con orden incoherente respecto al pinning podría producir warnings de TanStack. → **Mitigación:** siempre escribimos el order como `[...pinnedLeft, ...unpinned, ...pinnedRight]` desde los handlers de drop. TanStack acepta cualquier orden coherente con el pinning.

- **[Riesgo] localStorage versionado naive** — si en el futuro cambia el shape de `PersistedTableState`, las entradas viejas crashearán al deserializarse. → **Mitigación:** wrap el `JSON.parse` en try/catch; si falla, descarta la entrada. Aceptable; el usuario reset implícito.

- **[Riesgo] El user pinea muchas columnas y la zona sticky ocupa todo el viewport** — el soft warning ayuda pero no bloquea. → **Mitigación:** documentar; si en QA real surge, escalar a hard cap configurable.

- **[Trade-off] Reset es global** — borra visibility + order + pinning de un golpe. No hay "reset solo del pinning". → Aceptado; mantiene la simplicidad del UX actual ("Reset to default" siempre fue full reset).

- **[Trade-off] Drag por zonas requiere refactor del template** — pasamos de un `cdkDropList` a dos. Aumenta complejidad del template pero el render es más explícito sobre las zonas.

## Migration Plan

**Orden de ejecución** (en una sola PR):

1. Habilitar `enableColumnPinning: true` y derivar `initialState.columnPinning` desde `colDef.sticky` en `use-data-table.ts` (y `use-paginated-data-table.ts` si comparte la misma fábrica).
2. Refactor `data-table.component.ts`:
   - Eliminar `stickyOffsets` computed.
   - Eliminar helpers `isSticky/stickyLeftFor/stickyRightFor/isCellSticky/cellStickyLeftFor/cellStickyRightFor`.
   - Sustituir por lookups: `header.column.getIsPinned()`, `header.column.getStart('left')`, `header.column.getAfter('right')` (mismo en cells).
3. Refactor `column-toggle.component.ts`:
   - Plantilla: dos `cdkDropList` con separador.
   - `stickyItems` / `scrollItems` computed derivados de pinning + order.
   - `toggleSticky` llama a `column.pin(...)`.
   - Lock duro UI para columnas con `colDef.sticky` original.
   - Soft warning de width.
4. Persistencia:
   - `[tableId]` input nuevo (default = `location.pathname`).
   - Effect que serializa estado a localStorage en cada cambio.
   - Effect que restaura estado al montar (antes del effect de sincronización).
5. Stories actualizadas (`data-table.stories.ts` + nuevo caso para column-toggle con pinning user-driven).
6. QA manual end-to-end.

**Rollback:** revertir el commit. La API pública (`sticky: 'left'|'right'`) se preserva intacta, así que un consumer que dependa de ella sigue funcionando. El único efecto observable de revertir sería perder el comportamiento user-driven y la persistencia.

## Open Questions

- **¿Versionar el localStorage desde el inicio?** Decisión inicial: NO, añadir solo si aparece la necesidad. Try/catch protege contra crashes.

- **¿`tableId` debería ser obligatorio o derivado?** Decisión inicial: derivado (`location.pathname`). El consumidor puede sobrescribir si necesita dos tablas distintas en la misma route.

- **¿El warning de width se muestra en algún sitio del data-table o solo en el toggle?** Decisión inicial: solo en el toggle (popover). Si se muestra en la cabecera de la tabla siempre visible, puede convertirse en ruido.

- **¿Cómo se ven los locks duros en el HTML accesible?** Decisión inicial: el botón pasa a `<span>` con `aria-label="Pinned (locked)"`. Sin botón, sin tabindex, sin click. El icon sigue siendo `lucideLock` pero con un dot pequeño visualmente.
