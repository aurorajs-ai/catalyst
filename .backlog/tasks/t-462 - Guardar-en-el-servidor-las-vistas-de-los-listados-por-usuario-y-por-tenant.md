---
id: T-462
title: Guardar en el servidor las vistas de los listados, por usuario y por tenant
status: Done
assignee:
  - '@carlos'
created_date: '2026-11-28T09:13:04Z'
updated_date: '2026-12-01T17:57:03Z'
labels:
  - tier:complex
  - lane:frontier
  - path:sdd
  - mode:supervised
  - bc:tools
  - bc:iam
milestone: m-11
dependencies:
  - T-461
priority: high
type: feature
ordinal: 336001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la configuración de columnas solo vive en el navegador y no existe ningún sitio donde guardar vistas personales o compartidas de un listado.
Evidencia: `meta` no sirve: `iamAddMeMetaItems` nunca sustituye un elemento (`iam-list-items.function.ts`) y solo lo lee su titular (BR-IAM-ACCOUNT-009); no hay puerto de lectura de tenants en `@bridges/iam/tenant/` (solo `IAM_TENANT_WRITER`); `parentId` de `iam/tenant` no tiene FK y admite ciclos.
Hecho cuando: `tools/table-view` guarda vistas personales y compartidas con las reglas de visibilidad por permiso y por tenant, edición, borrado y vista predeterminada acordadas en la exploración del 2026-11-27/28.
Medir en el diseño: si el modo Aurora Hub tiene tabla local de tenants; el mecanismo de borrado entre `iam` y `tools`; si el backend rechaza una columna desconocida en el `where`.

Cambio de diseño (exploración del 2026-12-01, change `add-server-side-table-views`): los antecesores ya no se leen con un puerto de tenants. `iam` los persiste en la columna `iam_account.dAncestorTenants` (mismo ciclo de vida que `dTenants`, nunca frontera de autorización) y viajan en `AuthenticatedAccount`, también en modo Aurora Hub vía `iamMeAccount`. El puerto de lectura de la jerarquía de tenants queda descartado.

Allowed new artifacts: módulo `tools/table-view`; un permiso global para compartir vistas (`tools.tableView.share`) (consentidos por el usuario el 2026-11-28); columna `iam_account.dAncestorTenants` y puerto de frontend `DataTableLayoutStore` en `@aurora/components/data-table/` con adaptador `localStorage` y adaptador `tools` (consentidos por el usuario el 2026-12-01).

Test command: pnpm --filter aurora-back test src/@app/tools/table-view/ src/@app/iam/ src/@bridges/iam/account/

