---
id: T-314
title: >-
  Pasar a listo para envío la factura que supera todos los controles de la
  identificación
status: In Progress
assignee: []
created_date: '2026-10-22 22:42'
updated_date: '2026-10-22 22:46'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-20
dependencies: []
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: bug
ordinal: 189001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: ninguna factura llega a SAP de forma segura. Una factura que supera todos los controles se queda en EXTRACTED, porque solo la acción APPROVE del motor la mueve a READY_TO_SEND. Y una regla APPROVE actúa antes del veredicto, del control de duplicados y de la validación de impuestos, que solo se aplican a una factura que sigue en EXTRACTED: la factura se envía sin esos tres controles.
Evidencia: orden de runSecondHalf en backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts:165-184 (campos obligatorios, reglas, veredicto, duplicados, impuestos); guarda EXTRACTED en ...duplicate.service.ts:82 y en el servicio de validación de impuestos; APPROVE es el único paso automático a READY_TO_SEND (...header-rules-engine.registration.ts:13). Base de desarrollo, 2026-10-23: ninguna factura ha llegado nunca a READY_TO_SEND.
El orden reglas -> duplicados es correcto y se mantiene: ASSOCIATE_TO_SUPPLIER sobrescribe supplierTin con el CIF del proveedor de SAP (...master-data-copy.service.ts:96), y el duplicado se busca por supplierTin + número. El PRD (línea 199) pone los duplicados antes del motor y debe corregirse en esta tarea.
Hecho cuando: una factura que sigue en EXTRACTED tras todos los controles pasa sola a READY_TO_SEND, y ninguna factura llega a READY_TO_SEND sin haber pasado el veredicto, los duplicados y los impuestos.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/shared/purchase-invoice-identification/

Files to touch:
- backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/
- cliter/business-partner-portal/business-rules/purchase-invoice-header.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una factura que sigue en EXTRACTED después del veredicto, el control de duplicados y la validación de impuestos pasa a READY_TO_SEND sin necesidad de ninguna regla
- [ ] #2 Ninguna factura llega a READY_TO_SEND sin haber pasado el veredicto, el control de duplicados y la validación de impuestos; la acción APPROVE del motor no puede saltárselos (se decide en /opsx:explore si se retira, se aplaza al final o se mantiene con otra semántica)
- [ ] #3 El control de duplicados sigue ejecutándose después del motor de reglas, porque ASSOCIATE_TO_SUPPLIER cambia el supplierTin con el que se busca el duplicado
- [ ] #4 El PRD de IAG7 (línea 199) y las reglas de negocio de purchase-invoice-header describen el orden real: identificación, motor de reglas, veredicto, duplicados, impuestos y paso a listo para envío
- [ ] #5 Hay un test que demuestra que una factura con un duplicado no llega a READY_TO_SEND aunque una regla la apruebe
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
created: 2026-10-22 22:45
---
2026-10-23: el PRD de IAG7 (doc-8) ya está corregido por decisión del propietario: F7 y la sección 3 describen el orden identificación -> campos obligatorios -> motor de reglas -> veredicto -> duplicados -> impuestos -> lista para envío, y por qué los duplicados van después del motor. Del criterio #4 queda solo la parte de las reglas de negocio de purchase-invoice-header.
---
<!-- COMMENTS:END -->
