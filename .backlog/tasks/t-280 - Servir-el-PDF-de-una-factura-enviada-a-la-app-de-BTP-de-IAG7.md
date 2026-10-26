---
id: T-280
title: Servir el PDF de una factura enviada a la app de BTP de IAG7
status: In Progress
assignee: []
created_date: '2026-10-15 18:48'
updated_date: '2026-10-26 11:07'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:business-partner-portal'
milestone: m-19
dependencies:
  - T-279
  - T-158
references:
  - >-
    .backlog/tasks/t-158 -
    Descubrir-la-API-de-SAP-BTP-para-el-envío-de-facturas.md
priority: high
type: feature
ordinal: 149001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la app de BTP de IAG7 no guarda los PDF de las facturas (no tiene DMS ni object store), y quiere enseñárselos a sus usuarios. Su desarrollador pide un servicio del portal: con el id de la factura forma la URL y descarga el PDF.
Evidencia: respuestas del desarrollador de BTP en T-158 (2026-10-15). El contrato InvoiceDTO no tiene un campo para el PDF. El fichero vive en supplier-document.file, siempre privado, a través de storage-account.
Hecho cuando: con un token de cuenta de servicio (T-279) y el permiso de descarga, la app de BTP obtiene el PDF de una factura por su id; sin el permiso, no.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/purchase-invoice-header/

Files to touch:
- cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@api/business-partner-portal/purchase-invoice-header/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un endpoint REST, declarado en additionalApis del YAML de purchase-invoice-header, devuelve el PDF del documento de proveedor de una factura a partir del id de la factura, con tests
- [ ] #2 El endpoint exige @Auth con un permiso propio de descarga; una cuenta sin ese permiso recibe 403, con tests
- [ ] #3 Una factura inexistente o sin documento responde 404, con tests
- [ ] #4 La respuesta nunca expone una URL firmada que caduque guardada en la factura: el fichero se lee o se firma en el momento de cada petición
- [ ] #5 /security-review pasa sobre el diff y sus hallazgos confirmados están corregidos
- [ ] #6 El endpoint localiza la factura por purchase-invoice-header.id, el valor que el envío de T-159 pone en InvoiceDTO.internalId
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2026-10-16: el desarrollador de BTP añadió InvoiceDTO.internalId (string, «Id interno para la descarga»), comprobado en /v3/api-docs. Con él forma la URL del PDF. Recogido en doc-13 (PR #456).
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-26 11:07
---
Espera al arreglo J del generador (additionalApis solo REST): additionalApis[].excludedLayers y excludedOperations[].layers referencian una definición común de capas en aurora-2.0.json. Decidido con el dueño el 2026-10-26: el PDF se sirve con readFile (bytes en la respuesta), no con redirección a URL firmada. J va por SDD en su propia tarea; T-280 se retoma en task/T-280 cuando J esté en main.
---
<!-- COMMENTS:END -->
