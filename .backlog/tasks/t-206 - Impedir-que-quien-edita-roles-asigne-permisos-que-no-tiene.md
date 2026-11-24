---
id: T-206
title: Impedir la escalada de privilegios al escribir roles y permisos
status: Done
assignee: []
created_date: '2026-09-26 09:30'
updated_date: '2026-09-27 08:56'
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
- [x] #1 Crear o actualizar un rol falla si AÑADE un permiso que quien llama no tiene o que no existe; quitar o conservar permisos funciona; con SUDO funciona
- [x] #2 Crear o actualizar un rol falla si AÑADE una cuenta y quien llama no tiene todos los permisos resultantes del rol; con SUDO funciona
- [x] #3 Crear o actualizar un permiso falla si AÑADE un rol, o lo renombra, y quien llama no tiene el nombre resultante; con SUDO funciona
- [x] #4 Cada caso tiene un test que falla si se quita la guarda
- [x] #5 El espejo de la plantilla del CLI se regenera con el empaquetador y coincide con el backend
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
Evidencia: #1 iam-create-role.handler.ts:31-69 e iam-update-role-by-id.handler.ts:84-130 (ids desconocidos rechazados); specs create:68-106, update:82-169. #2 iam-update-role-by-id.handler.ts:132-150 contra los permisos resultantes; al crear, los permisos resultantes son los permissionIds (spec create:139). #3 iam-create-permission.handler.ts:29-46 e iam-update-permission-by-id.handler.ts:46-74; specs create:61-87, update:74-171. #4 cada rechazo afirma el 401 y que el servicio no se llamó; el caso de permisos resultantes se comprobó en rojo rompiendo el manejador. #5 espejo regenerado con node scripts/packager/publish.mjs; git status solo muestra ficheros de la tarea.

Tests: pnpm --filter aurora-back test src/@app/iam/ → 23 ficheros, 198 tests OK. Prettier OK en los .ts tocados; lint de barrels sin avisos en iam/role e iam/permission. Regla BR-IAM-ROLE-003 añadida a blueprint/iam/business-rules/role.md; br:validate 0 errores.

Revisión: dos jueces ciegos + revisión de seguridad, re-juicio acotado + segunda revisión de seguridad. Fuera por decisión del dueño (regla de oro 3, sin incidente): reutilizar ids borrados con filas pivote huérfanas, reset de contraseña por iam.account/user.update, CRUD de pivotes, SQL de tools por REST. Las filas huérfanas de la base de datos de desarrollo se borraron a mano (25 pivote + 5 iam_user).

PR: https://github.com/avvale/aurora-catalyst/pull/330

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #330
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-27 08:56
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
