---
id: T-374
title: >-
  Concretar la revisión de la factura dudosa y copiar la dirección de
  facturación del maestro
status: In Progress
assignee: []
created_date: '2026-11-07T08:03:00Z'
updated_date: '2026-11-07T08:05:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
priority: medium
type: enhancement
ordinal: 246001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una factura dudosa sin proveedor llega a revisión solo con DOUBTFUL_DOCUMENT; el revisor no sabe por dónde empezar. Además, la sección «Datos fiscales» repite datos cuando hay proveedor, y la dirección nunca se toma del maestro.
Evidencia: factura 2026/000226 (row_id 526) en IN_REVIEW con issues {DOUBTFUL_DOCUMENT}, CIF A78914223 sin maestro; fecha 0,672 y número 0,437 de confianza; el paso 2 no corrió (routing.service.ts:78).
Hecho cuando: la factura dudosa muestra la incidencia del proveedor y los campos que causan la duda, la asignación copia la dirección BILLING activa del maestro, y el bloque «Datos detectados en el documento» sustituye a «Datos fiscales».

Experimento: vía directa con plan (doc-14, T-351).

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/
- backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/
- frontend/public/i18n/business-partner-portal/
- packages/cli/src/templates/backend/packages/business-partner-portal/
- packages/cli/src/templates/frontend/packages/business-partner-portal/
- cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
- cliter/business-partner-portal/business-rules/purchase-invoice-header.md
- cliter/business-rules-index.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una factura dudosa con el proveedor sin concluir pasa a IN_REVIEW con DOUBTFUL_DOCUMENT y además la incidencia de su proveedor (WITHOUT_SUPPLIER, SEVERAL_SUPPLIERS o SUPPLIER_TIN_MISMATCH), documentado en una regla nueva que sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-060
- [ ] #2 La revisión de una factura dudosa muestra qué campos causaron la duda y su confianza, documentado en una regla (nueva o existente)
- [ ] #3 Al asignar un proveedor con una dirección BILLING activa (la principal si hay varias), la dirección entera se copia a la factura con el país como código ISO alfa-2 y queda en la traza SUPPLIER_DATA_COPIED; sin dirección BILLING activa se conserva la leída; documentado en una regla nueva que sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-039
- [ ] #4 El bloque «Datos detectados en el documento» sustituye a «Datos fiscales de la factura», va encima de «Detalles de la factura de compra», lee de extractedData y solo aparece sin proveedor asignado
- [ ] #5 El texto de información de «Detalles de la factura de compra» describe los valores actuales de la factura, en el frontend y en el espejo del generador
- [ ] #6 Las descripciones del YAML de las columnas de dirección del proveedor, legalEntityTin y fiscalPositionId coinciden con el código
- [ ] #7 El espejo de packages/cli/src/templates se regenera con node scripts/packager/publish.mjs, sin ediciones a mano
- [ ] #8 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
