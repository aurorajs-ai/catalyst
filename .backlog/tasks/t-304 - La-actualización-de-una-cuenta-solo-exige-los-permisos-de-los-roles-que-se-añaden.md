---
id: T-304
title: >-
  La actualización de una cuenta solo exige los permisos de los roles que se
  añaden
status: Done
assignee: []
created_date: '2026-10-21 08:07'
updated_date: '2026-10-21 09:30'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:iam'
milestone: m-25
dependencies: []
priority: high
type: bug
ordinal: 175001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al actualizar una cuenta, la comprobación contra la escalada de privilegios exige que quien llama tenga TODOS los permisos de los roles finales de la cuenta, aunque no añada ninguno. El formulario de cuenta siempre envía roleIds, así que un Manager no puede editar nada (ni nombre ni contraseña) de una cuenta con un rol que tenga permisos que él no tiene.

Evidencia: tradichem-pp-aurora, quality, 2026-10-21: TECNICO1 (rol Production Planning Manager) recibe «Insufficient permissions to update account with these roles» al editar operarios; el rol Operator tiene 7 permisos que el Manager no tiene. Código: iam-update-account-by-id.handler.ts:161-171 y :222-231 (Arr.contained sobre los permisos de todos los roles del payload). La comprobación de tenants del mismo handler (BR-IAM-ACCOUNT-015) ya juzga solo la ampliación.

Hecho cuando: la actualización de una cuenta exige al llamante solo los permisos de los roles que se AÑADEN respecto a los que la cuenta ya tiene.

Test command: pnpm --filter aurora-back test src/@app/iam/account/application/update/

Files to touch:
- backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts
- blueprint/iam/business-rules/account.md
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Actualizar una cuenta sin cambiar sus roles (roleIds igual al conjunto actual) no exige al llamante ningún permiso de esos roles
- [x] #2 Quitar roles de una cuenta no exige al llamante los permisos de los roles que quedan ni de los que se quitan
- [x] #3 Añadir un rol exige que el llamante tenga todos los permisos de los roles añadidos; si le falta uno, se rechaza con iam.error.insufficientPermissions
- [x] #4 Un llamante con SUDO sigue pudiendo asignar cualquier rol
- [x] #5 dPermissions de la cuenta se sigue recalculando desde el conjunto final de roles
- [x] #6 Una regla de negocio nueva en blueprint/iam/business-rules/account.md describe la comprobación por ampliación, y el handler la cita con @rule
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
Evidencia de los criterios (rama task/T-304):
- #1: handler.ts:179-186 (roles añadidos = roles pedidos que no están en existing.roles) y :243; test «allows a caller without SUDO to resend the current roles even if they hold none of their permissions».
- #2: handler.ts:184-186; test «allows a caller without SUDO to remove a role without holding the permissions of the kept or removed roles».
- #3: handler.ts:240-250; tests «rejects a caller without SUDO adding a role with a permission they do not hold, even next to kept roles» y «rejects when caller without SUDO updates roles to permissions they do not hold».
- #4: handler.ts:242; test «allows a SUDO caller to add a role with permissions they do not hold».
- #5: handler.ts:177 y :312-314; los tests nuevos comprueban dPermissions del conjunto final.
- #6: BR-IAM-ACCOUNT-017 en blueprint/iam/business-rules/account.md; @rule en handler.ts:70.
- DoD: 63/63 tests con el comando declarado; Prettier y hr:lint-barrels sin violaciones bloqueantes en los ficheros staged (el aviso HR-BARRELS-005 de la línea 17 del spec es anterior); br:validate 0 errores; test:packager 363/363.
- Revisión: /security-review sin hallazgos ≥ 8; judgment-day con dos jueces, criterios 1-6 presentes; /code-review medium. Corregido el texto de la regla (no es simétrica con la de tenants). El hueco previo «un llamante sin SUDO edita una cuenta SUDO» va a T-305 por decisión del dueño.

## Registro de ejecución

- **Modo:** supervisada — trabajada en sesión interactiva con /task T-304
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #509
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-21 09:30
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
