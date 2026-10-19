---
id: T-277
title: >-
  Publicar en el motor de reglas las discrepancias por campo y los campos
  personalizados de línea
status: In Progress
assignee: []
created_date: '2026-10-15 11:00'
updated_date: '2026-10-19 07:31'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies:
  - T-276
  - T-288
documentation:
  - >-
    .backlog/docs/doc-12 -
    PRD-—-Extracción-de-facturas-en-dos-pasos-portal-de-proveedores.md
priority: high
type: feature
ordinal: 146001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una discrepancia entre el paso 1 y el paso 2 solo debe mandar la factura a revisión en los campos que el cliente considera sensibles, y el localizador es un campo de línea que el motor de reglas hoy no ve.
Evidencia: el registro del motor solo publica los campos personalizados de cabecera (backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts); ya existe un campo calculado como precedente (SUPPLIER_EXISTS). PRD doc-12, decisión 4.
Hecho cuando: el motor ve un campo calculado de discrepancia por cada campo del diccionario y los campos personalizados de línea, y una regla decide qué discrepancias mandan la factura a revisión.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/purchase-invoice-header/

Files to touch:
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El registro del motor publica un campo calculado de discrepancia por cada campo del diccionario (por ejemplo DISCREPANCY_CF_LOCATOR), generado desde el diccionario sin escribirlo a mano, con tests
- [ ] #2 Los campos personalizados de línea se publican en el motor en la forma «alguna línea…», igual que su discrepancia, con tests
- [ ] #3 Un campo nuevo del diccionario aparece en el motor sin cambiar código
- [ ] #4 Sin una regla para un campo, su discrepancia no cambia el estado de la factura; con la regla DISCREPANCY_<campo> EXISTS → MOVE_TO_STATE IN_REVIEW, la factura pasa a revisión, con tests
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
