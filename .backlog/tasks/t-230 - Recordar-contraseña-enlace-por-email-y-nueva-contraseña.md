---
id: T-230
title: 'Recordar contraseña: enlace por email y nueva contraseña'
status: Done
assignee: []
created_date: '2026-10-01 09:47'
updated_date: '2026-10-04 16:55'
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

Evidencia: medido 2026-10-01. blueprint/iam/user.aurora.yaml declara forgot-password y reset-password como additionalApis, pero los handlers devuelven true sin lógica (iam-forgot-password-user.handler.ts) y los controladores llevan @Auth('iam.user.update'), inaccesibles sin sesión. Existen la plantilla forgot-password.mjml y @nestjs-modules/mailer. Legacy: aurora/frontend/src/app/modules/auth/forgot-password y reset-password.

Hecho cuando: un usuario sin sesión pide el enlace por email y fija una contraseña nueva. Diseño de referencia: PasswordResetService de @nestjs/authentication (sin añadir la dependencia).

Test command: pnpm --filter aurora-back test src/@app/iam/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un usuario sin sesión solicita el enlace y recibe un email con un token de un solo uso y caducidad corta
- [x] #2 La respuesta a la solicitud es idéntica y tarda lo mismo exista o no el email
- [x] #3 Se guarda solo el hash del token; un token usado, caducado o sustituido se rechaza con error i18n
- [x] #4 Al fijar la contraseña nueva se anulan los demás enlaces y se revocan los tokens y sesiones de la cuenta
- [x] #5 El frontend incluye las pantallas de solicitud y de nueva contraseña, enlazadas desde el login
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
Evidencia de los criterios (rama task/T-230, change archivado 2026-10-04-add-iam-password-reset):
- CA1: POST iam/user/forgot-password público; token randomBytes(32) base64url, caduca a 60 min (IAM_PASSWORD_RESET_TOKEN_TTL_MINUTES) y se consume una vez (consumePasswordResetToken). e2e password-reset 12/12 (envío capturado, uso único, uso concurrente).
- CA2: siempre 200 true y el mismo trabajo síncrono (un token, un hash, un UPDATE); correo sin esperar. Spec del handler (it.each existente/desconocido) + e2e. BR-IAM-USER-007.
- CA3: rememberToken guarda solo el SHA-256; usado, caducado o sustituido → 400 iam.error.invalidPasswordResetToken (claves en back y front). e2e + contrato iam-self-service-i18n. BR-IAM-USER-006.
- CA4: un enlace vivo por usuario (el reset lo borra); revocación por IAM_ACCOUNT_SESSION_REVOKER; además desbloquea la cuenta. e2e (access, refresh y sesión hub revocados). BR-IAM-USER-008.
- CA5: pantallas /auth/forgot-password y /auth/reset-password/:token, enlazadas desde el login. 57 tests de front en verde, build OK.
Puertas: conformidad con la spec OK, /security-review sin hallazgos, judgment-day APPROVED.

PR: https://github.com/avvale/aurora-catalyst/pull/394

## Registro de ejecución

- **Modo:** supervisada — etiqueta mode:supervised (tier:complex, path:sdd); SDD en modo interactivo
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 0 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #394
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-04 16:55
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
