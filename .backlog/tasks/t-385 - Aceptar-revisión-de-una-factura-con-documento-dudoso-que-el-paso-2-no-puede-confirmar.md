---
id: T-385
title: >-
  Aceptar revisión de una factura con documento dudoso que el paso 2 no puede
  confirmar
status: In Progress
assignee: []
created_date: '2026-11-11T08:54:00Z'
updated_date: '2026-11-11T09:11:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:business-partner-portal
milestone: m-16
dependencies: []
priority: high
type: feature
ordinal: 257001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una factura con DOUBTFUL_DOCUMENT que ya pasó por el paso 2 no tiene salida desde la pantalla. «Reprocesar» vuelve a pedir al paso 2 los campos de la duda; si el modelo no los confirma, la factura vuelve a IN_REVIEW. La transición manual IN_REVIEW -> EXTRACTED existe en el backend, pero la pantalla no la ofrece, y un botón genérico invitaría a pasar facturas sin revisarlas.

Evidencia: medido 2026-11-11 en iag7.s15.beopen.cloud, factura 2026/000002: reproceso de las 08:40 IN_REVIEW -> EXTENDING -> IN_REVIEW con DOUBTFUL_DOCUMENT otra vez. flowActionsOf (purchase-invoice-review.derive.ts:541) solo ofrece REPROCESS en IN_REVIEW sin DUPLICATED. DOUBTFUL_DOCUMENT llega por tres caminos y dos no pasan por el paso 2: proveedor sin identificar (extraction-routing.service.ts, rama isDoubtful) y extracción fallida (extraction-completion.service.ts:118, con EXTRACTION_FAILED). Patrón a seguir: force-duplicate (handler, permiso forceDuplicate, acción ACCEPT_DUPLICATE).

Hecho cuando: el detalle ofrece «Aceptar revisión» solo en IN_REVIEW con DOUBTFUL_DOCUMENT, sin EXTRACTION_FAILED y con proveedor asignado; el diálogo obliga a confirmar uno a uno los campos clave de la duda (número de factura, fecha, importe total) junto al documento; la operación mueve la factura a EXTRACTED con su propio permiso y PROCESSING ejecuta después todos sus controles.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/purchase-invoice-header/

Files to touch:
- backend/src/@app/business-partner-portal/purchase-invoice-header/
- backend/src/@api/business-partner-portal/purchase-invoice-header/
- backend/src/@api/graphql.ts
- backend/src/@app/business-partner-portal/business-partner-portal.seed.ts
- backend/src/i18n/
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/
- frontend/src/app/aurora.types.ts
- frontend/public/i18n/business-partner-portal/es.json
- frontend/public/i18n/business-partner-portal/en.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una operación propia (patrón force-duplicate) mueve de IN_REVIEW a EXTRACTED solo una factura con DOUBTFUL_DOCUMENT, sin EXTRACTION_FAILED y con businessPartnerId; en cualquier otro caso responde 409 con traducción
- [ ] #2 La operación exige un permiso propio en el endpoint, declarado en el seed, además de los roles de la transición manual IN_REVIEW -> EXTRACTED
- [ ] #3 La operación aplica businessPartnerPortalReprocessChanges: quita DOUBTFUL_DOCUMENT y no ejecuta controles; PROCESSING los ejecuta después
- [ ] #4 flowActionsOf añade la acción solo en IN_REVIEW con DOUBTFUL_DOCUMENT, sin EXTRACTION_FAILED y con proveedor asignado; ningún otro estado ni combinación la muestra
- [ ] #5 Un test verifica que una factura dudosa con proveedor SEVERAL, NOT_FOUND o TIN_MISMATCH queda sin businessPartnerId, y por tanto sin el botón
- [ ] #6 El diálogo muestra el valor actual de número de factura, fecha e importe total, y el botón de aceptar queda deshabilitado hasta confirmar los tres
- [ ] #7 Tests del handler y de flowActionsOf que fallan si se quita cualquiera de las tres condiciones
- [ ] #8 /security-review ejecutado sobre el endpoint nuevo y sus hallazgos confirmados corregidos
- [ ] #9 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
