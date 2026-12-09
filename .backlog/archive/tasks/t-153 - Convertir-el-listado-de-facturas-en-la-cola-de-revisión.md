---
id: T-153
title: Convertir el listado de facturas en la cola de revisión
status: To Do
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-10-10 20:59'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-18
dependencies:
  - T-141
  - T-129
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 31001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F3) usa el listado de facturas como cola de trabajo: todas las facturas de cualquier canal, filtrables, con los estados de categoría revisión a la vista.
Evidencia: PRD IAG7 F3; el listado generado de purchase-invoice-header no filtra por sociedad ni por categoría de estado.
Hecho cuando: un revisor filtra por estado, categoría, sociedad, proveedor, fechas e importes, y entra al detalle desde la fila.

Test command: pnpm --filter aurora-front test

Files to touch:
- blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El listado filtra por estado, categoría de estado, sociedad, proveedor, rango de fechas y rango de importes
- [ ] #2 El estado se muestra como insignia con el nombre y el color configurados en la máquina de estados
- [ ] #3 Un acceso directo muestra solo las facturas en estados de categoría revisión
- [ ] #4 El maquetado de columnas sale del YAML (widget) y lo hecho a mano vive en regiones de personalización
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
created: 2026-10-10 20:59
---
Cancelada por decisión del usuario (2026-10-10): el filtro por columnas no se adapta al tipo de dato. El filtrado pasa a T-255 (framework: filtro por tipo de dato y parámetros de URL) y el acceso a la cola de revisión a T-256 (widget del dashboard, depende de T-255). T-170 depende ahora de T-256.
---
<!-- COMMENTS:END -->
