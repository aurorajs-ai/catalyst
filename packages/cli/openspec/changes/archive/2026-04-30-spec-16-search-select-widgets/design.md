## Context

El catálogo de widgets relacionales de Aurora cubre dos extremos:

- `select` / `multiple-select` — dropdown estático (`<hlm-select>`, `<hlm-select-multiple>`). Útil para listas pequeñas (<20).
- `async-search-select` — combobox con búsqueda server-side (`<hlm-combobox>` + debounce + `searchChange` al host). Útil para listas grandes (1000+).

El hueco intermedio (50–500 opciones, ya cargables en cliente) hoy se cubre mal:

- Si eliges `select`, el dropdown se vuelve inmanejable sin filtro.
- Si eliges `async-search-select`, montas debounce + paginate + spinner para datos que ya tienes en memoria.

**Spartan ya resuelve la dimensión técnica**: `<hlm-combobox>` soporta nativamente el filter síncrono (basta con dejar el `[filter]` por defecto) y el modo multi (`[multiple]="true"`). Aurora sólo necesita exponer ese músculo en su catálogo.

**Convención de prefijos**: hoy hay incoherencia. Componentes nuevos (`au-table-search`, `au-table-pagination`, etc.) usan `au-*`; los legacy (`aurora-grid-select-element`, `aurora-async-select-search`) usan `aurora-*`. Esta SPEC cierra la migración para la familia search-select; los grid-* van en SPEC follow-up.

## Goals / Non-Goals

**Goals:**

- Cubrir el hueco entre `select` y `async-search-select` con `search-select` (sync, single) y `multiple-search-select` (sync, multi).
- Añadir `async-multiple-search-select` para que el async también soporte multi.
- Consolidar la implementación en 2 componentes Aurora con `[multiple]: boolean`, no 4.
- Cerrar la migración de prefijos `aurora-*` → `au-*` para esta familia.
- Mantener future-proof para signal forms (Angular 20+) sin tocar el wrapper.

**Non-Goals:**

- Migración a signal forms del FormBuilder existente (es trabajo transversal — otra SPEC).
- Rename de `aurora-grid-select-element` y `aurora-grid-select-multiple-elements` (otra SPEC).
- Búsqueda server-side cuando se conoce que la lista es <500 (search-select sync es suficiente).
- Componente para selección con tags removibles (chips) — este patrón no está en uso y `<hlm-combobox multiple>` ya muestra el conteo de seleccionados.

## Decisions

### Decisión 1: Cuatro widget types en YAML, cuatro componentes en Aurora

```
   YAML widget.type                  Aurora component             Spartan primitive
   ─────────────────                 ─────────────────────────    ──────────────────────────
   search-select                  →  <au-search-select>           <hlm-combobox>            (single)
   multiple-search-select         →  <au-multiple-search-select>  <hlm-combobox-multiple>   (multi)
   async-search-select            →  <au-async-search-select>     <hlm-combobox>            (single)
   async-multiple-search-select   →  <au-async-multiple-search-select>  <hlm-combobox-multiple>  (multi)
```

**Rationale**:

- Spartan expone DOS primitivos separados: `<hlm-combobox>` (host directive `BrnCombobox<T>`, value `T | null`) y `<hlm-combobox-multiple>` (host directive `BrnComboboxMultiple<T>`, value `T[]`). NO es un primitivo con flag `multiple`.
- Replicar la suposición errónea de "un wrapper con `[multiple]`" obligaría a hacer branching `@if (multiple()) { <hlm-combobox-multiple>...} @else { <hlm-combobox>...}` dentro del wrapper, duplicando ~30 líneas de template (items, content, empty) o factorizando con `<ng-template>` (ceremonia adicional). Y el value-type del wrapper sería un union (`string | string[] | null`) menos type-safe.
- Con 4 wrappers, cada uno mapea 1:1 a un primitivo Spartan, mantiene un value-type estrecho (`string | null` O `string[]`), y no tiene branching interno. Cada wrapper son ~50 líneas focalizadas.
- El YAML sigue declarando 4 widget types planos (consistente con `select` vs `multiple-select`). El partial `.eta` del CLI emite el wrapper Aurora correspondiente.

**Lógica común (≈10 líneas)** entre los 4 wrappers:
- `selectedOption` computed (T → Option mapping para single) o `selectedOptions` (T[] → Option[] para multi)
- `onComboboxValueChange` (Option → T para single, Option[] → T[] para multi)
- `optionToString`, `optionEqual` (idénticos)
- `(closed)` → emit `touched` output

Esta lógica común NO se factoriza en una clase base — Angular standalone components no se llevan bien con herencia. Vive duplicada (10 líneas por wrapper × 4 = 40 líneas de "duplicación") como trade-off aceptable a cambio de la simplicidad. Los async añaden el debounce + `searchChange` + `loading` (sólo en los 2 async).

