---
id: T-148
title: >-
  Casar los impuestos leídos con el catálogo y validar la aritmética de la
  factura
status: To Do
assignee: []
created_date: '2026-09-18 20:46'
updated_date: '2026-09-18 20:46'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies:
  - T-147
  - T-124
  - T-127
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 26001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (F4) casa cada impuesto leído con el catálogo por porcentaje, país y tipo de operación, y valida las sumas. Una ambigüedad o un descuadre mandan la factura a revisión.
Evidencia: PRD IAG7 F4 y F6, reglas de signo: el IVA suma, las retenciones restan, los suplidos van fuera de la base.
Hecho cuando: una factura extraída queda con sus impuestos por línea y su desglose, o en revisión con el motivo.

Test command: pnpm --filter aurora-back test -- business-partner-portal/shared

Files to touch:
- backend/src/@app/business-partner-portal/shared/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El casado usa porcentaje, país y tipo de operación; dos candidatos o ninguno mandan la factura a revisión con el motivo
- [ ] #2 Se valida suma de líneas igual a base, y base más IVA menos retenciones más suplidos igual a total, con tolerancia de redondeo configurable
- [ ] #3 Los importes se redondean a la escala del campo antes de comparar y antes de persistir
- [ ] #4 El mismo validador es el que usa la pantalla de edición al guardar
- [ ] #5 Tests con IVA, retención de IRPF, suplidos y factura sin impuestos
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
