---
id: T-332
title: provision crea PostgreSQL 18 y Redis 8 en Coolify
status: In Progress
assignee: []
created_date: '2026-10-29T10:14:00Z'
updated_date: '2026-10-29T11:17:00Z'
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
Problema: `catalyst provision` crea PostgreSQL y Redis en Coolify sin indicar la imagen, así que las versiones son las que Coolify usa por defecto. No hay forma de alinear los entornos desplegados con desarrollo (decidido: `postgres:18-alpine` y `redis:8-alpine`).

Evidencia: `postgresBody` y `redisBody` (packages/cli/src/deploy/domain/coolify-desired-state.ts:55-90) no envían `image`. Medido el 2026-10-29 en el servidor de QA de tradichem: `postgres:16-alpine` (16.15), la imagen por defecto de Coolify. Desarrollo local ya corre PostgreSQL 18.6.

Hecho cuando: una base de datos PostgreSQL creada por `provision` usa `postgres:18-alpine` y un Redis creado por `provision` usa `redis:8-alpine`.

Fuera de alcance: un recurso que ya existe no se toca (provision solo lo lee, coolify-application.adapter.ts:296). La migración de la base de datos de QA es T-336.

Test command: pnpm --dir packages/cli test

Files to touch:
- packages/cli/src/deploy/domain/coolify-desired-state.ts
- packages/cli/test/deploy/coolify-desired-state.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 postgresBody incluye image: 'postgres:18-alpine' en el cuerpo de creación, cubierto por un test que falla si se quita
- [ ] #2 La base de datos que ya existe en un entorno no se modifica: el flujo de lectura de coolify-application.adapter.ts queda igual
- [ ] #3 redisBody incluye image: 'redis:8-alpine' en el cuerpo de creación, cubierto por un test que falla si se quita
- [ ] #4 Se comprueba en la documentación o el código de la API de Coolify que POST databases/postgresql y POST databases/redis aceptan el campo image, y la evidencia queda en las notas
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
