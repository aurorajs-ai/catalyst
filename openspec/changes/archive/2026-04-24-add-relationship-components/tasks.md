## 1. Infraestructura y preparación

- [x] 1.1 Verificar que los primitives spartan requeridos están disponibles en `@spartan-ng/helm`: `combobox`, `command`, `popover`, `dialog`, `alert-dialog`, `button`, `spinner`, `input`, `label`, `field`. Instalar los que falten vía `pnpm --filter aurora-front add @spartan-ng/helm/<primitive>` o el comando de `spartan-cli`
- [x] 1.2 Crear `frontend/src/@aurora/components/types.ts` (o actualizar si existe) con la shape `Option<T = string>` = `{ value: T; label: string; disabled?: boolean }` exportada
- [x] 1.3 Confirmar que `@aurora/components/data-table/` exporta los building blocks que vamos a necesitar: `aurora-data-table` o equivalente, `row-selection.component`, `head-selection.component`, `ColumnConfig` type. Si algún export está faltando, añadirlo al `index.ts` de data-table

## 2. `async-select-search` (pathfinder — establece patrón para los demás)

- [x] 2.1 Crear `frontend/src/@aurora/components/async-select-search/async-select-search.component.ts` standalone, OnPush, signals
- [x] 2.2 Inputs: `value = input<string | null>(null)`, `options = input<Option[]>([])`, `loading = input<boolean>(false)`, `label = input.required<string>()`, `placeholder = input<string>('')`, `required = input<boolean>(false)`, `disabled = input<boolean>(false)`, `emptyMessage = input<string>('No results')`, `errorMessage = input<string | null>(null)`, `displayWith = input<(o: Option) => string>(o => o.label)`
- [x] 2.3 Outputs: `valueChange = output<string | null>()`, `searchChange = output<string>()`
- [x] 2.4 UI: `hlm-combobox` + `hlm-command` dentro de `hlm-popover`. Input de búsqueda dispara `searchChange` con debounce 300ms interno (usar `toObservable` + `debounceTime` + `distinctUntilChanged` o equivalente con `effect` + `setTimeout`). `hlm-spinner` visible cuando `loading()`. Mensaje `emptyMessage()` cuando `!loading() && options().length === 0`. Mensaje `errorMessage()` visible si no es `null`
- [x] 2.5 Al seleccionar una opción: emitir `valueChange(option.value)`, cerrar popover, limpiar búsqueda interna
- [x] 2.6 Estado `disabled`: propagar a hlm-combobox y bloquear apertura
- [x] 2.7 Crear `async-select-search.component.spec.ts` — tests básicos: emisión de `valueChange` al seleccionar, emisión de `searchChange` con debounce, `disabled` bloquea apertura
- [x] 2.8 Crear `async-select-search.stories.ts` co-located: `Default`, `Loading`, `Empty`, `WithPreselected`, `LongList` (30+ options para ver scroll/UX), `Disabled`, `Error`
- [x] 2.9 Crear `frontend/src/@aurora/components/async-select-search/index.ts` que reexporta el componente
- [x] 2.10 Smoke manual: crear host temporal en `app/domains/admin/bounded-contexts/iam/tag/` o similar — cargar opciones con `useGraphqlPaginate` + reaccionar a `searchChange` + persistir `value`. Verificar debounce visualmente

## 3. `grid-select-element` (único con test obligatorio per ROADMAP)

- [x] 3.1 Crear `frontend/src/@aurora/components/grid-select-element/grid-select-element.component.ts` standalone, OnPush, signals, generics `<T extends { id: string }>`
- [x] 3.2 Inputs: `value = input<string | null>(null)`, `options = input<T[]>([])`, `columns = input.required<ColumnConfig<T>[]>()`, `label = input.required<string>()`, `placeholder = input<string>('Select...')`, `loading = input<boolean>(false)`, `required = input<boolean>(false)`, `disabled = input<boolean>(false)`, `dialogTitle = input<string>('')`, `displayWith = input<(entity: T) => string>(e => e.id)` — para mostrar label del seleccionado en el botón trigger
- [x] 3.3 Outputs: `valueChange = output<string | null>()`, `searchChange = output<string>()` (para que el host recargue opciones si quiere filtrar server-side)
- [x] 3.4 UI botón trigger: `hlm-button variant="outline"` con el `displayWith(selected)` si hay `value`, o `placeholder()` si no. Icono chevron
- [x] 3.5 Al click: abre `hlm-dialog` con `<aurora-data-table [rows]="options()" [columns]="columns()" (search)="onSearch($event)">` configurado en modo single-row-select
- [x] 3.6 Al click en una fila: emite `valueChange(row.id)`, cierra dialog
- [x] 3.7 Content projection para custom cells: el componente acepta `<ng-template>` con el mismo contrato que `aurora-data-table` usa para columnas
- [x] 3.8 Crear `grid-select-element.component.spec.ts` con tests obligatorios (ROADMAP criterio):
  - Abre dialog al click en trigger, cierra al pick
  - Emite `valueChange` con id de la fila seleccionada
  - Propaga `searchChange` al host
  - Muestra label correcto en trigger cuando `value` está pre-seteado (via `displayWith`)
  - `disabled` impide abrir dialog
- [x] 3.9 Crear `grid-select-element.stories.ts`: `Default`, `Empty`, `Loading`, `WithPreselected`, `CustomCells`, `Disabled`
- [x] 3.10 Crear `index.ts` del componente

