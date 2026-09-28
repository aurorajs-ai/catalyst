---
id: T-210
title: Añadir la posición fiscal de compras por defecto al business partner
status: In Progress
assignee: []
created_date: '2026-09-28 10:13'
updated_date: '2026-09-28 21:00'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-13
dependencies:
  - T-124
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: feature
ordinal: 82001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la posición fiscal de una factura (antes «tipo de operación») solo se puede preseleccionar desde el país del proveedor y el de la sociedad (PRD F6). El país no distingue un autónomo con retención de una empresa, un subcontratista con inversión del sujeto pasivo (ISP) de uno sin ella, ni una empresa intracomunitaria sin VIES de una con VIES. En esos casos el revisor corrige la cabecera a mano en cada factura del mismo proveedor.
Evidencia: FacturaDirecta guarda en cada contacto una posición fiscal por defecto por papel (`fiscalPositions.purchases` y `fiscalPositions.sales`, esquema `Contact` de https://app.facturadirecta.com/openapi.json) y la copia a la cabecera del documento. T-124 adopta su modelo de impuestos y renombra operation-type a fiscal-position.
Hecho cuando: business-partner tiene una posición fiscal de compras por defecto, opcional, propia del portal (la sincronización con SAP de F11 no la escribe), visible y editable en la ficha del proveedor.
Alcance: solo el lado de compras, porque el PRD no trata ventas. La lógica que copia este valor a la cabecera de la factura al identificar al proveedor no está en esta tarea: pertenece a la identificación del proveedor (T-142) o a la cabecera (T-125).

Test command: pnpm --filter aurora-back test business-partner-portal/business-partner

Files to touch:
- cliter/business-partner-portal/business-partner.aurora.yaml
- backend/src/@app/business-partner-portal/business-partner/
- backend/src/@api/business-partner-portal/business-partner/
- backend/src/@app/business-partner-portal/business-partner-portal.relations.ts
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/business-partner-portal/
- frontend/public/i18n/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La ficha y el listado del proveedor muestran la posición fiscal de compras y el formulario la deja elegir o vaciar
- [ ] #2 La sincronización de proveedores desde SAP no escribe ni borra purchasesFiscalPositionId
- [ ] #3 Los ficheros .origin de la regeneración están conciliados y la provisión del IamTenant hijo (BR-BPP-001) sigue funcionando
- [ ] #4 La migración está generada y pnpm db:check pasa
- [ ] #5 business-partner declara purchasesFiscalPositionId: many-to-one nullable a fiscal/position (el módulo que creó T-124; business-partner-portal/fiscal-position no existe), con índice
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
