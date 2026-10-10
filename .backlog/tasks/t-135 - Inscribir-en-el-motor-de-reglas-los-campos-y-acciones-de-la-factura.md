---
id: T-135
title: Inscribir en el motor de reglas los campos y acciones de la factura
status: In Progress
assignee: []
created_date: '2026-09-18 20:32'
updated_date: '2026-10-09 20:59'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-17
dependencies:
  - T-134
  - T-141
  - T-142
  - T-136
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 13001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el motor de reglas no conoce la factura. El portal debe inscribir qué campos se comparan y qué acciones existen: borrar, aprobar, pasar a estado y asociar a proveedor por equivalencia de CIF.
Evidencia: PRD IAG7 F8, elementos a comparar y acciones.
Hecho cuando: una regla configurada sobre una factura se evalúa y sus acciones se ejecutan tras la identificación y tras cada corrección manual.

Test command: pnpm --filter aurora-back test business-partner-portal/purchase-invoice-header

Files to touch:
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@app/business-partner-portal/shared/
- backend/src/@bridges/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Los campos de la factura y del proveedor, y la existencia del proveedor, están inscritos como elementos comparables
- [ ] #2 Las acciones borrar, aprobar, pasar a estado y asociar a proveedor están inscritas y cada una tiene test propio
- [ ] #3 Asociar a proveedor se ejecuta antes que las reglas que dependen del proveedor, con test de orden
- [ ] #4 Guardar una corrección manual re-evalúa la factura y re-ejecuta las acciones
- [ ] #5 La acción asociar a proveedor repite la copia de los datos fiscales del proveedor en la cabecera
- [ ] #6 La condición SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY de T-136 está en la declaración de entidad de la factura
- [ ] #7 Cada ejecución del motor sobre la factura se registra con el servicio de traza de T-144
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Nota de T-142 (2026-10-06): T-142 divide la identificación en «resolver» y «veredicto». Las reglas de asociación a proveedor por equivalencia de CIF se insertan ENTRE los dos (PRD F8). El veredicto no envía el aviso SUPPLIER_TIN_MISMATCH cuando una regla de equivalencia explica la divergencia.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-02 11:33
---
T-136 dejó la condición declarada sin inscribir, con un comentario que asigna su inscripción a esta tarea. T-137 y T-138 añaden después sus acciones a esta misma declaración.
---
<!-- COMMENTS:END -->
