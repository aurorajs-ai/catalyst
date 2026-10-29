---
id: T-336
title: >-
  Migrar a PostgreSQL 18 la base de datos de QA de tradichem conservando los
  datos
status: In Progress
assignee: []
created_date: '2026-10-29T11:04:00Z'
updated_date: '2026-10-29T11:44:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:deploy
milestone: m-28
dependencies: []
references:
  - T-332
priority: medium
type: chore
ordinal: 207001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: la base de datos de QA de tradichem-pp-aurora corre PostgreSQL 16 y desarrollo ya usa la 18. Hay que pasarla a la 18 conservando sus datos; `provision` no lo hace, porque no modifica una base de datos que ya existe.

Evidencia: medido el 2026-10-29 por SSH en 194.164.160.215: un único contenedor `l1tk7mctt9kxptc0j8v51wdl`, imagen `postgres:16-alpine`, PostgreSQL 16.15 (imagen por defecto de Coolify, porque `provision` no envía ninguna). El local pasó de 14.10 a 18.6 con `pg_dumpall` + restauración y recuento de filas idéntico (631 tablas).

Hecho cuando: la base de datos de QA corre `postgres:18-alpine` con los mismos datos, y la aplicación de QA arranca y permite el login.

Sin código: tarea de operación sobre el servidor, siempre con una persona delante. El método (cambiar la imagen del recurso en Coolify o crear un recurso nuevo) se decide y se mide al empezar; en la 18 los datos viven en /var/lib/postgresql/18/docker, no en /var/lib/postgresql/data.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Hay un volcado completo de la base de datos de QA guardado fuera del servidor antes de cualquier cambio
- [ ] #2 La base de datos de QA corre postgres:18-alpine y version() devuelve PostgreSQL 18
- [ ] #3 El número de filas de cada tabla coincide antes y después de la migración
- [ ] #4 El backend de QA arranca, /api/health responde 200 y el login funciona
- [ ] #5 Una pasada de catalyst provision --env quality después de la migración informa de 0 cambios en la base de datos
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
