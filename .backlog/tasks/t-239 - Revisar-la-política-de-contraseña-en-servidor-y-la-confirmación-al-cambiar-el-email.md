---
id: T-239
title: >-
  Revisar la política de contraseña en servidor y la confirmación al cambiar el
  email
status: Done
assignee: []
created_date: '2026-10-03 17:58'
updated_date: '2026-10-18 20:47'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:iam'
milestone: m-25
dependencies: []
references:
  - T-229
priority: low
type: task
ordinal: 110001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: dos decisiones de seguridad quedaron abiertas en T-229. El servidor no exige una longitud mínima de contraseña (ni en el perfil ni en la administración); solo la valida el formulario del cliente. Y cambiar el email desde el perfil no pide otra vez la contraseña actual.

Evidencia: revisión de seguridad de T-229 (tarea 15.1 del cambio add-iam-account-self-service-profile, 2026-10-03): ambos puntos se registraron como decisiones de diseño, no como defectos. El cambio de contraseña sí exige la contraseña actual.

Hecho cuando: el propietario decide cada punto y, si procede, el servidor aplica la política elegida en todas las rutas de escritura de contraseña y el cambio de email exige la confirmación elegida.

Test command: pnpm --filter aurora-back test src/@app/iam/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El propietario decide si el servidor exige una longitud mínima de contraseña y cuál
- [x] #2 Si se exige, todas las rutas que escriben una contraseña (perfil, administración, alta) la rechazan con un error i18n
- [x] #3 El propietario decide si cambiar el email desde el perfil exige la contraseña actual
- [x] #4 Si se exige, el cambio de email sin la contraseña correcta se rechaza con un error i18n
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
Decisión #1 (2026-10-18): el propietario acepta el mínimo actual de 8 caracteres sin clave i18n. Evidencia: el servidor ya lo exige vía PasswordTypeHandler (packages/core-back/src/modules/type-handlers/handlers/password.type-handler.ts:14), invocado por sanitizeRecord (sanitize-record.function.ts:181) en alta (iam-create-user.handler.ts:22, iam-create-users.handler.ts:20), administración y perfil (iam-update-user-by-id.handler.ts:28) y restablecimiento (iam-reset-password-user.handler.ts:47). La premisa de T-229 era incorrecta. #2 sin código: el error queda como texto plano porque el formulario ya valida 8 caracteres antes de enviar.

Decisión #3 (2026-10-18): el propietario exige la contraseña actual para cambiar el email desde el perfil (iam-update-me-account.handler.ts). Solo el email: el username no entra en la decisión.

Implementado en task/T-239 (759da2a26, d5441f25c, 8117a604f). #4: iam-update-me-account.handler.ts:100 exige currentPassword cuando la clave email está presente y difiere de la almacenada (vaciarla cuenta como cambio); sin contraseña → 400 iam.error.currentPasswordRequired; errónea → 400 iam.error.wrongCurrentPassword; nada se escribe. El formulario del perfil pide la contraseña solo si el email cambia (comparación sin mayúsculas). Tests: pnpm --filter aurora-back test src/@app/iam/ → 588 passed; ng test del perfil → 219 passed. Prettier limpio en el diff; hr:lint-barrels sin violaciones blocking. Revisiones: /security-review (1 Low corregido: vaciar el email sin contraseña), judgment-day 1 juez (conformidad a–e PRESENT; 1 hallazgo corregido: mayúsculas), /code-review medium (mismo hallazgo).

## Registro de ejecución

- **Modo:** supervisada — dos decisiones de seguridad del propietario (mode:supervised)
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #476
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-18 20:47
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
