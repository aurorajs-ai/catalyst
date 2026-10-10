---
id: T-137
title: Añadir la acción de retención temporal con liberación automática y manual
status: In Progress
assignee: []
created_date: '2026-09-18 20:32'
updated_date: '2026-10-10 14:17'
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
  - T-132
  - T-135
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 15001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F8) retiene N días las facturas de ciertos proveedores antes del envío a SAP. Hace falta un job diferido que libere la factura al vencer el plazo, y una liberación manual.
Evidencia: PRD IAG7 F8 y estado Retenida de la sección 3.
Hecho cuando: la acción pone la factura en el estado de espera, un job la libera al vencer y un usuario puede liberarla antes; ambas liberaciones emiten el aviso retención liberada.

Test command: pnpm --filter aurora-back test business-partner-portal/shared

Files to touch:
- backend/src/@app/business-partner-portal/shared/
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@api/business-partner-portal/purchase-invoice-header/
- cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Los días de retención son un parámetro de la acción, configurable por regla
- [ ] #2 El job diferido usa el Queue Manager y sobrevive a un reinicio del backend
- [ ] #3 La liberación manual es una additionalApi declarada en el YAML, con permiso propio
- [ ] #4 Una factura ya liberada a mano no se libera dos veces cuando vence el job, con test
- [ ] #5 La acción está inscrita en la declaración de entidad de la factura que crea T-135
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
created: 2026-10-02 11:33
---
Vuelve a To Do sin trabajo hecho. Depende ahora de T-135: la acción se declara dentro de registerEntity de la factura, que crea T-135, y el motor no admite registrar la misma entidad dos veces en un proceso.
---
<!-- COMMENTS:END -->
