## MODIFIED Requirements

### Requirement: Data-table atoms

`@aurora/composables/atoms/data-table/` SHALL exponer al menos los siguientes atoms, cada uno con responsabilidad única:

- `useTableSearch()` → `{ value: Signal<string>, set(s: string): void, debouncedValue: Signal<string> }`. Mantiene la query de búsqueda libre. El debouncedValue (300ms default) sirve a hosts que disparan refetch.
- `useTableSort()` → `{ state: Signal<SortingState>, set(s: SortingState): void }`. Estado de ordenación TanStack-compatible.
- `useTablePagination(defaultPageSize?)` → `{ state: Signal<PaginationState>, set(s: PaginationState): void, offset: Signal<number>, limit: Signal<number> }`. Page index + page size + accessors derivados.
- `useTableFilters()` → `{ value: Signal<FilterTree | null>, set(f: FilterTree | null): void }`. El estado es el árbol de filtro (`null` significa sin filtro) (grupos AND/OR y hojas tipadas), el mismo que viaja en el parámetro `filter` de la URL; el compilador de filtros lo traduce a `where`.
- `useTableSelection()` → `{ ids: Signal<Set<string>>, toggleId(id: string): void, clear(): void, isSelected(id: string): Signal<boolean>, toRowSelectionState(visibleIds: () => string[]): Signal<RowSelectionState> }`. Selección por id; cross-page persistente cuando el binding pasa `getRowId: r => r.id`.
- `useTableColumnVisibility()` → `{ state: Signal<VisibilityState>, set(s: VisibilityState): void }`. In-memory; persistencia delegable a wrapper externo.
- `useTableColumnOrder()` → `{ state: Signal<ColumnOrderState>, set(s: ColumnOrderState): void }`.
- `useTableExport()` → `{ exportCsv(table: Table<T>, columns: LabeledColumn[], filename: string): void, exportXls(...): void }`. Sin state — solo helpers puros que generan blobs y disparan descarga.
- `useTableData<T>(config)` → `{ data: Signal<DataTableData<T>>, loading: Signal<boolean>, refetch(): Promise<void>, seed(d: DataTableData<T>): void }`. Carga server-paginated con un `paginate` callback. Soporta seed para resolver prefetch.

#### Scenario: Each data-table atom has unique single responsibility

- **WHEN** se inspecciona el código de cada atom listado
- **THEN** cada uno cubre exclusivamente su concern declarado y no toca otros (e.g., `useTableSort` no expone `pagination`, ni viceversa)

#### Scenario: useTableSelection persists across data changes when getRowId is provided

- **WHEN** un consumer instancia `useTableSelection()`, marca `id="x"` como seleccionado, y la fuente de datos del binding cambia (los rows visibles ya no incluyen "x")
- **THEN** `selection.ids()` sigue conteniendo "x"
- **AND** `selection.toRowSelectionState(() => visibleIds)` produce un `RowSelectionState` que solo incluye los visibles, pero el internal Set preserva "x" para emitirlo en bulk-actions

#### Scenario: useTableData seed populates without triggering refetch

- **WHEN** un host llama `tableData.seed(prefetched)` antes del primer `refetch()`
- **THEN** `tableData.data()` es `prefetched`, `tableData.loading()` es `false`, y NO se ha emitido ninguna llamada a `paginate`

#### Scenario: useTableFilters holds a filter tree

- **WHEN** un consumer llama `filters.set({ and: [{ c: 'status', o: 'in', v: ['open'] }, { or: [...] }] })`
- **THEN** `filters.value()` devuelve ese mismo árbol, sin convertirlo a una lista plana de filtros

### Requirement: `usePaginatedDataTable` preset for server-paginated tables

El preset `usePaginatedDataTable` (en `@aurora/composables/presets/`) SHALL ser la composición canónica para listas server-paginated. Internamente compone:

- `useTableSearch`, `useTableSort`, `useTablePagination`, `useTableFilters`, `useTableSelection`, `useTableColumnVisibility`, `useTableColumnOrder`
- `useTableData<T>(...)` — carga via `paginate` callback que recibe en config
- `useDataTable` — binding atoms ↔ TanStack

Construye el query del fetch desde los atoms via los helpers existentes (`buildSortOrder`, `buildSearchWhere`, `buildFilterWhere`); el `where` de los filtros se compila desde el árbol de filtro del atom `useTableFilters`, con grupos AND/OR y hojas tipadas. Conecta `onSortingChange` → `refetch()`, `onPaginationChange` → `refetch()`, `setSearch` → `refetch()`, `setFilters` → `refetch()`. Cuando un cambio de search/filter ocurre, también resetea `pagination.set({pageIndex: 0, ...})` antes de refetch.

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
- **THEN** el atom de filtros contiene ese árbol y el primer fetch lo compila a `where` desde el árbol

#### Scenario: Filter tree with groups and typed leaves builds the where

- **WHEN** el atom de filtros contiene `{"or":[{"c":"amount","o":"between","v":["10","20"]},{"c":"status","o":"in","v":["open"]}]}`
- **THEN** el fetch envía un `where` con `or` de una condición `amount` con `gte` 10 y `lte` 20 y una condición `status` con `in: ['open']`, no una conjunción plana

#### Scenario: Working-state changes are observable

- **WHEN** el user ordena por `name` y luego cambia a la página 1
- **THEN** el estado de trabajo expuesto por el preset emite cada cambio con los valores vigentes de search, sort, page, size y filter
- **AND** el preset no ha modificado la URL
