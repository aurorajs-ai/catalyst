# relationship-components Specification

## Purpose
TBD - created by archiving change add-relationship-components. Update Purpose after archive.
## Requirements
### Requirement: Four components delivered under `@aurora/components/`

El catálogo `@aurora/components/` SHALL exponer cinco componentes Angular standalone en las carpetas `async-select-search/`, `grid-select-element/`, `grid-select-multiple-elements/`, `grid-elements-manager/`, y `grid-pick-dialog/`, cada uno con su `index.ts` reexportado desde el barrel raíz `@aurora/components/index.ts`. Cada componente SHALL tener `ChangeDetectionStrategy.OnPush` y usar signals (no `BehaviorSubject`, no estado mutable imperativo).

`grid-pick-dialog` es un componente reutilizable: encapsula `HlmDialog` + tabla server-paginada via `usePaginatedDataTable`. Es consumido internamente por `grid-select-multiple-elements` (manager many-to-many) y está disponible para futuros consumers que necesiten un picker de tabla (e.g. una versión server-paginated de `grid-select-element`).

#### Scenario: Consumer imports any of the five components from the aggregated barrel

- **WHEN** un desarrollador escribe `import { GridPickDialogComponent } from '@aurora/components';`
- **THEN** el TypeScript resuelve el símbolo desde el barrel y el bundler no produce warning de ciclo

#### Scenario: Each component is standalone

- **WHEN** se inspecciona el `@Component` decorator de cualquiera de los cinco
- **THEN** el decorador no incluye `standalone: true` explícito (Angular v20+ default) y sí incluye `changeDetection: ChangeDetectionStrategy.OnPush` y `imports: [...]` con sus dependencias

### Requirement: Uniform input/output contract without ControlValueAccessor

Los cuatro componentes SHALL NOT implementar `ControlValueAccessor`, SHALL NOT proveer `NG_VALUE_ACCESSOR`, y SHALL NOT aceptar un `FormControl` como input. El contrato SHALL ser exclusivamente `value` como input + `valueChange` como output + inputs/outputs adicionales específicos del componente. Razón: migración a Signal Forms prevista en 1-2 meses; CVA sería deuda técnica a rehacer.

#### Scenario: Component does not participate in Reactive Forms via form-control-name

- **WHEN** un consumer escribe `<aurora-async-select-search formControlName="clientId" />` dentro de un `[formGroup]`
- **THEN** el wiring Reactive Forms NO funciona (el componente no es un CVA); el consumer DEBE usar `[value]="form.controls.clientId.value"` + `(valueChange)="form.controls.clientId.setValue($event)"`

#### Scenario: Component has no provider for NG_VALUE_ACCESSOR

- **WHEN** se inspecciona los `providers` y `@Component` decorator de cualquiera de los cuatro
- **THEN** no aparece `{ provide: NG_VALUE_ACCESSOR, ..., multi: true }` ni análogo

### Requirement: Spartan-ng primitives as UI foundation

Cada componente SHALL construirse sobre primitives de `@spartan-ng/helm/*` (y `@spartan-ng/brain/*` donde aplique), sin caer de vuelta a Angular Material ni a HTML nativo con estilos custom. La composición canónica de cada componente SHALL ser:

- `async-select-search` → `hlm-combobox` + `hlm-command` + `hlm-popover` + `hlm-spinner` + `hlm-input`
- `grid-select-element` → `hlm-button` (trigger) + `hlm-dialog` + `useDataTable` (cliente o server según consumer)
- `grid-select-multiple-elements` → `usePaginatedDataTable` (tabla outer linked) + `<au-grid-pick-dialog>` (dialog candidatos) + `hlm-button` (toolbar) + `hlm-checkbox` (via `useTableSelection`)
- `grid-elements-manager` → `hlm-button` (add/edit/delete) + `useStaticDataTable` (rows in-memory) + `hlm-alert-dialog` (confirmación de delete)
- `grid-pick-dialog` → `hlm-dialog` + `usePaginatedDataTable` + `hlm-button` (toolbar Aplicar/Cancelar) + `hlm-checkbox`

#### Scenario: grid-* components consume the new presets, not raw createAngularTable

