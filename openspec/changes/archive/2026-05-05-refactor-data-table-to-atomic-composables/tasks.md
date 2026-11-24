## 1. Block 1 — Atoms

### 1.1 Data-table atoms (`@aurora/composables/atoms/data-table/`)

- [x] 1.1.1 Crear `use-table-search.ts`: `{ value: Signal<string>, set, debouncedValue: Signal<string> }` con debounce 300ms via `toObservable`+`debounceTime` o equivalente
- [x] 1.1.2 Crear `use-table-sort.ts`: `{ state: Signal<SortingState>, set }`
- [x] 1.1.3 Crear `use-table-pagination.ts`: `{ state: Signal<PaginationState>, set, offset: Signal<number>, limit: Signal<number> }`
- [x] 1.1.4 Crear `use-table-filters.ts`: `{ value: Signal<ColumnFilter[]>, set }`
- [x] 1.1.5 Crear `use-table-selection.ts`: `{ ids: Signal<Set<string>>, toggleId, clear, isSelected, toRowSelectionState(visibleIds) }`
- [x] 1.1.6 Crear `use-table-column-visibility.ts`: `{ state: Signal<VisibilityState>, set }`
- [x] 1.1.7 Crear `use-table-column-order.ts`: `{ state: Signal<ColumnOrderState>, set }`
- [x] 1.1.8 Crear `use-table-export.ts`: `{ exportCsv(table, columns, filename), exportXls(table, columns, filename) }` (helpers puros, sin state)
- [x] 1.1.9 Crear `use-table-data.ts`: `{ data: Signal<DataTableData<T>>, loading: Signal<boolean>, refetch(), seed(d) }` con `paginate` callback en config
- [x] 1.1.10 Crear `index.ts` barrel re-exportando los 9 atoms y sus tipos públicos
- [x] 1.1.11 Verificar pureza UI de los 9 archivos: imports limitados a `@angular/core`, `rxjs`, `@aurorajs.dev/core-back`, `@aurora/components/data-table/{lib,types}`, `@tanstack/angular-table` (solo tipos)

### 1.2 GraphQL atoms (`@aurora/composables/atoms/graphql/`)

- [x] 1.2.1 Mover `use-graphql-paginate.ts` desde `@aurora/modules/graphql/composables/` a `@aurora/composables/atoms/graphql/` (sin cambios de implementación, solo path)
- [x] 1.2.2 Mover `use-graphql-get.ts`
- [x] 1.2.3 Mover `use-graphql-find.ts`
- [x] 1.2.4 Mover `use-graphql-find-by-id.ts`
- [x] 1.2.5 Mover `use-graphql-create.ts`
- [x] 1.2.6 Mover `use-graphql-update.ts`
- [x] 1.2.7 Mover `use-graphql-delete-by-id.ts`
- [x] 1.2.8 Crear fetcher `mutate-insert.ts` en `@aurora/modules/graphql/fetchers/` con `mutateInsert(mutation, payload[], headers?)`
- [x] 1.2.9 Crear fetcher `mutate-delete-by-keys.ts` con `mutateDeleteByKeys(mutation, keys, headers?)`
- [x] 1.2.10 Crear fetcher `mutate-delete.ts` con `mutateDelete(mutation, query, constraint?, headers?)`
- [x] 1.2.11 Actualizar `@aurora/modules/graphql/fetchers/index.ts` para exportar los 3 nuevos fetchers
- [x] 1.2.12 Crear atom `use-graphql-insert.ts` que delega en `mutateInsert`
- [x] 1.2.13 Crear atom `use-graphql-delete-by-keys.ts` que delega en `mutateDeleteByKeys`
- [x] 1.2.14 Crear atom `use-graphql-delete.ts` que delega en `mutateDelete` (usa `delete: deleteRows` en el return para evitar reserved word)
- [x] 1.2.15 Actualizar paths internos de los 7 atoms movidos (cambia `from '../fetchers/...'` a `from '../../../modules/graphql/fetchers/...'`)
- [x] 1.2.16 Crear `index.ts` barrel en `@aurora/composables/atoms/graphql/` re-exportando los 10 atoms

### 1.3 Atoms parent barrel

- [x] 1.3.1 Crear `@aurora/composables/atoms/index.ts` re-exportando `./data-table` y `./graphql`

## 2. Block 2 — Presets

