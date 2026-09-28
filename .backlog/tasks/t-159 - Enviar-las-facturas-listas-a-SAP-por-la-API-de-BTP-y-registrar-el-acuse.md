---
id: T-159
title: Enviar las facturas listas a SAP por la API de BTP y registrar el acuse
status: To Do
assignee: []
created_date: '2026-09-18 20:56'
updated_date: '2026-09-28 12:54'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-19
dependencies:
  - T-158
  - T-141
  - T-144
  - T-132
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 37001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el paso final del PRD IAG7 (F12): una factura en estado listo para envío se envía a SAP, se guarda el acuse y la confirmación dispara el archivado. Un fallo deja la factura en error de envío con reintento.
Evidencia: PRD IAG7 F12; SapClient solo lee. El diseño lo fija el spike de la API.
Hecho cuando: una factura lista llega a SAP, guarda su acuse, pasa a enviada y emite el evento de envío confirmado.

Test command: pnpm --filter aurora-back test business-partner-portal
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El envío corre en un job de cola que toma las facturas en estados de categoría listo_envío
- [ ] #2 El payload lleva cabecera, líneas e impuestos de la factura corregida; con equivalencia de CIF se envía bajo el proveedor español asociado
- [ ] #3 El identificador devuelto por SAP se guarda en la factura y en la traza
- [ ] #4 Un fallo mueve la factura a error de envío con el detalle, emite el aviso y admite reintento manual y automático encolado
- [ ] #5 Una factura no se envía dos veces aunque el job se repita, con test de idempotencia
- [ ] #6 La confirmación emite el evento de envío confirmado, que es el punto de extensión del archivado
- [ ] #7 /security-review ejecutado en contexto fresco y sus hallazgos confirmados corregidos
- [ ] #8 Cada impuesto de la factura viaja como fije T-158: con tax.externalId cuando el impuesto está casado, y con el porcentaje y legalEntity.externalId cuando no lo está y la sociedad tiene sendWithUnmatchedTaxes = true; una factura con impuestos ambiguos nunca se envía
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
