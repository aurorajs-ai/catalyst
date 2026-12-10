---
id: T-482
title: El BC fixture tiene un ejemplo real de cada widget de relación
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-10T11:03:01Z'
updated_date: '2026-12-10T16:30:16Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:fixture
milestone: m-11
dependencies: []
priority: medium
type: chore
ordinal: 355001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el generador tiene nueve widgets de relación y varias ramas no tienen ningún ejemplo generado. Sin ejemplos reales no se puede ver ni medir cómo se comporta cada uno antes de cambiarlo.

Evidencia: blueprint/fixture/ solo usa grid-elements-manager (custom-field-parent.module.yaml:76). grid-select-element tiene 0 usos en blueprint/, iag7 y tradichem (medido en la exploración de T-480).

Hecho cuando: el BC fixture declara y genera los nueve widgets de relación, en view y en dialog cuando el generador lo permite, con datos para verlos en el navegador.

Widgets: select, multiple-select, search-select, multiple-search-select, async-search-select, async-multiple-search-select, grid-select-element, grid-select-multiple-elements (solo view: en dialog es error de generación), grid-elements-manager (ya existe).

Test command: pnpm --filter aurora-back test:e2e test/acceptance/fixture/

Files to touch:
- blueprint/fixture/
- backend/src/@app/fixture/
- backend/src/@api/fixture/
- backend/src/database/migrations/drizzle/
- backend/test/acceptance/fixture/
- frontend/src/app/domains/admin/apps/fixture/
- frontend/public/i18n/fixture/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Cada uno de los nueve widgets de relación está declarado en un módulo del BC fixture, en view y en dialog cuando el generador lo permite
- [x] #2 catalyst generate produce el código de esos módulos sin edición a mano, y el backend y el frontend compilan
- [x] #3 La migración de las tablas nuevas (y pivotes de muchos-a-muchos) está generada con db:generate
- [x] #4 Hay datos suficientes para ver cada widget en el navegador, incluidos los asíncronos y el diálogo de grid paginado
- [x] #5 Cada widget se abre y guarda en el navegador; lo que falla queda anotado en la tarea
- [x] #6 Procesos y reglas de negocio de fixture revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [x] #7 Manual de fixture revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Recorrido en el navegador (2026-12-10, supervisado por el propietario)

App del worktree (front :4274, back :9154). Registros de demo: `DEMO-VIEW-1`, `DEMO-DIALOG-1`, `DEMO-PARENT-1` con hijo `DEMO-CHILD-1`.

Funcionan: select, multiple-select, search-select, multiple-search-select, async-multiple-search-select, la tarjeta GSME (vincular entre páginas, búsqueda en servidor, desvincular), el modo diálogo (apilado correcto, sin fallos propios) y grid-elements-manager (crear hijo desde la tarjeta).

Fallos y destino:
- grid-select-element: 10 de 600 filas, sin paginación, la búsqueda no hace nada, muestra el UUID en el formulario, «Filter…» en inglés → T-480.
- async-search-select: la opción elegida desde una búsqueda vuelve a «Seleccionar» y no se guarda (view y dialog) → T-484.
- Selectores de valor único sin opción de vaciar con `nullable: true` → T-480 #9 (grid-select-element) y T-483 (select, search-select, async-search-select).
- Cabeceras del listado: claves repetidas con varias FK al mismo destino y texto cortado sin tooltip → T-485.
- Diálogo de candidatos (au-grid-pick-dialog): el pie cuenta solo la página actual; «Cancel», «Add selected», «Filter…» sin traducir → T-480 #10.
- Cabecera `fixture.custom-field-child.CustomFieldParent` sin traducir en grid-elements-manager → T-485 #8. La columna del padre, redundante dentro de la tarjeta, se descarta sin tarea (la declara el listado del hijo).
- Breadcrumb del módulo hijo en la edición del padre con tarjeta grid-elements-manager → T-486.
- Código salía el último en el formulario: el YAML de T-482 declaraba `detailSort` en las relaciones y no en `code`. Corregido aquí (`detailSort: 0` en los dos anfitriones), regenerado y comprobado en el navegador.

