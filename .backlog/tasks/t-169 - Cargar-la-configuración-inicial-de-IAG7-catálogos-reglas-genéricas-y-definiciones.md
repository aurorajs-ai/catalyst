---
id: T-169
title: >-
  Cargar la configuración inicial de IAG7: catálogos, reglas genéricas y
  definiciones
status: To Do
assignee: []
created_date: '2026-09-18 21:17'
updated_date: '2026-10-15 11:18'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:iag7'
milestone: m-20
dependencies:
  - T-124
  - T-135
  - T-136
  - T-137
  - T-138
  - T-165
  - T-257
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: chore
ordinal: 47001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el PRD IAG7 (sección 1.2) entrega el portal con la configuración inicial hecha: catálogo de países, impuestos y tipos de operación, las reglas genéricas (validación proveedor-sociedad y las plantillas de equivalencia de CIF, reparto por código y retención), y las definiciones de los dos campos personalizados. Las reglas concretas por proveedor las configura IAG7 tras la formación.
Evidencia: PRD IAG7 sección 1.2, configuración de reglas; sección 8, acordar el catálogo inicial.
Hecho cuando: una instalación nueva de IAG7 arranca con esos datos cargados y una factura de prueba recorre el flujo completo.

Test command: pnpm --filter aurora-back test iag7

Files to touch:
- backend/src/@app/iag7/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El catálogo inicial de países, impuestos y tipos de operación está acordado con IAG7 y cargado
- [ ] #2 Las cuatro reglas genéricas del PRD están configuradas como datos, sin código nuevo en el motor
- [ ] #3 Las definiciones del localizador y del código de reparto están creadas, y el reparto por código está cargado como una regla FORWARD_PDF por código (CF_agencyCode EQUALS código → FORWARD_PDF con sus buzones), con al menos un código de ejemplo y sin tabla de códigos (decisión de T-257)
- [ ] #4 Una factura de prueba recorre ingesta, extracción, reglas, envío simulado y archivado con esta configuración
- [ ] #5 Los roles de back-office de IAG7 (al menos revisor y administrador) están creados con sus permisos, y las transiciones manuales de la máquina de estados los usan como rol autorizado
- [ ] #6 Activa y ejecuta (run-scripts de tools) la migración 0005_create_purchase_invoice_header_invoice_number_sequence y los procedimientos business_partner_portal_set_purchase_invoice_header_invoice_number y business_partner_portal_trg_set_purchase_invoice_header_invoice_number: sin ellos falla todo insert de factura (decisión de T-147 del 2026-10-05)
- [ ] #7 La definición del motor de reglas que exige el código de agencia está cargada: una fila por proveedor obligado (SUPPLIER_MASTER_EXTERNAL_ID EQUALS código SAP, código de agencia NOT_EXISTS, MOVE_TO_STATE IN_REVIEW), ordenada antes de las que aprueban o retienen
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
2026-09-28 (sesión de T-124): los catálogos fiscales son ahora tax-group (grupos de impuesto), tax (impuestos con categoría, ámbito compras o ventas, país y código de SAP en externalId), fiscal-position (antes tipos de operación) y el pivote tax-fiscal-position. El IVA del 21 % son dos impuestos, uno de compras y otro de ventas, cada uno con su código de SAP.

2026-10-14 — Decisión del propietario (sesión de T-167): el código de agencia es obligatorio solo para ciertos proveedores; lo exige una regla del motor, sin tabla nueva (medido: el motor ya tiene los campos, el operador y la acción). Ver PRD F5.
<!-- SECTION:NOTES:END -->
