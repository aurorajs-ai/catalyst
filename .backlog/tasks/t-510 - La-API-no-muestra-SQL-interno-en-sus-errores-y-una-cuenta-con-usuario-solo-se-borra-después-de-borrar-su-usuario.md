---
id: T-510
title: >-
  La API no muestra SQL interno en sus errores y una cuenta con usuario solo se
  borra después de borrar su usuario
status: Done
assignee:
  - '@carlos'
created_date: '2026-12-19T18:23:34Z'
updated_date: '2026-12-20T09:11:54Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:iam
milestone: m-25
dependencies: []
references:
  - T-287
priority: medium
type: bug
ordinal: 382001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema:
1. Cuando falla una consulta, la API devuelve al cliente el SQL interno (tabla, columnas y filtro de tenant), también con NODE_ENV=production. Basta una sesión y un id que no sea un uuid.
2. Borrar una cuenta con usuario no debe estar permitido: primero se borra el usuario y después la cuenta (decisión del propietario, 2026-12-19). Hoy `iamDeleteAccountById` falla con un error SQL en vez de un rechazo claro, y no hay forma de borrar el usuario: T-287 retiró `deleteById` de iam/user de REST, GraphQL y UI por no tener consumidor.

Evidencia: revisión de seguridad del 2026-12-19 sobre un proyecto limpio (main 25e96f866): «Failed query: select …» al buscar y filtrar por id, «insert into …» al crear con una relación inexistente y «delete from "iam_account" …» al borrar una cuenta con usuario. `mapUniqueConstraintError` (drizzle-base.repository.ts) solo traduce el error 23505. La FK `iam_user.account_id` no declara onDelete y debe seguir así: sin cascada.

Hecho cuando: ningún error de base de datos llega al cliente con SQL, borrar una cuenta con usuario se rechaza con un mensaje claro y un administrador puede borrar el usuario y después la cuenta.

Test command: pnpm --filter @aurorajs.dev/core-back test src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.spec.ts

Files to touch:
- packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-base.repository.ts
- blueprint/iam/user.module.yaml
- blueprint/iam/business-rules/
- backend/src/@app/iam/account/application/delete/
- backend/src/@app/iam/user/application/delete/
- backend/src/@api/iam/user/
- backend/src/@api/graphql.ts
- frontend/src/app/aurora.types.ts
- frontend/src/app/domains/admin/apps/iam/account/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Un error de base de datos en lectura, creación, actualización o borrado responde con un mensaje genérico, sin SQL, tablas, columnas ni parámetros, por GraphQL y por REST
- [x] #2 El detalle completo del error queda en el registro del servidor, con un identificador que también recibe el cliente
- [x] #3 La violación de unicidad (23505) conserva su respuesta 409 actual con `Errors.UniqueConstraint`
- [x] #4 Un id con formato no válido responde 400 sin llegar a mostrar un error de base de datos
- [x] #5 Borrar una cuenta con usuario se rechaza con un 409 y un mensaje traducido que indica borrar antes el usuario; la cuenta, sus roles, sus tenants y su usuario quedan intactos
- [x] #6 Un administrador puede borrar el usuario de una cuenta y después la cuenta; una cuenta sin usuario se borra directamente
- [x] #7 Borrar un usuario exige su propio permiso, revoca los tokens y sesiones de la cuenta y respeta las mismas protecciones que borrar la cuenta: `managedBy` (BR-IAM-ACCOUNT-014) y cuentas con SUDO (BR-IAM-ACCOUNT-018)
- [x] #8 La FK `iam_user.account_id` sigue sin borrado en cascada
- [x] #9 El panel permite seguir ese orden y muestra el motivo cuando rechaza borrar una cuenta con usuario
- [x] #10 La regla «una cuenta con usuario no se borra hasta borrar su usuario» está en el catálogo de reglas de negocio de iam
- [x] #11 Procesos y reglas de negocio de `iam` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios | actualizados <ids>
- [x] #12 Documentación técnica revisada con `catalyst-docs-from-spec` (tarea y diff) — sin cambios | actualizada <PR de docs>
- [x] #13 Manual de `iam` revisado con `catalyst-user-manual` (tarea, diff y capítulo) — sin cambios | actualizado <capítulos>
- [x] #14 Una cuenta sin usuario es un estado válido, porque hay tipos de cuenta que no lo tienen: borrar el usuario no desactiva la cuenta ni cambia su tipo, sus roles o sus tenants
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Vía directa con plan (formato de doc-14).

