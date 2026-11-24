---
id: T-242
title: Mostrar el nombre y el usuario del autor en la línea de tiempo de la factura
status: Done
assignee: []
created_date: '2026-10-05 12:26'
updated_date: '2026-10-05 14:12'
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
- blueprint/automation/state-machine-history.aurora.yaml
- blueprint/business-partner-portal/purchase-invoice-trace.aurora.yaml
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
- [x] #1 Una fila de cambio de estado hecha por una persona muestra su nombre y su usuario
- [x] #2 Una fila de acción de regla con autor muestra su nombre y su usuario
- [x] #3 Una fila sin autor (accountId nulo o cambio automático) muestra «Sistema»
- [x] #4 Si la cuenta ya no existe, la fila se muestra igual, sin nombre, y no rompe la ficha
- [x] #5 Ninguna relación nueva crea FK: el historial y la traza sobreviven al borrado de la cuenta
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
Evidencia de los criterios (commit b915b5b7e):
- CA1: purchase-invoice-header-timeline.view.ts (authorOf) + plantilla del componente; spec «exposes the name and username of the account behind a manual state change» y caso «name and username» de purchase-invoice-header-timeline.component.spec.ts.
- CA2: spec «exposes the name and username of the account behind a rule action»; relación account→user en purchase-invoice-header.resolvers.ts para traces.
- CA3: specs «is the system, without author…» y «is the system when the change is automatic…»; caso «system» del spec del componente.
- CA4: spec «still renders a row whose account was deleted…»; caso «deleted account» del spec del componente (etiqueta TimelineUser «Usuario»).
- CA5: avoidConstraint: true en los dos YAML; db:generate responde «No schema changes, nothing to migrate»; las tablas Drizzle no tienen .references() en account_id.
Verificación: front 34/34, back aurora-drizzle-schema.spec 64/64, test:packager 289/289, hr:lint-barrels sin violaciones en los ficheros del commit, espejo sin cambios.
Revisión: judgment-day (1 juez) + /code-review medium; 2 hallazgos verificados y corregidos (autor pegado «John Doejdoe» y plantilla sin test); re-juicio APPROVED.

PR: https://github.com/avvale/aurora-catalyst/pull/403

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #403
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-05 14:12
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
