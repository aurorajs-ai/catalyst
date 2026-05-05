## Context

La conversación que originó este change empezó como "refactor de `grid-select-multiple-elements` a manager many-to-many". A media implementación emergió que el problema real no era el componente, sino la arquitectura de composables: `useDataTable` mezclaba demasiadas responsabilidades, y `usePaginatedList` (que añadí como solución intermedia) duplicaba sort/pagination/columnFilters con `useDataTable`. El usuario lo señaló: "no quiero duplicación de responsabilidades, ni gestiones de tablas diferentes; podemos extender los composables existentes pero la base debe ser clara y robusta".

La capa visual (spartan-ng/helm) ya está bien atomizada: `hlm-checkbox`, `hlm-input`, `hlm-button`, `hlm-popover`, … cada uno una pieza con una responsabilidad. Las composiciones complejas (forms, dialogs, dropdowns) se construyen pegando esas piezas. Aurora Catalyst es framework para "cientos de proyectos muy diferentes" — la capa cerebro debe seguir el mismo principio.

Tras explorar el problema, se identificaron las piezas atómicas analizando el dibujo canónico de un list view: search global, filtros por columna, configuración de columnas, exportación, sort, paginado, carga de datos, selección de filas. Cada caja de la imagen → un composable. El binding a TanStack y los orchestrators son una capa SUPERIOR (presets) que compone los atoms.

## Goals / Non-Goals

**Goals:**

- Establecer una arquitectura atómica de composables (`atoms/` por subdominio + `presets/` orquestadores) bajo `@aurora/composables/`.
- Eliminar la duplicación de responsabilidades entre `useDataTable` y cualquier orchestrator de tabla — el state vive en UN sitio (los atoms).
- Permitir que el manager many-to-many y el `grid-pick-dialog` se construyan sobre el mismo conjunto de atoms que los list components — homogeneidad de gestión.
- Migrar los list components IAM al nuevo preset `usePaginatedDataTable` para validar la abstracción en consumers reales (no solo en el manager).
- Mantener imports desde el alias `@aurora` retro-compatibles vía barrels — los consumers actuales NO cambian.
- Cumplir el principio "components helm visual + composable brain": cells como `au-table-search` se desacoplan de su FormControl interno cuando interfiere con la observabilidad del atom desde el host.

**Non-Goals:**

- Migración del generador `aurora-catalyst-cli` para emitir los nuevos list components con el preset. Es proposal hermana en el otro repo. Documentado en este `design.md` como bloque de handoff `/opsx:explore`.
- Atomización de TODA la capa cerebro (auth, navigation, breadcrumbs, etc.). Este change atomiza data-table + graphql; otros dominios irán cuando se necesiten.
- Crear atoms para concerns que solo aparecen 1 vez (over-atomization). Si un concern aparece en 2+ presets distintos, es atom; si no, vive inline en el preset.
- Tocar la capa visual de spartan-ng — las cells presentational en `data-table/components/` siguen su rol original; solo `au-table-search` se modifica para aceptar valor controlado.
- Soporte para tablas virtualizadas, drag-and-drop entre filas, edición inline. Atoms futuros, no en este change.

## Decisions

### Decisión 1 — `@aurora/composables/{atoms,presets}/` con subdominio dentro de atoms

**Alternativas:**
- Mantener composables dispersos en `@aurora/components/data-table/composables/`, `@aurora/modules/graphql/composables/`, `@aurora/lib/`.
- Centralizar todos en `@aurora/composables/` plano, sin subdominios.
- **(elegida)** `@aurora/composables/atoms/{data-table,graphql,…}/` + `@aurora/composables/presets/`.

**Por qué:** subdominio en atoms da contexto inmediato (`useTableSort` claramente vive en data-table; `useGraphqlPaginate` en graphql). Plano se vuelve ingobernable cuando lleguen 30+ atoms. Centralización ÚNICA elimina la pregunta "¿dónde lo busco?" — siempre `composables/`. Los presets quedan flat porque son menos numerosos y a veces cruzan dominios (un preset puede componer atoms de data-table + graphql, no encaja en una taxonomía).

### Decisión 2 — Atoms = una responsabilidad, sin composición; Presets = composición opinada

**Alternativas:**
- Atoms grandes que ya incluyen orquestación común (e.g., un `useTableState` que combine sort + pagination + filters).
- Solo presets, sin atoms separados.
- **(elegida)** Atoms estrictamente unitarios; presets componen.

