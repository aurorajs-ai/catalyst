---
id: T-230
title: 'Recordar contraseña: enlace por email y nueva contraseña'
status: In Progress
assignee: []
created_date: '2026-10-01 09:47'
updated_date: '2026-10-03 23:34'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:iam'
milestone: m-25
dependencies:
  - T-227
  - T-228
priority: medium
type: feature
ordinal: 102001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: no existe un flujo para recuperar la contraseña olvidada.

Evidencia: medido 2026-10-01. cliter/iam/user.aurora.yaml declara forgot-password y reset-password como additionalApis, pero los handlers devuelven true sin lógica (iam-forgot-password-user.handler.ts) y los controladores llevan @Auth('iam.user.update'), inaccesibles sin sesión. Existen la plantilla forgot-password.mjml y @nestjs-modules/mailer. Legacy: aurora/frontend/src/app/modules/auth/forgot-password y reset-password.

Hecho cuando: un usuario sin sesión pide el enlace por email y fija una contraseña nueva. Diseño de referencia: PasswordResetService de @nestjs/authentication (sin añadir la dependencia).

Test command: pnpm --filter aurora-back test src/@app/iam/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un usuario sin sesión solicita el enlace y recibe un email con un token de un solo uso y caducidad corta
- [ ] #2 La respuesta a la solicitud es idéntica y tarda lo mismo exista o no el email
- [ ] #3 Se guarda solo el hash del token; un token usado, caducado o sustituido se rechaza con error i18n
- [ ] #4 Al fijar la contraseña nueva se anulan los demás enlaces y se revocan los tokens y sesiones de la cuenta
- [ ] #5 El frontend incluye las pantallas de solicitud y de nueva contraseña, enlazadas desde el login
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
