---
id: T-457
title: >-
  Verificar el aislamiento por cuenta de las APIs genéricas de report,
  report-favorite y hub app-account
status: Done
assignee:
  - '@carlos'
created_date: '2026-11-27T18:50:12Z'
updated_date: '2026-12-01T12:22:40Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:reporting
  - bc:hub
dependencies:
  - T-456
references:
  - https://github.com/aurorajs-ai/catalyst/pull/809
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
- [x] #1 Cada uno de los dos hallazgos está verificado contra el código real (controladores, resolvers, `@Auth`, filtro de tenant o cuenta): confirmado o descartado, con evidencia `file:line` en las notas
- [x] #2 Si un hallazgo se confirma: un test que primero falla demuestra que una cuenta no puede leer, crear, modificar ni borrar por la API genérica filas de otra cuenta, ni fijar `accountId` o `isSystem` desde el cliente
- [x] #3 Si un hallazgo se confirma: la corrección está en el `*.module.yaml` (exclusiones, `excludedFiles`, `readOnly`) y en el código regenerado, sin parches a mano en ficheros generados
- [x] #4 `/security-review` en contexto nuevo sin hallazgos confirmados sobre el diff
- [x] #5 El espejo del packager está regenerado (`node scripts/packager/publish.mjs`) y no hay deriva en `packages/cli/src/templates/`
- [x] #6 Procesos y reglas de negocio de `reporting` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #7 Procesos y reglas de negocio de `hub` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #8 Manual de `reporting` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #9 Manual de `hub` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #10 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Evidencia de los criterios (rama task/T-457):

#1 Los dos hallazgos se confirman.
- report: los endpoints genéricos se registran en `backend/src/@api/reporting/reporting.module.ts:63,82`. Exigen `reporting.report.get` y no filtran ni por cuenta ni por tenant (`reporting-paginate-reports.controller.ts:13`). El catálogo, la ejecución y el favorito reutilizaban ese permiso (`reporting-get-reporting-catalog-report.handler.ts:50`). Por eso un usuario del catálogo podía leer informes privados de otras cuentas y de otros tenants. La regla correcta solo la aplicaba el catálogo (`reporting-is-report-visible.function.ts:23`).
- report-favorite: los endpoints genéricos estaban registrados. Sus handlers estaban parcheados a mano y no tenían pantalla.
- HubAppAccount: `hub-delete-app-account-by-id.handler.ts:22` tomaba `accountId` del cliente. No tenía pantalla.

#2 Tests en `backend/src/@api/reporting/reporting-account-isolation.spec.ts` y `backend/src/@api/hub/hub-account-isolation.spec.ts`.
- Al principio estaban en rojo: 12 fallos.
- La aserción del CRUD de administración falla si el `paginate` pasa a `reporting.catalog.access`. Lo medí: 1 fallo de 29.
- `isSystem` solo llega con `reporting.report.create`, que es de administración. Es decisión de diseño.

#3 La corrección está en el YAML.
- `excludedOperations` por capas en el pivote de `blueprint/reporting/report.module.yaml` y de `blueprint/hub/app.module.yaml`.
- `report.accountId` es `readOnly`.
- El código se regeneró. Los `@Auth` de los `additionalApis` son a mano, porque el YAML no declara permisos por API.

#4 `/security-review` en contexto nuevo: sin hallazgos confirmados. `judgment-day` con dos jueces: APROBADO en la ronda 2. `/code-review medium`: los dos hallazgos verificados están corregidos.

#5 `node scripts/packager/publish.mjs` deja `git status` vacío.

#6 reporting: los procesos quedan sin cambios. BR-REPORT-FAVORITE-001 está derogada y su sucesora es BR-REPORT-FAVORITE-002. `br:validate` da 0 errores y 0 avisos.

#7 hub: los procesos quedan sin cambios. BR-HUB-APP-004 está derogada y su sucesora es BR-HUB-APP-019.

#8, #9 y #10: sin cambios en los manuales de reporting y hub ni en la documentación técnica.

Tests: 33 ficheros y 339 tests de reporting y hub en verde. `tsc` del backend limpio. `ng build` y 264 tests del frontend de reporting en verde.

Nota de despliegue: el permiso nuevo `reporting.catalog.access` lo recibe solo el rol Administrator. Los demás roles necesitan que alguien se lo asigne desde el panel de IAM. Según el propietario, hoy ningún rol no administrador usa el catálogo.

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #809
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-01T12:22:40Z

---

PR mergeado: tarea completada.

---

created: 2026-12-01T12:22:40Z

---

rama task/T-457 NO borrada: conserva commits que no están en origin/main (posible push de rescate sobre una PR ya mergeada — T-6.3). Revísala a mano antes de borrarla.

---
<!-- COMMENTS:END -->
