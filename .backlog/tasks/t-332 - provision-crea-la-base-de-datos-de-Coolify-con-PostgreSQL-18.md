---
id: T-332
title: provision crea PostgreSQL 18 y Redis 8 en Coolify
status: Done
assignee: []
created_date: '2026-10-29T10:14:00Z'
updated_date: '2026-10-29T11:51:00Z'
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
- [x] #1 postgresBody incluye image: 'postgres:18-alpine' en el cuerpo de creación, cubierto por un test que falla si se quita
- [x] #2 La base de datos que ya existe en un entorno no se modifica: el flujo de lectura de coolify-application.adapter.ts queda igual
- [x] #3 redisBody incluye image: 'redis:8-alpine' en el cuerpo de creación, cubierto por un test que falla si se quita
- [x] #4 Se comprueba en la documentación o el código de la API de Coolify que POST databases/postgresql y POST databases/redis aceptan el campo image, y la evidencia queda en las notas
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Scoped tests pass with the command declared in the task
- [x] #2 Prettier and barrels lint pass on the diff
- [x] #3 Every acceptance criterion is checked with evidence
- [x] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia (2026-10-29):
- AC1/AC3: coolify-desired-state.ts envía image POSTGRES_IMAGE ('postgres:18-alpine') en postgresBody y REDIS_IMAGE ('redis:8-alpine') en redisBody. Los tests de coolify-desired-state.test.ts usan deep.equal con image; fallaron (2 failing) antes de la implementación y pasan después.
- AC2: coolify-application.adapter.ts no cambia. postgresBody/redisBody solo se usan en la rama POST (uuid === undefined); un recurso existente solo se lee (GET databases/{uuid}). coolify-diff.ts no compara los cuerpos de base de datos. Confirmado por el juez ciego (judgment-day, 0 hallazgos).
- AC4: Coolify v4.4.6 (la versión fijada en aurora.yaml), app/Http/Controllers/Api/DatabasesController.php: 'image' está en $allowedFields de las ramas POSTGRESQL y REDIS, que llaman a create_standalone_postgresql/redis con $request->only($allowedFields); regla de validación 'image' => 'string'. 'image' está en $fillable de StandalonePostgresql y StandaloneRedis. bootstrap/helpers/databases.php: la imagen por defecto es 'postgres:16-alpine' y fill() se aplica después, así que la del request la sustituye.
- Volumen de PG18: StandalonePostgresql::booted (v4.4.6) monta '/var/lib/postgresql' cuando la versión mayor de la imagen es >= 18 y '/var/lib/postgresql/data' en otro caso, así que el entrypoint de postgres:18 no encuentra el montaje antiguo.
- DoD: pnpm --dir packages/cli test → 4983 passing, lint 0 errores; ESLint (con Prettier) limpio en los dos ficheros. hr:lint-barrels: 30 hallazgos preexistentes, todos en backend/, ninguno en el diff.

PR: https://github.com/avvale/aurora-catalyst/pull/572

## Registro de ejecución

- **Modo:** supervisada — sesión interactiva abierta con /task T-332
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 0 — tipo: ninguna
- **Fallos de entorno:** ninguno
- **Tiempo de ciclo:** desconocido
- **Fuente:** PR #572
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-10-29T11:51:00Z

---

PR mergeado: tarea completada.

---
<!-- COMMENTS:END -->
