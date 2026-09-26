---
id: T-206
title: Impedir que quien edita roles asigne permisos que no tiene
status: In Progress
assignee: []
created_date: '2026-09-26 09:30'
updated_date: '2026-09-26 09:30'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:iam'
dependencies: []
references:
  - T-205
  - 'https://github.com/avvale/aurora-catalyst/pull/329'
priority: high
type: bug
ordinal: 81001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: los manejadores de escritura de roles no tienen guarda de escalado. Una cuenta con `iam.role.create` o `iam.role.update` puede poner en un rol cualquier permiso, aunque ella no lo tenga, y asignárselo con `accountIds`. Desde T-205 esto incluye `iam.sudo`, que salta también las guardas de ámbito de tenants.

Evidencia: `IamUpdateRoleByIdInput` acepta `permissionIds` y `accountIds` (`iam-role.graphql:73-74`). `iam-update-role-by-id.handler.ts:22-50` pasa el payload al servicio sin comprobación. `iam-drizzle-role.repository.ts:51-72, 86-124` escribe las filas pivote. La guarda de cuentas sí existe (`iam-update-account-by-id.handler.ts:202`).

Decisión del dueño: guarda por delta. Solo se comprueban los permisos que la operación AÑADE al rol, contra `dPermissions.all` de quien llama; quien tiene `IamPermissions.SUDO` la salta. Quitar permisos o editar un rol que ya contiene permisos ajenos sigue permitido. Aplica a crear rol (todo `permissionIds` es delta), crear roles en lote, actualizar rol por id y actualizar roles en lote. `inherit-permissions-role` es un andamio vacío y queda fuera. `iam.permissionRole.*` e `iam.roleAccount.*` no se siembran y quedan fuera.

Test command: pnpm --filter aurora-back test src/@app/iam/role/

Files to touch:
- backend/src/@app/iam/role/
- backend/src/@api/iam/role/
- backend/src/@app/iam/shared/
- backend/src/i18n/
- packages/cli/src/templates/backend/packages/iam/src/@app/iam/role/
- packages/cli/src/templates/backend/packages/iam/src/@api/iam/role/
- packages/cli/src/templates/backend/packages/iam/src/@app/iam/shared/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Crear un rol (uno o en lote) con un permiso que quien llama no tiene falla con un error de escalado; con SUDO funciona
- [ ] #2 Actualizar un rol (por id o en lote) falla solo si AÑADE un permiso que quien llama no tiene; quitar permisos o conservar los que ya estaban funciona
- [ ] #3 Cada caso tiene un test que falla si se quita la guarda
- [ ] #4 La plantilla del CLI lleva los mismos cambios que el backend
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
