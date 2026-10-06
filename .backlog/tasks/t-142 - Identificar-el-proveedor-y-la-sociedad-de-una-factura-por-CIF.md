---
id: T-142
title: Identificar el proveedor y la sociedad de una factura por CIF
status: In Progress
assignee: []
created_date: '2026-09-18 20:32'
updated_date: '2026-10-05 21:05'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-16
dependencies:
  - T-141
  - T-128
  - T-132
  - T-147
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 20001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: tras la extracción, el PRD IAG7 (F7) identifica al proveedor por su CIF contra el maestro y a la sociedad receptora por el CIF del cliente. Sin proveedor, la factura queda bloqueada para revisión.
Evidencia: PRD IAG7 F7; business-partner.tin y legal-entity.tin ya existen.
Hecho cuando: un paso programático asigna proveedor y sociedad, o mueve la factura a Bloqueada sin proveedor y emite el aviso.

Test command: pnpm --filter aurora-back test business-partner-portal/shared

Files to touch:
- backend/src/@app/business-partner-portal/shared/
- backend/src/@app/business-partner-portal/purchase-invoice-header/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El CIF se compara normalizado: sin espacios, guiones ni prefijo de país opcional, con tests de cada forma
- [ ] #2 Un CIF sin proveedor mueve la factura a un estado de categoría revisión y emite el aviso factura bloqueada sin proveedor
- [ ] #3 Un usuario asigna el proveedor a mano y la factura vuelve al flujo
- [ ] #4 Una factura bloqueada se re-identifica cuando la sincronización de SAP trae su proveedor
- [ ] #5 Un CIF de cliente sin sociedad mueve la factura a revisión
- [ ] #6 Al asignar el proveedor y la sociedad, por identificación automática o a mano, sus datos fiscales se copian del maestro a la cabecera; volver a asignar repite la copia con los datos vigentes
- [ ] #7 Un cambio posterior en el maestro no modifica ninguna factura ya asignada, con test que lo prueba
- [ ] #8 Al identificar el proveedor, fiscalPositionId de la cabecera toma su purchasesFiscalPositionId si la factura no tiene ya una posición fiscal, y sigue editable (decisión de T-147 del 2026-10-05)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
