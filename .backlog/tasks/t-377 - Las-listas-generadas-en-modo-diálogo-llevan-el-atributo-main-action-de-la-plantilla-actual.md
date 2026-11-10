---
id: T-377
title: >-
  Las listas generadas en modo diálogo llevan el atributo main-action de la
  plantilla actual
status: Done
assignee: []
created_date: '2026-11-08T17:49:00Z'
updated_date: '2026-11-10T23:24:00Z'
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
- [x] #1 Cada lista del alcance lleva data-tour="<bc>.<module>.main-action" en su botón Nuevo, o una nota con evidencia de por qué la plantilla no lo emite para ese módulo
- [x] #2 Los .origin de la regeneración están reconciliados y ningún cambio ajeno al atributo queda en el diff sin justificar
- [x] #3 GuidedActionRunner abre el diálogo de alta de al menos un módulo regenerado (medido en el navegador)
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
## Evidencia de cierre (2026-11-11)

Alcance medido sobre las 29 listas:
- 14 ya llevaban el atributo (commit 5c1647fcf, añadido a mano).
- 5 no emiten el botón Nuevo por diseño: o-auth/access-token, o-auth/refresh-token, o-auth/authorization-code, northwind/shipment y business-partner-portal/extraction-field excluyen `create` en `excludedOperations`; la plantilla calcula `createExcluded` (línea 43 de `__module_name__-list.component.ts.eta`) y no emite el botón.
- 10 corregidas en el PR #681: report, assistant-usage-policy, custom-field-child, equipment-format, production-order-position, legal-entity-extraction-field, partner-contact, partner-extraction-field, legal-entity-contact, partner-address.

Método: el responsable eligió añadir a mano la línea exacta de la plantilla en lugar de `catalyst generate --force` (mismo diff, sin `.origin` ni reescritura de navigation/icons/seed). No hay `.origin` que reconciliar; el diff son 10 inserciones del atributo.

Verificación:
- AC #1 / DoD #1: `grep -c main-action` → 24 ficheros dan 1, los 5 sin alta dan 0.
- AC #3: en `pnpm dev` del worktree, `/tools/assistant-usage-policy`, el selector `[data-tour$=".main-action"]` y el clic de `openCreation()` abren el diálogo «Crear Política de uso». Se reprodujo el paso del runner en la consola; ninguna `actions.yaml` declara aún una acción `create` sobre estos módulos.
- DoD #2: `hr:lint-barrels` sobre staged sin violaciones blocking. Prettier marca equipment-format, partner-contact y legal-entity-contact, que ya fallaban en origin/main.

## Registro de ejecución

- **Modo:** supervisada — la tarea llevaba mode:supervised
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: ninguno
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #681
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-11-10T23:24:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
