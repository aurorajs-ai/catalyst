# relationship-components Specification

## Purpose
TBD - created by archiving change add-relationship-components. Update Purpose after archive.

## Requirements

### Requirement: Four components delivered under `@aurora/components/`

The `@aurora/components/` catalog SHALL expose five standalone Angular components in the folders `async-select-search/`, `grid-select-element/`, `grid-select-multiple-elements/`, `grid-elements-manager/`, and `grid-pick-dialog/`, each with its `index.ts` re-exported from the root barrel `@aurora/components/index.ts`. Each component SHALL have `ChangeDetectionStrategy.OnPush` and use signals (no `BehaviorSubject`, no imperative mutable state).

`grid-pick-dialog` is a reusable presentational component: it wraps `HlmDialog` and a table in manual (server) mode, and it never fetches. The host owns the server-paginated data, typically through `usePaginatedDataTable`, and reacts to the dialog's `stateChange`. It is consumed internally by `grid-select-multiple-elements` (many-to-many manager, multi-pick) and by `grid-select-element` (many-to-one, single-pick).

#### Scenario: Consumer imports any of the five components from the aggregated barrel

- **WHEN** a developer writes `import { GridPickDialog } from '@aurora/components';`
- **THEN** TypeScript resolves the symbol from the barrel and the bundler reports no cycle warning

#### Scenario: Each component is standalone

- **WHEN** the `@Component` decorator of any of the five is inspected
- **THEN** the decorator does not set `standalone: true` explicitly (Angular v20+ default) and declares `imports: [...]` with its dependencies

#### Scenario: The pick dialog never fetches

- **WHEN** the `grid-pick-dialog` source is inspected
- **THEN** it imports no GraphQL composable, fetcher or Apollo symbol; its rows come only from its `data` input

### Requirement: Uniform input/output contract without ControlValueAccessor

Los cuatro componentes SHALL NOT implementar `ControlValueAccessor`, SHALL NOT proveer `NG_VALUE_ACCESSOR`, y SHALL NOT aceptar un `FormControl` como input. El contrato SHALL ser exclusivamente `value` como input + `valueChange` como output + inputs/outputs adicionales específicos del componente. Razón: migración a Signal Forms prevista en 1-2 meses; CVA sería deuda técnica a rehacer.

#### Scenario: Component does not participate in Reactive Forms via form-control-name

- **WHEN** un consumer escribe `<aurora-async-select-search formControlName="clientId" />` dentro de un `[formGroup]`
- **THEN** el wiring Reactive Forms NO funciona (el componente no es un CVA); el consumer DEBE usar `[value]="form.controls.clientId.value"` + `(valueChange)="form.controls.clientId.setValue($event)"`

#### Scenario: Component has no provider for NG_VALUE_ACCESSOR

- **WHEN** se inspecciona los `providers` y `@Component` decorator de cualquiera de los cuatro
- **THEN** no aparece `{ provide: NG_VALUE_ACCESSOR, ..., multi: true }` ni análogo

### Requirement: Spartan-ng primitives as UI foundation

Each component SHALL be built on `@spartan-ng/helm/*` primitives (and `@spartan-ng/brain/*` where they apply), without falling back to Angular Material or to native HTML with custom styles. The canonical composition of each component SHALL be:

- `async-select-search` → `hlm-combobox` + `hlm-command` + `hlm-popover` + `hlm-spinner` + `hlm-input`
- `grid-select-element` → `hlm-button` (trigger) + `<au-grid-pick-dialog>` in single-pick mode (`multi=false`)
- `grid-select-multiple-elements` → `useDataTable` in manual mode (outer linked table) + `<au-grid-pick-dialog>` (candidates dialog) + `hlm-button` (toolbar) + `hlm-checkbox` (via `useTableSelection`)
- `grid-elements-manager` → `hlm-button` (add/edit/delete) + `useStaticDataTable` (rows in memory) + `hlm-alert-dialog` (delete confirmation)
- `grid-pick-dialog` → `hlm-dialog` + `useDataTable` in manual mode + `au-data-table` + `au-table-search` + `au-table-pagination` + `hlm-button` (Apply/Cancel toolbar) + `hlm-checkbox`

