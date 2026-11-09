---
id: T-377
title: >-
  Las listas generadas en modo diálogo llevan el atributo main-action de la
  plantilla actual
status: To Do
assignee: []
created_date: '2026-11-08T17:49:00Z'
updated_date: '2026-11-08T18:23:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:framework
dependencies:
  - T-378
priority: low
type: chore
ordinal: 249001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: 29 listas generadas con detailMode: dialog no llevan data-tour="<bc>.<module>.main-action" en el botón «Nuevo». Sin ese atributo, GuidedActionRunner no puede abrir el alta de esos módulos (busca [data-tour$=".main-action"]), y una acción guiada create sobre ellos fallaría.

Evidencia: medido en la exploración de T-371 (2026-11-08). La plantilla packages/cli/src/templates/codegen/frontend/module/__module_name__/features/__module_name__-list.component.ts.eta sí emite el atributo en modo diálogo (línea 437, junto a (click)="onNew()"); las listas son anteriores a esa plantilla. Hoy ningún actions.yaml declara una acción sobre estos módulos, así que nadie tropieza con el fallo todavía.

Hecho cuando: cada lista de abajo lleva el atributo main-action que emite la plantilla actual, regenerada con catalyst generate y con sus .origin reconciliados (relevancia antes que autoría, según catalyst-cli). Si un módulo no emite el atributo por diseño (por ejemplo, una lista embebida en el detalle de su padre), se anota con la evidencia en lugar de forzarlo.

Test command: for f in <lista de abajo>; do grep -c 'main-action' "$f"; done

Files to touch:
- frontend/src/app/domains/admin/apps/reporting/report-category/features/report-category-list.component.ts
- frontend/src/app/domains/admin/apps/reporting/report/features/report-list.component.ts
- frontend/src/app/domains/admin/apps/o-auth/scope/features/scope-list.component.ts
- frontend/src/app/domains/admin/apps/o-auth/client/features/client-list.component.ts
- frontend/src/app/domains/admin/apps/o-auth/access-token/features/access-token-list.component.ts
- frontend/src/app/domains/admin/apps/o-auth/refresh-token/features/refresh-token-list.component.ts
- frontend/src/app/domains/admin/apps/o-auth/application/features/application-list.component.ts
- frontend/src/app/domains/admin/apps/o-auth/authorization-code/features/authorization-code-list.component.ts
- frontend/src/app/domains/admin/apps/tools/assistant-usage-policy/features/assistant-usage-policy-list.component.ts
- frontend/src/app/domains/admin/apps/northwind/shipment/features/shipment-list.component.ts
- frontend/src/app/domains/admin/apps/fixture/custom-field-child/features/custom-field-child-list.component.ts
- frontend/src/app/domains/admin/apps/production-planning/production-center/features/production-center-list.component.ts
- frontend/src/app/domains/admin/apps/production-planning/product/features/product-list.component.ts
- frontend/src/app/domains/admin/apps/production-planning/room/features/room-list.component.ts
- frontend/src/app/domains/admin/apps/production-planning/equipment-format/features/equipment-format-list.component.ts
- frontend/src/app/domains/admin/apps/production-planning/issue-type/features/issue-type-list.component.ts
- frontend/src/app/domains/admin/apps/production-planning/production-order-position/features/production-order-position-list.component.ts
- frontend/src/app/domains/admin/apps/production-planning/process/features/process-list.component.ts
- frontend/src/app/domains/admin/apps/iam/tag/features/tag-list.component.ts
- frontend/src/app/domains/admin/apps/iam/tenant/features/tenant-list.component.ts
- frontend/src/app/domains/admin/apps/iam/permission/features/permission-list.component.ts
- frontend/src/app/domains/admin/apps/hub/app/features/app-list.component.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/extraction-field/features/extraction-field-list.component.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity-extraction-field/features/legal-entity-extraction-field-list.component.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/partner-contact/features/partner-contact-list.component.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/partner-extraction-field/features/partner-extraction-field-list.component.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/extraction-template-field/features/extraction-template-field-list.component.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/legal-entity-contact/features/legal-entity-contact-list.component.ts
- frontend/src/app/domains/admin/apps/business-partner-portal/partner-address/features/partner-address-list.component.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cada lista del alcance lleva data-tour="<bc>.<module>.main-action" en su botón Nuevo, o una nota con evidencia de por qué la plantilla no lo emite para ese módulo
- [ ] #2 Los .origin de la regeneración están reconciliados y ningún cambio ajeno al atributo queda en el diff sin justificar
- [ ] #3 GuidedActionRunner abre el diálogo de alta de al menos un módulo regenerado (medido en el navegador)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
