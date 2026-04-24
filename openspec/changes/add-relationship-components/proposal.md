## Why

SPEC-06 del ROADMAP de aurora-catalyst-cli. La exploración arquitectónica se cerró el 2026-04-23 (decisiones en memoria `project_spec06_relationship_components.md`). Hay que crear los 4 componentes Angular en `frontend/src/@aurora/components/` que sustituyen a los 4 del aurora legacy (Angular 19 + Material + BehaviorSubject → Angular 21 + spartan-ng + signals) para representar relaciones entre entidades en formularios.

Sin estos componentes, cualquier form que necesite una relación (many-to-one, many-to-many, one-to-many) tiene que componer a mano dropdown, búsqueda async, multi-select o CRUD anidado. El generador del CLI no puede dispatch webComponent.types relacionales porque los componentes no existen. Este change cierra la primera mitad; la segunda (dispatch del generador + refactor de form-body) son SPEC-08 y SPEC-09 del ROADMAP.

## What Changes

- Crear 4 componentes standalone en `frontend/src/@aurora/components/<slug>/`, todos con `ChangeDetectionStrategy.OnPush`, signals, spartan-ng Helm + Brain como base:
  - `async-select-search/` — many-to-one con búsqueda lazy (hlm-combobox + hlm-command)
  - `grid-select-element/` — many-to-one tabla-dialog (wrapper sobre `@aurora/components/data-table`)
  - `grid-select-multiple-elements/` — many-to-many multi-pick (wrapper + row-selection existente)
  - `grid-elements-manager/` — one-to-many CRUD in-memory (wrapper + events only)
- **Contrato API uniforme**: input/output puro, SIN `ControlValueAccessor` ni `FormControl` como input. `value` entra, `valueChange` sale. El host conecta al form. Motivo: migración prevista a Signal Forms en 1-2 meses; CVA sería deuda. El legacy aurora tampoco implementa CVA en ninguno de los 4 (verificado, 0 matches de `ControlValueAccessor` / `NG_VALUE_ACCESSOR` en los 4 legacy).
- **Composición sobre data-table**: los 3 `grid-*` NO rehacen selección ni paginación ni filtros. Componen sobre `@aurora/components/data-table/` existente — aprovecha `row-selection.component.ts`, `head-selection.component.ts`, `table-search.component.ts` ya resueltos.
- **`grid-elements-manager` = events only**: outputs `addRequested` / `editRequested` / `deleteRequested` / `valueChange`. NO gestiona dialog ni form del child. El consumer orquesta dialog + form-del-child externamente. Motivo: simetría con los otros 3 `grid-*` (todos puro-events), máxima flexibilidad de UX, y porque en one-to-many el child es aggregate de primera clase con su propio form (ya generado hoy embebido en el detail, extraíble en SPEC-08).
- **Stories co-located** por componente (convención SPEC-02, capability `component-catalog` ya archivada). Cada componente trae su `*.stories.ts` al lado del `.component.ts`.
- **Test unitario** obligatorio para `grid-select-element` (criterio del ROADMAP SPEC-06). Opcional para los otros 3 — stories + smoke manual bastan en la primera entrega.
- **Shape `Option` común**: `{ value: string; label: string; disabled?: boolean }` en `@aurora/components/types.ts` (o similar), reutilizado por `async-select-search`. Los 3 `grid-*` reciben `Entity[]` directo porque la tabla ya tiene su propio modelo de columnas.
- **Fuera de scope explícito**:
  - Adopción desde el generador (dispatch en `form-body.eta`) → SPEC-09.
  - Extracción de `*-form.component.ts` standalone por aggregate → SPEC-08.
  - Actualización del ruleset de la skill `catalyst-form-composer-auditor` → SPEC-09.
  - `ControlValueAccessor` (descartado, ver Why).
  - Integración con Reactive Forms vía directiva custom (descartado, el host conecta via `value` / `valueChange`).

## Capabilities

### New Capabilities

- `relationship-components`: Catálogo de 4 componentes Angular standalone bajo `@aurora/components/` (`async-select-search`, `grid-select-element`, `grid-select-multiple-elements`, `grid-elements-manager`) que representan las 4 cardinalidades de relación entre entidades en formularios. Define el contrato input/output puro común (sin `ControlValueAccessor`, sin `FormControl` como input), la composición sobre `@aurora/components/data-table/` para los 3 `grid-*`, el contrato events-only del manager, la shape común `Option` para selectores, el mapping 1-a-1 entre `webComponent.type` del YAML y el slug del componente, y la convención de story co-located por componente.

## Impact

- **Código afectado**:
  - Nueva carpeta `frontend/src/@aurora/components/async-select-search/` (component.ts + stories.ts + index.ts)
  - Nueva carpeta `frontend/src/@aurora/components/grid-select-element/` (component.ts + component.spec.ts + stories.ts + index.ts)
  - Nueva carpeta `frontend/src/@aurora/components/grid-select-multiple-elements/` (component.ts + stories.ts + index.ts)
  - Nueva carpeta `frontend/src/@aurora/components/grid-elements-manager/` (component.ts + stories.ts + index.ts)
  - Nuevo `frontend/src/@aurora/components/types.ts` para la shape `Option` compartida (si no existe uno genérico ya)
  - `frontend/src/@aurora/components/index.ts` — reexport de los 4 nuevos
- **Zero impact sobre runtime existente**: additive. Ningún componente existente cambia; ninguna página cambia; ningún test existente se rompe. Los componentes no se consumen desde ningún sitio hasta que SPEC-09 los adopte en el generador o alguien los use a mano.
- **Riesgos**:
  - **Bitrot si no se adoptan rápido** — los componentes que nadie usa se quedan desincronizados con el resto del frontend. Mitigación: cada uno tiene story co-located que los ejercita y sirve como doc viva y smoke test visual.
  - **Boilerplate en el consumer del manager** — `grid-elements-manager` events-only suma ~6-10 líneas al template del host (dialog + form wiring). Aceptado conscientemente en la exploración — trade-off a favor de consistencia con los otros 3 y compatibilidad con Signal Forms.
  - **Nombrado del `async-select-search`** — el legacy se llamaba `async-mat-select-search` (mat = Material). El slug nuevo (`async-select-search`) es decisión cerrada.
- **Rollback**: eliminar las 4 carpetas y el entry en el index. Cero impacto porque nadie consume todavía.
- **Dependencias del runtime del frontend**:
  - `@spartan-ng/helm/combobox`, `hlm/command`, `hlm/dialog`, `hlm/alert-dialog`, `hlm/popover`, `hlm/button`, `hlm/spinner` — verificar disponibilidad en la versión instalada (`@spartan-ng/brain 0.0.1-alpha.664`)
  - `@aurora/components/data-table` — ya existe, estable
