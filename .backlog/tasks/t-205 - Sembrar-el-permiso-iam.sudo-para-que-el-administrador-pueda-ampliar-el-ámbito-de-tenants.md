---
id: T-205
title: >-
  Sembrar el permiso iam.sudo para que el administrador pueda ampliar el ámbito
  de tenants
status: Done
assignee: []
created_date: '2026-09-26 07:53'
updated_date: '2026-09-26 09:06'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'mode:supervised'
  - 'bc:iam'
dependencies: []
references:
  - T-201
priority: medium
type: bug
ordinal: 80001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: ninguna cuenta puede ampliar el ámbito de tenants. La protección de escalado de IAM solo se salta con `iam.sudo` (`IamPermissions.SUDO`), y ese permiso no existe en ninguna semilla. El administrador inicial arranca con `tenantIds: []` y `hasAddChildTenants: false`. Resultado: nadie puede activar «añadir tenants hijos» ni asignarse un tenant nuevo sin tocar la base de datos a mano.

Evidencia: sesión de T-201 (2026-09-26). En la base de datos de desarrollo, `iamUpdateAccountById` respondió 409 `iam.error.insufficientTenantScope` al activar `hasAddChildTenants` y al añadir un tenant (`iam-update-account-by-id.handler.ts:241`). La cuenta tenía `aurora.sudo`, un nombre antiguo que ningún código comprueba. `git grep "iam\.sudo"` solo encuentra la constante, un test y `blueprint/iam/CONTEXT.md`. `iam-shared.types.ts:14-17` documenta que no se siembra por decisión.

Hecho cuando: `iam.sudo` se siembra desde el YAML de `blueprint/iam`, así que el seeder de bootstrap lo asigna al rol de administrador; la plantilla del CLI genera lo mismo y el comentario de `iam-shared.types.ts` describe el estado nuevo.

Decisión ya tomada por el dueño: sembrar `iam.sudo` por defecto (invierte la decisión documentada). Consecuencia aceptada: el administrador de cada proyecto generado recibe SUDO. Es un cambio del contrato de generación del CLI.

Test command: pnpm --filter aurora-back test src/@app/iam/

Files to touch:
- blueprint/iam/
- backend/src/@app/iam/iam.seed.ts
- backend/src/@app/iam/shared/iam-shared.types.ts
- packages/cli/src/templates/backend/packages/iam/src/@app/iam/iam.seed.ts
- packages/cli/src/templates/backend/packages/iam/src/@app/iam/shared/iam-shared.types.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 iam.sudo aparece en iam.seed.ts y sobrevive a una regeneración (el YAML no tiene clave para un permiso no CRUD; el dueño eligió la entrada escrita a mano)
- [x] #2 El seeder de bootstrap asigna iam.sudo al rol de administrador en un arranque limpio
- [x] #3 Una cuenta con iam.sudo puede activar hasAddChildTenants y añadirse un tenant fuera de su ámbito
- [x] #4 La plantilla del CLI genera el mismo seed y el comentario de iam-shared.types.ts describe el estado actual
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
Criterio 1 reescrito con el dueño (opción A): addSeedPermissions (code-writer.ts:216-297) solo emite las seis acciones CRUD por módulo y ningún tipo del CLI ni el JSON Schema admite un permiso propio. La entrada se escribe a mano en iam.seed.ts, igual que oAuth.credential.impersonalize en o-auth.seed.ts; la regeneración solo añade bloques de módulo y el fichero está en AVOID_OVERWRITING_FILES (config.ts:45-47).

Evidencia: #1 iam.seed.ts:22-29, id uuidv5 comprobado con el mismo espacio de nombres que iam.access. #2 iam-bootstrap.seeder.ts:276-321 adjunta todas las filas de permisos al rol de arranque; el arranque del worktree insertó la fila iam.sudo (b2c358d9-...) en la base de datos de desarrollo. No se ejecutó un arranque sobre base de datos vacía. #3 guardas SUDO en iam-create-account.handler.ts:145,160,178 e iam-update-account-by-id.handler.ts:202,233,250, cubiertas por los specs existentes (create spec :432, update spec :360). #4 las dos copias de la plantilla son idénticas a las del backend (cmp).

Base de datos de desarrollo: la cuenta de administrador de arranque no existe y hay otras cuentas, así que el seeder sale antes de reconciliar («system already initialized»). El rol Administrator de desarrollo (99b06044-...) no es el rol de arranque. Hay que asignarle iam.sudo a mano desde el panel de IAM.

Revisión: juez ciego con conformidad 4/4; revisión de seguridad sin hallazgos explotables en un proyecto por defecto. Tests: pnpm --filter aurora-back test src/@app/iam/ → 19 ficheros, 164 tests OK. Prettier OK; lint de barrels sin avisos en los ficheros tocados (55 avisos previos en main).

PR: https://github.com/avvale/aurora-catalyst/pull/329

## Registro de ejecución

- **Modo:** supervisada — desconocido
- **Resultado del intento 1:** desconocido
- **Rondas de corrección:** desconocido — revisor: desconocido
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** desconocido — tipo: desconocido
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #329
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-26 09:06
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