**Alternativas descartadas**:

- _Dos wrappers con `[multiple]: boolean` y branching interno_: añade union types al API, branching al template, complejidad sin ganancia de mantenimiento real (porque la lógica común son sólo 10 líneas).
- _Cuatro wrappers + base class abstracta_: Angular standalone components no flexan bien con herencia (overrides de inputs/outputs vía `extends` rompen el patrón signal-input). Beneficio < coste.
- _Un solo widget type YAML con flag `multiple`_: rompe la convención existente (`select` vs `multiple-select`).

### Decisión 2: Patrón `[value]/(valueChange)` y future-proof para signal forms

Ambos componentes son DUMB (sin `ControlValueAccessor`). El host hace:

```html
<au-search-select
  [value]="signalForm.controls.clientId.value"
  [options]="clientOptions()"
  (valueChange)="signalForm.controls.clientId.setValue($event); signalForm.markAsDirty()"
/>
```

Cuando Aurora migre a signal forms, el binding cambia minorísticamente:

```html
<au-search-select
  [value]="form.clientId.value()"
  [options]="clientOptions()"
  (valueChange)="form.clientId.value.set($event); form.clientId.markAsDirty()"
/>
```

**El componente NO cambia**. Es la API más alineada con signal forms (que se aleja activamente de CVA).

**Mejora opcional documentada como follow-up**: cuando llegue la migración a signal forms, exponer `value` como `model<...>` (input + output combinados con mismo nombre). El host usaría `[(value)]="form.clientId.value"`. No urgente; no se incluye aquí.

### Decisión 3: Touched gotcha — wirear `(closed)` (popover host directive) y exponer output `touched`

Hoy el async-search-select tiene un agujero: si el usuario abre el combobox y lo cierra sin elegir, el form NO se marca touched. Resultado: validators "required" no fallan visualmente hasta el submit.

`<hlm-combobox>` y `<hlm-combobox-multiple>` heredan vía hostDirective de `BrnPopover`, que expone `(closed)` y `(stateChanged)`. Los 4 wrappers wirean `(closed)`:

```html
<hlm-combobox
  ...
  (closed)="touched.emit()"
/>
```

Y exponen output:

```typescript
readonly touched = output<void>();
```

Host:

```html
<au-search-select
  ...
  (touched)="signalForm.controls.clientId.markAsTouched()"
/>
```

`(closed)` es suficiente: el popover sólo cierra después de haberse abierto, así que detectar el cierre cubre todos los casos de "el usuario interactuó con el control". Disparar también en `(opened)` sería redundante (cualquier open va seguido de un close eventualmente).

**Aplica retroactivamente al async-search-select existente**. Esa parte es una mejora colateral; los partials `.eta` la wirean siempre.

### Decisión 4: Empty state via transloco, clave `Aurora.NoResults`

El partial emite:

```html
<au-search-select
  ...
  [emptyMessage]="t('Aurora.NoResults')"
/>
```

La clave `Aurora.NoResults` se añade al diccionario base de Aurora (no se asume que cada bounded-context la defina). Si la librería de traducciones de Aurora no tiene scope `Aurora`, se documenta en `tasks.md` la creación.

### Decisión 5: Resolver — getAll para sync, primera page para async

| Widget                          | Resolver pre-load              | Form input         |
|---------------------------------|--------------------------------|--------------------|
| `select`                        | `getAll` del target            | `<rel>Options[]`   |
| `multiple-select`               | `getAll` del target            | `<rel>Options[]`   |
| `search-select` (NUEVO)         | `getAll` del target            | `<rel>Options[]`   |
| `multiple-search-select` (NUEVO)| `getAll` del target            | `<rel>Options[]`   |
| `async-search-select`           | initial fetch (vacío o page 1) | `<rel>Options[]`   |
| `async-multiple-search-select`  | initial fetch (vacío o page 1) | `<rel>Options[]`   |

El resolver actual ya hace `forkJoin({ ...<rel>Options })` para todos los widget types relacionales (SPEC-09). El cambio: dispatch del fetcher según widget type — `paginate({ where: {} })` para sync, `paginate({ where: {}, limit: PAGE_SIZE })` para async.

### Decisión 6: Form template — `needsAsOptions` extends, `onSearch<Rel>` solo para async

Lógica del form-template hoy (SPEC-09):

```typescript
needsAsOptions: p.widget.type === ASYNC_SEARCH_SELECT,
needsItemToString: p.widget.type === SELECT || p.widget.type === MULTIPLE_SELECT,
```

Cambio:

