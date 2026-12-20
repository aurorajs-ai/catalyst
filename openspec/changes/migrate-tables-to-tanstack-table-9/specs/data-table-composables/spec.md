# Spec Delta

## MODIFIED Requirements

### Requirement: `useDataTable` preset binds atoms to a TanStack table

El preset `useDataTable` (en `@aurora/composables/presets/use-data-table.ts`) SHALL aceptar atoms (o instanciarlos con defaults) y producir un `Table<T>` cuyo `state` está enlazado a las señales de los atoms. NO SHALL mantener signals propios para sort/pagination/columnFilters/visibility/order/rowSelection — el state vive UNA vez en los atoms. The table SHALL be built in an Angular injection context with the shared feature set of the facade (`data-table-engine-facade`); the preset SHALL therefore be called from a field initializer, a constructor or another valid injection context.

**Config:**
- `data: () => T[]` (rows visibles)
- `columns: DataTableColumnDef<T>[]`
- `getRowId?: (row: T) => string`
- `enableRowSelection?: boolean | ((row: Row<T>) => boolean)`
- `manualSorting?: boolean`, `manualPagination?: boolean`, `totalRows?: () => number`, `pageSize?: number`
- Atoms (todos opcionales — si no se pasan, el preset los instancia con defaults):
  - `sort?: ReturnType<typeof useTableSort>`
  - `pagination?: ReturnType<typeof useTablePagination>`
  - `filters?: ReturnType<typeof useTableFilters>`
  - `selection?: ReturnType<typeof useTableSelection>`
  - `columnVisibility?: ReturnType<typeof useTableColumnVisibility>`
  - `columnOrder?: ReturnType<typeof useTableColumnOrder>`

**Returns:**
- `table: Table<T>` (TanStack, typed with the shared feature set)
- `hidableColumns: () => Column<T>[]`
- Los atoms efectivamente usados (re-exposed para que el host pueda leerlos sin instanciarlos él mismo)

#### Scenario: useDataTable owns no state of its own

- **WHEN** se inspecciona el código de `useDataTable`
- **THEN** no aparece ningún `signal<SortingState>`, `signal<PaginationState>`, `signal<ColumnFilter[]>`, `signal<RowSelectionState>`, `signal<VisibilityState>`, `signal<ColumnOrderState>` directamente en `useDataTable`
- **AND** todas esas señales vienen de atoms (recibidos por config o instanciados con defaults)

#### Scenario: TanStack onXxxChange callbacks delegate to atom setters

- **WHEN** TanStack emite un cambio (ej. user clica un sort header)
- **THEN** el `onSortingChange` callback pasado a la construcción de la tabla (resolving both the value and the updater-function forms) llama a `sort.set(next)` del atom
- **AND** el atom es la única fuente de verdad — la próxima lectura del estado de ordenación de la tabla viene del atom

#### Scenario: The table is built with the shared feature set

- **WHEN** `useDataTable` builds the table
- **THEN** it uses the shared feature set exported by the facade, declared outside the signal-tracked options initializer
- **AND** it declares no feature set of its own
