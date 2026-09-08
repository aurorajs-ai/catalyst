---
id: AU-6
title: >-
  Normalizar los diez tipos ENUM nativos de Postgres heredados de Sequelize a
  varchar
status: Done
assignee: []
created_date: '2026-09-07 19:54'
updated_date: '2026-09-08 06:41'
labels:
  - 'tier:complex'
  - 'lane:frontier'
  - 'path:sdd'
  - 'bc:database'
dependencies: []
references:
  - backend/src/database/migrations/drizzle/README.md
priority: medium
type: chore
ordinal: 6000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
La base de datos de desarrollo conserva diez tipos ENUM nativos de Postgres heredados de la era Sequelize que ninguna migration.sql referencia: enum_o_auth_credential_grant_type, enum_o_auth_client_grant_type, enum_iam_account_type, enum_northwind_shipment_status, cuatro enum_sap_integration_*, enum_tools_key_value_type y enum_tools_procedure_type. Drizzle modela esas columnas como varchar desde la baseline 2026-07-05, asi que `db:generate` y `db:check` quedan verdes mientras la base de datos rechaza valores nuevos: durante add-account-impersonation, INSERT grant_type=IMPERSONATION fallo con "invalid input value for enum" y hubo que parchear a mano con ALTER TYPE ADD VALUE en la migration del change. Cualquier change que amplie un enumOptions de un YAML cuya columna sea enum nativo en la base de datos falla SOLO en runtime. La limitacion esta documentada en backend/src/database/migrations/drizzle/README.md.

Objetivo: que las diez columnas sean varchar en la base de datos, como Drizzle ya declara, con una migracion por bounded context (o-auth, iam, northwind, sap-integration, tools) que convierta el tipo de columna preservando los valores y elimine el tipo ENUM huerfano, sin tocar los YAML ni el codigo generado. Esta tarea es Complex: el diseno SDD debe decidir el orden, la estrategia de ALTER COLUMN ... TYPE varchar USING, y descomponer en subtareas por bounded context. La aplicacion de las migraciones en la base de datos compartida la hace una persona al mergear.

Test command: pnpm --filter aurora-back test drizzle

Files to touch:
- backend/src/database/migrations/drizzle/
- backend/src/@app/o-auth/
- backend/src/@app/iam/
- backend/src/@app/northwind/
- backend/src/@app/sap-integration/
- backend/src/@app/tools/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Existe un change OpenSpec con proposal, design, specs y tasks que enumera las diez columnas y su estrategia de conversion
- [x] #2 Hay una subtarea por bounded context afectado, cada una con sus ficheros, su comando de test y sus criterios
- [x] #3 Ninguna migration nueva depende de un tipo ENUM nativo y el drift check de esquema sigue en verde
- [x] #4 El README de migraciones deja de describir los enums nativos como limitacion pendiente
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
Ruta SDD (path:sdd), modo Automatico. FASE 1 (esta tarea): change OpenSpec 'normalize-legacy-native-enums' con proposal + specs (delta de schema-migration-workflow) + design + tasks; README de migraciones documentado; cinco subtareas encadenadas, una por bounded context. FASE 2 (subtareas): cada una escribe su migration.sql a mano en backend/src/database/migrations/drizzle/ con guarda DO $$ por tipo real de columna (pg_type.typtype='e'), ALTER COLUMN ... TYPE varchar USING ...::text y DROP TYPE sin CASCADE, mas su snapshot.json copiado del anterior con id nuevo y prevIds reencadenado. Orden serial obligatorio por la cadena de snapshots: tools -> northwind -> sap-integration -> iam -> o-auth (de menor a mayor coste de lock). No se tocan YAML ni codigo generado: el modelo Drizzle ya declara varchar.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
EVIDENCIA POR CRITERIO

AC1 - Change OpenSpec completo. openspec/changes/normalize-legacy-native-enums/ con proposal.md, design.md, specs/schema-migration-workflow/spec.md (delta con 3 requisitos ADDED y 7 escenarios) y tasks.md. 'openspec status' reporta 4/4 artefactos; 'openspec validate normalize-legacy-native-enums --strict' devuelve 'is valid'. El inventario de las diez columnas esta en design.md, seccion Context: nueve verificadas contra el codigo (tabla, columna, tipo ENUM y default del modelo) y la decima marcada como pendiente de descubrir. La estrategia de conversion es design.md D4: guarda DO por pg_type.typtype = 'e' (el tipo REAL de la columna, no su nombre) cualificada por nspname = 'public', DROP DEFAULT, ALTER COLUMN TYPE varchar USING col::text, reposicion del unico default que declara el modelo, y DROP TYPE IF EXISTS sin CASCADE.

