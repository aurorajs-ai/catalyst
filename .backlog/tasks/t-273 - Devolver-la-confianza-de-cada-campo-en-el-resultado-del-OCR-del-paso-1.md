---
id: T-273
title: Devolver la confianza de cada campo en el resultado del OCR del paso 1
status: In Progress
assignee: []
created_date: '2026-10-15 10:59'
updated_date: '2026-10-15 11:05'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-15
dependencies: []
documentation:
  - >-
    .backlog/docs/doc-12 -
    PRD-—-Extracción-de-facturas-en-dos-pasos-portal-de-proveedores.md
priority: high
type: feature
ordinal: 142001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el paso 2 de la extracción tiene que contrastar los campos poco fiables del paso 1, pero el resultado normalizado del OCR no dice qué campos lo son.
Evidencia: el puerto descarta la confianza en cabecera, líneas e impuestos (backend/src/@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts); solo la guardan la clasificación y los campos extra. Azure la trae en cada campo (azure/shared/types/business-partner-portal-azure-analyze-result.types.ts:22). PRD doc-12, decisión 1.
Hecho cuando: el resultado del puerto lleva la confianza de cada campo de cabecera, línea e impuesto que el OCR leyó, y se guarda con la extracción para que el paso 2 la lea.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- backend/src/@app/business-partner-portal/shared/invoice-ocr/
- backend/src/@app/business-partner-portal/azure/
- backend/src/@app/business-partner-portal/shared/purchase-invoice-extraction/
- backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El resultado normalizado lleva la confianza (0 a 1, o null si el OCR no la dio) de cada campo de cabecera, de cada campo de línea y de cada entrada de impuestos
- [ ] #2 El adaptador de Azure copia la confianza de cada campo tal como la da el SDK, sin redondear ni inventar un valor, con tests
- [ ] #3 La confianza por campo queda guardada con la extracción del documento, en un sitio que el paso 2 puede leer después
- [ ] #4 Ningún consumidor actual del resultado cambia de comportamiento, con los tests existentes en verde
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
