# relationship-components Specification

## Purpose
TBD - created by archiving change add-relationship-components. Update Purpose after archive.
## Requirements
### Requirement: Four components delivered under `@aurora/components/`

El catálogo `@aurora/components/` SHALL exponer cuatro componentes Angular standalone en las carpetas `async-select-search/`, `grid-select-element/`, `grid-select-multiple-elements/`, y `grid-elements-manager/`, cada uno con su `index.ts` reexportado desde el barrel raíz `@aurora/components/index.ts`. Cada componente SHALL tener `ChangeDetectionStrategy.OnPush` y usar signals (no `BehaviorSubject`, no estado mutable imperativo).

#### Scenario: Consumer imports any of the four components from the aggregated barrel

- **WHEN** un desarrollador escribe `import { AsyncSelectSearchComponent } from '@aurora/components';`
- **THEN** el TypeScript resuelve el símbolo desde el barrel y el bundler no produce warning de ciclo

#### Scenario: Each component is standalone

- **WHEN** se inspecciona el `@Component` decorator de cualquiera de los cuatro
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

Cada componente SHALL construirse sobre primitives de `@spartan-ng/helm/*` (y `@spartan-ng/brain/*` donde aplique), sin caer de vuelta a Angular Material ni a HTML nativo con estilos custom. La combinación canónica de primitives por componente SHALL ser:

- `async-select-search` → `hlm-combobox` + `hlm-command` + `hlm-popover` + `hlm-spinner` + `hlm-input`
- `grid-select-element` → `hlm-button` (trigger) + `hlm-dialog` + `aurora-data-table`
- `grid-select-multiple-elements` → `hlm-button` (trigger con badge) + `hlm-dialog` + `aurora-data-table` + `hlm-checkbox` (via row-selection existente)
- `grid-elements-manager` → `hlm-button` (add/edit/delete) + `aurora-data-table` + `hlm-alert-dialog` (confirmación de delete)

#### Scenario: async-select-search uses combobox and command

- **WHEN** se inspecciona el template de `async-select-search.component.ts`
- **THEN** el template incluye directivas/imports de `HlmComboboxImports` y `HlmCommandImports`

#### Scenario: grid components compose over aurora-data-table

- **WHEN** se inspecciona el template de cualquiera de los tres componentes `grid-*`
- **THEN** el template usa `<aurora-data-table>` (o el selector equivalente del componente existente en `@aurora/components/data-table/`) y no reimplementa tabla desde cero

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

Cada uno de los cuatro componentes SHALL tener un fichero `<slug>.stories.ts` co-located en la misma carpeta que el `.component.ts`, siguiendo la convención establecida por la capability `component-catalog` (SPEC-02). Cada story SHALL incluir al menos los estados `Default`, `Empty`, `Loading` y `WithPreselected` (o equivalente "with initial value"). Stories adicionales específicas por componente SHALL incluir:

- `async-select-search` → `LongList`, `Disabled`, `Error`
- `grid-select-element` → `CustomCells`, `Disabled`
- `grid-select-multiple-elements` → `MaxSelection`, `Disabled`
- `grid-elements-manager` → `WithRows`, `DeleteConfirmation`

#### Scenario: Story file exists next to component

- **WHEN** se inspecciona cualquier carpeta de los cuatro componentes
- **THEN** al lado del `.component.ts` existe un `.stories.ts` con `export default` de `Meta` + al menos un `export const <Story>: StoryObj` con `name`

#### Scenario: Default story renders without console errors

- **WHEN** el usuario abre Storybook y navega a la story `Default` de cualquier componente
- **THEN** el componente se renderiza sin errores en la consola del browser y con sus inputs default

### Requirement: Unit test coverage for `grid-select-element`

`grid-select-element` SHALL tener un fichero `grid-select-element.component.spec.ts` que cubra como mínimo: apertura/cierre del dialog, emisión de `valueChange` al seleccionar una fila, propagación de `searchChange` al host, visualización correcta del label en el trigger cuando `value` está pre-seteado (usando `displayWith`), y bloqueo de apertura cuando `disabled` es true.

Los otros tres componentes NO requieren test unitario en esta primera entrega — las stories co-located actúan como smoke test. Si se añaden tests adicionales posteriormente, no contradicen este requisito.

#### Scenario: Spec file covers dialog open/close

- **WHEN** se ejecuta `pnpm front:test --testPathPattern grid-select-element`
- **THEN** el test incluye un caso que dispara el click en el trigger, afirma que el dialog abrió (component/directive-specific assertion), dispara selección de fila, afirma que el dialog cerró

#### Scenario: Spec file covers disabled state

- **WHEN** el mismo test suite incluye un caso con `disabled = true`
- **THEN** afirma que el click en trigger NO abre el dialog

### Requirement: Zero impact on existing frontend code

El change SHALL ser puramente additive. Ningún componente existente SHALL modificarse, ninguna página SHALL cambiar de comportamiento, ningún test existente SHALL romperse. Los componentes nuevos NO SHALL ser consumidos por ningún generated output hasta que SPEC-09 (adopción del generador) aterrice en un change separado.

#### Scenario: Existing tests pass after merge

- **WHEN** se ejecuta `pnpm front:test` después del merge
- **THEN** todos los tests que pasaban antes siguen pasando; los únicos tests nuevos son `grid-select-element.component.spec.ts` y el `*.spec.ts` opcional de `async-select-search`

#### Scenario: No generated template dispatches to the new components

- **WHEN** se regenera cualquier módulo con el CLI actual
- **THEN** los `*-detail.component.ts` y `form-body.eta` no referencian ninguno de los cuatro slugs nuevos (esa adopción llega con SPEC-09)

