---
id: T-304
title: >-
  La actualización de una cuenta solo exige los permisos de los roles que se
  añaden
status: In Progress
assignee: []
created_date: '2026-10-21 08:07'
updated_date: '2026-10-21 08:39'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:iam'
milestone: m-25
dependencies: []
priority: high
type: bug
ordinal: 175001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al actualizar una cuenta, la comprobación contra la escalada de privilegios exige que quien llama tenga TODOS los permisos de los roles finales de la cuenta, aunque no añada ninguno. El formulario de cuenta siempre envía roleIds, así que un Manager no puede editar nada (ni nombre ni contraseña) de una cuenta con un rol que tenga permisos que él no tiene.

Evidencia: tradichem-pp-aurora, quality, 2026-10-21: TECNICO1 (rol Production Planning Manager) recibe «Insufficient permissions to update account with these roles» al editar operarios; el rol Operator tiene 7 permisos que el Manager no tiene. Código: iam-update-account-by-id.handler.ts:161-171 y :222-231 (Arr.contained sobre los permisos de todos los roles del payload). La comprobación de tenants del mismo handler (BR-IAM-ACCOUNT-015) ya juzga solo la ampliación.

Hecho cuando: la actualización de una cuenta exige al llamante solo los permisos de los roles que se AÑADEN respecto a los que la cuenta ya tiene.

Test command: pnpm --filter aurora-back test src/@app/iam/account/application/update/

Files to touch:
- backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts
- cliter/iam/business-rules/account.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Actualizar una cuenta sin cambiar sus roles (roleIds igual al conjunto actual) no exige al llamante ningún permiso de esos roles
- [ ] #2 Quitar roles de una cuenta no exige al llamante los permisos de los roles que quedan ni de los que se quitan
- [ ] #3 Añadir un rol exige que el llamante tenga todos los permisos de los roles añadidos; si le falta uno, se rechaza con iam.error.insufficientPermissions
- [ ] #4 Un llamante con SUDO sigue pudiendo asignar cualquier rol
- [ ] #5 dPermissions de la cuenta se sigue recalculando desde el conjunto final de roles
- [ ] #6 Una regla de negocio nueva en cliter/iam/business-rules/account.md describe la comprobación por ampliación, y el handler la cita con @rule
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