Pendiente para el criterio #2: `relation-host-view.columns.ts` y `relation-host-dialog.columns.ts` llevan las claves de cabecera corregidas a mano (al regenerar se rechazó su `.origin`). El arreglo en origen es T-485.

Resuelto el pendiente del criterio #2 (decisión del propietario, opción A, 2026-12-10): se aceptó el `.origin` de `relation-host-view.columns.ts` y `relation-host-dialog.columns.ts`. Los dos ficheros son ya la salida pura del generador. Hasta que se fusione T-485, el listado muestra el fallo real: `searchItem`, `asyncItem` y `gridItem` usan la clave `LargeCatalogItem`, sin traducir. Ningún fichero generado del fixture lleva ya edición a mano.

## Evidencia de los criterios (2026-12-10)

- #1: `relation-host-view.module.yaml` declara los 8 widgets de selección (select, multiple-select, search-select, multiple-search-select, async-search-select, async-multiple-search-select, grid-select-element, grid-select-multiple-elements); `relation-host-dialog.module.yaml` los mismos salvo grid-select-multiple-elements, que el generador rechaza en dialog (CONTEXT.md:24). grid-elements-manager ya existía en `custom-field-parent.module.yaml`.
- #2: todo el fixture es salida de `catalyst generate` del CLI del worktree, sin edición a mano (columns.ts devueltos a la salida pura; formularios regenerados tras el `detailSort`). `tsc --noEmit` de backend y frontend: exit 0 tras la última regeneración.
- #3: migración `20261210114324_add-fixture-relation-widgets` generada con `db:generate`: 11 tablas (2 destinos, 2 anfitriones, 7 pivotes).
- #4: `fixture-catalog.seeder.ts` (con spec) siembra 12 filas de small-catalog-item y 600 de large-catalog-item; visto en el navegador («Página 1 de 60» en el diálogo de GSME).
- #6: sin cambios. `pnpm processes:validate` y `pnpm manual:compile` pasan; fixture no tiene `processes.yaml` ni reglas en `blueprint/business-rules-index.json`.
- #7: sin cambios. fixture no tiene carpeta de manual: es el BC de prueba del framework, no se distribuye a usuarios; los módulos anteriores del fixture tampoco tienen capítulo.

No ejecutado: la suite e2e del Test command (`test:e2e test/acceptance/fixture/`) aplica migraciones a la base de datos compartida; la tarea no añade tests e2e (decisión del propietario).

## Cierre (2026-12-10)

- judgment-day con dos jueces (migración y pivotes = límite de datos): ronda 1 con 3 hallazgos verificados (cascade inerte en los 14 pivotes con `avoidConstraint: true`; `CONTEXT.md:23` describía mal las operaciones del pivote de GSME; «Removal» apuntaba a ficheros sin cableado de fixture) y 1 refutado (carrera del seeder al arrancar: misma forma que los seeders de fiscal y geografía, decidida por el propietario, sin incidente). Arreglados; regeneración byte a byte idéntica. Rejuicio: aprobado, con un hueco más en «Removal» (dos specs) corregido. `/code-review medium`: solo el hallazgo refutado del seeder.
- Prettier (3 ficheros generados formateados) y `hr:lint-barrels` (solo avisos `[generado]`, consultivos). `pnpm test:packager`: 528/528.
- DoD #1 sin marcar: el Test command (`test:e2e test/acceptance/fixture/`) no se ejecutó porque aplica migraciones a la base de datos compartida.
- Commit `dfd3e2324`, PR #836.

## Registro de ejecución

- **Modo:** supervisada — el criterio #5 exigía un recorrido en el navegador con el propietario
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #836
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-10T16:30:16Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