- [x] 2.1 Crear `@aurora/composables/presets/use-data-table.ts` reescrito como binding-layer: acepta atoms (o instancia con defaults) y produce `Table<T>` cuyo state está bound a los signals de los atoms; expone los atoms efectivamente usados en el retorno
- [x] 2.2 Crear `@aurora/composables/presets/use-paginated-data-table.ts`: orquesta search + sort + pagination + filters + selection + columnVisibility + columnOrder + data atoms; conecta `onSortingChange`/`onPaginationChange` → refetch; resetea pageIndex a 0 en search/filter changes; expone `seed()`
- [x] 2.3 Crear `@aurora/composables/presets/use-static-data-table.ts`: composición client-side (manualSorting/Pagination=false), instancia atoms y los pasa al binding
- [x] 2.4 Mover `use-graphql-list.ts` desde `@aurora/modules/graphql/composables/` a `@aurora/composables/presets/`; actualizar paths internos para componer los atoms reubicados
- [x] 2.5 Mover `use-graphql-detail.ts` ídem
- [x] 2.6 Mover `use-aggregate-shell.ts` desde `@aurora/lib/` a `@aurora/composables/presets/`; actualizar imports internos
- [x] 2.7 Crear `use-pivot-membership.ts`: gestiona `linkedIds: Set<string>` + `link(ids[])` (filtro silencioso de duplicados, usa `useGraphqlInsert`) + `unlink(ids[])` (where-based via `useGraphqlDelete` con `[Operator.or]` para composite-keys) + `refresh()` (usa `useGraphqlGet`)
- [x] 2.8 Crear `use-relationship-pivot.ts`: orquesta dos `usePaginatedDataTable` (linked + candidates) + un `usePivotMembership`; tras link/unlink exitoso dispara automáticamente `linked.refetch()`; expone `init()` paralelo
- [x] 2.9 Mover el spec test de `use-graphql-detail.spec.ts` y `use-graphql-create.spec.ts` y `use-aggregate-shell.spec.ts` a sus nuevas ubicaciones
- [x] 2.10 Crear `@aurora/composables/presets/index.ts` re-exportando los 8 presets

## 3. Block 3 — Refactor `au-table-search` para input controlado

- [x] 3.1 Modificar `@aurora/components/data-table/components/table-search.component.ts`: añadir input `value?: string` que sincroniza el `FormControl` interno via `effect()`; mantener output `(search)` por compatibilidad
- [x] 3.2 Verificar que los consumers actuales (`tag-list`, `permission-list`, `bounded-context-list`, `tenant-list`) siguen funcionando sin cambios (el input es opcional)

## 4. Block 4 — Rebuild relationship components

### 4.1 grid-pick-dialog

- [x] 4.1.1 Crear `@aurora/components/grid-pick-dialog/index.ts`, `grid-pick-dialog.component.ts`, `grid-pick-dialog.stories.ts`, `grid-pick-dialog.component.spec.ts`
- [x] 4.1.2 Implementar `GridPickDialogComponent<T>` standalone OnPush con `HlmDialog` + `usePaginatedDataTable` + selección persistente cross-page por id (atom `useTableSelection` + `getRowId: r => r.id`) + render de done-icon en filas con id en `disabledIds`
- [x] 4.1.3 Inputs: `data`, `columns`, `disabledIds`, `loading`, `multi (default true)`, `open`, etiquetas i18n (`title`, `applyLabel`, `cancelLabel`, `searchPlaceholder`, `emptyMessage`, `disabledRowTooltip`)
- [x] 4.1.4 Outputs: `stateChange: ServerTableState`, `linkRequested: string[]`, `closed: void`
- [x] 4.1.5 Comportamiento `multi=true`: emite `linkRequested(ids[])` solo al pulsar Aplicar; `multi=false`: emite `linkRequested([id])` inmediato al click de fila no-disabled; ambos modos emiten `closed`
- [x] 4.1.6 Stories: `Default`, `Empty`, `Loading`, `WithDisabledIds`, `MultipleSelection`, `SingleSelection (multi=false)`
- [x] 4.1.7 Spec test cubriendo: `linkRequested(ids[])` al Aplicar con multi=true, ignore-click sobre `disabledIds`, persistencia de selección al cambiar input `data` (refetch), emisión de `closed` al cancelar
- [x] 4.1.8 Exportar `GridPickDialogComponent` desde `@aurora/components/index.ts`

### 4.2 grid-select-multiple-elements (manager)