Files to touch:
- blueprint/tools/
- blueprint/iam/account.module.yaml
- blueprint/iam/CONTEXT.md
- blueprint/packages/tools.yaml
- backend/src/@app/tools/
- backend/src/@api/tools/
- backend/src/@app/iam/account/
- backend/src/@app/iam/shared/
- backend/src/@api/iam/account/
- backend/src/@bridges/iam/account/
- backend/src/@aurora/modules/authentication/
- backend/src/i18n/
- backend/test/acceptance/tools/
- frontend/src/@aurora/components/data-table/
- frontend/src/app/domains/admin/apps/tools/
- frontend/src/app/aurora.types.ts
- backend/.claude/skills/catalyst-tools/
- frontend/.claude/skills/catalyst-data-table-management/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Una vista guarda tableId, nombre, propietario, si es compartida, tenantId y un estado jsonb con filtros, columnas (visibilidad, orden y fijadas) y ordenación; no guarda búsqueda, página ni tamaño
- [x] #2 El backend deriva del tableId el permiso de lectura <bc>.<módulo>.get; el cliente no lo envía
- [x] #3 Una cuenta ve sus vistas personales y las compartidas de su tableId cuyo tenant es un tenant directo suyo (AuthenticatedAccount.tenants) o un antecesor, solo con el permiso de lectura del listado
- [x] #4 Los antecesores se recorren en memoria con conjunto de visitados, de modo que un ciclo en parentId termina
- [x] #5 Una vista compartida pertenece a un tenant directo del propietario; con varios tenants directos, el propietario lo elige
- [x] #6 Compartir exige un permiso global; sin él solo se crean vistas personales
- [x] #7 Solo el propietario edita y elimina sus vistas; iam.sudo edita y elimina vistas compartidas ajenas y nunca personales ajenas
- [x] #8 La vista predeterminada personal (una por cuenta y tabla) guarda sola las columnas, agrupando los cambios
- [x] #9 Al eliminar una cuenta se eliminan sus vistas personales y se conservan sus vistas compartidas sin propietario
- [x] #10 Un test e2e prueba que un tenant hermano no ve las vistas compartidas de otro y que un hijo sí ve las de su padre
- [x] #11 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #12 Procesos y reglas de negocio de `iam` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #13 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #14 Manual de `iam` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #15 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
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
Evidencia de los criterios (rama task/T-462, change add-server-side-table-views, verificación de conformidad 12.1 sin escenarios parciales ni ausentes):
- #1 estado con lista de claves permitidas filter/sort/columns, sin search/page/size: backend/src/@app/tools/table-view/domain/tools-assert-table-view-state.function.ts (+spec).
- #2 permiso derivado del tableId: domain/tools-table-view-read-permission.function.ts; los inputs GraphQL no llevan permiso.
- #3 visibilidad por tenants directos (AuthenticatedAccount.tenants) ∪ dAncestorTenants, nunca dTenants: application/get-visible handler (+spec); e2e backend/test/acceptance/tools/table-view.e2e-spec.ts.
- #4 recorrido con conjunto de visitados: backend/src/@app/iam/shared/functions/iam-resolve-account-ancestor-tenants.function.ts (+spec con ciclo de dos y autoreferencia).
- #5 y #6 tenant directo elegido por el propietario y permiso tools.tableView.share: domain/tools-assert-table-view-shareable.function.ts; specs de create-own y update-own.
- #7 propietario e iam.sudo (solo compartidas, solo name/state; personal ajena 404): domain/tools-table-view-ownership-constraint.function.ts; update-own/delete-own; e2e con casos contra la base de datos.
- #8 vista predeterminada con UUID v5 + upsert y debounce de 500 ms: save-default-columns handler; frontend table-view-layout-tools-store.ts; e2e con dos guardados secuenciales y concurrentes = una fila.
- #9 listener iam.account.deleted: shared/services/tools-table-view-account-deleted.listener.ts (+spec); e2e.
- #10 e2e hermano no ve / hijo ve: table-view.e2e-spec.ts (15/15).
- #11 tools: sin cambios (procesos y reglas; las seis reglas Nuevas se promueven tras archivar).
- #12 iam: sin cambios (BR-IAM-ACCOUNT-007, -012 y -015 siguen vigentes; la regla Nueva de dAncestorTenants se promueve tras archivar).
- #13 manual tools: actualizado tools.table-view (blueprint/tools/manual/{es,en}/table-view.md, commit ce7a3c9f4).
- #14 manual iam: sin cambios (ninguna pantalla muestra dAncestorTenants).
- #15 pendiente: catalyst-docs-from-spec tras archivar el change.
Gates: /security-review sin hallazgos; judgment-day APPROVED (dos jueces; carrera de au-column-toggle y tests tautológicos corregidos, prueba de mutación hecha).
DoD #2: Prettier limpio salvo los snapshot.json de drizzle-kit (los anteriores tampoco lo están); lint de barrels con dos avisos HR-BARRELS-005 intencionados en table-view-layout-tools-store(.spec).ts (evita meter el barrel de componentes en el bundle inicial).

PR #810 abierta a main (https://github.com/aurorajs-ai/catalyst/pull/810). Antes del push: fusión de main sin conflictos, packager sin drift, backend 881 tests, frontend 4584 tests y build, CLI 5389 tests. Pendiente tras el merge: archivar el change, /business-rules:promote y AC #15 (catalyst-docs-from-spec).

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #810

Cierre tras el merge de #810: change archivado en openspec/changes/archive/2026-12-01-add-server-side-table-views con las cinco specs sincronizadas. /business-rules:promote: BR-IAM-ACCOUNT-023 y BR-TOOLS-TABLE-VIEW-001 a -005 activas, citadas con @rule en el código; br:validate 0 errores y 0 avisos. AC #15: actualizada, PR de docs aurorajs-ai/docs#26 (concepto table-views y actualizaciones de tenant-scope y data-table-working-state, en y es).
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-01T17:22:08Z

---

PR mergeado: tarea completada.

---

created: 2026-12-01T17:41:27Z

---

Done escrito a mano revertido a In Progress: la rama task/T-462 existe pero GitHub no reporta su PR como mergeada (estado: OPEN).

---

created: 2026-12-01T17:57:03Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
