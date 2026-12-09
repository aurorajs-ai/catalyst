---
id: T-280
title: Servir el PDF de una factura enviada a la app de BTP de IAG7
status: Done
assignee: []
created_date: '2026-10-15 18:48'
updated_date: '2026-10-27 09:31'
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
- blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@api/business-partner-portal/purchase-invoice-header/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un endpoint REST, declarado en additionalApis del YAML de purchase-invoice-header, devuelve el PDF del documento de proveedor de una factura a partir del id de la factura, con tests
- [x] #2 El endpoint exige @Auth con un permiso propio de descarga; una cuenta sin ese permiso recibe 403, con tests
- [x] #3 Una factura inexistente o sin documento responde 404, con tests
- [x] #4 La respuesta nunca expone una URL firmada que caduque guardada en la factura: el fichero se lee o se firma en el momento de cada petición
- [x] #5 /security-review pasa sobre el diff y sus hallazgos confirmados están corregidos
- [x] #6 El endpoint localiza la factura por purchase-invoice-header.id, el valor que el envío de T-159 pone en InvoiceDTO.internalId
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
2026-10-16: el desarrollador de BTP añadió InvoiceDTO.internalId (string, «Id interno para la descarga»), comprobado en /v3/api-docs. Con él forma la URL del PDF. Recogido en doc-13 (PR #456).

2026-10-27 — evidencia de los criterios (rama task/T-280):
- #1: entrada de additionalApis en blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml (path business-partner-portal/purchase-invoice-header/download-supplier-document, resolverType query, httpMethod get, excludedLayers [graphql, ui]). El controller GET :id devuelve un StreamableFile con el mimetype real y Content-Disposition attachment. Tests: spec del controller, spec del handler (3 casos) y e2e test/acceptance/business-partner-portal/purchase-invoice-download-supplier-document.e2e-spec.ts (6 de 6 en verde; el caso 200 comprueba los bytes y las cabeceras).
- #2: @Auth('businessPartnerPortal.purchaseInvoiceHeader.downloadSupplierDocument') en el controller; permiso sembrado con roleIds [] (id 10ece714-ddae-5be7-8ae4-a1882067b9ce), con test en el seed spec. e2e: 403 sin el permiso y 401 sin token.
- #3: el handler lanza NotFoundException si no hay documento o no hay fichero. e2e: 404 con factura inexistente y 404 con factura sin documento.
- #4: el handler lee los bytes con readFile en cada petición y la respuesta no lleva ninguna url. Recogido en la regla BR-BPP-SUPPLIER-DOCUMENT-022 (método 2, casos 12 y 13), que sustituye a la 004 (derogada).
- #5: /security-review sin hallazgos.
- #6: la ruta recibe purchase-invoice-header.id (ParseUUIDPipe) y el handler busca el documento por purchaseInvoiceHeaderId eq id.
- DoD #1: pnpm --filter aurora-back test src/@app/business-partner-portal/purchase-invoice-header/ → 38 ficheros y 537 tests en verde.
- DoD #2: Prettier limpio en los ficheros del diff (el aviso de backend/.claude/skills/catalyst-storage-account/SKILL.md ya existe en main). hr:lint-barrels sin violaciones en los ficheros del diff (las del repo completo ya existen en main).
Revisiones: /security-review, dos jueces (judgment-day), /code-review medium (6 correcciones) y tres re-juicios acotados; el último aprobó sin hallazgos.
Ficheros fuera de «Files to touch»: el seed del BC y su spec, el port de storage-account (JSDoc), la skill catalyst-storage-account, el e2e, el catálogo de reglas (supplier-document.md, purchase-invoice-header.md e índices) y las citas de la regla 004 → 022 en supplier-document (back) y purchase-invoice-header (front, solo comentarios).

DoD #4: PR #548 a main (https://github.com/avvale/aurora-catalyst/pull/548).

## Registro de ejecución

- **Modo:** supervisada — la tarea añade un endpoint público con @Auth y un permiso nuevo (etiqueta mode:supervised)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 3 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #548
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-26 11:07
---
Espera al arreglo J del generador (additionalApis solo REST): additionalApis[].excludedLayers y excludedOperations[].layers referencian una definición común de capas en aurora-2.0.json. Decidido con el dueño el 2026-10-26: el PDF se sirve con readFile (bytes en la respuesta), no con redirección a URL firmada. J va por SDD en su propia tarea; T-280 se retoma en task/T-280 cuando J esté en main.
---

created: 2026-10-27 09:31
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
