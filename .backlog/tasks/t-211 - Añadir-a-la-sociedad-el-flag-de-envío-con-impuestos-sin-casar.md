---
id: T-211
title: Añadir a la sociedad el flag de envío con impuestos sin casar
status: To Do
assignee: []
created_date: '2026-09-28 12:22'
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
ordinal: 83001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una factura con un impuesto leído que no casa con el catálogo va a revisión (PRD F4), porque un ERP que no calcula impuestos necesita el código de impuesto. El SAP de IAG7 sí lo calcula: según su equipo, deduce el indicador de impuesto con la sociedad y el porcentaje, así que para IAG7 ese bloqueo sobra.
Evidencia: decisión del propietario del 2026-09-28 en la sesión de T-124: el comportamiento se configura por sociedad, porque cada sociedad tiene su propio SAP o su propia configuración de impuestos.
Hecho cuando: legal-entity declara sendWithUnmatchedTaxes (boolean, obligatorio, false por defecto), visible y editable en la ficha de la sociedad. La regla que lo lee vive en T-148.
Pendiente de medir con el equipo de SAP antes de activarlo en IAG7: qué hace su SAP con un 0 % (exento, intracomunitario, inversión del sujeto pasivo, importación), con las retenciones (en SAP son tipo + código, tablas T059P/T059Z) y con el recargo de equivalencia junto a un IVA.
Riesgo de la regeneración: legal-entity tiene código escrito a mano (BR-BPP-LEGAL-ENTITY-001, isConfigurationComplete); por eso la tarea es supervisada.

Test command: pnpm --filter aurora-back test business-partner-portal/legal-entity

Files to touch:
- cliter/business-partner-portal/legal-entity.aurora.yaml
- backend/src/@app/business-partner-portal/legal-entity/
- backend/src/@api/business-partner-portal/legal-entity/
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity/
- frontend/public/i18n/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 legal-entity declara sendWithUnmatchedTaxes: boolean, obligatorio, false por defecto, con descripción del motivo
- [ ] #2 La ficha de la sociedad muestra y deja editar el flag, con traducción en en y es
- [ ] #3 Los ficheros .origin de la regeneración están conciliados y isConfigurationComplete (BR-BPP-LEGAL-ENTITY-001) sigue funcionando
- [ ] #4 La migración está generada y pnpm db:check pasa
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
