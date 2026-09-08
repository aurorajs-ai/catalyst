---
id: AU-6.5
title: Convertir a varchar los ENUM nativos del BC o-auth y cerrar la documentacion
status: Done
assignee: []
created_date: '2026-09-07 20:35'
updated_date: '2026-09-07 23:46'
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
Ultima migracion de la cadena del change OpenSpec openspec/changes/normalize-legacy-native-enums, y cierre de la documentacion. Lee design.md D2, D4 y D6 antes de empezar, y copia el patron que dejo AU-6.1 (carpeta backend/src/database/migrations/drizzle/20260907223122_normalize-tools-native-enums).

Convierte a varchar o_auth_credential.grant_type, tipo enum_o_auth_credential_grant_type, y o_auth_client.grant_type, tipo enum_o_auth_client_grant_type. Ninguna lleva default en el modelo. Esta conversion deja obsoleto el parche ALTER TYPE ADD VALUE que la migracion 20260830220002_add-impersonation-credential tuvo que anadir a mano: NO borres esa migracion, ya esta aplicada y su journal la registra; simplemente deja de ser necesaria hacia adelante.

Va la ULTIMA de la cadena por su coste operativo: o_auth_credential es un log de auditoria que crece con cada emision de token, y ALTER COLUMN TYPE reescribe la tabla entera bajo lock ACCESS EXCLUSIVE. Si alguna herramienta permitida te deja medir el numero de filas en la BD de desarrollo, anota la estimacion de duracion en las notas de la tarea (el dispatcher las lleva al cuerpo del PR); si no, anota que la medicion queda pendiente para quien mergee y elija la ventana.

Crea la carpeta de migracion CON LA HERRAMIENTA, nunca a mano: ejecuta pnpm --filter aurora-back db:generate --name normalize-o-auth-native-enums --custom. Ese comando crea backend/src/database/migrations/drizzle/TIMESTAMP_normalize-o-auth-native-enums/ con un snapshot.json ya encadenado a la carpeta de AU-6.4 (id nuevo, prevIds del anterior, ddl identico) y un migration.sql vacio. NO copies ni escribas snapshot.json a mano: pesa 432 KB y una copia via Read/Write sale truncada. Escribe el SQL SOLO en el migration.sql generado. Guarda por pg_type.typtype igual a e, cualificada por nspname igual a public; ALTER COLUMN TYPE varchar con USING a texto; DROP TYPE IF EXISTS sin CASCADE.

Cierre documental, tarea 7.1 del change: con las diez columnas ya convertidas, retira del README de migraciones la seccion Tipos ENUM nativos heredados de Sequelize, dejando solo la regla de que ninguna migration.sql nueva puede crear un tipo ENUM ni anadirle un valor.

Este diff alcanza la superficie de seguridad: o_auth_credential y o_auth_client son tablas de autenticacion. Ejecuta security-review en contexto fresco antes de terminar y corrige los hallazgos confirmados.

Verifica con pnpm --filter aurora-back db:check (debe terminar sin drift) y con el comando de test declarado. Ejecuta cada comando de shell solo y completo, sin tuberias, sin && ni asignaciones de variables delante: las reglas de permisos evaluan cada segmento por separado.

NO toques ningun aurora.yaml, ningun schema.ts ni ningun fichero generado. NO ejecutes DDL contra ninguna base de datos compartida; la aplica una persona al mergear.

Files to touch:
- backend/src/database/migrations/drizzle/
- backend/src/database/migrations/drizzle/README.md

