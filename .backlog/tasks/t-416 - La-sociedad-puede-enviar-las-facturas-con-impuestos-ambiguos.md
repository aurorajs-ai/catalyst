---
id: T-416
title: La sociedad puede enviar las facturas con impuestos ambiguos
status: In Progress
assignee: []
created_date: '2026-11-17T11:02:00Z'
updated_date: '2026-11-17T11:03:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:business-partner-portal
milestone: m-16
dependencies: []
references:
  - T-211
priority: medium
type: feature
ordinal: 288001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una factura con un impuesto ambiguo (dos o más candidatos del catálogo para su porcentaje) va siempre a revisión, aunque la sociedad tenga activa «Enviar con impuestos sin casar». Esa opción solo cubre cero candidatos, y el usuario no ve la diferencia en el formulario.

Evidencia: factura 2026/000005 (6e3de46b-3653-4e72-8e12-ae46016ccef6), sociedad con send_with_unmatched_taxes = true; trazas TAX_AMBIGUOUS al 0 % con 5 candidatos (ES_VAT_INTRACOM_P, ES_VAT_REVCHARGE_P, ES_VAT_IMPSERV_P, ES_PASSTHROUGH_PASSTHROUGH_P, ES_VAT_EXEMPT_P). Regla: BR-BPP-PURCHASE-INVOICE-HEADER-010 («un ambiguo nunca se envía»); código: business-partner-portal-purchase-invoice-tax-rules.function.ts.

Hecho cuando: la sociedad tiene una opción «Enviar con impuestos ambiguos» que deja seguir la factura con un impuesto ambiguo, y las dos opciones explican en una «i» qué cubre cada una.

Experimento T-351: sigue doc-14.

Test command: pnpm --filter aurora-back test src/@app/business-partner-portal/

Files to touch:
- cliter/business-partner-portal/
- cliter/business-rules-index.json
- backend/src/@app/business-partner-portal/
- backend/src/@api/business-partner-portal/
- backend/src/@api/graphql.ts
- backend/src/@config/
- frontend/src/app/domains/admin/apps/business-partner-portal/
- frontend/src/app/aurora.types.ts
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La sociedad tiene la opción sendWithAmbiguousTaxes («Enviar con impuestos ambiguos», por defecto false) en su formulario, junto a sendWithUnmatchedTaxes
- [ ] #2 Con sendWithAmbiguousTaxes activa, una fila de impuesto con dos o más candidatos no manda la factura a revisión y su traza TAX_AMBIGUOUS registra sent: true — documentado en una regla nueva que deroga y sustituye BR-BPP-PURCHASE-INVOICE-HEADER-010
- [ ] #3 Con sendWithAmbiguousTaxes desactivada, una fila ambigua manda la factura a revisión como hoy, y la traza registra sent: false — documentado en la misma regla nueva
- [ ] #4 Una fila ambigua enviada llega al ERP sin taxId, igual que una fila sin casar — documentado en la regla del payload de envío (BR-BPP-PURCHASE-INVOICE-HEADER-074 o una regla nueva que la extienda)
- [ ] #5 TAX_AMOUNT_MISMATCH y TOTAL_AMOUNT_MISMATCH siguen mandando la factura a revisión con cualquier valor de las dos opciones
- [ ] #6 Las dos opciones muestran una «i» que explica qué cubre cada una (cero candidatos frente a dos o más) y que la aritmética de la factura siempre manda a revisión
- [ ] #7 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #8 Manual de business-partner-portal revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
