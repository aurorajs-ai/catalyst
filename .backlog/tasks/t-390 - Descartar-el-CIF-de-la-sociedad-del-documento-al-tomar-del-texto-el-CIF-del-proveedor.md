---
id: T-390
title: >-
  Descartar el CIF de la sociedad del documento al tomar del texto el CIF del
  proveedor
status: Done
assignee: []
created_date: '2026-11-11T17:23:00Z'
updated_date: '2026-11-11T18:33:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
references:
  - T-363
priority: medium
type: bug
ordinal: 262001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cuando Document Intelligence no lee VendorTaxId ni CustomerTaxId, el respaldo del texto encuentra también el CIF de nuestra propia sociedad y, con dos candidatos, no elige ninguno; la factura queda sin supplier_tin y no se identifica el proveedor.
Evidencia: factura 2026/000312 (BD de desarrollo de catalyst): texto con A84523505 (legal_entity 9faae788…) y ESA28047884 (proveedor existente, tin_keys ESA28047884/A28047884); supplier_tin vacío.
Hecho cuando: el respaldo descarta también el CIF de la sociedad del documento y esa factura obtendría A28047884.
Experimento T-351: sigue doc-14.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/azure src/@app/business-partner-portal/supplier-document/shared/services

Files to touch:
- backend/src/@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts
- backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts
- backend/src/@app/business-partner-portal/azure/infrastructure/business-partner-portal-azure-invoice-ocr.service.ts
- backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.ts
- backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.ts
- blueprint/business-partner-portal/business-rules/supplier-document.md
- blueprint/business-rules-index.json
- docs/business-rules/INDEX.md
- packages/cli/src/templates/backend/packages/business-partner-portal/
- packages/cli/src/templates/backend/business-rules/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Con VendorTaxId y CustomerTaxId vacíos y en el texto el CIF de la sociedad del documento y el del proveedor, supplierTaxId es el del proveedor (documentado en BR-BPP-SUPPLIER-DOCUMENT-025)
- [x] #2 Si el documento no tiene sociedad o ya no existe, el OCR corre igual y el respaldo solo descarta el customerTaxId (documentado en BR-BPP-SUPPLIER-DOCUMENT-025)
- [x] #3 BR-BPP-SUPPLIER-DOCUMENT-024 derogada y 025 creada con el caso de la factura 2026/000312; las citas @rule del código apuntan a 025
- [x] #4 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Catálogos: BR-BPP-SUPPLIER-DOCUMENT-024 (activa) fija que solo se descarta el customerTaxId y que 2+ candidatos dan null (caso 25): el incidente es ese caso. 023 está derogada; las citas @rule del código aún la nombran.
2. Declaraciones. Procesos: None. Reglas de negocio: deroga BR-BPP-SUPPLIER-DOCUMENT-024; Nueva BR-BPP-SUPPLIER-DOCUMENT-025 «Sustituye a 024» (añade el tin de la sociedad del documento al descarte; caso de la factura 2026/000312); mantiene BR-BPP-PURCHASE-INVOICE-HEADER-059, -023 y BR-BPP-SUPPLIER-DOCUMENT-005. Harness: COMPLY HR-BARRELS-005, HR-ACL-001, HR-CODEGEN-001, HR-PERSISTENCE-001, HR-FLOWS-001, HR-PORTS-001.
3. Diseño A (elegido): legalEntityTin: string | null en BusinessPartnerPortalInvoiceOcrInput; el worker lee la legal entity (ya conoce legalEntityId antes del OCR) y lo pasa; adaptador → mapper → respaldo, que descarta [customerTaxId, legalEntityTin] con businessPartnerPortalTinsMatch. B (mover el respaldo al paso de extracción) descartado: cambia el contrato del resultado y duplica el texto para un proveedor futuro que no existe. C (descartar los CIF de todas las sociedades) descartado: rompe las facturas intercompañía. Runner: Vitest, comando de la descripción.
4. Pasos TDD: (1) spec del respaldo en rojo con el texto del incidente → firma con lista de descartes; (2) spec del mapper → parámetro; (3) spec del adaptador → campo nuevo; (4) spec del worker: con sociedad pasa su tin, sin ella o inexistente pasa null y el OCR corre → lectura previa; (5) regla 025 + derogar 024 + mover @rule, br:generate/br:validate, node scripts/packager/publish.mjs.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios:
- AC1: azure-tax-id-from-content.function.ts:39 y azure-map-invoice-result.function.ts:60 descartan [customerTaxId, legalEntityTin]; tests: tax-id spec «discarded ids», map spec :248, ocr service spec :242. BR-BPP-SUPPLIER-DOCUMENT-025, enunciado y caso 27.
- AC2: extraction.worker.ts readLegalEntityTin (:333-341): null sin legalEntityId o con la sociedad inexistente, y el OCR corre; worker spec :389 y :399. BR-025 caso 28.
- AC3: supplier-document.md: 024 derogated con ### Derogación; 025 creada (Origen T-390, caso 27 = factura 2026/000312); @rule de los ficheros tocados → 025.
- AC4: /processes:check — sin cambios (processes:validate OK; ningún proceso cita 024). /business-rules:check — actualizados BR-BPP-SUPPLIER-DOCUMENT-024 (derogada), BR-BPP-SUPPLIER-DOCUMENT-025 (nueva); br:validate 0 errores, 0 warnings.
Verificación: judgment-day un juez (ronda 1): 0 hallazgos graves; el primer juez devolvió skill_resolution: none y se repitió con rutas absolutas: 0 graves, conformidad 3/3. /code-review medium: 5 hallazgos sin acción (sin incidente / diseño B ya descartado / referencias de catálogo a 024 que la ### Derogación ya redirige).
Tests: 162 en verde (azure + supplier-document/shared/services); test:packager 511/511; tsc de src limpio.

Rondas de judgment-day (experimento T-351, doc-14): ronda 1 — 0 hallazgos graves verificados (juez repetido por skill_resolution: none; 0 graves en ambos).

## Registro de ejecución

- **Modo:** supervisada — regenera el espejo del packager y el catálogo de reglas; trabajada en sesión interactiva
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #694
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-11T18:33:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
