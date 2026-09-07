---
id: AU-6.4
title: Convertir a varchar el ENUM nativo del BC iam
status: To Do
assignee: []
created_date: '2026-09-07 20:34'
updated_date: '2026-09-07 20:40'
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
Cuarta migracion de la cadena del change OpenSpec openspec/changes/normalize-legacy-native-enums. Lee design.md D2 y D4, y copia el patron exacto que dejo AU-6.1: repeticion mecanica sobre una sola columna.

Convierte a varchar iam_account.type, hoy del tipo ENUM nativo enum_iam_account_type en toda BD heredada de Sequelize, mientras iam-drizzle-account.schema.ts ya la declara varchar sin longitud. La columna no lleva default en el modelo.

Crea la carpeta backend/src/database/migrations/drizzle/TIMESTAMP_normalize-iam-native-enums/ con migration.sql escrito a mano y snapshot.json copiado del de la carpeta de AU-6.3, cambiando SOLO id, que es un uuid nuevo, y prevIds, que pasa a ser el id de aquel. El orden de la cadena es obligatorio.

El SQL: guarda por pg_type.typtype igual a e, cualificada por nspname igual a public; ALTER COLUMN TYPE varchar con USING a texto; DROP TYPE IF EXISTS sin CASCADE.

iam_account es una tabla de cuentas, no un log: el lock ACCESS EXCLUSIVE del cambio de tipo es corto, pero bloquea el login mientras dura. Indica ese detalle en la descripcion del PR.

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
