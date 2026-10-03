---
id: T-229
title: 'Pantalla de perfil del usuario: datos personales y cambio de contraseña'
status: Done
assignee: []
created_date: '2026-10-01 09:47'
updated_date: '2026-10-03 23:20'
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

Hecho cuando: el usuario edita sus datos y su foto, y cambia su contraseña desde su perfil; el cambio de contraseña exige la actual y revoca todos sus tokens y sesiones (depende de T-227, D4). La cuenta se toma siempre del JWT, nunca del payload.

Test command: pnpm --filter aurora-back test src/@app/iam/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El usuario autenticado ve y edita sus datos personales desde su perfil
- [x] #2 El cambio de contraseña exige la contraseña actual y rechaza una incorrecta con error i18n
- [x] #3 Tras cambiar la contraseña, todos los tokens y sesiones de la cuenta quedan revocados, también la sesión actual, y el usuario vuelve al login
- [x] #4 La operación actúa solo sobre la cuenta del JWT; un id en el payload se ignora
- [x] #5 El usuario sube una foto, la recorta para el avatar y, sin foto, ve sus iniciales sobre un color fijo
- [x] #6 El titular de una cuenta con managedBy edita sus datos desde su perfil; el CRUD de IAM sigue bloqueado para esa cuenta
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
## Evidencia de los criterios de aceptación (2026-10-03, rama task/T-229)

- #1 Ver y editar los datos propios: dialog de perfil (`frontend/.../iam/account/features/account-profile-{dialog,account}.component.ts`), `iamUpdateMeAccount` (`backend/src/@app/iam/account/application/update-me/iam-update-me-account.handler.ts`); tests del dialog y del handler; e2e `iam-account-self-service.e2e-spec.ts` (10/10, ejecutada por el propietario); prueba manual 13.7.
- #2 Contraseña actual obligatoria con error i18n: `change-password-me` handler (verificador del login, cuenta para el bloqueo), clave `iam.error.wrongCurrentPassword` en backend y frontend; spec del handler; e2e «refuses a wrong current password»; test de contrato i18n.
- #3 Revocación total y vuelta al login: `IamUpdateUserByIdHandler` llama a `IAM_ACCOUNT_SESSION_REVOKER`; e2e comprueba access token 401, refresh `invalid_grant` y sesión del hub; el dialog navega a `/sign-out`.
- #4 Solo la cuenta del JWT, id del payload ignorado: `@CurrentAccount()` en los tres handlers, input sin id; e2e «ignores a REST body id»; spec «ignores id, roleIds…».
- #5 Foto, recorte e iniciales: `au-image-cropper` (Cropper.js 2.2, alternativa JPEG), `@aurora/lib/avatar.ts` (iniciales y color determinista con contraste AA), `nav-user.ts`; specs del recortador, avatar y nav-user; prueba manual.
- #6 Cuenta con managedBy editable desde el perfil y CRUD bloqueado: update-me y change-password-me sin la guarda; e2e «lets a managed account edit its own profile» con 409 en `iamUpdateAccountById`.

Revisiones: conformidad 14.1 sin parciales ni ausentes; seguridad 15.1 sin hallazgos confirmados; judgment-day 16.1 APPROVED; /code-review high 16.2 con 3 hallazgos verificados y corregidos (re-juicio limpio).

## Registro de ejecución

- **Modo:** supervisada — tier complex con decisiones de diseño del propietario y prueba manual en el navegador
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 4 — revisor: judgment-day, code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 12 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #393
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-03 07:25
---
Alcance ajustado con el propietario en la sesión de exploración (2026-10-03): revocación total incluida la sesión actual (#3), foto con recorte e iniciales (#5) y edición desde el perfil de cuentas con managedBy (#6). La sincronización del contacto del portal se separa en T-238. Cambio de OpenSpec: add-iam-account-self-service-profile.
---

created: 2026-10-03 23:20
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
