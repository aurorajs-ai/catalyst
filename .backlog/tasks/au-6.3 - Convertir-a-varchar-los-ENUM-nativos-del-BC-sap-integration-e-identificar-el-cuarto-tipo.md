---
id: AU-6.3
title: >-
  Convertir a varchar los ENUM nativos del BC sap-integration e identificar el
  cuarto tipo
status: To Do
assignee: []
created_date: '2026-09-07 20:34'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:sap-integration'
dependencies:
  - AU-6.2
parent_task_id: AU-6
priority: medium
type: chore
ordinal: 9000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Tercera migracion de la cadena del change OpenSpec openspec/changes/normalize-legacy-native-enums. Lee design.md D2, D4 y D5 antes de empezar, y copia el patron que dejo AU-6.1.

Esta subtarea tiene un paso de DESCUBRIMIENTO propio y es la razon de que sea lane:frontier. La descripcion de AU-6 cuenta cuatro tipos enum_sap_integration en la base de datos, pero el BC solo declara TRES columnas de tipo enum en sus aurora.yaml. El cuarto tipo solo se resuelve consultando el catalogo de Postgres. Empieza por ahi, en modo LECTURA, con la consulta que design.md D5 deja escrita. Dos desenlaces posibles, los dos ya cubiertos por D4: el cuarto tipo respalda una columna viva, y entonces se le anade su bloque de conversion; o es huerfano porque su columna o su tabla desaparecieron en una iteracion anterior del BC, y entonces basta su DROP TYPE IF EXISTS. Anota el resultado en el inventario de design.md.

Columnas conocidas: sap_integration_sap_event_log.status, tipo enum_sap_integration_sap_event_log_status, UNICA columna del inventario con default en el modelo, el literal RECEIVED. Hay que quitar el default antes del cambio de tipo y reponerlo despues como literal varchar. Ademas sap_integration_sap_sync_error.source y sap_integration_sap_sync_error.stage.

Crea la carpeta backend/src/database/migrations/drizzle/TIMESTAMP_normalize-sap-integration-native-enums/ con migration.sql y snapshot.json copiado del de AU-6.2, con id nuevo y prevIds encadenado. Guarda por pg_type.typtype igual a e, cualificada por nspname igual a public; ALTER COLUMN TYPE varchar con USING a texto; DROP TYPE IF EXISTS sin CASCADE.

NO toques ningun aurora.yaml, ningun schema.ts ni ningun fichero generado. NO ejecutes DDL contra ninguna base de datos compartida: la consulta de descubrimiento es de solo lectura, y la aplicacion de la migracion la hace una persona al mergear.

Files to touch:
- backend/src/database/migrations/drizzle/
- openspec/changes/normalize-legacy-native-enums/design.md

Test command: pnpm --filter aurora-back test drizzle
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 La consulta de catalogo de design.md D5 se ha ejecutado y el cuarto tipo enum_sap_integration esta identificado, con su tabla y su columna, o declarado huerfano
- [ ] #2 El inventario de columnas de design.md queda completo, sin ninguna celda pendiente de descubrir
- [ ] #3 El migration.sql convierte sap_integration_sap_event_log.status reponiendo su default RECEIVED, sap_integration_sap_sync_error.source y sap_integration_sap_sync_error.stage, mas la columna del cuarto tipo si existe
- [ ] #4 Cada tipo ENUM del BC se elimina con DROP TYPE IF EXISTS sin CASCADE, incluido el cuarto aunque sea huerfano
- [ ] #5 pnpm db:check termina con exit 0 y pnpm --filter aurora-back test drizzle pasa en verde
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
