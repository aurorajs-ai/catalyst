---
id: T-417
title: >-
  El paso 1 no marca como dudosa una factura cuyo CIF del cliente solo difiere
  en el prefijo ES
status: To Do
assignee: []
created_date: '2026-11-17T15:05:00Z'
updated_date: '2026-11-17T15:05:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
priority: medium
type: bug
ordinal: 289001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Incidente medido el 2026-11-17 en IAG7 development (s15): la factura 2026/000017 (id 4442ed56-4b46-4aab-a0f8-11a8763d0685, factura del proveedor I09108601844996) va a IN_REVIEW con DOUBTFUL_DOCUMENT. El modelo del paso 1 (claude-haiku-5-5, step-one-v6) leyó el CIF del cliente impreso como ESA84523505, lo comparó con el de la sociedad I001 (A84523505) y devolvió MODEL_NEEDS_REVIEW: «confirma cuál es el correcto». El paso 2 concilió la duda (reconciled: true), pero por -044/-053 un documento dudoso va siempre a revisión hasta que una persona la acepta.

El mismo PDF en local (2026/000007), con el mismo modelo, el mismo prompt y la misma sociedad, no levantó ninguna duda: el modelo no es determinista, y el prompt no le dice que ES + CIF es el mismo identificador (formato NIF-IVA intracomunitario).

El prompt del paso 1 dice hoy «The tax id of our company is <tin>: it is the customer, never the supplier» (business-partner-portal-anthropic-build-step-one-request.function.ts:83) sin decir que un prefijo de país no es una discrepancia. Ya existe una normalización de equivalencias de CIF (businessPartnerPortalTinKeys) que el paso 1 no usa.

Cambiar el prompt obliga a subir BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_PROMPT_VERSION (BR-BPP-PURCHASE-INVOICE-HEADER-069).

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/anthropic/

Files to touch:
- backend/src/@app/business-partner-portal/anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.ts
- cliter/business-partner-portal/business-rules/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Con el CIF de la sociedad A84523505, el CIF del cliente leído como ESA84523505 no es por sí solo un motivo de duda del paso 1
- [ ] #2 Una diferencia real del CIF del cliente (otro número) sigue siendo un motivo de duda
- [ ] #3 La versión del prompt del paso 1 sube (step-one-v7) y las lecturas nuevas la registran en extractedData.readings
- [ ] #4 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #5 Manual de business-partner-portal revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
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
Medido el 2026-11-17: el código ya compara el CIF del cliente con el de la sociedad usando businessPartnerPortalTinsMatch (business-partner-portal-tin-keys.function.ts), que quita el prefijo de país; lo usa la derivación de la revisión (derive-purchase-invoice-review.function.ts:417). La duda nace en el modelo (needsReview de texto libre), no en el código. Dirección acordada: el prompt del paso 1 dice que una diferencia en el CIF del cliente no es motivo de needsReview, porque esa comparación la hace el código de forma determinista. No se enseña al modelo la regla del prefijo.
<!-- SECTION:NOTES:END -->
