---
id: T-206
title: Impedir la escalada de privilegios al escribir roles y permisos
status: In Progress
assignee: []
created_date: '2026-09-26 09:30'
updated_date: '2026-09-26 20:42'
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
Problema: las escrituras de roles y permisos no tienen guarda de escalado. Quien tiene `iam.role.create/update` o `iam.permission.create/update` puede dar permisos que no tiene. Desde T-205 esto incluye `iam.sudo`, que salta también las guardas de ámbito de tenants.

Vías medidas (revisión de seguridad y dos jueces, 2026-09-26):
- `permissionIds` en crear/actualizar rol (`iam-drizzle-role.repository.ts:51-61, 86-113`).
- `accountIds` en crear/actualizar rol: añadirse al rol Administrator da todos sus permisos (`iam-drizzle-role.repository.ts:66-78, 117-140`).
- `roleIds` en crear/actualizar permiso: colgar un permiso de tu propio rol (`iam-drizzle-permission.repository.ts:50-55, 68-86`).
- Renombrar un permiso que ya tienes (`name` en actualizar permiso) a un nombre que no tienes, p. ej. `iam.sudo`.
- Ids de permiso inexistentes: pasan la guarda y se guardan en la pivote, que no tiene FK; los ids son UUID deterministas y se resolverían cuando se siembre ese permiso.

Decisión del dueño: regla «no puedes dar lo que no tienes», por delta (solo lo que se añade); quien tiene `IamPermissions.SUDO` la salta.
- Rol + `permissionIds` añadidos: quien llama debe tener esos permisos. Un id que no existe se rechaza.
- Rol + `accountIds` añadidos: quien llama debe tener todos los permisos resultantes del rol.
- Permiso + `roleIds` añadidos, o permiso renombrado: quien llama debe tener el nombre resultante del permiso.
Fuera: las operaciones en lote (no persisten las relaciones pivote), `inherit-permissions-role` (andamio vacío), `iam.permissionRole.*` e `iam.roleAccount.*` (no sembrados).

Test command: pnpm --filter aurora-back test src/@app/iam/

Files to touch:
- backend/src/@app/iam/role/
- backend/src/@api/iam/role/
- backend/src/@app/iam/permission/
- backend/src/@api/iam/permission/
- backend/src/@app/iam/shared/
- backend/src/i18n/
- packages/cli/src/templates/backend/packages/iam/src/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Crear o actualizar un rol falla si AÑADE un permiso que quien llama no tiene o que no existe; quitar o conservar permisos funciona; con SUDO funciona
- [ ] #2 Crear o actualizar un rol falla si AÑADE una cuenta y quien llama no tiene todos los permisos resultantes del rol; con SUDO funciona
- [ ] #3 Crear o actualizar un permiso falla si AÑADE un rol, o lo renombra, y quien llama no tiene el nombre resultante; con SUDO funciona
- [ ] #4 Cada caso tiene un test que falla si se quita la guarda
- [ ] #5 El espejo de la plantilla del CLI se regenera con el empaquetador y coincide con el backend
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
