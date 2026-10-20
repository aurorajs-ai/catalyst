---
id: T-281
title: >-
  Guardar en la factura de compra el número de la factura original que rectifica
  un abono
status: In Progress
assignee: []
created_date: '2026-10-15 18:53'
updated_date: '2026-10-20 12:43'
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
Evidencia: supplier-document.documentType ya tiene CREDIT_NOTE y la validación de impuestos acepta abonos (business-partner-portal-purchase-invoice-tax-rules.function.spec.ts:985-1010), pero purchase-invoice-header.aurora.yaml no tiene un campo para la factura original. La app de BTP de IAG7 lo pide en InvoiceDTO.referenceInvoice (T-158). Decisión del propietario (2026-10-15): campo de texto con el número impreso en el abono, sin relación con otra factura del portal, porque la original puede no haber pasado por él.
Hecho cuando: la cabecera de la factura tiene el número de la factura original, se edita en el panel, la ve el motor de reglas y el paso 2 de la extracción lo puede leer.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/purchase-invoice-header/

Files to touch:
- cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@api/business-partner-portal/purchase-invoice-header/
- backend/src/database/migrations/drizzle/
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 purchase-invoice-header declara en su YAML un campo de texto opcional con el número de la factura original que rectifica un abono, regenerado con catalyst generate y con su migración
- [ ] #2 El formulario de la factura en el panel muestra y edita el campo
- [ ] #3 El registro del motor de reglas publica el campo como TEXT junto a SUPPLIER_INVOICE_NUMBER, con tests
- [ ] #4 El diccionario de campos de extracción de T-274 incluye el campo como campo fijo de cabecera, para que el paso 2 lo pueda leer, con tests
- [ ] #5 El campo no se exige en ningún tipo de documento: si un cliente lo quiere obligatorio en los abonos, lo declara con una regla del motor
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
