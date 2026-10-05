---
id: T-220
title: Autenticación en dos factores (2FA TOTP) para los usuarios del IAM
status: Done
assignee: []
created_date: '2026-09-29 10:46'
updated_date: '2026-10-05 21:30'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:iam'
milestone: m-25
dependencies:
  - T-175
  - T-228
priority: medium
type: feature
ordinal: 92001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: IamUser declara isTwoFactorAuthenticationEnabled y twoFactorAuthenticationSecret, pero ningún flujo los usa. Un usuario con el 2FA activado entra solo con la contraseña.

Evidencia: medido 2026-09-29. Las columnas existen en backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.schema.ts (BR-IAM-USER-001), y ni backend/src/@app/o-auth/ ni el login del frontend leen estos campos.

Decidido 2026-10-01: TOTP con node:crypto, sin dependencia nueva. Diseño de referencia: MfaService de @nestjs/authentication (protección contra reutilización del código, bloqueo tras fallos, códigos de recuperación con hash, secreto cifrado). El paquete no se añade: es v0.0.1 y no exporta otp.util ni SecretCipher. El paso TOTP vive en el punto único previo a hub_session que define T-228. Se permiten cambios de esquema. Una variable del .env del backend activa la capacidad; el backend es la única fuente del flag.

Decisiones abiertas para /opsx:explore: activación por usuario o exigida por rol; desactivación y reinicio del 2FA por un administrador.

Hecho cuando: con la capacidad activa, un usuario puede activar el 2FA con una app TOTP, y el login exige el código cuando lo tiene activado.

Test command: pnpm --filter aurora-back test src/@app/o-auth/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un usuario autenticado puede generar su secreto TOTP, verlo como QR y activar el 2FA tras validar un primer código
- [x] #2 Con el 2FA activado, el login exige un código TOTP válido además de la contraseña; sin él no se emite token
- [x] #3 Un código TOTP inválido o caducado se rechaza con un error i18n visible en el login
- [x] #4 El secreto TOTP nunca sale por la API (BR-IAM-USER-001 sigue en vigor)
- [x] #5 Con el 2FA desactivado, el login se comporta igual que hoy
- [x] #6 El frontend incluye la pantalla de activación y el paso del código en el login
- [x] #7 Una variable del .env del backend activa o desactiva la capacidad de 2FA; desactivada, la SPA no muestra la activación y el login no pide código
- [x] #8 El secreto TOTP se guarda cifrado y un código ya usado no se acepta dos veces
- [x] #9 Tras N códigos fallidos el paso TOTP se bloquea temporalmente
- [x] #10 El usuario obtiene códigos de recuperación de un solo uso, guardados como hash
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
Evidencia de los criterios de aceptación (change OpenSpec `add-iam-two-factor-totp`, rama `task/T-220`; e2e `SI` = `backend/test/acceptance/o-auth/two-factor-sign-in.e2e-spec.ts`, `SS` = `backend/test/acceptance/iam/two-factor-self-service.e2e-spec.ts`; verde sobre la rama integrada con main el 2026-10-05: 3845 unit back, 58 e2e 2FA, 2533 front):

- #1 Alta con QR y primer código: `SS` «walks enroll -> activate -> regenerate -> disable…»; componente `two-factor-enrollment` (spec: QR desde la URI otpauth); sección 2FA del perfil (`account-profile-two-factor.component.spec.ts`). Probado en navegador con app TOTP real.
- #2 Login exige código: `SI` «answers a two-factor user with 200 { step: totp, challenge } and creates no cookie and no session» y «a valid code ends in the session cookie…»; `login-form.spec.ts` paso de código. Probado en navegador.
- #3 Código inválido/caducado con error i18n visible: `SI` «a wrong code is invalid_code…», «an expired challenge is invalid_challenge…»; `login-form.spec.ts` «renders ChallengeExpired, not the password-required error…». Probado en navegador («El código no es válido…»).
- #4 El secreto nunca sale por la API: `SS` «never appears in REST find-by-id, REST paginate, GraphQL paginate or the nested account.user», «refuses a where on the secret with 403…»; `user-sensitive-fields-masking.e2e-spec.ts`. BR-IAM-USER-001 se deroga por una sucesora (cifrado en reposo, sigue enmascarado).
- #5 Sin 2FA el login no cambia: `SI` «leaves a user without two-factor unchanged: 204 and the session cookie»; `o-auth-sign-in.controller.spec.ts`.
- #6 Pantalla de activación y paso del código: sección «2FA» del diálogo de perfil y pasos del login (código y alta forzada) con el OTP de Spartan.
- #7 Variable .env activa/desactiva: `IAM_TWO_FACTOR_ENABLED` (única lectura en `iam-is-two-factor-available.function.ts`); `SI` «ignores a user flagged with two-factor…», «ignores the forced policy…»; `SS` «with the capability off the status says so…»; `account-profile-dialog.component.spec.ts` oculta la entrada 2FA.
- #8 Secreto cifrado y código no reutilizable: `SS` ciphertext + descifrado; `SI` «a code of a time step already used is refused…», «two parallel submissions of one valid code… create exactly one session» (SELECT … FOR UPDATE, probado por mutación).
- #9 Bloqueo tras N fallos: `SI` «five wrong codes lock the step…», «leaves the password lockout untouched…»; decision spec con los cinco puntos de verificación (probado por mutación).
- #10 Códigos de recuperación de un solo uso con hash: `SI` «a recovery code opens the session once and is refused the second time»; `SS` solo digests SHA-256 en BD.

Puertas: spec conformity (fresh context) conforme tras cerrar 4 huecos de test; /security-review sin hallazgos; judgment-day dos jueces APPROVED (2 WARNING verificados y corregidos) + juez de los cambios de UI posteriores APPROVED; /code-review high no aplica (sin cambios en packages/).

PR abierta: https://github.com/avvale/aurora-catalyst/pull/406 (rama task/T-220, integrada con main el 2026-10-05).

## Registro de ejecución

- **Modo:** supervisada — tarea mode:supervised, tier:complex con decisiones de diseño abiertas resueltas con el humano en /opsx:explore
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 8 — tipo: otra
- **Fallos de entorno:** cuota
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #406
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-05 21:30
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
