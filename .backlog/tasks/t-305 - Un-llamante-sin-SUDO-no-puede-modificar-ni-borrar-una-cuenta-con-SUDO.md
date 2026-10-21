---
id: T-305
title: Un llamante sin SUDO no puede modificar ni borrar una cuenta con SUDO
status: In Progress
assignee: []
created_date: '2026-10-21 08:50'
updated_date: '2026-10-21 09:36'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:iam'
milestone: m-25
dependencies:
  - T-304
references:
  - T-304
priority: high
type: bug
ordinal: 176001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: un llamante sin SUDO con iam.account.update puede cambiar la contraseña, el email o isActive de una cuenta con SUDO, o quitarle roles, y después entrar con esa cuenta. Por API ya ocurre en main (sin roleIds la guarda de roles no corre); tras T-304 también ocurre desde el formulario de cuenta.

Evidencia: revisión de T-304 (juez B de judgment-day y /code-review medium, 2026-10-21): iam-update-account-by-id.handler.ts:168 y :240 (la guarda solo corre con roleIds) y :339-354 (user.password sin comparar llamante y destino).

Hecho cuando: iamUpdateAccountById e iamDeleteAccountById rechazan a un llamante sin SUDO si la cuenta destino tiene SUDO; un llamante con SUDO sigue pudiendo.

Test command: pnpm --filter aurora-back test src/@app/iam/account/application/

Files to touch:
- backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts
- backend/src/@app/iam/account/application/delete/iam-delete-account-by-id.handler.ts
- cliter/iam/business-rules/account.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un llamante sin SUDO que actualiza por id una cuenta con SUDO (cualquier campo, con o sin roleIds) recibe un rechazo y no se persiste nada
- [ ] #2 Un llamante sin SUDO que borra por id una cuenta con SUDO recibe un rechazo y la cuenta sigue existiendo
- [ ] #3 Un llamante con SUDO puede actualizar y borrar una cuenta con SUDO
- [ ] #4 Un llamante sin SUDO sigue pudiendo editar una cuenta sin SUDO aunque tenga roles con permisos que él no tiene (BR-IAM-ACCOUNT-017 no cambia)
- [ ] #5 Una regla de negocio nueva en cliter/iam/business-rules/account.md describe la protección y los dos handlers la citan con @rule
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
