## Why

El `<au-data-table>` compartido sufre tres dolores de UX en pantallas estrechas y al paginar: (1) las columnas `actions` y `select` scrollean junto con el resto cuando el viewport no cabe entera la tabla, (2) ese scroll horizontal mueve TODO el listado en lugar de mantener fijas las columnas críticas, y (3) la tabla cambia de ancho al cambiar de página porque `table-layout: auto` remide cada celda según su contenido.

## What Changes

- **DataTableColumnDef** gana propiedad top-level `sticky?: 'left' | 'right'` — coherente con `label`/`sortable`/`filterable`, NO en `meta`.
- **`<au-data-table>`** aplica `position: sticky` con offsets acumulados (TH y TD) a las columnas marcadas. Soporta múltiples stickies contiguas en el mismo lado.
- **Layout estable**: `table-layout: fixed` + `width: 100%` + `min-width` total. Distinción rígida (sólo `size`) vs elástica (`size` + `minSize`).
- **Truncate por defecto** en TD elásticos con `overflow: hidden` + `text-overflow: ellipsis` + `white-space: nowrap`. Tooltip nativo vía `[attr.title]` con el texto resuelto. Cells custom pueden hacer override.
- **Z-index**: header sticky vertical (existente) > body sticky horizontal > resto.
- **Reactividad**: los offsets se recalculan ante cambios en visibilidad de columnas (`column-toggle`).
- **Migración** manual de los 7 list-components en `iam/` (tag, user, role, bounded-context, account, tenant, permission): añadir `sticky: 'left'` en `actions` y `select`; declarar `minSize` en columnas elásticas (name, email, description, etc.).
- **Stories** actualizadas (`data-table.stories.ts`) con tres casos: pocas columnas, muchas columnas viewport ancho, muchas columnas viewport estrecho.

No hay breaking changes en la API pública del componente — `sticky`, `size`, `minSize` son opcionales. Las tablas que no los declaren se comportan igual que hoy salvo por el cambio a `table-layout: fixed` (que puede requerir ajustes puntuales si alguna columna no tiene tamaño definido y dependía del autosizing).

## Capabilities

### New Capabilities
- `data-table-responsive`: comportamiento responsive del data-table compartido — sticky horizontal por columna, layout estable al paginar, truncate por defecto en columnas elásticas con tooltip nativo, recálculo reactivo de offsets ante toggle de columnas.

### Modified Capabilities
<!-- Ninguna spec previa cubre estos comportamientos a nivel de requisitos -->

## Business rules affected

None. Esta propuesta toca exclusivamente el componente UI compartido (`<au-data-table>`) y la presentación de los listados — no introduce, modifica ni deroga reglas de negocio. El catálogo en `cliter/business-rules-index.json` está vacío y `cliter/iam/business-rules/` no existe; revisado antes de redactar.

## Impact

- **Componente afectado**: `frontend/src/@aurora/components/data-table/components/data-table.component.ts` y `frontend/src/@aurora/components/data-table/types.ts`.
- **List-components migrados** (7): `frontend/src/app/domains/admin/bounded-contexts/iam/{tag,user,role,bounded-context,account,tenant,permission}/features/*-list.component.ts`.
- **Stories**: `frontend/src/@aurora/components/data-table/components/data-table.stories.ts`.
- **Sin impacto** en backend, API GraphQL/REST, schemas Aurora YAML, o `aurora-catalyst-cli`. El cambio paralelo en el codegen del CLI (que aprenda a emitir columnas con `sticky`/`minSize` automáticamente) vive en un proposal separado en ese otro repo — briefing ya guardado.
- **Storybook**: tres casos nuevos (pocas, muchas, estrecho) — usar la skill `catalyst-component-story-composer` durante la implementación.
- **QA manual** post-implementación: verificar paginación sin saltos en los 7 listados, scroll horizontal en viewport estrecho, sticky funcional, tooltip nativo en celdas truncadas.
