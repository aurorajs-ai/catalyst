---
id: T-510
title: >-
  La API no muestra SQL interno en sus errores y se puede borrar una cuenta con
  usuario
status: To Do
assignee: []
created_date: '2026-12-19T18:23:34Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:iam
milestone: m-25
dependencies: []
priority: medium
type: bug
ordinal: 382001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema:
1. Cuando falla una consulta, la API devuelve al cliente el SQL interno (tabla, columnas y filtro de tenant), también con NODE_ENV=production. Basta una sesión y un id que no sea un uuid.
2. `iamDeleteAccountById` falla si la cuenta tiene usuario. Además del fallo funcional, complica las peticiones de supresión de datos.

Evidencia: revisión de seguridad del 2026-12-19 sobre un proyecto limpio (main 25e96f866): «Failed query: select …» al buscar y filtrar por id, «insert into …» al crear con una relación inexistente y «delete from "iam_account" …» al borrar una cuenta con usuario. En el código, `mapUniqueConstraintError` (drizzle-base.repository.ts) solo traduce el error 23505 y devuelve los demás sin cambios. La FK `iam_user.account_id` no declara onDelete; que sea la causa del punto 2 está deducido del código, falta confirmarlo con el error de PostgreSQL.

Hecho cuando: ningún error de base de datos llega al cliente con SQL y un administrador puede borrar una cuenta con usuario.

Test command: pnpm --filter @aurorajs.dev/core-back test src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.spec.ts

Files to touch:
- packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.ts
- blueprint/iam/user.module.yaml
- backend/src/@app/iam/user/infrastructure/drizzle/iam-drizzle-user.schema.ts
- backend/src/database/migrations/drizzle/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un error de base de datos en lectura, creación, actualización o borrado responde con un mensaje genérico, sin SQL, tablas, columnas ni parámetros, por GraphQL y por REST
- [ ] #2 El detalle completo del error queda en el registro del servidor, con un identificador que también recibe el cliente
- [ ] #3 La violación de unicidad (23505) conserva su respuesta 409 actual con `Errors.UniqueConstraint`
- [ ] #4 Un id con formato no válido responde 400 sin llegar a mostrar un error de base de datos
- [ ] #5 La causa del fallo al borrar una cuenta con usuario está confirmada con el error de PostgreSQL
- [ ] #6 Un administrador borra una cuenta con usuario y no quedan filas huérfanas en `iam_user`; las reglas BR-IAM-ACCOUNT-014 y BR-IAM-ACCOUNT-018 se siguen cumpliendo
- [ ] #7 Procesos y reglas de negocio de `iam` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [ ] #8 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [ ] #9 Manual de `iam` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
