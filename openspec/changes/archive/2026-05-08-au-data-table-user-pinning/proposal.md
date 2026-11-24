## Why

El botón candado del `<au-column-toggle>` está renderizado pero es código muerto: cambia un signal local sin propagarlo al render. Hoy el sticky horizontal es 100% declarativo (dev decide en `DataTableColumnDef.sticky`). Queremos que el usuario pueda pinear/despinear columnas en runtime desde el toggle, manteniendo siempre el invariante "las columnas sticky forman un grupo contiguo a la izquierda — no puede haber una no-sticky entre stickies". Aprovechamos la migración para reemplazar nuestro cálculo manual de offsets por el **column pinning nativo de TanStack Table**, que ya garantiza ese invariante automáticamente y expone `column.getStart('left')` para offsets.

## What Changes

- **`<au-data-table>`** habilita TanStack column pinning (`enableColumnPinning: true` en `useDataTable`/`usePaginatedDataTable`) y migra el cálculo de offsets sticky de `stickyOffsets` manual a `column.getIsPinned()` + `column.getStart('left')` / `column.getAfter('right')`.
- **`DataTableColumnDef.sticky: 'left' | 'right'`** se preserva como API pública pero ahora **inicializa el pinning state** (`initialState.columnPinning`) en lugar de leerse en cada render. Es declarativo equivalente; los list-components NO cambian.
- **`<au-column-toggle>`** funcional:
  - El botón candado llama a `column.pin('left')` o `column.pin(false)` (no más signal local muerto).
  - El estado `sticky` del item del toggle se deriva de `column.getIsPinned()`.
  - Las columnas con `sticky: 'left' | 'right'` declarado son **lock duro**: el candado se renderiza distinto (con punto/badge) y NO es clickable. Se preserva la intención del dev.
  - El layout del toggle se divide en **dos zonas** con dos `cdkDropList` independientes (NO conectados): zona sticky (arriba) y zona scroll (abajo), separadas por `<hr>` con etiqueta. El drag & drop solo funciona dentro de cada zona.
  - Activar el candado de una columna no-sticky la mueve al **final de la zona sticky-left**. Desactivar la devuelve a la zona scroll en su posición lógica (recordada o al final).
- **Persistencia** del estado pinning + visibility + order vía `localStorage` por `route + tableId` (key derivada). El `[tableId]` se añade como input del column-toggle (default = pathname). Reset borra la entrada de storage.
- **Sticky-right** declarativo se preserva en API pero el toggle solo opera sobre sticky-left (asimetría documentada). Hoy nadie declara `sticky: 'right'`; queda como reserva para el codegen.
- **Soft warning** cuando la suma de widths de columnas pinned excede 50% del viewport visible. Tooltip en el botón candado de la columna que dispararía el warning.

## Capabilities

### New Capabilities
- `data-table-user-pinning`: comportamiento user-driven del column-toggle — el candado pinea columnas a la zona sticky-left, drag & drop restringido a su zona, locks duros para sticky declarado, persistencia en localStorage, soft warning de width.

### Modified Capabilities
- `data-table-responsive`: los offsets de columnas sticky pasan de un cálculo manual (`stickyOffsets` computed sobre `colDef.sticky`) a leerse del column pinning nativo de TanStack (`column.getStart('left')`). El comportamiento observable es el mismo; cambia el origen de datos y el reorden de columnas (TanStack ahora reordena automáticamente al pinear). El requisito "Sticky offsets SHALL recalculate when column visibility changes" se extiende a "SHALL also reflect runtime pinning state changes".

## Business rules affected

None. Esta propuesta toca exclusivamente el componente UI compartido (`<au-data-table>` + `<au-column-toggle>`) y la persistencia del estado UI en `localStorage`. No hay reglas de negocio del catálogo (`blueprint/`) implicadas — el catálogo está vacío y `blueprint/iam/business-rules/` no existe; revisado antes de redactar.

## Impact

- **Componentes afectados**:
  - `frontend/src/@aurora/components/data-table/components/data-table.component.ts` — sustituye `stickyOffsets` computed por lookup de pinning state.
  - `frontend/src/@aurora/components/data-table/components/column-toggle.component.ts` — `applyToTable` propaga pinning, plantilla con dos `cdkDropList`, lock-duro UI para declarados, integración con `localStorage`.
  - `frontend/src/@aurora/composables/presets/use-data-table.ts` y `use-paginated-data-table.ts` — habilitar `enableColumnPinning: true` y derivar `initialState.columnPinning` desde `colDef.sticky`.
- **Sin impacto en list-components** (los 7 en `iam/`) ni en `*.columns.ts`. La API de declaración (`sticky: 'left'|'right'`) se preserva.
- **Sin impacto** en backend, GraphQL, schemas Aurora YAML.
- **Storybook**: actualizar `data-table.stories.ts` y eventualmente añadir story para column-toggle con pinning user-driven.
- **Codegen del CLI** (`aurora-catalyst-cli`): el cambio NO obliga al codegen a producir nada nuevo. La emisión de `sticky: 'left'` en columnDef sigue funcionando idéntica. El briefing en memoria ya capturado se mantiene.
- **Persistencia**: nuevas claves en `localStorage` con prefijo `au-data-table-state:<route+tableId>`. Reversibles, sin migración de datos previa (nadie las usa hoy).
- **QA manual** post-implementación: verificar (1) candado en col no-declarada → mueve a zona sticky, (2) candado en col declarada → no se puede quitar, (3) drag dentro de zona OK, drag entre zonas bloqueado, (4) refrescar página preserva pinning, (5) reset borra storage y vuelve a defaults, (6) warning cuando se exceden 50% del viewport.