#### Scenario: grid-* components consume the new presets, not raw createAngularTable

- **WHEN** the code of `grid-select-multiple-elements` or `grid-pick-dialog` is inspected
- **THEN** both bind their table through `useDataTable` with manual sorting and pagination, and neither instantiates `createAngularTable` directly
- **AND** the server-paginated state (`usePaginatedDataTable`) lives in the host, not in the component

#### Scenario: grid-select-element renders no table of its own

- **WHEN** the template of `grid-select-element` is inspected
- **THEN** it contains the trigger button and one `<au-grid-pick-dialog>`, and no `<table>` element

### Requirement: `Option<T>` shape in components types barrel

El paquete `@aurora/components` SHALL exportar una interfaz `Option<T = string>` con la shape canónica `{ value: T; label: string; disabled?: boolean }`. `async-select-search` SHALL consumir esta shape como input `options: Option[]`. Los componentes `grid-*` pueden usar entidades genéricas `<T>` con `ColumnConfig<T>[]` porque el modelo de columnas del data-table ya define su shape.

#### Scenario: Option type is reusable across frontend code

- **WHEN** un consumer escribe `import { Option } from '@aurora/components';`
- **THEN** el tipo se resuelve con la shape `{ value: string; label: string; disabled?: boolean }` (genérico por defecto en `string`)

### Requirement: `grid-elements-manager` is events-only

`grid-elements-manager` SHALL emitir outputs `addRequested: void`, `editRequested: T`, `deleteRequested: T` (post-confirmación) y `valueChange: T[]`. El componente NO SHALL gestionar internamente el form del child ni embeber un dialog de form — esa orquestación SHALL ser responsabilidad del consumer, que escucha los `*Requested` outputs para abrir su propio dialog/form/drawer.

El componente SÍ SHALL gestionar internamente la confirmación de delete mediante `hlm-alert-dialog`, para que el consumer no tenga que repetir esa UX en cada uso.

#### Scenario: Manager emits addRequested on Add button click

- **WHEN** el usuario clicka el botón "Add" dentro del manager
- **THEN** el componente emite `addRequested()` y NO abre ningún dialog interno; el consumer decide qué mostrar en respuesta

#### Scenario: Manager emits editRequested with the row data

- **WHEN** el usuario clicka el botón Edit de una fila específica
- **THEN** el componente emite `editRequested(row)` con el objeto completo de la fila; el manager NO renderiza ningún form para editar

#### Scenario: Manager confirms delete internally before emitting

- **WHEN** el usuario clicka el botón Delete de una fila
- **THEN** el componente abre `hlm-alert-dialog` con mensaje de confirmación; si el usuario confirma, emite `deleteRequested(row)` + `valueChange(value().filter(r => r !== row))`; si cancela, no emite nada

### Requirement: Co-located storybook stories per component

Cada uno de los cinco componentes SHALL tener un fichero `<slug>.stories.ts` co-located en la misma carpeta que el `.component.ts`, siguiendo la convención de `component-catalog`. Cada story SHALL incluir al menos los estados `Default`, `Empty` y `Loading`. Stories adicionales específicas por componente SHALL incluir:

- `async-select-search` → `LongList`, `Disabled`, `Error`
- `grid-select-element` → `CustomCells`, `Disabled`
- `grid-select-multiple-elements` → `WithLinkedRows`, `WithCrossPageSelection`, `Disabled`, `IntegrationExample` (wiring con `useRelationshipPivot`)
- `grid-elements-manager` → `WithRows`, `DeleteConfirmation`
- `grid-pick-dialog` → `WithDisabledIds` (filas ya vinculadas), `MultipleSelection`, `SingleSelection` (multi=false)

