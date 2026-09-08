---
id: AU-12
title: Las columnas derivadas de IamAccount no deben ser escribibles desde el payload
status: In Progress
assignee: []
created_date: '2026-09-08 11:24'
updated_date: '2026-09-08 11:26'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:iam'
  - 'kind:bug'
  - 'risk:data-loss'
  - 'risk:security'
dependencies: []
references:
  - AU-2
priority: high
type: bug
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Las columnas derivadas de `IamAccount` (`dTenants`, `dApplicationCodes`, `dPermissions`) son escribibles desde el payload de actualizacion. El handler solo las recalcula cuando el cliente envia ademas `tenantIds`; si no lo envia, el spread `{ ...payload }` conserva lo que mando el cliente y `Obj.diffAtomic` lo persiste verbatim.

Medido en AU-2 el 2026-09-08: la cuenta ADMIN tenia 12 elementos `NULL` dentro de `d_tenants`, lo que anulaba entera la respuesta de `iamFindAccountById` por propagacion de no-nulidad (`dTenants: [ID!]!`) y dejaba el formulario de edicion vacio. El seed la crea limpia (`dTenants: []`), asi que la corrupcion vino de una actualizacion posterior.

Las dos capas de validacion existentes miran el CONTENEDOR, nunca el ELEMENTO:
- `ArrayTypeHandler` (packages/core-back) solo comprueba `Array.isArray(value)` y `rules.minLength`. No itera los elementos.
- Drizzle `.notNull()` aplica a la COLUMNA. Postgres permite `NULL` dentro de un `uuid[]` sin un CHECK explicito, y no lo hay.

GraphQL es la unica capa que protege, y solo su transporte: el SDL tipa `dTenants: [ID!]`, asi que rechaza los nulos antes del resolver. REST no valida NADA: el DTO `IamUpdateAccountByIdDto` no lleva un solo decorador de `class-validator`, y no existe ningun `ValidationPipe` registrado en el proyecto.

ANGULO DE SEGURIDAD, no verificado por explotacion. El mismo hueco deja fijar `dPermissions` desde el payload, y ese campo es el que lee el guard de autorizacion (`user.dPermissions.all`). No es escalada desde cero: hace falta permiso de actualizar cuentas para llegar. Pero permite que quien lo tenga se conceda cualquier otro permiso. Por eso esta tarea es prioridad alta y debe pasar `/security-review` antes del PR.

Alcance de esta tarea: cerrar el camino de escritura en el handler, que es lo unico que restaura la invariante "derivado = nunca escribible directamente". La validacion de elementos en `ArrayTypeHandler` (core-back, framework mode) y la validacion de REST con `class-validator` + `ValidationPipe` son cinturones adicionales que afectan a TODO el proyecto, no solo a IAM: si se abordan, van en sus propias tareas.

Test command: pnpm --filter aurora-back test -- iam-update-account-by-id.handler.spec.ts

Files to touch:
- backend/src/@app/iam/account/application/update/iam-update-account-by-id.handler.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Una actualizacion de cuenta que envia dTenants, dApplicationCodes o dPermissions en el payload NO cambia esas columnas
- [ ] #2 Existe un test que falla si el handler vuelve a aceptar una columna derivada del payload
- [ ] #3 Existe un test que cubre el caso concreto medido: payload con dTenants y sin tenantIds
- [ ] #4 El diff ha pasado /security-review y sus hallazgos confirmados estan arreglados
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1) TDD: anadir tests en iam-update-account-by-id.handler.spec.ts que fallan hoy: payload con dTenants/dApplicationCodes/dPermissions sin el trigger de recalculo (sin tenantIds/clientId/roleIds) no debe persistir esas columnas. 2) Fix en el handler: excluir dTenants, dApplicationCodes, dPermissions del payload antes de construir enrichedPayload (nunca copiarlos via spread), solo asignarlos desde los valores computados. 3) Ejecutar el test command declarado. 4) /security-review en fresh context (AC4). 5) /code-review Medium con checklist de conformidad. 6) Marcar los 4 AC con evidencia.
<!-- SECTION:PLAN:END -->