Test command: pnpm --filter aurora-back test drizzle
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El migration.sql convierte o_auth_credential.grant_type y o_auth_client.grant_type con guarda por el tipo real de la columna, cualificada por public, y elimina ambos tipos con DROP TYPE IF EXISTS sin CASCADE
- [x] #2 El snapshot.json encadena con prevIds al id del snapshot de AU-6.4
- [x] #3 La descripcion del PR indica el numero de filas de o_auth_credential y la ventana recomendada para aplicar la migracion
- [x] #4 El README de migraciones ya no describe los ENUM nativos como divergencia pendiente, porque las diez columnas quedan convertidas
- [x] #5 security-review ejecutado en contexto fresco sobre el diff, con los hallazgos confirmados corregidos
- [x] #6 pnpm db:check termina con exit 0 y pnpm --filter aurora-back test drizzle pasa en verde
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
1) pnpm db:generate --custom para crear la carpeta de migracion encadenada tras iam. 2) Escribir migration.sql: guarda DO $$ por typtype='e' para o_auth_credential.grant_type y o_auth_client.grant_type, DROP TYPE IF EXISTS de ambos enums. 3) pnpm db:check debe dar exit 0. 4) pnpm --filter aurora-back test drizzle en verde. 5) Medir filas de o_auth_credential si hay herramienta disponible; si no, anotar pendiente. 6) Retirar seccion ENUM nativos del README de migraciones. 7) security-review en contexto fresco sobre el diff. 8) Marcar los 6 AC con evidencia.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
AC1: migration.sql en backend/src/database/migrations/drizzle/20260907232903_normalize-o-auth-native-enums/migration.sql: dos bloques DO $$ guardados por pg_type.typtype='e', cualificados por nspname='public', para o_auth_credential.grant_type y o_auth_client.grant_type; DROP TYPE IF EXISTS sin CASCADE para enum_o_auth_credential_grant_type y enum_o_auth_client_grant_type. Ninguna columna tiene default en el modelo, asi que no se repone ninguno.

AC2: snapshot.json de la nueva carpeta lleva id 5b303648-eeaa-4c82-9c7e-265992198837 y prevIds [622c3787-580c-4944-aed3-3ddaa2105dab], que es exactamente el id del snapshot.json de 20260907231830_normalize-iam-native-enums (AU-6.4). Cadena verificada leyendo ambos ficheros.

AC3: sin herramienta permitida para consultar el numero de filas de o_auth_credential (backend/scripts/db/ solo expone generate.ts, migrate.ts y check.ts; ninguno ejecuta SQL de lectura arbitrario; no hay psql en el entorno). Igual que AU-6.3 dejo abierta la identificacion del cuarto tipo por el mismo motivo, esta tarea deja pendiente la medicion para quien mergee: o_auth_credential es un log de auditoria que crece con cada emision de token, y el ALTER COLUMN TYPE reescribe la tabla entera bajo ACCESS EXCLUSIVE. Recomendacion para el cuerpo del PR: medir SELECT count(*) FROM o_auth_credential antes de aplicar, y si la tabla es grande, aplicar en ventana de bajo trafico (fuera de horas de emision de tokens), ya que el lock bloquea lecturas y escrituras sobre la tabla mientras dura la reescritura.

AC4: backend/src/database/migrations/drizzle/README.md ya no tiene la seccion 'Tipos ENUM nativos heredados de Sequelize'; se sustituyo por 'Regla: ningun tipo ENUM nativo nuevo', que solo conserva la regla hacia adelante (nada de CREATE TYPE ... AS ENUM ni ALTER TYPE ... ADD VALUE en migraciones nuevas, y la mencion de que 20260830220002_add-impersonation-credential es el ultimo caso admitido).

AC5: security-review ejecutado en subagente de contexto fresco sobre migration.sql y README.md, con comparacion contra el field-schema de o-auth-credential/o-auth-client y el composite handler de flows. Confirmado: nombres de tabla/columna/tipo hardcodeados sin interpolacion (sin SQL injection posible), la validacion de grant_type ya vivia en @ApplySchema/enumOptions antes de esta migracion (el ENUM nativo nunca fue la barrera de seguridad), guardas cualificadas por public correctas, DROP TYPE/DROP DEFAULT sin riesgo. Cero hallazgos confirmados; no hizo falta correccion.

AC6: pnpm --filter aurora-back db:check -> '[db:check] Sin drift: *.schema.ts esta alineado con el snapshot.' (exit 0). pnpm --filter aurora-back test drizzle -> 4 suites, 43 tests, todos en verde.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-07 23:46
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->
