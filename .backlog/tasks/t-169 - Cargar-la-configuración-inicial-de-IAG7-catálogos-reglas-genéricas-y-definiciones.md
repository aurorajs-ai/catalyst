---
id: T-169
title: >-
  Cargar la configuración inicial de IAG7: catálogos, reglas genéricas y
  definiciones
status: In Progress
assignee: []
created_date: '2026-09-18 21:17'
updated_date: '2026-10-22 11:14'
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
- [ ] #1 El catálogo inicial de países, impuestos y tipos de operación está cargado con datos de ejemplo marcados como provisionales, hasta que IAG7 acuerde el catálogo real (PRD sección 8)
- [ ] #2 Las cuatro reglas genéricas del PRD están configuradas como datos, sin código nuevo en el motor
- [ ] #3 Las definiciones del localizador y del código de reparto están creadas, y el reparto por código está cargado como una regla FORWARD_PDF por código (CF_agencyCode EQUALS código → FORWARD_PDF con sus buzones), con al menos un código de ejemplo y sin tabla de códigos (decisión de T-257)
- [ ] #4 Una factura de prueba recorre ingesta, extracción, reglas, envío simulado y archivado con esta configuración
- [ ] #5 Los roles de back-office de IAG7 (al menos revisor y administrador) están creados con sus permisos, y las transiciones manuales de la máquina de estados los usan como rol autorizado
- [ ] #6 Activa y ejecuta (run-scripts de tools) la migración 0005_create_purchase_invoice_header_invoice_number_sequence y los procedimientos business_partner_portal_set_purchase_invoice_header_invoice_number y business_partner_portal_trg_set_purchase_invoice_header_invoice_number: sin ellos falla todo insert de factura (decisión de T-147 del 2026-10-05)
- [ ] #7 El código de agencia es obligatorio solo para los proveedores que lo exigen: cada proveedor obligado tiene en su perfil de extracción (partner-extraction-field) una fila del código de agencia con isRequired true, y no hay regla del motor que repita esa comprobación (doc-12, decisión 6; T-276 pasa la factura a revisión)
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

2026-10-20 — Decisiones del propietario al arrancar la tarea: (1) el catálogo de países, impuestos y tipos de operación aún no está acordado con IAG7; se carga con datos de ejemplo marcados como provisionales (criterio #1 reescrito). (2) El código de agencia obligatorio para ciertos proveedores se expresa como fila isRequired del perfil de extracción de cada proveedor obligado, no como regla del motor, porque T-276 ya pasa a revisión la factura con un obligatorio vacío (doc-12, decisión 6; criterio #7 reescrito). Cubre el criterio #3 de T-278.

2026-10-20 — Se queda en To Do por decisión del propietario: aún no hay claridad sobre los datos de IAG7. Medido en el código (sesión del 2026-10-20):
- Ya existe: países (common-geography.seeder.ts), catálogo fiscal genérico ES/PT/IT con externalId vacío (fiscal-catalog-seed.data.ts), máquina de estados de la factura sin roles en las transiciones manuales (fail-closed, state-machine.registration.ts), acciones FORWARD_PDF y HOLD del motor, y el paso 2 escribe sus valores en los campos personalizados (extraction-step-two-writer.service.ts), así que una regla sobre CF_agencyCode ve el valor.
- Falta: definiciones de campo personalizado del localizador y del código de agencia; las cuatro reglas genéricas como datos (ningún seeder carga reglas hoy); roles de revisor y administrador y su asignación en state-machine-transition-role; filas isRequired de partner-extraction-field; activación de la migración 0005 y los dos procedimientos (isActive false por defecto, run-scripts no activa).
- Criterio #4 bloqueado: el envío a SAP (T-159) y el archivado en SFTP (T-168) están en To Do y no son dependencias de esta tarea. Propuesta pendiente de decisión: limitar #4 hasta Lista para envío y dejar el flujo completo a T-170.
- Ubicación pendiente de decisión: @app/iag7 no existe. Propuesta: módulo solo de datos (seeders idempotentes por registro, sin lógica), fuera del espejo del empaquetador (T-170 #2 y #3). Necesita consentimiento explícito (puerta de artefactos arquitectónicos). Los seeders genéricos usan la puerta de tabla vacía: un cargador de IAG7 no puede reutilizarla.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-20 21:01
---
Decidido en T-159 (2026-10-20): el adaptador BTP de @app/iag7 lee el localizador de cada línea con la clave fija de campo personalizado locator y lo envía en InvoicePositionDTO.assignment. Crea la definición del localizador (criterio #3) con esa clave exacta; hasta entonces assignment viaja vacío.
---
<!-- COMMENTS:END -->