#### Scenario: Story file exists next to component

- **WHEN** se inspecciona cualquier carpeta de los cinco componentes
- **THEN** al lado del `.component.ts` existe un `.stories.ts` con `export default` de `Meta` + al menos un `export const <Story>: StoryObj` con `name`

#### Scenario: grid-select-multiple-elements documents cross-page selection semantics

- **WHEN** el usuario abre la story `WithCrossPageSelection`
- **THEN** la story documenta que la selección persiste por id a través de paginate/sort/filter y que `unlinkRequested` puede emitir IDs de filas no visibles

### Requirement: Unit test coverage for `grid-select-element`

`grid-select-element` SHALL have a `grid-select-element.component.spec.ts` that covers: opening the dialog, the request of the first page on open, the propagation of `stateChange` (page, sort and search), the emission of the picked id through `value`, the trigger label from `selected` and from the picked row, the label surviving a page change, the blocked opening when `disabled` is true, and the label association through `hlmFieldLabel`.

`grid-pick-dialog` SHALL have a `grid-pick-dialog.component.spec.ts` that covers: the emission of `linkRequested(ids[])` on Apply with `multi=true`, the ignored click on `disabledIds`, the selection surviving a change of the `data` input (the selection survives a re-fetch), the emission of `closed` on cancel, and `stateChange` carrying `filter: null`.

A host-integration spec SHALL wire `grid-select-element` to `usePaginatedDataTable` with a stubbed paginate function, the same way the generated host does, and SHALL prove that the next page and the search each reach the paginate call.

`grid-select-multiple-elements` (manager) and the other components do NOT require their own unit test beyond what is stated in their requirements — the stories act as a smoke test.

#### Scenario: grid-pick-dialog spec covers selection persistence through data refetch

- **WHEN** the test simulates: initial `data` input → the user selects the row with id="x" → the `data` input changes (refetch with another page, row "x" absent)
- **THEN** it asserts that the internal selection still contains "x"
- **AND** Apply would emit `["x"]` even though "x" is not visible

#### Scenario: Host-integration spec fails when the next page is not requested

- **WHEN** the host-integration test opens the dialog and moves to the next page
- **THEN** it asserts that the stubbed paginate function received `offset` equal to the page size and `limit` equal to the page size
- **AND** the assertion fails if the component or the host stops requesting that page

#### Scenario: Host-integration spec proves the search reaches the query

- **WHEN** the test types a search term while on page 2
- **THEN** the stubbed paginate function receives `offset` 0 and a `where` holding an `or` of `iLike` conditions over the searchable columns, a relation column such as `boundedContext.name` nested as `{ boundedContext: { name: { iLike } } }`

### Requirement: `grid-select-multiple-elements` is a many-to-many manager

`grid-select-multiple-elements` SHALL implementar el patrón manager many-to-many: una tabla outer siempre visible con los items vinculados (linked) y un `<au-grid-pick-dialog>` interno que se abre para añadir candidatos. NO SHALL ofrecer Apply/Cancel sobre un value pre-cargado; las acciones link/unlink emiten outputs inmediatamente y el host es responsable de hacer la mutation y refrescar los datos.

El componente SHALL exponer este contrato I/O:

**Inputs:**
- `linkedData: DataTableData<TLinked>`
- `linkedColumns: DataTableColumnDef<TLinked>[]`
- `candidatesData: DataTableData<TCandidate>`
- `candidatesColumns: DataTableColumnDef<TCandidate>[]`
- `linkedIds: Set<string>` — IDs ya vinculados; el dialog renderiza done-icon en estas filas
- `loading: { linked?: boolean; candidates?: boolean }`
- `disabled: boolean`
- Etiquetas i18n: `title`, `dialogTitle`, `linkButtonLabel`, `bulkUnlinkButtonLabel`, `rowUnlinkActionLabel`, `searchPlaceholder`, `emptyLinkedMessage`, `emptyCandidatesMessage`

