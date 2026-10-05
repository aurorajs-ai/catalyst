---
id: T-147
title: >-
  Volcar la extracción a la factura estructurada y emitir el evento factura
  extraída
status: In Progress
assignee: []
created_date: '2026-09-18 20:46'
updated_date: '2026-10-05 09:52'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies:
  - T-146
  - T-125
  - T-126
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 25001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la extracción original es inmutable; la revisión humana trabaja sobre una copia estructurada: cabecera, líneas y desglose. Las extensiones de cliente necesitan un punto donde completar campos no estándar antes de que sigan la identificación y las reglas (PRD IAG7 F4 y F5).
Evidencia: PRD IAG7 F4 y F5; las reglas de ejemplo de la F8 usan campos no estándar, luego la extensión debe terminar antes del motor de reglas.
Hecho cuando: de cada documento clasificado como factura nace una cabecera con sus líneas, se emite el evento y el flujo espera a sus manejadores.

Test command: pnpm --filter aurora-back test business-partner-portal/shared

Files to touch:
- backend/src/@app/business-partner-portal/shared/
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@app/business-partner-portal/purchase-invoice-position/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La cabecera, las líneas y el enlace 1:1 con el documento se crean en una sola transacción
- [ ] #2 El tipo de operación se preselecciona por el país del proveedor y el de la sociedad, y sigue editable
- [ ] #3 El evento factura extraída lleva el id de la factura y los campos adicionales que el OCR encontró y los que no
- [ ] #4 El flujo no avanza a identificación ni a reglas hasta que todos los manejadores del evento terminan, con test de orden
- [ ] #5 Un manejador que falla no pierde la factura: queda en revisión con el error en la traza
- [ ] #6 El núcleo no nombra ningún campo de cliente
- [ ] #7 El evento se emite con emitAsync de EventEmitter2: el decorador EmitEvent usa emit (packages/core-back/src/domain/decorators/emit-event.decorator.ts:39) y no espera a los manejadores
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
Decisión del 2026-10-05 (T-146): T-146 no crea facturas. Deja el documento con classification INVOICE o DOUBTFUL. T-147 crea la factura de ambos; la de un documento DOUBTFUL entra en IN_REVIEW.
<!-- SECTION:NOTES:END -->
