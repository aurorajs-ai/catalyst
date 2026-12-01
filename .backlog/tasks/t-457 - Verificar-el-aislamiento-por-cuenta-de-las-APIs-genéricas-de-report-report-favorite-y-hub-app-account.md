---
id: T-457
title: >-
  Verificar el aislamiento por cuenta de las APIs genéricas de report,
  report-favorite y hub app-account
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-11-27T18:50:12Z'
updated_date: '2026-12-01T07:56:39Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:reporting
  - bc:hub
dependencies:
  - T-456
priority: medium
type: bug
ordinal: 331001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: una revisión de seguridad automática (plugin security-guidance, 2026-11-27, durante T-456) señaló dos posibles IDOR en las declaraciones de `blueprint/reporting/report.module.yaml` y `blueprint/hub/app.module.yaml`. Las operaciones genéricas (create, find, findById, get, paginate, updateById, delete, deleteById) siguen sin excluir en `report`, en el pivote `report-favorite` y en el pivote `HubAppAccount`. Si los controladores y resolvers genéricos que salen de esas declaraciones se exponen, una cuenta podría leer, crear o borrar filas de otra cuenta, o fijar `accountId` e `isSystem` desde el cliente. Los YAML y sus descripciones dicen que la cuenta sale siempre de `@CurrentAccount()`, nunca del payload (ver BR-HUB-APP-ACCOUNT-001).

Estado de la evidencia: hallazgo NO verificado. La revisión solo leyó el YAML (lo encontró en la copia de `packages/cli/src/templates/backend/module-definitions/`, idéntica byte a byte a `blueprint/`). Nadie ha comprobado aún qué endpoints genéricos existen en `backend/src/@api/reporting/` y `backend/src/@api/hub/`, qué permiso exige su `@Auth` ni si un filtro de tenant o de cuenta los limita.

Corrección sugerida por la revisión (aplicarla solo si el hallazgo es real): excluir las operaciones genéricas en las capas rest/graphql/ui (o listar sus controladores y resolvers en `excludedFiles`, como hace `dashboard/layout-item`), marcar `accountId` e `isSystem` con `readOnly: true`, y conservar solo los servicios que reutilizan las `additionalApis` limitadas a la cuenta (p. ej. toggle-report-favorite). Se corrige en el YAML y se regenera; no se parchea el código generado.

Test command: pnpm --filter aurora-back test src/@api/reporting/ src/@api/hub/

Files to touch:
- blueprint/reporting/report.module.yaml
- blueprint/hub/app.module.yaml
- backend/src/@api/reporting/
- backend/src/@app/reporting/
- backend/src/@api/hub/
- backend/src/@app/hub/
- frontend/src/app/domains/admin/apps/reporting/
- frontend/src/app/domains/admin/apps/hub/
- packages/cli/src/templates/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cada uno de los dos hallazgos está verificado contra el código real (controladores, resolvers, `@Auth`, filtro de tenant o cuenta): confirmado o descartado, con evidencia `file:line` en las notas
- [ ] #2 Si un hallazgo se confirma: un test que primero falla demuestra que una cuenta no puede leer, crear, modificar ni borrar por la API genérica filas de otra cuenta, ni fijar `accountId` o `isSystem` desde el cliente
- [ ] #3 Si un hallazgo se confirma: la corrección está en el `*.module.yaml` (exclusiones, `excludedFiles`, `readOnly`) y en el código regenerado, sin parches a mano en ficheros generados
- [ ] #4 `/security-review` en contexto nuevo sin hallazgos confirmados sobre el diff
- [ ] #5 El espejo del packager está regenerado (`node scripts/packager/publish.mjs`) y no hay deriva en `packages/cli/src/templates/`
- [ ] #6 Procesos y reglas de negocio de `reporting` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #7 Procesos y reglas de negocio de `hub` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #8 Manual de `reporting` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #9 Manual de `hub` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #10 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
