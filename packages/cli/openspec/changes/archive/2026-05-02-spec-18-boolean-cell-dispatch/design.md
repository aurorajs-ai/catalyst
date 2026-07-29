## Context

El template `__module_name__.columns.ts.eta` (`src/templates/codegen/frontend/module/__module_name__/`) emite hoy un único cell genérico para cualquier propiedad no relacional, no ID:

```typescript
cell: (info) => `${info.getValue<string>()}`,
```

Para `property.type === 'boolean'`, esto coerciona el valor a `"true"` / `"false"` literales. Inutilizable como UI.

El módulo `iam/tenant` tiene una solución manual: `tenant-list-active-cell.component.ts` (per-module hand-authored, importado en `tenant.columns.ts` con `flexRenderComponent(TenantListActiveCell)`). Funciona, pero:

1. Cada nuevo aggregate con boolean repetiría el componente.
2. La existencia del archivo manual entra en conflicto con la filosofía de codegen "continuous maintenance" (memoria `project_codegen_philosophy.md`): templates emiten código exacto de producción, no scaffolding que el dev complete.
3. El componente está acoplado a `IamTenant` (línea 6: `type IamTenant`, línea 34: `CellContext<IamTenant, boolean>`) — no es reutilizable cross-module sin generalización.

El frontend lib ya tiene infraestructura cell-renderer probada en `@aurora/components/data-table/components/`:

- `row-selection.component.ts` — `injectFlexRenderContext<CellContext<unknown, unknown>>`.
- `head-selection.component.ts` — `injectFlexRenderContext<HeaderContext<unknown, unknown>>`.

Pero estos dos NO son formato — son interactivos (mutan estado de selección de la tabla via `getToggleSelectedHandler`, `toggleAllRowsSelected`). Conviven con `column-toggle`, `sort-button`, `table-pagination`, `table-search`, `table-export`, `table-filters` — toolbar y chrome interactivo.

Mezclar formato puro (read-only) con interacción en una misma carpeta degrada la legibilidad arquitectónica a medida que crezcan los cell renderers (DateCell, BadgeCell, CurrencyCell, EnumCell). Este SPEC introduce la separación.

## Goals / Non-Goals

**Goals:**

- Booleans en listas generadas se renderizan con un cell visual semántico (icono check/minus) por defecto, sin código manual.
- Establecer la carpeta `cells/` como home canónica de **cell renderers de formato** (read-only, presentational), reusable cross-aggregate.
- Permitir override visual per-instancia vía inputs (`trueIcon`, `falseIcon`, `trueClass`, `falseClass`) sin tocar el componente compartido.
- Cero cambios en YAML — dispatch implícito por `property.type`.
- Migración de `iam/tenant` al componente compartido y eliminación del per-module `tenant-list-active-cell`.

**Non-Goals:**

- Otros cell renderers (`DateCell`, `BadgeCell`, `CurrencyCell`, `EnumCell`) — siguen este patrón en SPECs futuras.
- Override de defaults vía YAML (ej. `widget.style: 'boolean-neutral'`) — diferido hasta tener evidencia de demanda.
- Migrar `row-selection` y `head-selection` a `cells/` — descartado por scope semántico (mutan estado, no formatean).
- Composite o conditional cells (ej. enum-to-badge color-by-value) — fuera de scope.
- Header cells (badge en header, sort indicator custom, etc.) — `cells/` admitirá `HeaderContext` cuando se necesite, pero no en este SPEC.

## Decisions

### Decisión 1: Carpeta `cells/` separada de `components/`

Crear `aurora-catalyst/frontend/src/@aurora/components/data-table/cells/` como home de **cell renderers de formato puro** (read-only, presentational, reciben `CellContext` o `HeaderContext` vía `flexRenderComponent`).

`data-table/components/` queda para **chrome interactivo** (toolbar pieces y selection): `column-toggle`, `sort-button`, `table-pagination`, `table-search`, `table-export`, `table-filters`, `row-selection`, `head-selection`.

| Carpeta       | Rol                   | Side effects                                         | Patrón                                |
| ------------- | --------------------- | ---------------------------------------------------- | ------------------------------------- |
| `cells/`      | Formato/visualización | Read-only — derivan render del valor                 | `CellContext<T, V>` → template visual |
| `components/` | Chrome + interacción  | Mutan estado de tabla (visibility, order, selection) | Reciben `Table<T>` o handler refs     |

