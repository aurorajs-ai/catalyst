---
id: T-205
title: >-
  Sembrar el permiso iam.sudo para que el administrador pueda ampliar el ámbito
  de tenants
status: In Progress
assignee: []
created_date: '2026-09-26 07:53'
updated_date: '2026-09-26 07:54'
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

Evidencia: sesión de T-201 (2026-09-26). En la base de datos de desarrollo, `iamUpdateAccountById` respondió 409 `iam.error.insufficientTenantScope` al activar `hasAddChildTenants` y al añadir un tenant (`iam-update-account-by-id.handler.ts:241`). La cuenta tenía `aurora.sudo`, un nombre antiguo que ningún código comprueba. `git grep "iam\.sudo"` solo encuentra la constante, un test y `cliter/iam/CONTEXT.md`. `iam-shared.types.ts:14-17` documenta que no se siembra por decisión.

Hecho cuando: `iam.sudo` se siembra desde el YAML de `cliter/iam`, así que el seeder de bootstrap lo asigna al rol de administrador; la plantilla del CLI genera lo mismo y el comentario de `iam-shared.types.ts` describe el estado nuevo.

Decisión ya tomada por el dueño: sembrar `iam.sudo` por defecto (invierte la decisión documentada). Consecuencia aceptada: el administrador de cada proyecto generado recibe SUDO. Es un cambio del contrato de generación del CLI.

Test command: pnpm --filter aurora-back test src/@app/iam/

Files to touch:
- cliter/iam/
- backend/src/@app/iam/iam.seed.ts
- backend/src/@app/iam/shared/iam-shared.types.ts
- packages/cli/src/templates/backend/packages/iam/src/@app/iam/iam.seed.ts
- packages/cli/src/templates/backend/packages/iam/src/@app/iam/shared/iam-shared.types.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 iam.sudo está declarado en cliter/iam y aparece en iam.seed.ts tras regenerar
- [ ] #2 El seeder de bootstrap asigna iam.sudo al rol de administrador en un arranque limpio
- [ ] #3 Una cuenta con iam.sudo puede activar hasAddChildTenants y añadirse un tenant fuera de su ámbito
- [ ] #4 La plantilla del CLI genera el mismo seed y el comentario de iam-shared.types.ts describe el estado actual
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
