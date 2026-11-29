## MODIFIED Requirements

### Requirement: `usePaginatedDataTable` preset for server-paginated tables

El preset `usePaginatedDataTable` (en `@aurora/composables/presets/`) SHALL ser la composición canónica para listas server-paginated. Internamente compone:

- `useTableSearch`, `useTableSort`, `useTablePagination`, `useTableFilters`, `useTableSelection`, `useTableColumnVisibility`, `useTableColumnOrder`
- `useTableData<T>(...)` — carga via `paginate` callback que recibe en config
- `useDataTable` — binding atoms ↔ TanStack

Construye el query del fetch desde los atoms via los helpers existentes (`buildSortOrder`, `buildSearchWhere`, `buildFilterWhere`). Conecta `onSortingChange` → `refetch()`, `onPaginationChange` → `refetch()`, `setSearch` → `refetch()`, `setFilters` → `refetch()`. Cuando un cambio de search/filter ocurre, también resetea `pagination.set({pageIndex: 0, ...})` antes de refetch.

El preset SHALL aceptar un estado de trabajo inicial (search, sort, page, size, filter) ya validado, y SHALL hidratar los atoms con él antes del primer fetch en lugar de empezar siempre desde los valores por defecto. El preset SHALL exponer los cambios del estado de trabajo (search, sort, page, size, filter) como una señal o salida observable, de modo que un consumer pueda enlazarlos a la URL; el preset MUST NOT leer ni escribir la URL por sí mismo.

**Config:**
- `paginate: (input: { query, constraint? }) => Observable<DataTableData<T>>`
- `columns: DataTableColumnDef<T>[]`
- `searchableColumnIds?: string[]`
- `defaultPageSize?: number`
- `initialState?: ` estado de trabajo inicial validado (search, sort, page, size, filter)
- `constraint?: () => Record<string, unknown> | null` (constraint del padre, e.g. `{ where: { roleId } }`)
- `relationIncludes?: () => unknown[]`

**Returns** (composición de `useDataTable` + `useTableData` + atoms):
- `table: Table<T>`, `hidableColumns`
- `data: Signal<DataTableData<T>>`, `loading: Signal<boolean>`
- `refetch(): Promise<void>`, `seed(d): void`
- `workingState`: el estado de trabajo actual (search, sort, page, size, filter), observable
- Setters: `setSearch`, `setFilters`, `setSort`, `setPage`
- Atoms re-expuestos para acceso directo si el host los necesita

#### Scenario: usePaginatedDataTable replaces inline list-page boilerplate

- **WHEN** un list component (e.g., `tag-list.component.ts`) reemplaza su bloque inline (`useDataTable + signals manuales + fetchData()`) por `usePaginatedDataTable`
- **THEN** la lista funciona idénticamente con paginate/sort/search/filter
- **AND** el archivo del componente pierde al menos 25 líneas de boilerplate
- **AND** las handlers (`onSearch`, `onFiltersChange`, …) se reducen a one-liners que llaman a `paginated.setSearch(value)`, etc.

#### Scenario: usePaginatedDataTable seed preserves resolver prefetch

- **WHEN** un consumer monta el componente con `route.snapshot.data['pagination']` ya disponible y llama `paginated.seed(prefetched)` en el constructor
- **THEN** `paginated.data()` es `prefetched` antes del primer paint
- **AND** NO se ha emitido fetch al servidor — la primera interacción del user (cambio de page, sort, etc.) será la que dispare refetch

#### Scenario: Search and filter changes reset to page 0

- **WHEN** el user cambia el search term o aplica un column filter
- **THEN** el atom `pagination` se actualiza a `{pageIndex: 0, pageSize: <unchanged>}` antes del refetch
- **AND** el resultado paginado vuelve desde la primera página

#### Scenario: Initial working state hydrates the atoms

- **WHEN** un consumer crea el preset con `initialState` igual a `{ search: 'acme', sort: '-createdAt', page: 2, size: 25 }`
- **THEN** los atoms de search, sort y pagination reflejan esos valores antes del primer fetch
- **AND** el primer fetch usa offset 50, limit 25 y orden por `createdAt` descendente

#### Scenario: Initial filter hydrates the filter atom

- **WHEN** el preset recibe un `initialState.filter` válido `{"and":[{"c":"name","o":"contains","v":"acme"}]}`
- **THEN** el atom de filtros contiene ese filtro y el primer fetch lo traduce con `buildFilterWhere`

#### Scenario: Working-state changes are observable

- **WHEN** el user ordena por `name` y luego cambia a la página 1
- **THEN** el estado de trabajo expuesto por el preset emite cada cambio con los valores vigentes de search, sort, page, size y filter
- **AND** el preset no ha modificado la URL