```typescript
const SEARCH_SELECT_TYPES = new Set([
  SEARCH_SELECT,
  MULTIPLE_SEARCH_SELECT,
  ASYNC_SEARCH_SELECT,
  ASYNC_MULTIPLE_SEARCH_SELECT,
]);
const ASYNC_SEARCH_SELECT_TYPES = new Set([
  ASYNC_SEARCH_SELECT,
  ASYNC_MULTIPLE_SEARCH_SELECT,
]);

needsAsOptions: SEARCH_SELECT_TYPES.has(p.widget.type),
needsOnSearch:  ASYNC_SEARCH_SELECT_TYPES.has(p.widget.type),
needsItemToString: p.widget.type === SELECT || p.widget.type === MULTIPLE_SELECT,
```

Los 4 search-select usan el computed `<rel>AsOptions` (TargetAggregate → Option). Sólo los async tienen el handler `onSearch<RelPascal>(query)`.

### Decisión 7: Rename del async existente y nuevos componentes hermanos

El componente actual `<aurora-async-select-search>` (carpeta `async-select-search/`, clase `AsyncSelectSearchComponent`) es el wrapper sync-async existente; se renombra a:

- Carpeta: `async-search-select/`
- Clase: `AsyncSearchSelectComponent`
- Selector: `au-async-search-select`

Y los tres nuevos hermanos se crean en el mismo nivel:

- `@aurora/components/search-select/` con `<au-search-select>` (sync, single)
- `@aurora/components/multiple-search-select/` con `<au-multiple-search-select>` (sync, multi)
- `@aurora/components/async-multiple-search-select/` con `<au-async-multiple-search-select>` (async, multi)

El widget type YAML `async-search-select` NO cambia. Sólo cambia el nombre del componente Aurora que renderiza.

**Riesgo controlado**: cualquier módulo regenerado tras la SPEC tendrá `[FILE OVERWRITE]` en `*-form.component.ts` por cambio de import + tag. No hay edición manual del YAML. Si un dev regenera y ya había importado `AsyncSelectSearchComponent` en código hand-written, el rename rompe — se documenta como migration step.

### Decisión 8: Stories — una por widget type, una carpeta por wrapper

Cuatro stories, cuatro carpetas:

```
@aurora/components/
  ├─ search-select/
  │   ├─ search-select.component.ts
  │   ├─ search-select.component.spec.ts
  │   └─ search-select.stories.ts
  ├─ multiple-search-select/
  │   ├─ multiple-search-select.component.ts
  │   ├─ multiple-search-select.component.spec.ts
  │   └─ multiple-search-select.stories.ts
  ├─ async-search-select/
  │   ├─ async-search-select.component.ts            ← renamed from existing
  │   ├─ async-search-select.component.spec.ts
  │   └─ async-search-select.stories.ts
  └─ async-multiple-search-select/
      ├─ async-multiple-search-select.component.ts
      ├─ async-multiple-search-select.component.spec.ts
      └─ async-multiple-search-select.stories.ts
```

Cada story emite el componente Aurora correspondiente. Lectura 1:1 con el catálogo YAML. La vista de Storybook `Aurora › search-select | multiple-search-select | async-search-select | async-multiple-search-select` da contexto inmediato al dev.

## Risks / Trade-offs

**Rename del componente async genera `[FILE OVERWRITE]` masivo en módulos generados** → Mitigación: documentar en proposal/Impact que es esperado tras la SPEC. Cualquier usuario tras `git pull` que regenere verá los overwrites pero el YAML no requiere cambios. Si tienen edits manuales en `*-form.component.ts` fuera de los preservation regions, deben revisar el `.origin`.

**Lectura del YAML con 4 widget types puede saturar el catálogo** → Mitigación: documentar en SPEC con tabla orientativa de cuándo elegir cada uno. Misma regla que ya aplica a `select` vs `async-search-select`.

**Cuatro componentes Aurora con lógica común duplicada (~40 líneas en total)** → Mitigación: aceptado como trade-off vs herencia/branching. Lo común vive en cada wrapper (computed `selectedOption`/`selectedOptions`, handler `onComboboxValueChange`, `optionToString`, `optionEqual`, `(closed) → touched`). Los async (2 wrappers) duplican además el debounce + searchChange + loading. Si la duplicación crece, se reconsidera con una mini-utility en `@aurora/components/internals/` — fuera de scope de esta SPEC.

**Touched gotcha aplicado retroactivamente al async existente** → Mitigación: es estrictamente una mejora (no quita nada). Los call-sites generados tras la SPEC wirean el output automáticamente. Los pre-SPEC siguen funcionando.

**`Aurora.NoResults` puede no existir si el scope `Aurora` no está declarado en transloco** → Mitigación: tasks.md incluye paso para verificar/crear el scope/clave en aurora-catalyst.

## Migration Plan