**Outputs:**
- `linkedStateChange: ServerTableState`
- `candidatesStateChange: ServerTableState`
- `linkRequested: string[]` (uno o N IDs a vincular)
- `unlinkRequested: string[]` (uno o N IDs a desvincular)

El export se gestiona internamente vía `<au-table-export>` (página visible). No se emite output de export.

#### Scenario: Manager renders linked table with toolbar

- **WHEN** un consumer monta el manager con `linkedData.rows` con 3 filas
- **THEN** se renderiza una tabla con esas 3 filas y una toolbar con botón "+" y botón "Desvincular seleccionados" (deshabilitado si no hay selección)

#### Scenario: Manager opens dialog on link button click

- **WHEN** el usuario clica el botón "+" de la toolbar
- **THEN** se abre el `<au-grid-pick-dialog>` interno alimentado con `candidatesData`, `candidatesColumns`, y `disabledIds=linkedIds`

#### Scenario: Manager emits linkRequested on dialog Apply

- **WHEN** el usuario tickea 2 filas no-vinculadas en el dialog y pulsa "Añadir seleccionados"
- **THEN** el manager emite `linkRequested(["id-a", "id-b"])` y el dialog se cierra

#### Scenario: Manager emits unlinkRequested for single row action

- **WHEN** el usuario clica la acción "desvincular" de una fila específica de la tabla outer
- **THEN** el manager emite `unlinkRequested(["id-row"])`

#### Scenario: Manager emits unlinkRequested for bulk

- **WHEN** el usuario tiene N filas seleccionadas en la tabla outer (acumuladas a través de paginate/sort/filter, alguna posiblemente no visible) y pulsa "Desvincular seleccionados"
- **THEN** el manager emite `unlinkRequested([...todos los N ids seleccionados])`

#### Scenario: Manager has no Apply/Cancel mechanism

- **WHEN** se inspecciona el template y la API del componente
- **THEN** no existe `value: string[]` input ni `valueChange: string[]` output ni botones Apply/Cancel sobre commit batch

### Requirement: Outer-table selection persists by id across paginate/sort/filter

La selección de filas en la tabla outer del manager SHALL persistir por `id` mediante el atom `useTableSelection` con `getRowId: r => r.id` propagado al binding. La selección SHALL sobrevivir cambios de paginación, ordenación y filtrado server-side, INCLUSO si las filas previamente seleccionadas dejan de estar presentes en el `linkedData.rows` actual.

#### Scenario: Selection survives pagination

- **WHEN** el usuario selecciona la fila con id="x" en página 1, navega a página 2, y vuelve
- **THEN** la fila con id="x" sigue marcada como seleccionada

#### Scenario: Selection survives server-side filter that hides selected rows

- **WHEN** el usuario selecciona id="x", aplica un filtro que excluye id="x", y la nueva `linkedData.rows` no contiene id="x"
- **THEN** id="x" sigue siendo parte de la selección interna; un click en "Desvincular seleccionados" emitiría `unlinkRequested([..., "x"])`

#### Scenario: Selection clears after host-acknowledged unlink

- **WHEN** el host emite `unlinkRequested(ids[])` con éxito y refresca `linkedData`
- **THEN** la selección interna SHALL limpiarse (el componente la resetea inmediatamente al emitir bulk-unlink, así que los ids desvinculados ya no aparecen como seleccionados tras el refetch)

### Requirement: `grid-pick-dialog` is a reusable server-paginated picker

`grid-pick-dialog` SHALL be a standalone presentational component that wraps `HlmDialog` and a table in manual (server) mode; the host owns the server-paginated data (typically through `usePaginatedDataTable`) and reacts to `stateChange`. It SHALL support multi-pick (many-to-many) and single-pick (many-to-one), controlled by the `multi` input. Rows whose id is in `disabledIds` SHALL render a done icon instead of the selection control and SHALL ignore user interaction. The pagination footer SHALL count the selected rows of every page, the same number the Apply button shows. When the host binds no `applyLabel`, `cancelLabel` or `searchPlaceholder`, the dialog SHALL render the translation of the root keys `AddSelected`, `Cancel` and `SearchPlaceholder` in the active language.

