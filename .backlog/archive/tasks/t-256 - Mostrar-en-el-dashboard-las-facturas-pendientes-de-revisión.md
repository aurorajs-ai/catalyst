---
id: T-256
title: Mostrar en el dashboard las facturas pendientes de revisión
status: To Do
assignee: []
created_date: '2026-10-10 20:58'
updated_date: '2026-10-26 10:05'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-18
dependencies:
  - T-255
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 126001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F3) pide una cola de trabajo con las facturas pendientes de revisión a la vista; hoy el revisor tiene que buscarlas en el listado completo.
Evidencia: PRD IAG7 F3; sustituye a T-153 (cancelada), cuyo filtrado pasa a T-255. La categoría de estado `REVIEW` agrupa `IN_REVIEW`, `BLOCKED_WITHOUT_SUPPLIER` y `DUPLICATE` (`blueprint/business-partner-portal/CONTEXT.md`).
Hecho cuando: el dashboard muestra las facturas en estados de categoría revisión y lleva al listado filtrado por esa categoría.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/business-partner-portal/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/business-partner-portal/widgets/
- frontend/src/app/aurora-widget.providers.ts
- frontend/public/i18n/dashboard/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un widget del dashboard muestra las facturas en estados de categoría REVIEW (filtro por state.category.code, no por la etiqueta)
- [ ] #2 El estado de cada factura se muestra con el nombre y el color configurados en la máquina de estados
- [ ] #3 Desde el widget se abre el listado de facturas filtrado por la categoría REVIEW mediante parámetros de URL
- [ ] #4 Desde una fila del widget se entra al detalle de la factura
- [ ] #5 Revisión visual hecha por una persona
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-26 10:05
---
2026-10-26: se archiva sin código por decisión del propietario. El widget del dashboard con las facturas pendientes de revisión no entra en el alcance del PRD IAG7. Se retira de las dependencias de T-170.
---
<!-- COMMENTS:END -->
