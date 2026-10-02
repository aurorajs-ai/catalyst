---
id: T-229
title: 'Pantalla de perfil del usuario: datos personales y cambio de contraseña'
status: In Progress
assignee: []
created_date: '2026-10-01 09:47'
updated_date: '2026-10-02 12:09'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:iam'
milestone: m-25
dependencies:
  - T-227
priority: medium
type: feature
ordinal: 101001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el usuario autenticado no tiene una pantalla para cambiar sus propios datos ni su contraseña.

Evidencia: el legacy la tiene en /Users/carlos/Projects/aurora/aurora/frontend/src/app/modules/admin/apps/settings/account y .../settings/security. IamCheckPasswordMeAccountHandler es un andamio vacío (medido 2026-10-01).

Hecho cuando: el usuario edita sus datos y cambia su contraseña desde su perfil; el cambio de contraseña exige la actual y revoca sus otros tokens y sesiones (depende de T-227, D4). La cuenta se toma siempre del JWT, nunca del payload.

Test command: pnpm --filter aurora-back test src/@app/iam/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El usuario autenticado ve y edita sus datos personales desde su perfil
- [ ] #2 El cambio de contraseña exige la contraseña actual y rechaza una incorrecta con error i18n
- [ ] #3 Tras cambiar la contraseña, los demás tokens y sesiones de la cuenta quedan revocados
- [ ] #4 La operación actúa solo sobre la cuenta del JWT; un id en el payload se ignora
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
