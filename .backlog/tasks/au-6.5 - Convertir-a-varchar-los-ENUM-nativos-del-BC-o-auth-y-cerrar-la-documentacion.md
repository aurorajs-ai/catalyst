---
id: AU-6.5
title: Convertir a varchar los ENUM nativos del BC o-auth y cerrar la documentacion
status: To Do
assignee: []
created_date: '2026-09-07 20:35'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:o-auth'
dependencies:
  - AU-6.4
parent_task_id: AU-6
priority: medium
type: chore
ordinal: 11000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Ultima migracion de la cadena del change OpenSpec openspec/changes/normalize-legacy-native-enums, y cierre de la documentacion. Lee design.md D2, D4 y D6 antes de empezar.

Convierte a varchar o_auth_credential.grant_type, tipo enum_o_auth_credential_grant_type, y o_auth_client.grant_type, tipo enum_o_auth_client_grant_type. Ninguna lleva default en el modelo. Esta conversion deja obsoleto el parche ALTER TYPE ADD VALUE que la migracion 20260830220002_add-impersonation-credential tuvo que anadir a mano: NO borres esa migracion, ya esta aplicada y su journal la registra; simplemente deja de ser necesaria hacia adelante.

Va la ULTIMA de la cadena por su coste operativo: o_auth_credential es un log de auditoria que crece con cada emision de token, y ALTER COLUMN TYPE reescribe la tabla entera bajo lock ACCESS EXCLUSIVE. Mide el numero de filas en la BD de desarrollo y anota la estimacion de duracion en el PR, para que quien mergee elija la ventana.

Crea la carpeta backend/src/database/migrations/drizzle/TIMESTAMP_normalize-o-auth-native-enums/ con migration.sql y snapshot.json copiado del de AU-6.4, con id nuevo y prevIds encadenado. Guarda por pg_type.typtype igual a e, cualificada por nspname igual a public; ALTER COLUMN TYPE varchar con USING a texto; DROP TYPE IF EXISTS sin CASCADE.

Cierre documental, tarea 7.1 del change: con las diez columnas ya convertidas, retira del README de migraciones la seccion Tipos ENUM nativos heredados de Sequelize, dejando solo la regla de que ninguna migration.sql nueva puede crear un tipo ENUM ni anadirle un valor.

Este diff alcanza la superficie de seguridad: o_auth_credential y o_auth_client son tablas de autenticacion. Ejecuta security-review en contexto fresco antes de terminar y corrige los hallazgos confirmados.

NO toques ningun aurora.yaml, ningun schema.ts ni ningun fichero generado. NO ejecutes DDL contra ninguna base de datos compartida; la aplica una persona al mergear.

Files to touch:
- backend/src/database/migrations/drizzle/
- backend/src/database/migrations/drizzle/README.md

Test command: pnpm --filter aurora-back test drizzle
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 El migration.sql convierte o_auth_credential.grant_type y o_auth_client.grant_type con guarda por el tipo real de la columna, cualificada por public, y elimina ambos tipos con DROP TYPE IF EXISTS sin CASCADE
- [ ] #2 El snapshot.json encadena con prevIds al id del snapshot de AU-6.4
- [ ] #3 La descripcion del PR indica el numero de filas de o_auth_credential y la ventana recomendada para aplicar la migracion
- [ ] #4 El README de migraciones ya no describe los ENUM nativos como divergencia pendiente, porque las diez columnas quedan convertidas
- [ ] #5 security-review ejecutado en contexto fresco sobre el diff, con los hallazgos confirmados corregidos
- [ ] #6 pnpm db:check termina con exit 0 y pnpm --filter aurora-back test drizzle pasa en verde
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