1. **Rename del componente async** (aurora-catalyst frontend) — mover carpeta, actualizar clase y selector. Wirear `(closed)` → `touched` output como mejora colateral.
2. **Crear `<au-search-select>`** (sync single) — usa `<hlm-combobox>` con default filter, sin debounce/loading/searchChange.
3. **Crear `<au-multiple-search-select>`** (sync multi) — usa `<hlm-combobox-multiple>` con default filter.
4. **Crear `<au-async-multiple-search-select>`** (async multi) — usa `<hlm-combobox-multiple>` con `noopFilter` + debounced `searchChange` + `loading`.
5. **Añadir clave `Aurora.NoResults`** al diccionario transloco si no existe.
6. **CLI** — añadir 3 widget types al `WidgetType` const; modificar form-template para extender `RELATIONAL_TYPES`, `needsAsOptions`, `needsOnSearch`, importar y emitir el wrapper correcto.
7. **CLI partials** — crear `search-select.eta`, `multiple-search-select.eta`, `async-multiple-search-select.eta`. Actualizar `async-search-select.eta` con el tag nuevo y wirear `(touched)`.
8. **CLI resolver template** — extender pre-load para los 4 search-select.
9. **JSON schema** — añadir 3 widget types al enum.
10. **Smoke** — regenerar un módulo con cada widget type y verificar comportamiento.
11. **Tests** — unit tests para los 4 componentes.

**Rollback**: como es feature additive (3 widget types nuevos) + rename de un componente, rollback es git revert. El rename del componente puede dejar tag `<aurora-async-select-search>` en código generado pre-SPEC; al regenerar tras revert vuelve al tag viejo.

### Decisión 9 (revisión post-apply): async refetch flow form → shell

**Problema descubierto en smoke**: con `widget.type: async-search-select` el wrapper emite `(searchChange)` debounceado pero el handler default `onSearch<Rel>` en el form era un stub vacío. Como el wrapper async usa `[filter]="noopFilter"`, el usuario teclea y NO pasa nada (ni filtro cliente, ni petición servidor). Async no funcionaba out-of-the-box.

**Causa**: el form es dumb (no tiene Apollo, ni shell, ni resolver). No puede hacer fetching. Pero el handler default ahí era un sinsentido: ni filtra ni refetchea.

**Solución (option 2 del análisis)**: el flow `(searchChange)` viaja UPWARD del form al shell. El shell hace el refetch via `queryPaginate`.

**Cambios concretos**:

- **Form template**: para cada relación async, emite output `<rel>Search: output<string>()` (no método handler). El partial async wirea `(searchChange)="<rel>Search.emit($event)"`.
- **Shell templates** (detail-component + list-component cuando hosteen el form): para cada relación async:
  - Imports adicionales: target's `LIST_CONFIG`, `getXStandaloneColumns`, helpers `queryPaginate`, `buildSearchWhere`, `getSearchableColumnIds`, `buildSortOrder`, `DEFAULT_PAGE_SIZE`, `lastValueFrom` (rxjs), `firstValueFrom`.
  - Pre-compute `<rel>SearchColumns = getSearchableColumnIds(getXStandaloneColumns({ translator }))` una vez.
  - Handler `async on<Rel>Search(query: string)`: construye `where` con `buildSearchWhere(query, this.<rel>SearchColumns)`, llama `queryPaginate<TargetAggregate>(...)` con limit=DEFAULT_PAGE_SIZE, mete las rows en `<rel>Options.set(...)`.
- **Frame partials** (`view-frame.eta`, `view-frame-tabbed.eta`, `dialog-frame.eta`): forward `(<rel>Search)="on<Rel>Search($event)"` para cada relación async.
- **Sync** (`search-select`, `multiple-search-select`): NO necesita el flow. El default Spartan filter funciona client-side sobre `<rel>Options` precargado.

**Por qué se eliminó el handler stub del form**: el form es dumb. Si el shell no wirea `(<rel>Search)`, sencillamente no pasa nada (idéntico al stub anterior). Pero el codegen siempre emite el handler en el shell, así que el wiring está garantizado.

**Cross-BC**: el target aggregate puede vivir en otro BC (`iam/permission` → `iam/bounded-context` mismo BC; pero `something/x` → `iam/y` es cross-BC). El path relativo de la `LIST_CONFIG` y `columns` se calcula igual que ya lo hace el resolver y el detail-component para `<rel>Columns`.

## Open Questions

- ¿Los 4 wrappers comparten el mismo `Option` type (de `@aurora/components/types`) o local? **Decisión**: mismo type — está en `@aurora/components/types.ts`, importable desde los 4.
- ¿Hace falta exponer `(blur)` además de `(closed)` para el touched? **Decisión inicial**: no — `(closed)` del popover host directive cubre el cierre por click fuera o por Escape, que es cuando el usuario "abandona" el control. Si surge gotcha en producción, se añade `(blur)` en una SPEC posterior.
- ¿`onSearch<RelPascal>` para async multi tiene la misma signature que async single? **Decisión**: sí — recibe `(query: string)`. Independiente del modo single/multi.
