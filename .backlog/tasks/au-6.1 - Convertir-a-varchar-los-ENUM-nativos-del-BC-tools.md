---
id: AU-6.1
title: Convertir a varchar los ENUM nativos del BC tools
status: Queued
assignee: []
created_date: '2026-09-07 20:34'
updated_date: '2026-09-07 21:08'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:tools'
dependencies: []
parent_task_id: AU-6
priority: medium
type: chore
ordinal: 7000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Primera migracion de la cadena definida por el change OpenSpec openspec/changes/normalize-legacy-native-enums. Lee proposal.md, design.md y tasks.md ANTES de escribir nada: D2 y D4 gobiernan este trabajo.

Convierte a varchar dos columnas que hoy son ENUM nativo de Postgres en toda BD heredada de Sequelize, mientras su schema.ts ya las declara varchar: tools_key_value.type (tipo enum_tools_key_value_type) y tools_procedure.type (tipo enum_tools_procedure_type). Ninguna de las dos lleva default en el modelo.

Crea la carpeta backend/src/database/migrations/drizzle/TIMESTAMP_normalize-tools-native-enums/ con migration.sql escrito a mano y snapshot.json copiado del de la carpeta inmediatamente anterior, cambiando SOLO id, que es un uuid nuevo, y prevIds, que pasa a ser el id del anterior. El SQL sigue el bloque guardado de design.md D4: la guarda pregunta por pg_type.typtype igual a e, es decir por el tipo REAL de la columna y NUNCA por el nombre del tipo, cualificada por nspname igual a public; luego ALTER COLUMN TYPE varchar con USING a texto; y al final DROP TYPE IF EXISTS sin CASCADE. Sin CASCADE es deliberado: si algo depende todavia del tipo, la migracion debe fallar en vez de borrar en cascada.

Esta subtarea establece el patron para las otras cuatro. Ademas responde la open question de design.md: comprobar si drizzle-kit tolera una carpeta de migracion SIN snapshot.json, quitandolo, ejecutando pnpm db:check y restaurandolo, y anotar el resultado en design.md.

NO toques ningun aurora.yaml, ningun schema.ts ni ningun fichero generado: el modelo ya es correcto, lo que diverge es la base de datos. NO ejecutes DDL contra ninguna base de datos compartida; la aplica una persona al mergear.

Files to touch:
- backend/src/database/migrations/drizzle/
- openspec/changes/normalize-legacy-native-enums/design.md

Test command: pnpm --filter aurora-back test drizzle
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Existe la carpeta de migracion con migration.sql y snapshot.json, y el snapshot encadena con prevIds al id del snapshot anterior
- [ ] #2 El migration.sql convierte tools_key_value.type y tools_procedure.type con guarda por el tipo real de la columna, cualificada por public, y elimina ambos tipos con DROP TYPE IF EXISTS sin CASCADE
- [ ] #3 pnpm db:check termina con exit 0
- [ ] #4 pnpm --filter aurora-back test drizzle pasa en verde
- [ ] #5 design.md deja de listar como abierta la pregunta sobre si drizzle-kit tolera una carpeta sin snapshot.json
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