Consentimiento de artefacto: el propietario aprobó el 2026-12-20 un filtro global de excepciones de base de datos en packages/core-back, registrado en CoreModule.

1. Declaraciones
- Procesos: iam.grant-access, revisar con /processes:check al cierre.
- Reglas de negocio: mantiene BR-IAM-ACCOUNT-014, 016 y 018; extiende 014 y 018 al borrado del usuario; Nueva: «una cuenta con usuario no se borra hasta borrar su usuario».
- Reglas del harness: COMPLY con HR-BARRELS, HR-CODEGEN-001, HR-PORTS-001 y HR-ARTIFACTS-001.

2. Diseño
- Errores: filtro global frente a envolver en el repositorio. Elegido el filtro: cubre también el SQL fuera del repositorio y deja intacta la causa que leen los traductores de o-auth, file-storage y mailbox. 22P02 responde 400; el resto, 500 genérico. El detalle va al registro con RequestContext.correlationId, que también recibe el cliente. El 409 de 23505 no cambia.
- Borrar cuenta: si tiene usuario, 409 con iam.error.accountHasUser antes de escribir. La FK sigue sin cascada.
- Borrar usuario: se expone por GraphQL y UI (REST sigue retirado, como en iam/account), con el permiso iam.user.delete, las guardas de managedBy y SUDO sobre la cuenta, y la revocación de sesiones. La guarda SUDO se comparte con el borrado de la cuenta.
- Panel: acción «Borrar usuario» en el listado de cuentas, con permiso y confirmación.

3. Pasos, cada uno con su test que falla antes
a) Filtro y registro en CoreModule. b) Guarda de cuenta con usuario. c) Borrado de usuario y API. d) Panel y traducciones. e) e2e en backend/test/acceptance/iam. f) Regla, manual y documentación del paquete. g) Puertas: /security-review, dos jueces ciegos y /code-review. h) Espejo del packager y PR.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia de los criterios (rama task/T-510):

- #1 y #4: e2e backend/test/acceptance/iam/iam-user-delete-and-database-errors.e2e-spec.ts, grupo A (GraphQL y REST); filtro DatabaseExceptionFilter de core-back, registrado en CoreModule.
- #2: el registro guarda código, tabla, restricción, SQL con marcadores y traza, con el correlationId que recibe el cliente. Los valores se omiten a propósito: pueden ser contraseñas, tokens o datos personales.
- #3: misma e2e, caso del 409 Errors.UniqueConstraint.
- #5, #6, #7 y #14: misma e2e, grupo B, y los specs de los dos handlers de borrado. Borrado y revocación van en una sola transacción.
- #8: sin diferencias en *.schema.ts ni en backend/drizzle.
- #9: specs de account-list, account-list-actions-cell y account-form. El formulario admite una cuenta sin usuario.
- #10: BR-IAM-ACCOUNT-024.
- #11: procesos sin cambios; reglas actualizadas: BR-IAM-ACCOUNT-014, 016, 018 y 024 (nueva), BR-IAM-USER-016 y 017.
- #12: pendiente; se cierra tras fusionar la PR.
- #13: actualizado el capítulo account (es y en).

Pruebas: core-back 1362, backend 9486 (2 omitidas), frontend iam 323, e2e 9 y 22, empaquetador y CLI completas.
Revisiones: seguridad, dos jueces ciegos en dos rondas (aprobado) y /code-review medium.

## Registro de ejecución

- **Modo:** supervisada — la tarea toca packages/core-back, que solo se cambia en sesión interactiva
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 2 — revisor: judgment-day
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #920

Criterio 12 (documentación técnica): actualizada en https://github.com/aurorajs-ai/docs/pull/55. Concepto nuevo database-errors y concepto authentication-strategies actualizado, en español e inglés. Build sin errores y 556 enlaces comprobados.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-12-20T09:11:54Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
