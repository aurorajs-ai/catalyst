---
id: T-242
title: Mostrar el nombre y el usuario del autor en la línea de tiempo de la factura
status: In Progress
assignee: []
created_date: '2026-10-05 12:26'
updated_date: '2026-10-05 12:32'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:business-partner-portal'
milestone: m-16
dependencies:
  - T-144
references:
  - T-144
documentation:
  - .backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md
priority: medium
type: feature
ordinal: 113001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la tarjeta «Traza» de la ficha de la factura muestra «Usuario» o «Sistema», pero no quién actuó. El PRD IAG7 pide saber quién cambia cada estado (F14, L161) y la aprobación se apoya en ese dato (L365).
Evidencia: PR #399 (T-144). El historial (automation/state-machine-history) y la traza (business-partner-portal/purchase-invoice-trace) guardan solo accountId, sin relación con iam/account. automation ya depende de iam (state-machine-transition apunta a iam/role).
Hecho cuando: cada fila de la línea de tiempo que hizo una persona muestra su nombre (iam/user.name) y su usuario (iam/account.username); las filas automáticas siguen mostrando «Sistema».

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/**/*.spec.ts --watch=false

Files to touch:
- cliter/automation/state-machine-history.aurora.yaml
- cliter/business-partner-portal/purchase-invoice-trace.aurora.yaml
- backend/src/@app/automation/state-machine-history/
- backend/src/@api/automation/state-machine-history/
- backend/src/@app/automation/automation.relations.ts
- backend/src/@app/business-partner-portal/purchase-invoice-trace/
- backend/src/@api/business-partner-portal/purchase-invoice-trace/
- backend/src/@app/business-partner-portal/business-partner-portal.relations.ts
- backend/src/@config/drizzle/
- frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/
- frontend/public/i18n/business-partner-portal/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una fila de cambio de estado hecha por una persona muestra su nombre y su usuario
- [ ] #2 Una fila de acción de regla con autor muestra su nombre y su usuario
- [ ] #3 Una fila sin autor (accountId nulo o cambio automático) muestra «Sistema»
- [ ] #4 Si la cuenta ya no existe, la fila se muestra igual, sin nombre, y no rompe la ficha
- [ ] #5 Ninguna relación nueva crea FK: el historial y la traza sobreviven al borrado de la cuenta
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
