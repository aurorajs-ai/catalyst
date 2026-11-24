---
id: T-296
title: La tabla pivote permiso-rol aplica BR-IAM-ROLE-003
status: Done
assignee: []
created_date: '2026-10-20 06:53'
updated_date: '2026-10-20 07:50'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:iam'
milestone: m-25
dependencies: []
priority: high
type: bug
ordinal: 167001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
La mutación iamCreatePermissionsRoles inserta filas permiso-rol sin comprobar que quien llama tiene esos permisos. La pantalla de detalle del rol usa esta mutación. Su permiso iam.permissionRole.create no existía en el seed, así que nadie podía asignar permisos (Forbidden). Al sembrarlo, un rol sin iam.sudo con ese permiso podría concederse iam.sudo a sí mismo: escalada de privilegios. La corrección siembra los permisos de las tablas pivote (iam.permissionRole.*, reporting.reportFavorite.*) y añade a IamCreatePermissionsRolesHandler la guarda delta de BR-IAM-ROLE-003, igual que iam-update-role-by-id.handler.ts.

Test command: pnpm --filter aurora-back test src/@app/iam/permission-role/

Files to touch:
- backend/src/@app/iam/iam.seed.ts
- backend/src/@app/reporting/reporting.seed.ts
- backend/src/@api/iam/permission-role/resolvers/iam-create-permissions-roles.resolver.ts
- backend/src/@app/iam/permission-role/application/create/iam-create-permissions-roles.handler.ts
- blueprint/iam/business-rules/role.md
- packages/cli/src/templates/backend/packages/iam/
- packages/cli/src/templates/backend/packages/reporting/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El seed de iam incluye iam.permissionRole.{access,get,create,update,upsert,delete} con ids uuidv5 del generador
- [x] #2 El seed de reporting incluye reporting.reportFavorite.{access,get,create,update,upsert,delete} con ids uuidv5 del generador
- [x] #3 El resolver iamCreatePermissionsRoles pasa la cuenta que llama (@CurrentAccount) al handler
- [x] #4 Sin iam.sudo, insertar un permiso que quien llama no tiene se rechaza con ConflictException statusCode 401 e iam.error.insufficientRolePermissions, y no se escribe ninguna fila
- [x] #5 Sin iam.sudo, un permissionId que no corresponde a ningún permiso se rechaza con el mismo error
- [x] #6 Sin iam.sudo, insertar solo permisos que quien llama tiene se acepta
- [x] #7 Con iam.sudo se acepta sin consultar permisos
- [x] #8 El handler cita @rule BR-IAM-ROLE-003 y la regla documenta la operación de la tabla pivote en sus casos
- [x] #9 El espejo del scaffold se regenera con node scripts/packager/publish.mjs
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Registro de ejecución

- **Modo:** supervisada — cambio en la frontera de autorización (iam) y en una convención del generador
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 2 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #485
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-20 07:50
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
