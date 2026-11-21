---
id: T-432
title: Editar cantidad, precio y descuento de las líneas de la factura de compra
status: In Progress
assignee: []
created_date: '2026-11-21T18:16:00Z'
updated_date: '2026-11-21T18:28:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-21
dependencies: []
references:
  - https://github.com/avvale/aurora-catalyst/pull/754
  - T-430
priority: medium
type: feature
ordinal: 304001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al editar una factura de compra, de cada línea solo se puede cambiar el importe (positionTotal). La cantidad, el precio y el descuento no se editan ni se guardan, así que la línea queda incoherente: en la factura 2026/000029 (Holiday Inn Athens) el importe pasó a 110,56 y debajo sigue «1 × 110,00».
Evidencia: el guardado solo escribe positionNumber, description y positionTotal en una línea existente (business-partner-portal-build-purchase-invoice-review-write-plan.function.ts); la derivación solo lee positionTotal (business-partner-portal-derive-purchase-invoice-review.function.ts). Ninguna regla activa gobierna la edición manual de cantidad, precio o descuento.
Hecho cuando: la persona edita cantidad, precio, % o importe de descuento de cada línea; el servidor calcula el importe (cantidad × precio − descuento) y guarda la línea coherente; la rejilla muestra u oculta esas columnas según la factura, con un control de opciones.

Experimento T-351: sigue doc-14. Experimento: vía directa con plan (Complex sin SDD).

Decisiones del propietario (2026-11-21):
- El importe de la línea se calcula y no se escribe a mano (como la otra aplicación).
- Entre % e importe de descuento manda el último que escribe la persona; el servidor deriva el otro.
- Las columnas las decide la factura (cantidad/precio si alguna línea tiene cantidad distinta de 1 o descuento; descuento si alguna tiene descuento), con un interruptor de opciones que no se guarda; no se ocultan mientras haya descuento.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/purchase-invoice-header/

Files to touch:
- backend/src/@api/business-partner-portal/purchase-invoice-header/
- backend/src/@api/graphql.ts
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/
- backend/src/@app/business-partner-portal/purchase-invoice-header/application/preview/
- backend/src/@app/business-partner-portal/purchase-invoice-header/application/save/
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/
- frontend/src/app/aurora.types.ts
- frontend/public/i18n/business-partner-portal/es.json
- frontend/public/i18n/business-partner-portal/en.json
- cliter/business-partner-portal/business-rules/purchase-invoice-header.md
- cliter/business-partner-portal/manual/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Al editar una línea se envían cantidad, precio y uno de los dos campos de descuento; el cliente nunca envía el importe (regla nueva BR-BPP-PURCHASE-INVOICE-HEADER-084)
- [ ] #2 El servidor calcula subtotal = cantidad × precio, el campo de descuento que falta y positionTotal = subtotal − importe de descuento, redondeados a céntimos (BR-BPP-PURCHASE-INVOICE-HEADER-084)
- [ ] #3 Si la persona escribe el %, el importe del descuento se deriva; si escribe el importe, se deriva el % (BR-BPP-PURCHASE-INVOICE-HEADER-084)
- [ ] #4 El guardado escribe cantidad, precio, subtotal, % e importe de descuento y positionTotal de cada línea editada, coherentes entre sí
- [ ] #5 En edición, el importe de la línea se muestra y no se escribe; cantidad, precio, % e importe de descuento se editan
- [ ] #6 Las columnas de cantidad/precio y de descuento se muestran según la factura y un control de opciones las muestra u oculta; no se pueden ocultar mientras alguna línea tenga descuento
- [ ] #7 Una línea nueva empieza con cantidad 1, precio 0 y sin descuento
- [ ] #8 Procesos y reglas de negocio de `business-partner-portal` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #9 Manual de `business-partner-portal` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