- **WHEN** se inspecciona el código de `grid-select-multiple-elements` o `grid-pick-dialog`
- **THEN** ambos importan y consumen `usePaginatedDataTable` (no instancian `createAngularTable` directamente, ni instancian atoms uno por uno)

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

`grid-select-element` SHALL tener un fichero `grid-select-element.component.spec.ts` que cubra: apertura/cierre del dialog, emisión de `valueChange` al seleccionar una fila, propagación de `searchChange`, visualización del label en el trigger, bloqueo de apertura cuando `disabled` es true.

`grid-pick-dialog` SHALL tener un fichero `grid-pick-dialog.component.spec.ts` que cubra: emisión de `linkRequested(ids[])` al pulsar Aplicar con `multi=true`, ignore-click sobre `disabledIds`, persistencia de la selección al cambiar input `data` (la selección sobrevive un re-fetch), emisión de `closed` al cancelar.

`grid-select-multiple-elements` (manager) y los otros componentes NO requieren test unitario en esta primera entrega — las stories actúan como smoke test, y el manager se delega al test del `grid-pick-dialog` (composición).

#### Scenario: grid-pick-dialog spec covers selection persistence through data refetch

- **WHEN** el test simula: input `data` inicial → user selecciona row con id="x" → input `data` cambia (refetch con otra página, row "x" no presente)
- **THEN** afirma que la selección interna sigue conteniendo "x"
- **AND** Aplicar emitiría `["x"]` aunque "x" no esté visible

### Requirement: Zero impact on existing frontend code

El change SHALL ser puramente additive. Ningún componente existente SHALL modificarse, ninguna página SHALL cambiar de comportamiento, ningún test existente SHALL romperse. Los componentes nuevos NO SHALL ser consumidos por ningún generated output hasta que SPEC-09 (adopción del generador) aterrice en un change separado.

#### Scenario: Existing tests pass after merge

- **WHEN** se ejecuta `pnpm front:test` después del merge
- **THEN** todos los tests que pasaban antes siguen pasando; los únicos tests nuevos son `grid-select-element.component.spec.ts` y el `*.spec.ts` opcional de `async-select-search`

#### Scenario: No generated template dispatches to the new components

- **WHEN** se regenera cualquier módulo con el CLI actual
- **THEN** los `*-detail.component.ts` y `form-body.eta` no referencian ninguno de los cuatro slugs nuevos (esa adopción llega con SPEC-09)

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

`grid-pick-dialog` SHALL ser un componente standalone que encapsula `HlmDialog` + `usePaginatedDataTable`. SHALL soportar tanto multi-selección (modo many-to-many) como single-pick (modo many-to-one), controlado por input `multi: boolean`. Las filas con id en `disabledIds` SHALL renderizar un done-icon en lugar del control de selección y SHALL ignorar la interacción del usuario con esa fila.

**Inputs:**
- `data: DataTableData<T>`, `columns: DataTableColumnDef<T>[]`
- `disabledIds: Set<string>`
- `loading: boolean`, `multi: boolean (default true)`, `open: boolean`
- Etiquetas i18n: `title`, `applyLabel`, `cancelLabel`, `searchPlaceholder`, `emptyMessage`, `disabledRowTooltip`

**Outputs:**
- `stateChange: ServerTableState`
- `linkRequested: string[]` — `multi=true` emite el array al pulsar Aplicar; `multi=false` emite `[id]` al click de fila no-disabled
- `closed: void`

#### Scenario: Dialog renders done-icon for disabled rows

- **WHEN** una fila tiene id presente en `disabledIds`
- **THEN** la celda de selección renderiza un icono done y no renderiza checkbox interactivo

#### Scenario: Dialog ignores click on disabled row

- **WHEN** el usuario clica una fila cuyo id está en `disabledIds`
- **THEN** la selección interna no cambia y no se emite ningún output

#### Scenario: Dialog emits linkRequested on Apply with multi=true

- **WHEN** el usuario tiene `multi=true`, selecciona 3 filas no-disabled, y pulsa Aplicar
- **THEN** el dialog emite `linkRequested(["id-a", "id-b", "id-c"])` y emite `closed`

#### Scenario: Dialog emits linkRequested immediately with multi=false

- **WHEN** el usuario tiene `multi=false` y clica una fila no-disabled
- **THEN** el dialog emite `linkRequested(["id-clicked"])` y emite `closed` sin necesidad de Aplicar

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

