---
id: T-411
title: >-
  Excluir el CIF de la sociedad en el paso dos y leer el anticipo deducido como
  línea negativa
status: In Progress
assignee: []
created_date: '2026-11-16T12:13:00Z'
updated_date: '2026-11-16T12:18:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
priority: high
type: bug
ordinal: 283001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Experimento T-351: sigue doc-14 (vía directa con plan).

Problema: dos fallos de lectura dejan mal la factura 105/26 de Euroforum (2026/000002, id 6d64f6b1-c902-4627-85b6-2e1559f33ee2). (1) El paso dos sustituye el CIF del emisor (A78914223) por el de la sociedad (ESA84523505): da SEVERAL_SUPPLIERS en vez de WITHOUT_SUPPLIER. (2) El paso uno omite el anticipo deducido (PAGO FACTURA DEPOSITO D24/26, 10 %, -16.625 €): las líneas no cuadran con la base impresa y da TAX_ERROR.

Evidencia: extracted_data.readings[1].replacedFields = [supplierTin] (step-two-v4); el paso dos no recibe legalEntityTin (business-partner-portal-anthropic-build-step-two-request.function.ts), el paso uno sí (línea 80). El prompt del paso uno ordena «leave it out of lines» para un anticipo (línea 26), regla activa BR-BPP-SUPPLIER-DOCUMENT-029, caso 5.

Hecho cuando: el paso dos excluye el CIF de la sociedad igual que el paso uno, y un anticipo deducido se lee como línea negativa con su impuesto.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/anthropic/ src/@app/business-partner-portal/shared/extraction-step-two/

Files to touch:
- backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts
- backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-two-request.function.ts
- backend/src/@app/business-partner-portal/shared/extraction-step-two/
- cliter/business-partner-portal/business-rules/supplier-document.md
- cliter/business-rules-index.json
- docs/business-rules/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La petición del paso dos recibe el CIF de la sociedad y avisa al modelo de que es el cliente, nunca el proveedor; documentado en una regla de negocio nueva de supplier-document (id en el PR)
- [ ] #2 El paso uno lee un anticipo o depósito ya facturado y deducido como una entrada más de lines, con importe negativo y su porcentaje de impuesto; una regla nueva deroga BR-BPP-SUPPLIER-DOCUMENT-029 y enuncia el caso
- [ ] #3 Las versiones de prompt suben a step-one-v6 y step-two-v5 (BR-BPP-PURCHASE-INVOICE-HEADER-069)
- [ ] #4 Con el PDF real de la factura 105/26 de Euroforum, la lectura da CIF A78914223, 5 líneas que cuadran con el desglose impreso y el aviso WITHOUT_SUPPLIER, sin SEVERAL_SUPPLIERS ni TAX_ERROR
- [ ] #5 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #6 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