**Por qué:** la regla es la misma que en spartan-ng helm — `hlm-checkbox` no incluye la lógica de un formulario. Si un atom necesita otro atom, ya no es atom: es preset. Esta disciplina previene que `useTableSort` y `useTablePagination` "se peguen" prematuramente sin que el caso lo justifique. Cuando un preset los compone (e.g., "sort cambia → reset page a 0"), esa orquestación vive en el preset, no contamina los atoms.

### Decisión 3 — `useDataTable` se reescribe como preset binding-layer

**Alternativas:**
- Mantener `useDataTable` como ahora y añadir presets en paralelo (resultado: dos modelos coexistiendo, exactamente lo que se rechazó).
- Eliminar `useDataTable` y hacer que cada consumer instancie `createAngularTable` directamente con sus atoms.
- **(elegida)** Reescribir `useDataTable` como **binding** que toma atoms (o los instancia internamente con defaults) y produce el `Table<T>` de TanStack con su state enlazado a las señales de los atoms.

**Por qué:** `createAngularTable` con state externo es repetitivo y propenso a errores (hay que cablear `state.sorting`, `onSortingChange` para cada concern). El binding lo encapsula. Y al mover `useDataTable` a `presets/` quedan en sitio donde se espera encontrarlo (ergonomía).

**Implicación:** los consumers actuales de `useDataTable` (los list components, `grid-select-element`, etc.) reciben un `useDataTable` con firma similar pero internamente reescrito. La firma pública del retorno cambia ligeramente (expone también las señales de atoms para inspección), pero los métodos consumidos hoy (`table`, `hidableColumns`) se preservan.

### Decisión 4 — Cells visuales presentational solo se refactorizan si no permiten control externo del state

**Alternativas:**
- Reescribir TODOS los cells (`au-table-search`, `au-table-pagination`, `au-table-filters`, `au-column-toggle`, `au-table-export`) para aceptar atoms como input.
- Dejar todos los cells como están — el binding los conecta vía `Table<T>`.
- **(elegida)** Refactorizar SOLO `au-table-search` (que tiene FormControl interno y rompe la observabilidad del atom desde el host). Los demás se quedan como están.

**Por qué:** `au-table-pagination`, `au-column-toggle`, `au-table-export` operan sobre `Table<T>` de TanStack — el binding atom→TanStack las conecta automáticamente. `au-table-filters` emite `(filtersChange)` por output — el host wira al atom. Solo `au-table-search` tiene state propio (FormControl) que no se sincroniza si el host resetea el atom programáticamente. Refactor mínimo, justificado.

### Decisión 5 — Migración de list components en este mismo change

**Alternativas:**
- Migrar list components en proposal posterior, dejando este change con solo atoms+presets+manager.
- Migrar todo aquí.
- **(elegida)** Migrar todo aquí, aceptando la deuda transitoria con el CLI.

**Por qué:** dejar list components en el patrón viejo mientras manager y grid-pick-dialog usan el nuevo viola la regla "no quiero gestiones de tablas diferentes" del usuario. La migración es el momento de validar la abstracción contra consumers reales — sin eso, los atoms son una promesa no probada. El riesgo de regenerar y revertir se acota a la ventana entre este change y la proposal hermana en `aurora-catalyst-cli`; los 4 list components IAM no se regeneran cada día.

### Decisión 6 — Pivots presets viven en `composables/presets/` (no en una nueva ubicación)

**Alternativas:**
- `@aurora/composables/presets/relationships/` para `usePivotMembership` y `useRelationshipPivot`.
- Su propia carpeta separada `@aurora/composables/relationships/`.
- **(elegida)** Plano en `presets/` junto a los demás.

**Por qué:** los presets son lo suficientemente pocos como para no necesitar subagrupación. Si llegan a 15+ presets habrá que reorganizar; no antes.

### Decisión 7 — Selección persistente cross-page como atom independiente, no flag de otros atoms

**Alternativas:**
- `useTableSelection({ crossPage: boolean })` parametrizado.
- `useTableCrossPageSelection` como atom separado de `useTableSelection`.
- **(elegida)** Un único atom `useTableSelection` que SIEMPRE funciona por id (cross-page por construcción cuando recibes `getRowId: r => r.id`). Si el consumer no pasa `getRowId`, TanStack usa el index — el comportamiento por index es válido para tablas pequeñas client-side.