## 4. `grid-select-multiple-elements`

- [x] 4.1 Crear `frontend/src/@aurora/components/grid-select-multiple-elements/grid-select-multiple-elements.component.ts` standalone, OnPush, signals, generics `<T extends { id: string }>`
- [x] 4.2 Inputs: `value = input<string[]>([])`, `options = input<T[]>([])`, `columns = input.required<ColumnConfig<T>[]>()`, `label = input.required<string>()`, `placeholder = input<string>('Select...')`, `loading = input<boolean>(false)`, `required = input<boolean>(false)`, `disabled = input<boolean>(false)`, `maxSelection = input<number | null>(null)`, `dialogTitle = input<string>('')`
- [x] 4.3 Outputs: `valueChange = output<string[]>()`, `searchChange = output<string>()`
- [x] 4.4 UI botón trigger: `hlm-button variant="outline"` con badge del count `{{ value().length }} selected` + icono
- [x] 4.5 Al click: abre `hlm-dialog` con `<aurora-data-table>` configurada con `row-selection` (multi) — los rows cuyo `id` está en `value()` aparecen tickados al abrir
- [x] 4.6 Estado local `pendingSelection = signal<Set<string>>()` inicializado al abrir con `new Set(value())`. Toggle de row muta este set. Apply → `valueChange([...pendingSelection])` + cierra dialog. Cancel → descarta pendingSelection y cierra
- [x] 4.7 Si `maxSelection()` está seteado, bloquea tickar más rows mostrando feedback visual
- [x] 4.8 Crear `grid-select-multiple-elements.stories.ts`: `Default`, `Empty`, `Loading`, `WithPreselection`, `MaxSelection`, `Disabled`
- [x] 4.9 Crear `index.ts` del componente

## 5. `grid-elements-manager` (events only)

- [x] 5.1 Crear `frontend/src/@aurora/components/grid-elements-manager/grid-elements-manager.component.ts` standalone, OnPush, signals, generics `<T extends { id?: string }>`
- [x] 5.2 Inputs: `value = input<T[]>([])`, `columns = input.required<ColumnConfig<T>[]>()`, `label = input.required<string>()`, `addLabel = input<string>('Add')`, `loading = input<boolean>(false)`, `disabled = input<boolean>(false)`, `emptyMessage = input<string>('No items')`, `deleteConfirmTitle = input<string>('Confirm delete')`, `deleteConfirmMessage = input<string>('This action cannot be undone')`
- [x] 5.3 Outputs: `valueChange = output<T[]>()` (solo emite en delete confirmado), `addRequested = output<void>()`, `editRequested = output<T>()`, `deleteRequested = output<T>()` (post-confirmación)
- [x] 5.4 UI: header con `label` + botón Add (emite `addRequested`) + `<aurora-data-table [rows]="value()" [columns]="columns()">` + columna de acciones generada internamente con botones Edit (icono) y Delete (icono)
- [x] 5.5 Click Edit row → emit `editRequested(row)`
- [x] 5.6 Click Delete row → abre `hlm-alert-dialog` de confirmación con `deleteConfirmTitle` + `deleteConfirmMessage`. Al confirmar: emit `deleteRequested(row)` + emit `valueChange(value().filter(r => r !== row))`. Al cancelar: nada
- [x] 5.7 JSDoc del componente explícita que NO gestiona dialog/form del child — el consumer orquesta. Linkear desde la JSDoc al proposal SPEC-06 / memoria `project_spec06_relationship_components.md`
- [x] 5.8 Crear `grid-elements-manager.stories.ts`: `Default`, `Empty`, `WithRows`, `Loading`, `DeleteConfirmation` (story que dispara el alert dialog)
- [x] 5.9 Crear `index.ts` del componente

## 6. Barrel y exports

- [x] 6.1 Actualizar `frontend/src/@aurora/components/index.ts` con 4 reexports nuevos:
  ```ts
  export * from './async-select-search';
  export * from './grid-select-element';
  export * from './grid-select-multiple-elements';
  export * from './grid-elements-manager';
  export * from './types'; // Option type si se creó aquí
  ```
- [x] 6.2 Verificar que el import `import { Option, AsyncSelectSearchComponent, ... } from '@aurora/components'` funciona desde cualquier sitio del frontend

## 7. Verificación y cierre

- [x] 7.1 Ejecutar `pnpm front:test` — todos los tests pasan (incluyendo el nuevo de grid-select-element)
- [x] 7.2 Ejecutar storybook local (`pnpm --filter aurora-front storybook` o equivalente) y validar visualmente las 4 stories — cada uno renderiza al menos el estado default sin errores de consola
- [x] 7.3 Ejecutar Prettier sobre todos los archivos nuevos (o confirmar que el hook de pre-commit lo hace)
- [x] 7.4 Ejecutar lint: `pnpm --filter aurora-front lint` sin warnings nuevos
- [x] 7.5 `openspec validate add-relationship-components --strict` pasa
- [x] 7.6 Commit de todo el trabajo con conventional commit message `feat(@aurora/components): add 4 relationship components (SPEC-06)`
- [x] 7.7 Tras merge, actualizar `aurora-catalyst-cli/ROADMAP.md` marcando SPEC-06 como ✅ completado
- [x] 7.8 `openspec archive add-relationship-components --yes` tras merge