**Rationale**:

- Las dos categorías tienen acoplamientos distintos: `cells/` depende solo de `injectFlexRenderContext` (data-side); `components/` depende de la API de mutación de tanstack (`setColumnVisibility`, `toggleAllRowsSelected`, etc.).
- A medida que crezcan los cells, agruparlos previene que `components/` mute en una bolsa heterogénea de 15 archivos sin estructura.
- Separación coherente con la filosofía Atomic Design / Container-Presentational: los cells SON presentational por definición.

**Alternativas descartadas**:

- _Mantener todo en `components/`_: aceptable hoy (5 archivos), insostenible con 5+ cells. Refactor reactivo es peor que decisión proactiva.
- _Llamar la carpeta `formatters/` o `renderers/`_: ambos imprecisos. `formatters/` no comunica que son componentes Angular; `renderers/` es tan genérico que no aporta. `cells/` describe exactamente lo que son: lo que se pinta dentro de una `<td>` o `<th>`.
- _Mover `row-selection` y `head-selection` a `cells/`_: rechazado. Mutan estado de la tabla — no son formato. La asimetría arquitectónica con el resto de selection/toolbar pieces sería peor que mantener su pareja conceptual junta.

### Decisión 2: `BooleanCell` como componente genérico hand-authored

```typescript
@Component({
  selector: 'au-boolean-cell',
  imports: [NgIcon, HlmIconImports],
  providers: [provideIcons({ lucideCheck, lucideMinus })],
  template: `
    <ng-icon
      [name]="value ? trueIcon() : falseIcon()"
      [class]="value ? trueClass() : falseClass()"
      [attr.aria-label]="value ? 'true' : 'false'"
      hlm
      size="sm"
    />
  `,
})
export class BooleanCell<T = unknown> {
  readonly trueIcon = input<string>('lucideCheck');
  readonly falseIcon = input<string>('lucideMinus');
  readonly trueClass = input<string>('text-emerald-600');
  readonly falseClass = input<string>('text-muted-foreground/60');

  private readonly context = injectFlexRenderContext<CellContext<T, boolean>>();

  protected get value(): boolean {
    return this.context.getValue();
  }
}
```

**Rationale**:

- Genérico `<T = unknown>` — el cell no depende del aggregate. Cualquier tabla puede inyectarlo.
- `injectFlexRenderContext<CellContext<T, boolean>>` extrae el valor del row vía la API de tanstack; mismo patrón que `RowSelectionComponent` (línea 20 de `row-selection.component.ts`).
- Inputs con defaults mantienen la API limpia: el caso 99% (`isActive`) no requiere config; los casos divergentes (`isLocked`, `isDeleted`) overridean el subset que necesiten.
- `aria-label` semántico para accesibilidad.
- **`get value()` getter, NOT `computed()`** — `injectFlexRenderContext` devuelve un Proxy que delega `.getValue()` al `props` actual del directive. `getValue()` NO es una señal, así que `computed(() => this.context.getValue())` no rastrea ninguna dependencia y cachea el primer valor para siempre. Resultado visible: cuando cambia `isActive` en una fila, el icono no se actualiza hasta hacer F5. El getter se re-evalúa en cada change detection cycle, y `FlexRenderDirective.dirtyCheck()` llama `markForCheck()` en la celda cuando los `props` cambian — la combinación getter + OnPush + markForCheck mantiene el render reactivo. **Regla para futuros cells (DateCell, BadgeCell, etc.): si lees del `CellContext` con un método (no una señal), usa getter, no `computed()`.**

**Alternativas descartadas**:

- _Hardcodear los iconos sin inputs_: forzaría customización vía wrapping. Inputs son cero coste.
- _Inputs con tipos `IconType` o enums Lucide_: acopla el componente a la lib de iconos. `string` mantiene la flexibilidad y el dev puede pasar cualquier nombre que `provideIcons` haya registrado en su instancia.
- _Componente standalone sin `<ng-icon>` (CSS-only check/cross)_: rompe la coherencia visual del resto de la app, que ya usa `lucide` + `<hlm>`.

### Decisión 3: Dispatch en el template — branch nuevo por `BOOLEAN`

