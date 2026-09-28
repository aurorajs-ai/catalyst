---
id: T-211
title: Añadir a la sociedad la configuración de validación de impuestos
status: In Progress
assignee: []
created_date: '2026-09-28 12:22'
updated_date: '2026-09-28 17:58'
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
Problema: la validación de impuestos de la factura (T-148) necesita dos datos que dependen de cada sociedad.
1. Qué hacer con un impuesto leído que no casa con el catálogo. Por defecto va a revisión (PRD F4), porque un ERP que no calcula impuestos necesita el código de impuesto. El SAP de IAG7 sí lo calcula: según su equipo, deduce el indicador de impuesto con la sociedad y el porcentaje, así que para IAG7 ese bloqueo sobra.
2. La tolerancia de redondeo al comparar importes: una por fila de impuesto (cuota = base × porcentaje) y otra para las sumas del documento, porque el error de redondeo se acumula por línea.
Evidencia: decisiones del propietario del 2026-09-28 en la sesión de T-124: los dos datos se configuran por sociedad.
Hecho cuando: legal-entity declara sendWithUnmatchedTaxes, rowAmountTolerance y totalAmountTolerance, visibles y editables en la ficha de la sociedad. La regla que los lee vive en T-148.
No activar sendWithUnmatchedTaxes en IAG7 hasta que el spike T-158 responda qué hace su SAP con un 0 %, con las retenciones (tipo + código, T059P/T059Z) y con el recargo de equivalencia junto a un IVA.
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
- [ ] #2 legal-entity declara rowAmountTolerance y totalAmountTolerance: decimales obligatorios, importe absoluto en la moneda de la factura, con valor por defecto (propuesta: 0.02 por fila y 0.10 para las sumas)
- [ ] #3 La ficha de la sociedad muestra y deja editar los tres campos, con traducción en en y es
- [ ] #4 Los ficheros .origin de la regeneración están conciliados y isConfigurationComplete (BR-BPP-LEGAL-ENTITY-001) sigue funcionando
- [ ] #5 La migración está generada y pnpm db:check pasa
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