AC2 - Cinco subtareas, una por bounded context, encadenadas: AU-6.1 tools (frontier, establece el patron), AU-6.2 northwind (local, depende de 6.1), AU-6.3 sap-integration (frontier, depende de 6.2, incluye el descubrimiento del cuarto tipo), AU-6.4 iam (local, depende de 6.3), AU-6.5 o-auth (frontier, depende de 6.4, cierra el README y pasa security-review). Cada una lleva sus ficheros, su comando de test 'pnpm --filter aurora-back test drizzle' y entre 4 y 6 criterios de aceptacion. El encadenamiento NO es cosmetico: la cadena de snapshot.json (id / prevIds) impide ejecutarlas en paralelo, y el orden tools -> northwind -> sap-integration -> iam -> o-auth va de menor a mayor coste de lock (design.md D6).

AC3 - Esta tarea no anade ninguna migration.sql: el diff son los cuatro artefactos OpenSpec mas la seccion nueva del README. Por tanto ninguna migracion nueva depende de un tipo ENUM nativo. El requisito queda ademas codificado en el delta spec ('Ninguna migracion nueva depende de un tipo ENUM nativo') y como criterio en las cinco subtareas. Sobre el drift: no se ha tocado ningun *.schema.ts ni ningun *.aurora.yaml, asi que el modelo que db:check compara contra el snapshot es identico al de main. Verificacion ejecutada: 'pnpm --filter aurora-back test drizzle' -> 4 suites, 43 tests, todo en verde (aurora-drizzle-schema, drizzle-migrations.module, dashboard-drizzle-layout.schema). LIMITE HONESTO: 'pnpm db:check' no se ha podido ejecutar, la sandbox del despacho deniega ese comando; queda como criterio de aceptacion en las cinco subtareas, que si anaden migraciones.

AC4 - backend/src/database/migrations/drizzle/README.md gana la seccion 'Tipos ENUM nativos heredados de Sequelize': tabla de las diez columnas, mecanismo de reconciliacion (una migracion por BC con guarda por tipo real y snapshot encadenado), consulta de catalogo para saber si una BD ya esta convertida (cero filas = reconciliada), y la regla hacia adelante de que ninguna migration.sql nueva puede crear un tipo ENUM ni anadirle un valor. LIMITE HONESTO: el README documenta el procedimiento y la regla, no puede afirmar todavia que la divergencia haya desaparecido, porque las conversiones las escriben las subtareas. La RETIRADA de esa seccion es la tarea 7.1 del change y un criterio de aceptacion de AU-6.5.

PUERTA DE SEGURIDAD - No dispara sobre este diff. Los ficheros tocados son documentacion y artefactos de planificacion: ningun guard, ningun @Auth, ningun endpoint, ningun secreto, ninguna query. La conversion SI alcanzara la superficie de seguridad (o_auth_credential.grant_type, o_auth_client.grant_type, iam_account.type), y por eso security-review esta como tarea 8.2 del change y como criterio de aceptacion de AU-6.5.

PUERTA DE CALIDAD - Sin TDD ni judgment-day en esta fase: no se ha escrito una sola linea de logica. El diff son artefactos de planificacion y un documento. SPEC CONFORMITY, security-review y judgment-day estan secuenciados en tasks.md como tareas 8.1, 8.2 y 8.3, sobre el diff acumulado de las subtareas.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-07 20:37
---
needs-guidance
Rama: task/AU-6
Log: .backlog/.dispatch/AU-6/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-07 20:45
---
Split reviewed and approved by the person (2026-09-07): five subtasks by bounded context, chained by snapshot prevIds. AU-6.2 and AU-6.4 relabelled lane:frontier (the local lane accepts Minor only). Subtasks will be queued in order; the parent is re-queued at the end to open its PR to main.
---

created: 2026-09-07 23:47
---
Las cinco subtareas AU-6.1..AU-6.5 estan en Done y sus PRs mergeadas en task/AU-6: las diez columnas ya tienen su migracion en la rama. Trabajo que queda en este intento, y SOLO este: (1) verifica la cadena completa en la rama con pnpm --filter aurora-back db:check y con el comando de test declarado; (2) marca en openspec/changes/normalize-legacy-native-enums/tasks.md las tareas ya cumplidas por las subtareas, con evidencia (carpeta y PR), y deja sin marcar lo que no este hecho; (3) escribe en las notas de la tarea el resumen final de la cadena (cinco carpetas, orden, prevIds, el cuarto tipo huerfano de sap-integration). NO crees ninguna migracion nueva, NO toques aurora.yaml ni schema.ts ni ficheros generados, NO archives el change (lo hace una persona con /opsx:archive tras el merge a main). El cierre abrira la PR de task/AU-6 a main. Ejecuta cada comando solo y completo, sin tuberias ni && ni asignaciones delante.
---

created: 2026-09-08 06:41
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