`__module_name__.columns.ts.eta` añade rama:

```eta
<% } else if (property.type === it.propertyType.BOOLEAN) { -%>
    {
      accessorKey: '<%= it.fmt.toCamelCase(it.mappers.getPropertyName(property)) %>',
      id: '<%= it.fmt.toCamelCase(it.mappers.getPropertyName(property)) %>',
      label: () => translator?.translate('<%= bcKebab %>.<%= modKebab %>.<%= it.fmt.toPascalCase(it.mappers.getPropertyName(property)) %>') ?? '<%= it.fmt.toPascalCase(it.mappers.getPropertyName(property)) %>',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
<% } else if (property.type !== it.propertyType.ID) { -%>
    { ... cell genérico string ... }
<% } -%>
```

Imports añadidos vía `it.gen.importManager()` (memoria `feedback_use_import_manager.md`):

- `flexRenderComponent` desde `@tanstack/angular-table`.
- `BooleanCell` desde `@aurora` (re-exportado vía barrel).

**Gate condicional para imports**: solo se añaden si el aggregate tiene al menos una propiedad con `type: boolean` no-ID, no-relacional. Aggregates sin booleans regeneran byte-idéntico al pre-SPEC-18.

**Rationale**:

- El `else if` chain mantiene la prioridad: relación many-to-one > ID skip > BOOLEAN > resto. Misma estructura que el template hoy.
- `searchable` se omite — buscar por `"true"`/`"false"` no aporta. `filterable: true` se mantiene (filter dropdown puede ofrecer SI/NO).
- `cell: () => flexRenderComponent(BooleanCell, { inputs: {} })` — la firma exige el segundo argumento aunque todos los inputs tengan defaults. Razón técnica: el helper de tipos `OptionalKeys` de tanstack-table evalúa `input<T>(default)` (no `input.required<T>()`) como si su tipo `Inputs<T>` mapeado tuviese el `?:` modifier — pero bajo `strict: true` `T[K] extends Required<T>[K]` falla por la inclusión de `undefined`, devolviendo el key como "optional" → la rama `OptionalKeys extends never` evalúa false → segunda arg requerida. Solución: pasar `{ inputs: {} }` explícito; el runtime usa los defaults declarados a nivel de componente.

**Alternativas descartadas**:

- _Pasar inputs al componente desde el cell factory_ (`flexRenderComponent(BooleanCell, { inputs: { trueIcon: '...' } })`): el codegen no sabe qué inputs custom quiere el dev. Si el dev quiere overridear, edita el `.columns.ts` generado y acepta `.origin` review (mismo flujo que cualquier customización post-codegen).
- _Detectar boolean por nombre de propiedad (`isXxx`, `hasXxx`)_: heurística frágil. `property.type` es la fuente de verdad declarativa.
- _Branch para `BOOLEAN` antes que `many-to-one`_: una propiedad nunca es boolean Y many-to-one a la vez (los tipos son disjuntos en `PROPERTY_TYPE`); orden de ramas es indiferente, mantenemos el actual por mínima diff.

### Decisión 4: Override visual = editar el `.columns.ts` generado

Cuando el dev quiere `BooleanCell` con colores/iconos diferentes (ej. `isLocked` con icono lock + clase ámbar), edita el cell factory en el `.columns.ts` generado:

```typescript
cell: () => flexRenderComponent(BooleanCell, {
  inputs: { trueIcon: 'lucideLock', trueClass: 'text-amber-600' },
}),
```

En la próxima regen, el lockfile detecta diff y dispara `.origin` review. El dev mergea su override con el template emitido.

**Rationale**:

- Es el flujo estándar del proyecto para customización per-instance (mismo que para validators custom en form, columnas extra en list, etc.).
- Evita inflar el YAML schema con flags visuales que solo aplican a un subset de aggregates.
- Mantiene el template del CLI determinista — no condicional en metadata específica.

**Alternativas descartadas**:

- _Nuevo campo `widget: { trueIcon, falseIcon, ... }` en YAML_: decoración visual no debe vivir en el schema de dominio. Atrapa al codegen en decisiones de UI.
- _Convención de nombres (ej. `isLocked` → lock icon)_: heurística que escala mal y obliga a documentar magia.
- _`front.cell` per-property con path al componente_: scope creep — el patrón general (cell renderers custom per-property) merece un SPEC propio cuando aparezca demanda.

