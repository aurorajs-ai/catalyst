---
id: T-141
title: >-
  Adoptar la máquina de estados en la factura de compra con la configuración
  inicial del PRD
status: In Progress
assignee: []
created_date: '2026-09-18 20:32'
updated_date: '2026-10-01 16:27'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-16
dependencies:
  - T-133
  - T-125
  - T-132
  - T-224
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: enhancement
ordinal: 19001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el estado de la factura es un enum del ciclo de pagos (DRAFT, PAID, OVERDUE), que el PRD IAG7 excluye. La factura debe usar la máquina de estados transversal con los once estados de la sección 3 del PRD.
Evidencia: cliter/business-partner-portal/purchase-invoice-header.aurora.yaml, enum status de 8 valores; PRD sección 3, tabla de estados.
Hecho cuando: la factura guarda una referencia a su estado, el portal declara sus siete categorías y siembra los once estados con sus transiciones, y el listado filtra por estado y por categoría.

Test command: pnpm --filter aurora-back test business-partner-portal/purchase-invoice-header

Files to touch:
- cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@api/business-partner-portal/purchase-invoice-header/
- backend/src/@app/business-partner-portal/shared/
- backend/src/@bridges/
- backend/src/database/migrations/
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El portal declara las categorías entrada, revisión, espera, listo_envío, enviado, error y archivado
- [ ] #2 La siembra crea los once estados del PRD con sus transiciones, y Pendiente de aprobación queda reservado sin transición que lo active
- [ ] #3 El enum status desaparece de la cabecera y una migración de datos traslada las filas existentes
- [ ] #4 Todo cambio de estado de la factura pasa por el puerto de la máquina, con test que rechaza una transición no configurada
- [ ] #5 El listado muestra nombre y color del estado y filtra por estado y por categoría
- [ ] #6 Una factura en un estado de categoría enviado o archivado rechaza la edición
- [ ] #7 La entrada de una factura en un estado de categoría revisión emite el aviso factura en revisión, salvo cuando ese estado tiene aviso propio (bloqueada sin proveedor, duplicada)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
