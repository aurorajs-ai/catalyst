---
id: T-169
title: >-
  Crear las definiciones de campo personalizado de IAG7: código de agencia y
  localizador
status: Done
assignee: []
created_date: '2026-09-18 21:17'
updated_date: '2026-10-22 14:52'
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
Problema: el adaptador BTP lee el localizador de cada línea con la clave locator y lo envía en assignment, y el reparto por código necesita el campo CF_agencyCode en el motor de reglas. Ninguna instalación tiene esas dos definiciones, así que assignment viaja vacío y el motor no ve el código de agencia.
Evidencia: @bridges/iag7/purchase-invoice-sending/adapters/iag7-purchase-invoice-sender.adapter.ts:97 lee la clave; ningún cargador crea las claves agencyCode ni locator (medido el 2026-10-22).
Hecho cuando: una instalación de IAG7 arranca con las dos definiciones creadas, sin pisar lo que edite un administrador.

Test command: pnpm --filter aurora-back test src/@bridges/iag7/

Files to touch:
- backend/src/@app/iag7/
- backend/src/@bridges/iag7/
- backend/src/@config/business-partner-portal/business-partner-portal.providers.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Al arrancar, una instalación de IAG7 tiene la definición TEXT de clave agencyCode en un grupo cuya entidad es la cabecera de factura (BusinessPartnerPortalPurchaseInvoiceHeader)
- [x] #2 Al arrancar, una instalación de IAG7 tiene la definición TEXT de clave locator (IAG7_LOCATOR_CUSTOM_FIELD_KEY) en un grupo cuya entidad es la línea de factura (BusinessPartnerPortalPurchaseInvoicePosition)
- [x] #3 El cargador usa el puerto TOOLS_CUSTOM_FIELD_SEEDER con ids literales: un reinicio no duplica nada ni pisa lo que editó un administrador, y un fallo se registra sin abortar el arranque
- [x] #4 La conexión sigue el patrón de bindings de @bridges/iag7, y el comentario de business-partner-portal.providers.ts nombra el array que una instalación de IAG7 debe esparcir
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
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

## Registro de ejecución

- **Modo:** supervisada — mode:supervised; la tarea necesitó una decisión de alcance del propietario (división en T-311)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: corrección de triaje, otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #518
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-20 21:01
---
Decidido en T-159 (2026-10-20): el adaptador BTP de @app/iag7 lee el localizador de cada línea con la clave fija de campo personalizado locator y lo envía en InvoicePositionDTO.assignment. Crea la definición del localizador (criterio #3) con esa clave exacta; hasta entonces assignment viaja vacío.
---

created: 2026-10-22 11:45
---
2026-10-22, decisión del propietario: T-169 se queda solo con las dos definiciones de campo personalizado (código de agencia y localizador), que se crean con el puerto existente TOOLS_CUSTOM_FIELD_SEEDER, sin artefactos nuevos. Las reglas genéricas, el catálogo provisional, los roles, la activación de scripts, la factura de prueba y el perfil de extracción pasan a T-311 (Complex, SDD), porque necesitan puertos nuevos entre contextos. Las notas del 2026-10-20 sobre esos puntos aplican a T-311.
---

created: 2026-10-22 14:17
---
Evidencia de los criterios (2026-10-22, rama task/T-169):
1. agencyCode TEXT en el grupo de la cabecera: backend/src/@app/iag7/purchase-invoice/shared/types/iag7-purchase-invoice-custom-field.constants.ts (grupo con entityTypes BusinessPartnerPortalPurchaseInvoiceHeader y su definición).
2. locator TEXT (IAG7_LOCATOR_CUSTOM_FIELD_KEY) en el grupo de la línea: mismo fichero, grupo con entityTypes BusinessPartnerPortalPurchaseInvoicePosition.
3. Iag7PurchaseInvoiceCustomFieldSeeder usa TOOLS_CUSTOM_FIELD_SEEDER con ids literales; la puerta por id de grupo no duplica ni pisa; cada grupo registra su fallo sin abortar el arranque ni parar al otro (seeder.spec.ts).
4. iag7PurchaseInvoiceCustomFieldBindings en @bridges/iag7/purchase-invoice-custom-fields/adapters, nombrado en el comentario de business-partner-portal.providers.ts.
Pruebas: pnpm --filter aurora-back test src/@bridges/iag7/ = 66/66; Prettier y barrels limpios; espejo sin cambios y test:packager 363/363. Revisión: juez ciego (4/4 criterios presentes, sin defectos graves), /code-review medium y re-juicio de las tres correcciones: aprobado.
---

created: 2026-10-22 14:17
---
PR abierta: https://github.com/avvale/aurora-catalyst/pull/518
---

created: 2026-10-22 14:52
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
