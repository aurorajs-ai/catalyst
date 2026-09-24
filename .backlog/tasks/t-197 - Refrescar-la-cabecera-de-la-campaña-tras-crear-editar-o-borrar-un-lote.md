---
id: T-197
title: 'Refrescar la cabecera de la campaña tras crear, editar o borrar un lote'
status: In Progress
assignee: []
created_date: '2026-09-24 22:44'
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
- [ ] #1 Tras crear, editar, borrar o cerrar un lote con éxito, la cabecera de la campaña se refresca sin recargar la página
- [ ] #2 Si la operación falla, la cabecera no se refresca
- [ ] #3 «Nuevo lote», «Editar», «Borrar» y «Cerrar lote» están desactivados mientras la cabecera tiene cambios sin guardar
- [ ] #4 Fuera de la edición de la campaña (listado standalone de lotes) las acciones siguen activas
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
