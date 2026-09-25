---
id: T-197
title: 'Refrescar la cabecera de la campaña tras crear, editar o borrar un lote'
status: Done
assignee: []
created_date: '2026-09-24 22:44'
updated_date: '2026-09-25 06:02'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:production-planning'
milestone: m-24
dependencies: []
priority: medium
type: bug
ordinal: 72001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en la edición de la campaña, crear, editar o borrar un lote no refresca la cabecera; el estado nuevo (p. ej. DONE → PENDING por BR-PROD-HEADER-006, o la reevaluación de BR-PROD-HEADER-007) solo se ve al recargar la página. Solo «Cerrar lote» (T-194) refresca la cabecera.

Evidencia: el legacy (~/Projects/tradichem-pp-aurora, production-order-header-detail.component.ts:953-972, :1045-1066, :1100-1118) refresca la cabecera tras crear, editar y borrar. En catalyst, onDialogSave y onConfirmDelete de production-order-position-list.component.ts solo hacen paginated.refetch(). Campaña 2026/0003: se ve PENDING solo tras recargar.

Hecho cuando: la cabecera refleja el estado nuevo tras crear, editar, borrar o cerrar un lote sin recargar, y esas acciones están desactivadas mientras la cabecera tiene cambios sin guardar (opción B decidida por el usuario).

Test command: pnpm --filter aurora-front test -- --include=src/app/domains/admin/apps/production-planning/production-order-position/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/production-planning/production-order-position/features/
- frontend/src/app/domains/admin/apps/production-planning/production-order-header/features/production-order-header-detail.component.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Tras crear, editar, borrar o cerrar un lote con éxito, la cabecera de la campaña se refresca sin recargar la página
- [x] #2 Si la operación falla, la cabecera no se refresca
- [x] #3 «Nuevo lote», «Editar», «Borrar» y «Cerrar lote» están desactivados mientras la cabecera tiene cambios sin guardar
- [x] #4 Fuera de la edición de la campaña (listado standalone de lotes) las acciones siguen activas
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Traspaso a una sesión nueva (2026-09-25).
Estado: implementación hecha y sin commit en .claude/worktrees/task-T-197 (rama task/T-197, base origin/main d278526bf). El worktree se creó por error fuera (../aurora-catalyst-wt-T-197) y se movió con git worktree move; tests verificados en la nueva ruta.
Cambios (5 ficheros, frontend): output positionClosed pasa a positionsChanged, que se emite tras crear, editar, borrar o cerrar con éxito; la cabecera llama a onPositionsChanged, que hace shell.fetchForEdit. El input closeDisabled pasa a positionActionsDisabled (lista) e isActionsDisabled (función, celda): desactiva Nuevo, Editar, Borrar y Cerrar lote mientras form.signalForm().dirty().
Verificado: 83/83 tests del módulo, tsc --noEmit exit 0, prettier limpio.
Pendiente, en este orden: 1) judgment-day (un juez, con los 4 criterios) y /code-review medium; 2) corregir hallazgos verificados y hacer la re-judgment; 3) commit convencional y node scripts/packager/publish.mjs; 4) marcar los criterios con evidencia y escribir el «Registro de ejecución» (supervisada); 5) push y PR en español a main; 6) no mover a Done a mano.

Evidencia de los criterios (commit 33fec34c4, rama task/T-197).
1: production-order-position-list.component.ts emite positionsChanged tras crear, editar, borrar y cerrar con éxito; production-order-header-detail.component.ts lo enlaza a onPositionsChanged, que llama a shell.fetchForEdit. Tests: production-order-position-list.component.spec.ts, casos de emisión tras guardar, borrar y cerrar.
2: la emisión está dentro del try, después de la mutación esperada; el catch no emite. Tests: casos de fallo al guardar, borrar y cerrar en el mismo spec.
3: header-detail enlaza positionActionsDisabled a form.hasChanges(), que compara el formulario con el valor cargado (los campos de fecha y hora se comparan como instantes). Desactiva Nuevo lote, Editar, Borrar y Cerrar lote. Tests: production-order-header-form.component.spec.ts (hasChanges, 7 campos, revertir, refetch, mismo instante en ISO) y specs de la lista y de la celda.
4: positionActionsDisabled vale false por defecto y solo header-detail lo enlaza. Tests: casos por defecto en los specs de la lista y de la celda.
Verificación: 115/115 tests de production-order-header y production-order-position, tsc --noEmit exit 0, Prettier limpio en el diff, hr:lint-barrels sin violaciones en los ficheros staged. judgment-day: APPROVED tras 2 rondas de corrección; code-review medium: sin hallazgos.

DoD 1: el Test command declarado falla antes de ejecutar ningún test. pnpm pasa el separador -- literal a ng test, y el esquema de ng lo rechaza (must NOT have additional properties). El mismo comando sin -- pasa: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/production-planning/production-order-position/**/*.spec.ts --watch=false, 83/83. La descripción está congelada en In Progress y no se corrige aquí. T-194 declara el mismo comando roto.

## Registro de ejecución

- **Modo:** supervisada — cambio del front con decisión de diseño del usuario (opción B y comparación por valor)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #317
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-25 06:02
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
