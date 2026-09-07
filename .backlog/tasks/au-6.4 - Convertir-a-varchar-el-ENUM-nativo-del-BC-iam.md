---
id: AU-6.4
title: Convertir a varchar el ENUM nativo del BC iam
status: Queued
assignee: []
created_date: '2026-09-07 20:34'
updated_date: '2026-09-07 23:17'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:iam'
dependencies:
  - AU-6.3
parent_task_id: AU-6
priority: medium
type: chore
ordinal: 10000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Cuarta migracion de la cadena del change OpenSpec openspec/changes/normalize-legacy-native-enums. Lee design.md D2 y D4, y copia el patron exacto que dejo AU-6.1 (carpeta backend/src/database/migrations/drizzle/20260907223122_normalize-tools-native-enums): repeticion mecanica sobre una sola columna.

Convierte a varchar iam_account.type, hoy del tipo ENUM nativo enum_iam_account_type en toda BD heredada de Sequelize, mientras iam-drizzle-account.schema.ts ya la declara varchar sin longitud. La columna no lleva default en el modelo.

Crea la carpeta de migracion CON LA HERRAMIENTA, nunca a mano: ejecuta pnpm --filter aurora-back db:generate --name normalize-iam-native-enums --custom. Ese comando crea backend/src/database/migrations/drizzle/TIMESTAMP_normalize-iam-native-enums/ con un snapshot.json ya encadenado a la carpeta de AU-6.3 (id nuevo, prevIds del anterior, ddl identico) y un migration.sql vacio. NO copies ni escribas snapshot.json a mano: pesa 432 KB y una copia via Read/Write sale truncada. Escribe el SQL SOLO en el migration.sql generado. El orden de la cadena es obligatorio.

El SQL: guarda por pg_type.typtype igual a e, cualificada por nspname igual a public; ALTER COLUMN TYPE varchar con USING a texto; DROP TYPE IF EXISTS sin CASCADE.

iam_account es una tabla de cuentas, no un log: el lock ACCESS EXCLUSIVE del cambio de tipo es corto, pero bloquea el login mientras dura. Indica ese detalle en las notas de la tarea (el dispatcher las lleva al cuerpo del PR).

Verifica con pnpm --filter aurora-back db:check (debe terminar sin drift) y con el comando de test declarado. Ejecuta cada comando de shell solo y completo, sin tuberias, sin && ni asignaciones de variables delante: las reglas de permisos evaluan cada segmento por separado.

NO toques ningun aurora.yaml, ningun schema.ts ni ningun fichero generado. NO ejecutes DDL contra ninguna base de datos compartida; la aplica una persona al mergear.

Files to touch:
- backend/src/database/migrations/drizzle/

Test command: pnpm --filter aurora-back test drizzle
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Existe la carpeta de migracion con migration.sql y snapshot.json, y el snapshot encadena con prevIds al id del snapshot de AU-6.3
- [ ] #2 El migration.sql convierte iam_account.type con guarda por el tipo real de la columna, cualificada por public, y elimina enum_iam_account_type con DROP TYPE IF EXISTS sin CASCADE
- [ ] #3 pnpm db:check termina con exit 0
- [ ] #4 pnpm --filter aurora-back test drizzle pasa en verde
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