**Por qué:** el comportamiento "id-based vs index-based" lo decide TanStack via `getRowId`, no el atom. El atom solo guarda un `Set<string>` y lo deriva a `RowSelectionState`. La regla "selección persiste cross-page" emerge naturalmente cuando el consumer pasa el `getRowId` correcto.

## Risks / Trade-offs

[Risk] El generador `aurora-catalyst-cli` emite list components en el patrón viejo. Tras el merge de este change, regenerar un list component lo revierte. → Mitigación: bloque de handoff `/opsx:explore` en este design para arrancar la proposal hermana en CLI; documentado como adyacente en proposal.md; la deuda transitoria se acota porque IAM se regenera ocasionalmente, no cada commit.

[Risk] Los barrels re-exportan TODO desde `@aurora/composables/`, por lo que el bundle puede crecer si tree-shaking falla. → Mitigación: cada atom y preset se exporta explícitamente con su `export { x } from './x'` (no `export *`); ESM tree-shaking funciona correctamente con esos patrones.

[Risk] La firma del retorno de `useDataTable` se amplía (expone signals de atoms), aunque los consumers actuales solo leen `table` y `hidableColumns`. → Mitigación: cambio aditivo, no breaking; el contrato existente se preserva.

[Risk] Refactorizar `au-table-search` para aceptar input controlado puede romper consumers que dependían del FormControl interno. → Mitigación: ningún consumer actual lo usa así (revisado: todos consumen via `(search)` output); el cambio es interno.

[Risk] Atomización prematura de concerns que aparecen 1 vez. → Mitigación: regla disciplinada — atom solo si el concern aparece en 2+ presets; si aparece en 1, vive inline. Documentado en design para futuros contributors.

[Risk] Los developers nuevos pueden confundirse entre "cuándo uso un atom directamente vs un preset". → Mitigación: cada preset documenta en su JSDoc qué atoms compone y cuándo desbordar al uso directo. La story canónica `IntegrationExample` muestra ambos patrones.

[Risk] Reescritura de `grid-select-multiple-elements` rompe consumers actuales. → Mitigación: se verifica que NO hay consumers runtime hoy (el módulo `iam/role` no está instalado en catalyst); el único consumer es la propia story. Aceptable como BREAKING.

## Migration Plan

### Orden de implementación

1. **Block 1: Atoms** (`@aurora/composables/atoms/{data-table,graphql}/`). 19 archivos pequeños. Sin dependencias entre ellos.
2. **Block 2: Presets** (`@aurora/composables/presets/`). `useDataTable` (binding), `usePaginatedDataTable`, `useStaticDataTable`, mover `useGraphqlList`/`useGraphqlDetail`/`useAggregateShell`, crear `usePivotMembership`/`useRelationshipPivot`.
3. **Block 3: Refactor de `au-table-search`** para aceptar valor controlado externamente.
4. **Block 4: Rebuild de `grid-pick-dialog` y `grid-select-multiple-elements`** sobre los presets.
5. **Block 5: Migración de los 4 list components IAM** al nuevo preset.
6. **Block 6: Barrels y wiring final** + transitional re-exports desde `@aurora/modules/graphql/composables/index.ts` para retro-compatibilidad de imports internos del repo.
7. **Verificación**: tests, lint, manual storybook smoke.

### Rollback

Los archivos antiguos se preservan vía git history; revert individual por archivo es viable. Los barrels mantienen los nombres exportados, así que un revert parcial no rompe imports siempre que los archivos referenciados existan.

### Handoff a `aurora-catalyst-cli` — bloque ready para `/opsx:explore`

Tras el merge de este change, abrir Claude Code en el repo `aurora-catalyst-cli` y ejecutar:

```
/opsx:explore Migrar la plantilla generadora de `*-list.component.ts` para emitir el nuevo patrón basado en `usePaginatedDataTable` + `seed()`.

## Contexto runtime

En `aurora-catalyst` aterrizó el change `refactor-data-table-to-atomic-composables` que reescribe la arquitectura de composables. Los list components siguen un nuevo patrón:

```ts
@Component({
  imports: [...],
  template: `...`,
})
export default class TagListComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  // layout — uses the `listContainerClass` helper so embed/standalone padding
  // stays consistent across all list components
  protected readonly containerClass = listContainerClass('standalone');

  // dialog state, columns, etc — sin cambios
  readonly dialogOpen = signal(false);
  readonly dialogMode = signal<'new' | 'edit'>('new');
  readonly dialogInitial = signal<IamTag | null>(null);
  readonly tagToDelete = signal<IamTag | null>(null);

  private readonly baseColumns = getTagStandaloneColumns({ translator: this.transloco });
  protected readonly filterableColumns = () => getFilterableColumns(this.baseColumns);
  protected readonly exportableColumns = () => getExportableColumns(this.baseColumns);
  protected readonly toggleableColumns = () => getToggleableColumns(this.baseColumns);
  private readonly searchColumns = getSearchableColumnIds(this.baseColumns);

  protected readonly columns: DataTableColumnDef<IamTag>[] = [
    { /* actions */ },
    { /* select */ },
    ...this.baseColumns,
  ];

  // composable preset — reemplaza ALL el bloque de signals + fetchData
  readonly shell = useAggregateShell<IamTag>({ listConfig: TAG_LIST_CONFIG, detailConfig: TAG_DETAIL_CONFIG });
  protected readonly paginated = usePaginatedDataTable<IamTag>({
    paginate: input => this.shell.list.paginate(input),
    columns: this.columns,
    searchableColumnIds: this.searchColumns,
  });

  constructor() {
    // resolver prefetch
    const seed = this.route.snapshot.data['pagination'] as DataTableData<IamTag> | undefined;
    if (seed) this.paginated.seed(seed);
  }

  // handlers reducidos a one-liners
  onSearch(value: string) { this.paginated.setSearch(value); }
  onFiltersChange(filters: ColumnFilter[]) { this.paginated.setFilters(filters); }
  onNew() { /* dialog open — sin cambios */ }
  async onEdit(tag: IamTag) { /* sin cambios */ }
  async onDialogSave(value: IamTag) { /* sin cambios; al final await this.paginated.refetch() */ }
  onDelete(tag: IamTag) { /* sin cambios */ }
  async onConfirmDelete() { /* await deleteById; await this.paginated.refetch() */ }
}
```

El template sigue idéntico — el `<au-table-search>`, `<au-table-pagination [table]="paginated.table">`, etc. consumen `paginated.table` que es el `Table<T>` de TanStack.

## Lo que hay que hacer en el CLI

1. Localizar la plantilla emisora (probablemente `templates/codegen/list.eta` o similar) y la partial de imports.
2. Sustituir el bloque inline `useDataTable + signals + fetchData` por el preset `usePaginatedDataTable`.
3. Actualizar la partial de imports para incluir `usePaginatedDataTable` y `useAggregateShell` desde `@aurora`.
4. Verificar regenerando un BC sample (IAM): debe coincidir línea-por-línea con los list components migrados manualmente en este change.
5. **Adyacente al adyacente** (mismo change CLI): la propiedad YAML `widget.tab`, el dispatch en `form-body.eta` para los nuevos `webComponent.types`, y la actualización de la skill `catalyst-form-composer-auditor` para reconocer la nueva forma del manager. Decidir si forman parte de la misma proposal CLI o se separan.

## Salida esperada

Una proposal CLI con:
- `proposal.md` con BREAKING en la plantilla generadora (consumers que regeneran adoptarán el nuevo patrón)
- `design.md` con el diff de plantilla y el plan de validación (regen BC sample → diff cero contra runtime aurora-catalyst)
- `tasks.md` con grupos: plantilla list, partial imports, dispatch widget.tab si entra, skill update
- Spec deltas según la capability afectada (`generator-emission` o equivalente — verificar el spec actual)
```

## Open Questions

- `useTableColumnVisibility` y `useTableColumnOrder` necesitan persistencia por `gridId` (hoy resuelto con `column-config-storage` service). ¿El atom inyecta el service y persiste automáticamente cuando le pasas `gridId`, o el atom es 100% in-memory y un wrapper opcional `useTableColumnVisibilityPersisted` hace persistencia? Inclinación: lo segundo, atomización máxima.
- `useTableData` tiene una API que soporta triggers reactivos vía effect — ¿permitimos también API imperativa (`refetch()` explícito)? Inclinación: ambos. Cada caso decide cuál usa.
- Stories de los atoms — ¿story por atom o una story compuesta que demuestre composición típica? Inclinación: una story compuesta por preset (`usePaginatedDataTable.story.ts`) que enseña el wiring completo, más documentación de cada atom en su JSDoc. Storybook no es ideal para composables (no tienen render visual propio).
