---
id: T-125
title: Ampliar la cabecera de factura de compra con los datos del PRD IAG7
status: Done
assignee: []
created_date: '2026-09-18 16:18'
updated_date: '2026-09-29 20:11'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-13
dependencies:
  - T-123
  - T-216
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: high
type: enhancement
ordinal: 3001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la cabecera de factura no puede representar una factura del PRD IAG7: le faltan la sociedad receptora, la posición fiscal, la forma de pago, la fecha de registro y el acuse de SAP.
Evidencia: blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml, 25 propiedades, sin legalEntityId (su descripción lo cita como enlace futuro). PRD sección 2, F6 y F10.
Decisión del propietario (2026-09-28, sesión de T-124): el flag de cabecera «IVA no deducible» del PRD F6 no se modela. La factura del proveedor no indica la deducibilidad; la decide la contabilidad en SAP. Es una desviación consciente del PRD.
Hecho cuando: la cabecera regenerada lleva los campos nuevos y conserva el código escrito a mano del módulo. El campo status no se toca: lo cambia la adopción de la máquina de estados.

Test command: pnpm --filter aurora-back test business-partner-portal/purchase-invoice-header

Files to touch:
- blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@api/business-partner-portal/purchase-invoice-header/
- backend/src/@app/business-partner-portal/business-partner-portal.relations.ts
- backend/src/@app/business-partner-portal/business-partner-portal.seed.ts
- backend/src/@app/business-partner-portal/index.ts
- backend/src/@api/business-partner-portal/business-partner-portal.module.ts
- backend/src/@api/business-partner-portal/business-partner-portal.seeder.ts
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La cabecera tiene relación many-to-one con legal-entity y con la posición fiscal (business-partner-portal/fiscal-position, antes operation-type)
- [x] #2 La cabecera tiene forma de pago, fecha de registro e identificador de acuse de SAP; no tiene ningún campo de deducibilidad del IVA
- [x] #3 currencyCode guarda la divisa leída y ningún campo implica conversión de divisa
- [x] #4 Los ficheros .origin de la regeneración están conciliados y purchase-invoice-header-supplier-document.view.ts sigue funcionando
- [x] #5 La migración está generada y pnpm db:check pasa
- [x] #6 La cabecera tiene la propiedad meta (jsonb, nullable) como plan de reserva de los campos no estándar; ningún código la lee ni la escribe mientras los campos personalizados sean la vía activa
- [x] #7 La cabecera guarda una copia desnormalizada de los datos fiscales del proveedor (razón social, CIF, dirección de facturación completa y país) y de la sociedad receptora (razón social y CIF); businessPartnerId y legalEntityId se conservan como referencia al maestro
- [x] #8 La forma de pago se guarda como paymentMethodLabel (texto que imprime la factura; NULL si la factura no la indica o la extracción no la detecta) y paymentMethodId (many-to-one opcional a business-partner-portal/payment-method, solo métodos OUTGOING), vacío cuando el texto no casa con el catálogo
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
2026-09-28 (sesión de T-124): operation-type pasa a llamarse fiscal-position (módulo, tabla business_partner_portal_fiscal_position y permisos businessPartnerPortal.fiscalPosition.*). La posición fiscal de la cabecera se propone desde el proveedor (T-210) y se puede editar.

2026-09-29: decisión del propietario. La forma de pago sigue el mismo principio que los impuestos de T-126: la factura guarda el texto leído y una FK opcional al catálogo. Depende de T-216, que renombra payment-mode a payment-method y le añade direction.

2026-09-29 (sesión de T-125): decisiones del propietario. paymentMethodLabel pasa a nullable (NULL si la factura no indica forma de pago o el OCR no la detecta). El acuse de SAP se guarda en externalId; externalSystemCode se elimina (sin lectores, un único SAP en el holding). La posición fiscal vive en fiscal/position (el criterio #1 cita la ruta antigua).

Evidencia de los criterios (rama task/T-125, commits c849d3558, 34901e2c2, d6c3c8dd7, dcdfe4305). #1: legalEntityId -> business-partner-portal/legal-entity y fiscalPositionId -> fiscal/position (relación entre BC en aurora-drizzle-schema.ts, inventariada en su spec). #2: paymentMethodLabel/paymentMethodId, registrationDate; el acuse de SAP va en externalId; sin campo de deducibilidad. #3: currencyCode sin valor por defecto y sin mención de conversión. #4: sin .origin; se conservan las regiones de personalización del resolver y del detalle; la vista del documento del proveedor y su spec pasan. #5: migración 20260929173600_extend-purchase-invoice-header; db:check sin deriva; espejo del packager regenerado y test:packager 264/264. #6: meta jsonb nullable; ningún código escrito a mano lo usa. #7: supplierLegalName, supplierTin, supplierAddressLine1/2, supplierCity, supplierPostalCode, supplierProvince, supplierCountryCode (ISO alfa-2), legalEntityLegalName, legalEntityTin. Tests: business-partner-portal 208/208, aurora-drizzle-schema.spec 46/46 (arregla un test que fallaba en main desde T-210), ng test cabecera 8/8. Revisión: dos jueces + /code-review medium, segunda revisión aprobada.

Evidencia del criterio #8 (commits 40892ea19 y 21dfd44b4): paymentMethodLabel nullable; paymentMethodId opcional. El backend rechaza con 400 una forma de pago que no sea OUTGOING en create y updateById (servicio BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService, id inexistente = 404); el selector del formulario pide solo direction = OUTGOING. Tests: business-partner-portal 222/222, ng test cabecera 10/10. Juez del commit: conformidad completa; queda como INFO (sin incidente) que un updateById revalida la forma de pago aunque no cambie.

PR abierta: https://github.com/avvale/aurora-catalyst/pull/355

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #355
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-29 20:11
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