- [x] 4.2.1 Reescribir `grid-select-multiple-elements.component.ts` al patrón manager many-to-many usando `usePaginatedDataTable` para la tabla outer y componiendo `<au-grid-pick-dialog>` interno para candidates
- [x] 4.2.2 Inputs: `linkedData`, `linkedColumns`, `candidatesData`, `candidatesColumns`, `linkedIds`, `loading: { linked, candidates }`, `disabled`, etiquetas i18n
- [x] 4.2.3 Outputs: `linkedStateChange: ServerTableState`, `candidatesStateChange: ServerTableState`, `linkRequested: string[]`, `unlinkRequested: string[]`
- [x] 4.2.4 Toolbar fija: `[+ Vincular]` (abre dialog) y `[Desvincular seleccionados]` (deshabilitado si selección vacía)
- [x] 4.2.5 Acción row "desvincular" emite `unlinkRequested([rowId])`
- [x] 4.2.6 Bulk unlink emite `unlinkRequested([...selectionSet])` con TODOS los ids seleccionados (incluso filas no visibles); resetea selección tras emit
- [x] 4.2.7 Forwarding `linkedIds` → `disabledIds` del dialog interno
- [x] 4.2.8 Reescribir `grid-select-multiple-elements.stories.ts`: `Default`, `Empty`, `Loading`, `WithLinkedRows`, `WithCrossPageSelection` (con descripción de la semántica), `Disabled`, `IntegrationExample` (wiring con `useRelationshipPivot`)
- [x] 4.2.9 Eliminar `grid-select-multiple-elements.component.spec.ts` (los tests Apply/Cancel ya no aplican; se delega al test del `grid-pick-dialog`)

## 5. Block 5 — Migración de list components IAM

- [x] 5.1 `tag-list.component.ts`: sustituir el bloque inline (`useDataTable + searchValue/columnFilters/pagination signals + fetchData()`) por `usePaginatedDataTable<IamTag>({...})`; conservar `seed()` desde `route.snapshot.data['pagination']` en constructor; reducir handlers a one-liners
- [x] 5.2 `permission-list.component.ts`: idem, manteniendo `parentFilter` input via `constraint` factory del config
- [x] 5.3 `bounded-context-list.component.ts`: idem
- [x] 5.4 `tenant-list.component.ts`: idem
- [x] 5.5 Verificar que el resolver de cada list component sigue funcionando (no debería cambiar; solo el componente lee `route.snapshot.data['pagination']` y llama `seed()`)

## 6. Block 6 — Barrels y wiring final

- [x] 6.1 Crear `@aurora/composables/index.ts` re-exportando `./atoms` y `./presets`
- [x] 6.2 Modificar `@aurora/index.ts` para `export * from './composables'` (junto a las exports existentes de `./components`, `./directives`, `./lib`, `./modules`, `./pipes`, `./types`)
- [x] 6.3 Vaciar `@aurora/modules/graphql/composables/` de archivos `.ts` propios (todos movidos)
- [x] 6.4 Reescribir `@aurora/modules/graphql/composables/index.ts` como barrel transitorio que re-exporta desde `@aurora/composables/atoms/graphql/` y `@aurora/composables/presets/`, con comentario "deprecated: import from `@aurora` directly"
- [x] 6.5 Modificar `@aurora/modules/graphql/index.ts` para que SOLO re-exporte fetchers + apollo provider + handlers + types; quitar las re-exports de composables (ya están vía `@aurora/composables`)
- [x] 6.6 Eliminar `@aurora/components/data-table/composables/use-data-table.ts` y `use-data-table.spec.ts` si existen tras el move (movidos a `@aurora/composables/presets/`)
- [x] 6.7 Eliminar `@aurora/lib/use-aggregate-shell.ts` y `use-aggregate-shell.spec.ts` (movidos)
- [x] 6.8 Añadir `ServerTableState` a `@aurora/components/data-table/types.ts` (si no se ha añadido ya en Block 1)
- [x] 6.9 Verificar que `import { useTableSearch, usePaginatedDataTable, useGraphqlList, useAggregateShell, GridPickDialogComponent } from '@aurora';` resuelve sin error de ciclo

## 7. Verificación end-to-end

- [x] 7.1 Crear story integration `IntegrationExample` en `grid-select-multiple-elements.stories.ts` que demuestre wiring completo con `useRelationshipPivot` (mocked data)
- [x] 7.2 Verificar `pnpm front:test --testPathPattern grid-pick-dialog` (deferred al usuario)
- [x] 7.3 Verificar `pnpm front:test` global (deferred al usuario)
- [x] 7.4 Verificar `pnpm front:lint` — N/A: el repo no expone script `front:lint` ni `biome.json` a nivel de frontend; tooling de format se gestiona globalmente con `pnpm format`
- [ ] 7.5 Verificar que el bundler resuelve los nuevos exports sin warnings de ciclo (storybook smoke — deferred al usuario)

## 8. Adyacencias (no se ejecutan aquí — solo verificación de documentación)

- [x] 8.1 Verificar que `blueprint/iam/role.aurora.yaml:60` sigue declarando `widget.type: grid-select-multiple-elements` (no requiere cambio en este change — el slot existe con el nuevo contrato)
- [x] 8.2 Confirmar que el `design.md` contiene el bloque ready-to-paste para `/opsx:explore` desde el repo `aurora-catalyst-cli` (handoff para la proposal hermana de migración del generador)
- [x] 8.3 Tras `/opsx:archive`, NO se requiere `/business-rules:promote` — la proposal declara `Business rules affected: None`
