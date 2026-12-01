---
id: T-462
title: Guardar en el servidor las vistas de los listados, por usuario y por tenant
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-11-28T09:13:04Z'
updated_date: '2026-12-01T10:00:29Z'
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
- [ ] #1 Una vista guarda tableId, nombre, propietario, si es compartida, tenantId y un estado jsonb con filtros, columnas (visibilidad, orden y fijadas) y ordenación; no guarda búsqueda, página ni tamaño
- [ ] #2 El backend deriva del tableId el permiso de lectura <bc>.<módulo>.get; el cliente no lo envía
- [ ] #3 Una cuenta ve sus vistas personales y las compartidas de su tableId cuyo tenant es un tenant directo suyo (AuthenticatedAccount.tenants) o un antecesor, solo con el permiso de lectura del listado
- [ ] #4 Los antecesores se recorren en memoria con conjunto de visitados, de modo que un ciclo en parentId termina
- [ ] #5 Una vista compartida pertenece a un tenant directo del propietario; con varios tenants directos, el propietario lo elige
- [ ] #6 Compartir exige un permiso global; sin él solo se crean vistas personales
- [ ] #7 Solo el propietario edita y elimina sus vistas; iam.sudo edita y elimina vistas compartidas ajenas y nunca personales ajenas
- [ ] #8 La vista predeterminada personal (una por cuenta y tabla) guarda sola las columnas, agrupando los cambios
- [ ] #9 Al eliminar una cuenta se eliminan sus vistas personales y se conservan sus vistas compartidas sin propietario
- [ ] #10 Un test e2e prueba que un tenant hermano no ve las vistas compartidas de otro y que un hijo sí ve las de su padre
- [ ] #11 Procesos y reglas de negocio de `tools` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #12 Procesos y reglas de negocio de `iam` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #13 Manual de `tools` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #14 Manual de `iam` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [ ] #15 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
