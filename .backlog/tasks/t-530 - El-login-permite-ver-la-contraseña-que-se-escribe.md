---
id: T-530
title: El login permite ver la contraseña que se escribe
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-25T11:49:43Z'
updated_date: '2026-12-25T11:49:44Z'
labels:
  - tier:minor
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:iam
milestone: m-25
dependencies: []
priority: medium
type: enhancement
ordinal: 402001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: en el login, el usuario no puede comprobar la contraseña que escribe antes de enviarla.

Evidencia: frontend/src/app/domains/auth/sign-in/login-form.ts usa un <input type="password"> nativo. El componente compartido aurora-password-input ya ofrece el botón del ojo y se usa en el perfil y en el formulario de cuentas.

Hecho cuando: el campo de contraseña del login muestra el icono del ojo, que alterna entre contraseña oculta y visible.

Test command: pnpm --filter aurora-front test --include=src/app/domains/auth/sign-in/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/auth/sign-in/login-form.ts
- frontend/src/app/domains/auth/sign-in/login-form.spec.ts
- packages/cli/src/templates/frontend/application/src/app/domains/auth/sign-in/login-form.ts
- packages/cli/src/templates/frontend/application/src/app/domains/auth/sign-in/login-form.spec.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El campo de contraseña del login muestra un botón con el icono del ojo que alterna entre contraseña oculta y visible
- [ ] #2 El botón tiene un nombre accesible traducido (es/en) y no envía el formulario
- [ ] #3 El campo conserva autocomplete=current-password y no ofrece generar contraseña
- [ ] #4 Procesos y reglas de negocio de iam revisados: procesos con /processes:check, reglas con /business-rules:check — sin cambios | actualizados <ids>
- [ ] #5 Manual de iam revisado con catalyst-user-manual (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
