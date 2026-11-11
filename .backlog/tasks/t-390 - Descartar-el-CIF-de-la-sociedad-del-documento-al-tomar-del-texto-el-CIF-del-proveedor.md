---
id: T-390
title: >-
  Descartar el CIF de la sociedad del documento al tomar del texto el CIF del
  proveedor
status: In Progress
assignee: []
created_date: '2026-11-11T17:23:00Z'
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
Evidencia: factura 2026/000312 (BD de desarrollo de catalyst): texto con A70000021 (legal_entity 9faae788…) y ESA70000054 (proveedor existente, tin_keys ESA70000054/A70000054); supplier_tin vacío.
Hecho cuando: el respaldo descarta también el CIF de la sociedad del documento y esa factura obtendría A70000054.
Experimento T-351: sigue doc-14.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/azure src/@app/business-partner-portal/supplier-document/shared/services

Files to touch:
- backend/src/@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr.types.ts
- backend/src/@app/business-partner-portal/supplier-document/shared/services/business-partner-portal-supplier-document-extraction.worker.ts
- backend/src/@app/business-partner-portal/azure/infrastructure/business-partner-portal-azure-invoice-ocr.service.ts
- backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-map-invoice-result.function.ts
- backend/src/@app/business-partner-portal/azure/shared/functions/business-partner-portal-azure-tax-id-from-content.function.ts
- cliter/business-partner-portal/business-rules/supplier-document.md
- cliter/business-rules-index.json
- docs/business-rules/INDEX.md
- packages/cli/src/templates/backend/packages/business-partner-portal/
- packages/cli/src/templates/backend/business-rules/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Con VendorTaxId y CustomerTaxId vacíos y en el texto el CIF de la sociedad del documento y el del proveedor, supplierTaxId es el del proveedor (documentado en BR-BPP-SUPPLIER-DOCUMENT-025)
- [ ] #2 Si el documento no tiene sociedad o ya no existe, el OCR corre igual y el respaldo solo descarta el customerTaxId (documentado en BR-BPP-SUPPLIER-DOCUMENT-025)
- [ ] #3 BR-BPP-SUPPLIER-DOCUMENT-024 derogada y 025 creada con el caso de la factura 2026/000312; las citas @rule del código apuntan a 025
- [ ] #4 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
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