**Inputs:**
- `data: DataTableData<T>`, `columns: DataTableColumnDef<T>[]`
- `disabledIds: Set<string>`
- `loading: boolean`, `multi: boolean (default true)`, `open: boolean`
- i18n labels: `title`, `applyLabel`, `cancelLabel`, `searchPlaceholder`, `emptyMessage`, `disabledRowTooltip`; `applyLabel`, `cancelLabel` and `searchPlaceholder` are optional and fall back to the translated root keys

**Outputs:**
- `stateChange: ServerTableState` — sort, page and search; `filter` is always `null` (the dialog offers no column filters)
- `linkRequested: string[]` — `multi=true` emits the array on Apply; `multi=false` emits `[id]` on the click of a non-disabled row
- `closed: void`

#### Scenario: Dialog renders done-icon for disabled rows

- **WHEN** a row has its id in `disabledIds`
- **THEN** the selection cell renders a done icon and no interactive checkbox

#### Scenario: Dialog ignores click on disabled row

- **WHEN** the user clicks a row whose id is in `disabledIds`
- **THEN** the internal selection does not change and no output is emitted

#### Scenario: Dialog emits linkRequested on Apply with multi=true

- **WHEN** `multi=true`, the user selects 3 non-disabled rows and presses Apply
- **THEN** the dialog emits `linkRequested(["id-a", "id-b", "id-c"])` and emits `closed`

#### Scenario: Dialog emits linkRequested immediately with multi=false

- **WHEN** `multi=false` and the user clicks a non-disabled row
- **THEN** the dialog emits `linkRequested(["id-clicked"])` and emits `closed` with no Apply needed

#### Scenario: A search resets the page

- **WHEN** the user is on page 3 and types a search term
- **THEN** the dialog emits `stateChange` with that search, `pagination.pageIndex` 0 and `filter: null`

#### Scenario: Footer counts the selection of every page

- **WHEN** `multi=true`, the user selects 2 rows on page 1, the host replaces `data` with page 2 and the user selects 1 row there
- **THEN** the pagination footer reads 3 selected rows and the Apply button reads `(3)`

#### Scenario: Default labels are translated

- **WHEN** the active language is `es` and the host binds no `applyLabel`, `cancelLabel` or `searchPlaceholder`
- **THEN** the buttons read «Añadir seleccionados» and «Cancelar» and the search placeholder reads «Filtrar...»

#### Scenario: A bound label wins over the translation

- **WHEN** the host binds `cancelLabel` to «Cerrar»
- **THEN** the cancel button reads «Cerrar»

### Requirement: Pivot composables in `@aurora/composables/presets/`

Los presets `usePivotMembership` y `useRelationshipPivot` SHALL vivir en `@aurora/composables/presets/` y proveer la capa de datos para el manager many-to-many.

**`usePivotMembership<TPivot>(config)`**: gestiona el conjunto completo de IDs vinculados de un padre + métodos `link(ids[])` (con filtro silencioso de duplicados), `unlink(ids[])` (where-based bulk delete con `[Operator.or]` para composite keys), `refresh()`. Compone `useGraphqlGet` + `useGraphqlInsert` + `useGraphqlDelete` (atoms graphql).

**`useRelationshipPivot<TLinked, TCandidate>(config)`**: orquesta dos `usePaginatedDataTable` (linked + candidates) + un `usePivotMembership`. Tras un `link`/`unlink` exitoso dispara automáticamente `linked.refetch()`. Expone `init()` para fetch coordinado inicial.

#### Scenario: usePivotMembership silently skips already-linked ids on link