### Decisión 5: Migración `iam/tenant` — dejar regen vs. limpieza explícita

Tras el SPEC, regen de `iam/tenant` produce un diff en `tenant.columns.ts`:

```diff
- import { TenantListActiveCell } from './features/tenant-list-active-cell.component';
+ import { BooleanCell } from '@aurora';
...
-      cell: () => flexRenderComponent(TenantListActiveCell),
+      cell: () => flexRenderComponent(BooleanCell),
```

El dev acepta el `.origin` review (mismo patrón que SPEC-08, SPEC-09, SPEC-17) y borra manualmente `tenant-list-active-cell.component.ts`.

**Rationale**:

- No hay forma "automática" de borrar el archivo manual desde el codegen — es hand-authored, no está en el lockfile como output del template.
- Documentar el paso explícito en `tasks.md` del SPEC y en el migration note de CLAUDE.md.

## Risks / Trade-offs

**Default visual asume semántica "true = bueno"** → Mitigación: documentar en CLAUDE.md que el default está pensado para `isActive`/`isPublished` (true positivo). Para `isDeleted`/`isLocked` el dev overridea inputs vía `.origin` review post-regen. La alternativa (defaults neutros) sería peor para el caso 99%.

**Tree-shaking de iconos** → `BooleanCell` declara `provideIcons({ lucideCheck, lucideMinus })` a nivel de componente. Si el dev overridea con `lucideLock`, debe asegurar que el icono está provisto en algún antecesor. Documentar en JSDoc del componente.

**Cell renderer no aplica si la columna está oculta vía `column-toggle`** → Comportamiento esperado de tanstack-table; sin riesgo, pero conviene validar en smoke test.

**Aggregates con muchos booleans (ej. flags settings)** → Cada celda renderiza un componente Angular, no un string — overhead de change detection. Mitigación: `OnPush` + signal-based `value()` minimizan el coste. Si aparece evidencia de degradación (>20 booleans en una fila × 100+ rows), abrir SPEC con virtualización o cell pooling.

**Importación cross-package vía `@aurora` barrel** → Verificar que `data-table/index.ts` re-exporta el `cells/` barrel y que el alias `@aurora` resuelve correctamente desde el codegen. Si no, fallback a path relativo del re-export.

## Migration Plan

1. **Crear `BooleanCell` en frontend lib**: `aurora-catalyst/frontend/src/@aurora/components/data-table/cells/boolean-cell.component.ts` + `cells/index.ts` + actualizar `data-table/index.ts`.
2. **Modificar template CLI**: `__module_name__.columns.ts.eta` — añadir branch BOOLEAN + import condicional vía `importManager`.
3. **Smoke test**: regenerar `iam/tenant` (único aggregate con boolean hoy). Verificar:
   - Diff en `tenant.columns.ts` esperado, `.origin` creado.
   - Tras aceptar el override, lista renderiza `isActive` con check/minus.
   - Filter dropdown ofrece toggle SI/NO.
4. **Limpieza `iam/tenant`**: borrar `tenant-list-active-cell.component.ts` manualmente.
5. **Validar regen de aggregates sin booleans** (ej. `permission`, `role`): byte-idéntico al estado pre-SPEC-18.

**Rollback**: `git revert` del template + del `BooleanCell`. Aggregates con booleans regenerados volverían al string `"true"`/`"false"` literal. El dev puede reintroducir manualmente su per-module cell vía `.origin`.

## Open Questions

- ¿`BooleanCell` debería re-exportarse desde el root `@aurora` o desde `@aurora/components/data-table`? **Decisión**: ambos — barrel chain (`@aurora` → `@aurora/components` → `data-table` → `cells`). Mismo patrón que `getRelationIncludes`.
- ¿Centrar el icono en la celda o alinear izquierda? **Decisión**: heredar el alineamiento default de la tabla (izquierda). Si el dev quiere centrado, lo aplica en la columna config con CSS class — fuera del componente.
- ¿Filter UI específico para boolean (toggle Sí/No vs text input)? **Decisión**: aplazar — `filterable: true` activa el filter dropdown de la tabla; el detalle del UI lo resuelve el componente de filter, no este SPEC.
