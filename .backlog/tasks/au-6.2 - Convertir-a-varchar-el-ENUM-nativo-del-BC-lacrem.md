---
id: AU-6.2
title: Convertir a varchar el ENUM nativo del BC lacrem
status: Done
assignee: []
created_date: '2026-09-07 20:34'
updated_date: '2026-09-07 22:56'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:lacrem'
dependencies:
  - AU-6.1
parent_task_id: AU-6
priority: medium
type: chore
ordinal: 8000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Segunda migracion de la cadena del change OpenSpec openspec/changes/normalize-legacy-native-enums. Lee design.md D2 y D4, y copia el patron exacto que dejo AU-6.1 (carpeta backend/src/database/migrations/drizzle/20260907223122_normalize-tools-native-enums): esta subtarea es una repeticion mecanica de ese patron sobre una sola columna.

Convierte a varchar lacrem_shipment.status, que hoy es del tipo ENUM nativo enum_lacrem_shipment_status en toda BD heredada de Sequelize, mientras lacrem-drizzle-shipment.schema.ts ya la declara varchar sin longitud. La columna no lleva default en el modelo.

Crea la carpeta de migracion CON LA HERRAMIENTA, nunca a mano: ejecuta pnpm --filter aurora-back db:generate --name normalize-lacrem-native-enums --custom. Ese comando crea backend/src/database/migrations/drizzle/TIMESTAMP_normalize-lacrem-native-enums/ con un snapshot.json ya encadenado a la carpeta de AU-6.1 (id nuevo, prevIds del anterior, ddl identico) y un migration.sql vacio. NO copies ni escribas snapshot.json a mano: pesa 432 KB y una copia via Read/Write sale truncada. Escribe el SQL SOLO en el migration.sql generado. El orden de la cadena es obligatorio: esta migracion va DESPUES de la de tools, y la herramienta encadena con la ultima carpeta presente en la rama.

El SQL: guarda por pg_type.typtype igual a e, cualificada por nspname igual a public; ALTER COLUMN TYPE varchar con USING a texto; DROP TYPE IF EXISTS sin CASCADE. La guarda pregunta por el tipo REAL de la columna, nunca por el nombre del tipo, para que la migracion sea un no-op limpio sobre una BD ya convertida.

Verifica con pnpm --filter aurora-back db:check (debe terminar sin drift) y con el comando de test declarado. Ejecuta cada comando de shell solo y completo, sin tuberias, sin && ni asignaciones de variables delante: las reglas de permisos evaluan cada segmento por separado.

NO toques ningun aurora.yaml, ningun schema.ts ni ningun fichero generado. NO ejecutes DDL contra ninguna base de datos compartida; la aplica una persona al mergear.

Files to touch:
- backend/src/database/migrations/drizzle/

Test command: pnpm --filter aurora-back test drizzle
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Existe la carpeta de migracion con migration.sql y snapshot.json, y el snapshot encadena con prevIds al id del snapshot de AU-6.1
- [x] #2 El migration.sql convierte lacrem_shipment.status con guarda por el tipo real de la columna, cualificada por public, y elimina enum_lacrem_shipment_status con DROP TYPE IF EXISTS sin CASCADE
- [x] #3 pnpm db:check termina con exit 0
- [x] #4 pnpm --filter aurora-back test drizzle pasa en verde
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
Carpeta backend/src/database/migrations/drizzle/20260907224811_normalize-lacrem-native-enums/ creada con 'pnpm --filter aurora-back db:generate --name normalize-lacrem-native-enums --custom'. snapshot.json: id=e24cce12-5ce8-46cc-8942-644fe1deddee, prevIds=[f943b382-9f55-458a-8424-b38f70460724] (id del snapshot de AU-6.1 tools), sin edicion manual.

migration.sql: bloque DO $$ guarda por pg_type.typtype='e' cualificado por nspname='public', sobre lacrem_shipment.status; ALTER COLUMN TYPE varchar USING status::text (sin default que reponer, el modelo no declara uno); DROP TYPE IF EXISTS public."enum_lacrem_shipment_status" sin CASCADE. Copia exacta del patron de AU-6.1.

'pnpm --filter aurora-back db:check' -> 'Sin drift: *.schema.ts está alineado con el snapshot.' exit 0.

'pnpm --filter aurora-back test drizzle' -> 4 test suites passed, 43 tests passed (aurora-drizzle-schema.spec.ts, drizzle-migrations.module.spec.ts, dashboard-drizzle-layout.schema.spec.ts y otro).
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-07 22:56
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
