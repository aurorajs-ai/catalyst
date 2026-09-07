---
id: AU-6
title: >-
  Normalizar los diez tipos ENUM nativos de Postgres heredados de Sequelize a
  varchar
status: Queued
assignee: []
created_date: '2026-09-07 19:54'
updated_date: '2026-09-07 20:21'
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
- [ ] #1 Existe un change OpenSpec con proposal, design, specs y tasks que enumera las diez columnas y su estrategia de conversion
- [ ] #2 Hay una subtarea por bounded context afectado, cada una con sus ficheros, su comando de test y sus criterios
- [ ] #3 Ninguna migration nueva depende de un tipo ENUM nativo y el drift check de esquema sigue en verde
- [ ] #4 El README de migraciones deja de describir los enums nativos como limitacion pendiente
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
