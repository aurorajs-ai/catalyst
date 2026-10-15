---
id: T-273
title: Devolver la confianza de cada campo en el resultado del OCR del paso 1
status: Done
assignee: []
created_date: '2026-10-15 10:59'
updated_date: '2026-10-15 19:19'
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
- [x] #1 El resultado normalizado lleva la confianza (0 a 1, o null si el OCR no la dio) de cada campo de cabecera, de cada campo de línea y de cada entrada de impuestos
- [x] #2 El adaptador de Azure copia la confianza de cada campo tal como la da el SDK, sin redondear ni inventar un valor, con tests
- [x] #3 La confianza por campo queda guardada con la extracción del documento, en un sitio que el paso 2 puede leer después
- [x] #4 Ningún consumidor actual del resultado cambia de comportamiento, con los tests existentes en verde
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
Evidencia de los criterios de aceptación (rama task/T-273, commits 495091a82 y 7c549c8c8):
- #1: `Header`, `Line` y `Tax` llevan un `confidence` hermano derivado de sus claves (`shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts:13`), `number | null`.
- #2: el adaptador de Azure copia `field.confidence` sin redondear, y `null` si falta o no hay valor (`azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.ts:75`, `readConfidence`). Tests: bloque 'field confidence' del spec del mapper de Azure (12 tests, valores distintos por campo, 0.123456 para el redondeo, dos líneas y dos impuestos).
- #3: se guarda en `purchase-invoice-header.extractedData` con nombres de Aurora (`header.confidence`, `positions[i].confidence`, `positions[i].taxes[j].confidence`, `taxBreakdowns[i].confidence`), en la transacción que crea la factura (`shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.ts:201-310`). Sin migración. Regla BR-BPP-PURCHASE-INVOICE-HEADER-023.
- #4: las filas de la factura no llevan `confidence` (test 'leaves the invoice rows without a confidence key'); la suite del BC pasa entera, 93 ficheros y 1387 tests. Conformidad con la spec: todo implementado. judgment-day con dos jueces: APPROVED.

PR abierta a main: https://github.com/avvale/aurora-catalyst/pull/453

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised (tier complex, SDD en modo interactivo)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #453
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-15 19:19
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
