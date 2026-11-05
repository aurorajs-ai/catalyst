---
id: T-367
title: Los nombres de los estados de una máquina se traducen por idioma
status: To Do
assignee: []
created_date: '2026-11-05T19:36:00Z'
labels:
  - tier:complex
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:automation
  - bc:business-partner-portal
dependencies: []
priority: medium
type: enhancement
ordinal: 239001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el nombre de un estado es un único varchar para todos los idiomas. El listado, la etiqueta, el detalle y la línea de tiempo de la factura pintan state.name tal cual, sin traducir.
Evidencia: state-machine-state.aurora.yaml (name varchar 128); la registración siembra los nombres en inglés (business-partner-portal-purchase-invoice-header-state-machine.registration.ts:71); purchase-invoice-header.columns.ts:44 pinta row.state?.name.
Decisión de la sesión (2026-11-05): estrategia i18n embedded (jsonb nameI18n), igual que tools/custom-field-option; el front resuelve el idioma con resolveI18nValue; la columna de estado del listado ordena por state.sort, no por el nombre. Un estado nuevo del cliente también se traduce.

Experimento: vía directa con plan (doc-14). Escribir el Implementation Plan antes de la primera delegación. Antes de push: node scripts/packager/publish.mjs si cambia código espejado.

Test command: pnpm --filter aurora-back test src/@app/automation/

Files to touch:
- cliter/automation/state-machine-state.aurora.yaml
- cliter/automation/business-rules/state-machine.md
- cliter/automation/CONTEXT.md
- backend/src/@app/automation/state-machine-state/
- backend/src/@api/automation/state-machine-state/
- backend/src/@bridges/automation/state-machine/
- backend/src/@api/graphql.ts
- backend/src/database/migrations/
- backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.ts
- backend/src/@app/fixture/shared/services/fixture-state-machine.registration.ts
- frontend/src/app/domains/admin/apps/automation/state-machine-state/
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/
- frontend/src/app/aurora.types.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El nombre de un estado se guarda por idioma (nameI18n) y los nombres actuales pasan al idioma base en una migración, sin perder ninguno
- [ ] #2 La pantalla de estados permite escribir el nombre en cada idioma del panel, también en los estados que crea el cliente
- [ ] #3 El listado, la etiqueta, el detalle y la línea de tiempo de la factura muestran el nombre del estado en el idioma del panel
- [ ] #4 La columna de estado del listado de facturas ordena por el orden del estado (sort)
- [ ] #5 La registración siembra los nombres de los estados en los idiomas del producto y no pisa un nombre que el cliente ya editó
- [ ] #6 Procesos y reglas de negocio de automation revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #7 Procesos y reglas de negocio de business-partner-portal revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
