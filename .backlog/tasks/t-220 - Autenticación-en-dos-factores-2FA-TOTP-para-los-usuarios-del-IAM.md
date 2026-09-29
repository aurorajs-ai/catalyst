---
id: T-220
title: Autenticación en dos factores (2FA TOTP) para los usuarios del IAM
status: To Do
assignee: []
created_date: '2026-09-29 10:46'
updated_date: '2026-09-29 12:06'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'mode:supervised'
  - 'bc:iam'
milestone: m-25
dependencies:
  - T-175
priority: medium
type: feature
ordinal: 92001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: IamUser declara isTwoFactorAuthenticationEnabled y twoFactorAuthenticationSecret, pero ningún flujo los usa. Un usuario con el 2FA activado entra solo con la contraseña.

Evidencia: medido 2026-09-29. Las columnas existen en backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.schema.ts (BR-IAM-USER-001), y ni backend/src/@app/o-auth/ ni el login del frontend leen estos campos.

Hecho cuando: un usuario puede activar el 2FA con una app TOTP, y el login exige el código cuando el 2FA está activado.

Decisiones abiertas para /opsx:explore: activación por usuario o exigida por rol; códigos de recuperación; librería TOTP o node:crypto (una dependencia nueva toca package.json y obliga a sesión supervisada); desactivación y reinicio del 2FA por un administrador.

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
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
