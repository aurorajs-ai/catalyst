---
id: T-220
title: Autenticación en dos factores (2FA TOTP) para los usuarios del IAM
status: In Progress
assignee: []
created_date: '2026-09-29 10:46'
updated_date: '2026-10-05 14:13'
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
- [ ] #1 Un usuario autenticado puede generar su secreto TOTP, verlo como QR y activar el 2FA tras validar un primer código
- [ ] #2 Con el 2FA activado, el login exige un código TOTP válido además de la contraseña; sin él no se emite token
- [ ] #3 Un código TOTP inválido o caducado se rechaza con un error i18n visible en el login
- [ ] #4 El secreto TOTP nunca sale por la API (BR-IAM-USER-001 sigue en vigor)
- [ ] #5 Con el 2FA desactivado, el login se comporta igual que hoy
- [ ] #6 El frontend incluye la pantalla de activación y el paso del código en el login
- [ ] #7 Una variable del .env del backend activa o desactiva la capacidad de 2FA; desactivada, la SPA no muestra la activación y el login no pide código
- [ ] #8 El secreto TOTP se guarda cifrado y un código ya usado no se acepta dos veces
- [ ] #9 Tras N códigos fallidos el paso TOTP se bloquea temporalmente
- [ ] #10 El usuario obtiene códigos de recuperación de un solo uso, guardados como hash
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
