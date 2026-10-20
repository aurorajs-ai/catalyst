---
id: T-295
title: Copiar e importar los permisos de un rol por el portapapeles
status: Done
assignee: []
created_date: '2026-10-19 23:18'
updated_date: '2026-10-20 16:31'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:headless'
  - 'bc:iam'
milestone: m-28
dependencies: []
references:
  - >-
    /Users/carlos/Projects/aurora/aurora/frontend/src/app/modules/admin/apps/iam/role/role-list.component.ts
priority: medium
type: feature
ordinal: 166001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: al desplegar un entorno nuevo, los perfiles (roles) hay que rehacerlos a mano, permiso a permiso. El legacy tenía en la lista de roles dos acciones, «Copiar permisos» e «Importar permisos», que llevaban la lista de permisos de un rol a otro (también entre entornos) por el portapapeles. Catalyst no las tiene.

Evidencia: legacy `aurora/frontend/src/app/modules/admin/apps/iam/role/role-list.component.ts:338` (copia los ids como JSON) y `:354-416` (lee el portapapeles, valida UUID, borra los permisos del rol e inserta los nuevos). Los ids de permiso son literales en los seeds, iguales en todos los entornos. El backend ya expone `iamCreatePermissionsRoles` e `iamDeletePermissionsRoles`. Defecto del legacy a no copiar: borrar e insertar son dos peticiones; si la segunda falla, el rol queda sin permisos. Origen: despliegue de tradichem-pp-aurora en Coolify (2026-10-20).

Hecho cuando: desde la lista de roles se copian los permisos de un rol y se importan en otro rol, del mismo entorno o de otro, sin riesgo de dejar el rol vacío.

Test command: pnpm --filter aurora-front test --include=src/app/domains/admin/apps/iam/role/**/*.spec.ts --watch=false

Files to touch:
- frontend/src/app/domains/admin/apps/iam/role/features/
- frontend/public/i18n/iam/es.json
- frontend/public/i18n/iam/en.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 La lista de roles tiene la acción «Copiar permisos», que deja en el portapapeles un JSON con los ids de los permisos del rol y avisa con un toast
- [x] #2 La lista de roles tiene la acción «Importar permisos», que pide confirmación indicando que sustituye los permisos actuales del rol
- [x] #3 La importación rechaza, con un mensaje y sin tocar el rol, un portapapeles que no es un array JSON de UUID
- [x] #4 Si la inserción de los permisos nuevos falla, el rol conserva sus permisos anteriores (nunca queda vacío)
- [x] #5 Un id de permiso que no existe en el entorno de destino no rompe la importación de los demás, y el aviso final lo indica
- [x] #6 Textos en es y en en frontend/public/i18n/iam
- [x] #7 Tests del componente que fallarían si se rompe la validación del portapapeles o el orden insertar/borrar
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de criterios (rama task/T-295):
- #1 Copiar: role-list-actions-cell.component.ts (menú), role-list.component.ts onCopyPermissions (ClipboardItem síncrono + toast PermissionsCopied con count). Test: role-list.component.spec.ts «copies the ids as a JSON array and confirms».
- #2 Importar con confirmación: diálogo #importDialog en role-list.component.ts; texto ImportPermissionsConfirmation (sustituye los permisos actuales).
- #3 Portapapeles inválido: parsePermissionIds (role-permissions-transfer.service.ts) + guarda en onImportPermissions. Tests: «rejects %s» del servicio y tests de onImportPermissions del componente (falla si se quita la guarda, mutación medida).
- #4 Nunca vacío: importPermissions inserta antes de borrar; las lecturas usan errorPolicy 'none' y abortan sin mutar. Tests: «inserts the missing pairs first…», «never deletes when the insert fails», errores de lectura.
- #5 Ids inexistentes: pre-filtro con iamPaginatePermissions (where id in); toast PermissionsImportedWithMissing. Test: «skips ids unknown in this environment…».
- #6 i18n: frontend/public/i18n/iam/{es,en}.json, 10 claves bajo role.
- #7 Tests: 28 en verde (2 ficheros) con el comando de la tarea.
Revisión: /security-review sin hallazgos; judgment-day 1 juez (6 hallazgos verificados y corregidos) + re-juicio resuelto; /code-review medium (hallazgos restantes descartados como INFO: diseño aceptado o sin incidente).

## Registro de ejecución

- **Modo:** supervisada — el usuario la trabajó en sesión con /task T-295
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra (aprobación de las correcciones de la ronda 1)
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #496
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-20 16:31
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