- **WHEN** `linkedIds()` es `Set(["a","b"])` y el host llama `link(["a","c"])`
- **THEN** el composable solo crea 1 pivot row (para "c")
- **AND** tras refresh, `linkedIds()` es `Set(["a","b","c"])`

#### Scenario: useRelationshipPivot triggers automatic linked refetch after link

- **WHEN** el host llama `pivot.membership.link(["x"])` y la mutación resuelve con éxito
- **THEN** el composable invoca automáticamente `linked.refetch()` antes de resolver la promise
- **AND** `linked.data()` refleja la nueva membership al resolver

#### Scenario: useRelationshipPivot composes the three primitives without re-implementing logic

- **WHEN** se inspecciona `useRelationshipPivot`
- **THEN** invoca `usePaginatedDataTable` dos veces y `usePivotMembership` una vez; no reimplementa lógica de paginación ni de membership inline

### Requirement: `grid-select-element` picks one row from a host-paginated dialog

`grid-select-element` SHALL be a trigger button that opens `<au-grid-pick-dialog>` in single-pick mode. The host owns the rows: the component receives `data`, `columns` and `loading`, and emits `stateChange: ServerTableState` for every sort, page or search change. A click on a row SHALL set `value` to the row id and close the dialog. It keeps `value` as a model, so it binds with `[formField]`.

#### Scenario: Opening requests the first page

- **WHEN** the user opens the dialog
- **THEN** the component emits `stateChange` with `pagination.pageIndex` 0, an empty search and `filter: null`

#### Scenario: Nothing is requested while the dialog is closed

- **WHEN** the component renders and the user never opens the dialog
- **THEN** the component emits no `stateChange`

#### Scenario: Picking a row sets the value

- **WHEN** the user clicks the row with id `p2` on the current page
- **THEN** `value` becomes `p2`, the dialog closes and `valueChange` emits `p2`

#### Scenario: Disabled blocks opening

- **WHEN** `disabled` is true
- **THEN** the trigger button is disabled and the dialog cannot open

### Requirement: The trigger label of `grid-select-element` never depends on the current page

The component SHALL label the selected value with `displayWith` applied to the entity whose id equals `value`: the last picked row, else the `selected` input (the linked entity of the record). It SHALL show the placeholder when `value` is null or neither source holds that id. The current page of `data` SHALL NOT be the source of the label.

#### Scenario: Label from the record on open

- **WHEN** `value` is `p1`, `selected` is `{ id: 'p1', code: 'AB', name: 'Foo' }`, `displayWith` renders `'{code} - {name}'` and `data` is empty
- **THEN** the trigger reads `AB - Foo`

#### Scenario: Label survives a page change after a pick

- **WHEN** the user picks `p2` on page 1, and the host later replaces `data` with page 2, which does not hold `p2`
- **THEN** the trigger still reads the label of `p2`

#### Scenario: Unresolvable id shows the placeholder

- **WHEN** `value` is `p9` and neither the picked row nor `selected` has id `p9`
- **THEN** the trigger shows the placeholder

### Requirement: `grid-select-element` clears a nullable value

`grid-select-element` SHALL accept `showClear` (boolean attribute, default `false`). When `showClear` is true and `value` is not null, the trigger SHALL show a clear button that sets `value` to `null` without opening the dialog. The clear button SHALL NOT render when `showClear` is false, when `value` is null or when `disabled` is true.

#### Scenario: Clearing sets the value to null

- **WHEN** `showClear` is true, `value` is `p1` and the user presses the clear button
- **THEN** `value` becomes `null`, `valueChange` emits `null`, the trigger shows the placeholder and the dialog stays closed

#### Scenario: No clear button without showClear

- **WHEN** `showClear` is false and `value` is `p1`
- **THEN** the trigger renders no clear button

#### Scenario: No clear button while disabled or empty

- **WHEN** `showClear` is true and either `disabled` is true or `value` is null
- **THEN** the trigger renders no clear button
