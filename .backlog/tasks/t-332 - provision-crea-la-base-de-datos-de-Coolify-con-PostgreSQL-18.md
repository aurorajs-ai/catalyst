---
id: T-332
title: provision crea la base de datos de Coolify con PostgreSQL 18
status: To Do
assignee: []
created_date: '2026-10-29T10:14:00Z'
updated_date: '2026-10-29T10:16:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:headless
  - bc:cli
milestone: m-28
dependencies: []
priority: medium
type: enhancement
ordinal: 204001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: `catalyst provision` crea la base de datos de Coolify sin indicar la imagen, así que la versión de PostgreSQL es la que Coolify usa por defecto. No hay forma de alinear los entornos desplegados con la versión de desarrollo (decidido: PostgreSQL 18).

Evidencia: `postgresBody` (packages/cli/src/deploy/domain/coolify-desired-state.ts:65) envía solo nombre, base de datos, usuario y contraseña. Desarrollo local corre `postgres:14.10-alpine`, que pierde soporte en noviembre de 2026.

Hecho cuando: una base de datos creada por `provision` usa la imagen `postgres:18-alpine`.

Fuera de alcance: una base de datos que ya existe no se toca (provision solo la lee, coolify-application.adapter.ts:296). Migrar la de QA es un paso manual de volcado y restauración.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/deploy/domain/coolify-desired-state.ts
- packages/cli/test/deploy/coolify-desired-state.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 postgresBody incluye image: 'postgres:18-alpine' en el cuerpo de creación, cubierto por un test que falla si se quita
- [ ] #2 Se comprueba en la documentación o el código de la API de Coolify que POST databases/postgresql acepta el campo image, y la evidencia queda en las notas
- [ ] #3 La base de datos que ya existe en un entorno no se modifica: el flujo de lectura de coolify-application.adapter.ts queda igual
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
