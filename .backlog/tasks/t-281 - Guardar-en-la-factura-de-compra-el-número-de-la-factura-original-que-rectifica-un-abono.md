---
id: T-281
title: >-
  Guardar en la factura de compra el número de la factura original que rectifica
  un abono
status: Done
assignee: []
created_date: '2026-10-15 18:53'
updated_date: '2026-10-20 14:36'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-19
dependencies:
  - T-274
references:
  - >-
    .backlog/tasks/t-158 -
    Descubrir-la-API-de-SAP-BTP-para-el-envío-de-facturas.md
priority: medium
type: feature
ordinal: 150001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un proveedor puede enviar un abono, y el abono debe referenciar la factura que corrige. El portal reconoce los abonos, pero no guarda a qué factura se refieren, así que no puede enviar ese dato a ningún ERP.
Evidencia: supplier-document.documentType ya tiene CREDIT_NOTE y la validación de impuestos acepta abonos (business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:985-1010), pero purchase-invoice-header.aurora.yaml no tiene un campo para la factura original. La app de BTP de ACME lo pide en InvoiceDTO.referenceInvoice (T-158). Decisión del propietario (2026-10-15): campo de texto con el número impreso en el abono, sin relación con otra factura del portal, porque la original puede no haber pasado por él.
Hecho cuando: la cabecera de la factura tiene el número de la factura original, se edita en el panel, la ve el motor de reglas y el paso 2 de la extracción lo puede leer.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/purchase-invoice-header/

Files to touch:
- blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@api/business-partner-portal/purchase-invoice-header/
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 purchase-invoice-header declara en su YAML un campo de texto opcional con el número de la factura original que rectifica un abono, regenerado con catalyst generate y con su migración
- [x] #2 El formulario de la factura en el panel muestra y edita el campo
- [x] #3 El registro del motor de reglas publica el campo como TEXT junto a SUPPLIER_INVOICE_NUMBER, con tests
- [x] #4 El diccionario de campos de extracción de T-274 incluye el campo como campo fijo de cabecera, para que el paso 2 lo pueda leer, con tests
- [x] #5 El campo no se exige en ningún tipo de documento: si un cliente lo quiere obligatorio en los abonos, lo declara con una regla del motor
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
## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised del triaje; tarea trabajada en sesión interactiva
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #493
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-20 14:10
---
Evidencia de los criterios de aceptación (rama task/T-281):
- #1: campo originalSupplierInvoiceNumber (varchar 64, nullable) en blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml:48; regenerado (DTO, GraphQL, field-schema, schema Drizzle, aurora.types.ts); migración 20261020125132_add-purchase-invoice-header-original-supplier-invoice-number (solo ADD COLUMN).
- #2: purchase-invoice-header-form.component.ts:205-237 (edición y lectura) y :584 (maxLength 64); purchase-invoice-review.derive.ts lleva el campo al guardado; columna en purchase-invoice-header.columns.ts. Tests del formulario y del derive.
- #3: ORIGINAL_SUPPLIER_INVOICE_NUMBER como TEXT tras SUPPLIER_INVOICE_NUMBER en business-partner-portal-purchase-invoice-header-rules-engine-fields.service.ts:38-43; specs de fields, registration, dictionary-fields y field-code.
- #4: fila FIXED de cabecera 21bb7af0-34b0-5de0-81f5-48e34aedb7a0 en business-partner-portal-extraction-field-fixed-seed.data.ts:121-127; TEXT y maxLength 64 en business-partner-portal-extraction-step-two-field-values.function.ts:31,73; specs de la semilla, del seeder y de reconcile del paso 2. BR-BPP-EXTRACTION-FIELD-001 y BR-BPP-PURCHASE-INVOICE-HEADER (caso 28) actualizadas a 17/21/23.
- #5: nullable en YAML y Drizzle, opcional en DTO e inputs GraphQL; el formulario solo valida maxLength.
Verificación: back BC business-partner-portal 124 ficheros / 1849 tests; front módulo 14 ficheros / 231 tests; br:validate exit 0 sin avisos; Prettier limpio en los ficheros cambiados (graphql.ts ya avisaba en main); los 16 avisos de hr:lint-barrels están en ficheros que la rama no toca.
Revisión: judgment-day con dos jueces (hay migración) + /code-review medium; 5 hallazgos confirmados y corregidos; re-juicio aprobado.
Base de datos de desarrollo: decisión del propietario, sin migración de relleno; la fila del diccionario se insertó a mano en la única base de datos con datos.
---

created: 2026-10-20 14:36
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
