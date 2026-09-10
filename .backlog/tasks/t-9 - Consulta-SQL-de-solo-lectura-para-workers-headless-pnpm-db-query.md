---
id: T-9
title: 'Consulta SQL de solo lectura para workers headless (pnpm db:query)'
status: In Progress
assignee: []
created_date: '2026-09-08 10:31'
updated_date: '2026-09-10 20:58'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:database'
milestone: m-0
dependencies: []
references:
  - T-1
  - T-6.3
  - T-6.5
priority: medium
type: enhancement
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Un worker headless no tiene forma de hacer una consulta de solo lectura al catalogo de Postgres: no hay psql en el entorno y backend/scripts/db/ solo expone generate.ts, migrate.ts y check.ts. En T-6.3 el worker no pudo identificar el cuarto tipo enum_sap_integration_* y en T-6.5 no pudo medir las filas de o_auth_credential; en ambos casos lo dejo anotado con honestidad y una persona ejecuto la consulta desde el checkout principal.

Objetivo: un script backend/scripts/db/query.ts (nombre orientativo) expuesto como pnpm db:query que ejecute una consulta SQL de SOLO LECTURA contra la base de datos configurada por las variables DATABASE_* de backend/.env, con estas garantias: rechaza cualquier sentencia que no empiece por SELECT o WITH y cualquier punto y coma intermedio; ejecuta dentro de una transaccion READ ONLY; imprime el resultado en texto plano tabulado (y JSON con --json). Anadir su regla de permiso al carril frontera (par glob, nunca * con :*) y documentarlo en el skill catalyst-schema-migrations como la via de descubrimiento (consulta D5 de normalize-legacy-native-enums como ejemplo).

Test command: pnpm --filter aurora-back test scripts/db

Files to touch:
- backend/scripts/db/
- backend/package.json
- backend/.claude/skills/catalyst-schema-migrations/SKILL.md
- scripts/backlog/lanes/frontier.settings.json
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 pnpm db:query rechaza toda sentencia que no empiece por SELECT o WITH y cualquier punto y coma intermedio
- [ ] #2 La consulta corre en una transaccion READ ONLY y devuelve texto tabulado o JSON
- [ ] #3 El carril frontera concede el comando como par glob y el skill de migraciones lo documenta como via de descubrimiento
- [ ] #4 El skill documenta db:query como via de catalogo y recuentos, y prohibe pegar filas de datos en notas de tarea, comentarios o cuerpo de PR
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1) backend/scripts/db/query.ts: nuevo script standalone (patron de migrate.ts: loadEnvFile propio + pg.Pool), con funciones puras exportadas validateReadOnlyQuery/formatAsTable/formatAsJson para TDD sin BD real; ejecuta BEGIN TRANSACTION READ ONLY / COMMIT / ROLLBACK con pool.connect(). 2) backend/scripts/db/query.spec.ts primero (rojo), con tests de validacion (SELECT/WITH ok, INSERT/UPDATE rechazado, punto y coma intermedio rechazado, un ; final tolerado), formato tabla/JSON, y pg mockeado para BEGIN/COMMIT/ROLLBACK. 3) backend/package.json: script db:query + jest.roots ampliado a scripts/ para que el test command descubra el spec. 4) package.json raiz: proxy db:query igual que db:generate/db:check (no listado en Files to touch pero necesario para que pnpm db:query funcione, mismo patron declarativo ya existente). 5) scripts/backlog/lanes/frontier.settings.json: par glob Bash(pnpm --filter * db:query) / Bash(pnpm --filter * db:query *) junto a db:check. 6) catalyst-schema-migrations/SKILL.md: fila db:query en la tabla de Scripts, ejemplo en Commands, y subseccion de descubrimiento citando la consulta D5 real (catalogo pg_type/pg_attribute) de openspec/changes/archive/2026-09-08-normalize-legacy-native-enums/design.md, el caso real que motiva la tarea (T-6.3). Gate de seguridad: /security-review obligatorio (superficie de raw queries). Gate de calidad: /code-review con checklist de conformidad (medium + direct).
<!-- SECTION:PLAN:END -->

## Comments

<!-- COMMENTS:BEGIN -->
created: 2026-09-09 14:45
---
scope-check-failed
Ficheros fuera del alcance declarado: scripts/backlog/lanes/frontier.settings.json
Rama: task/T-9
Log: .backlog/.dispatch/T-9/intento-1/run.log
Corrige el motivo y mueve la tarea a Queued para reintentar en la misma rama.
---

created: 2026-09-10 20:50
---
Bloqueo resuelto en parte por T-31 (2a1f9bfae, 2026-09-10): scripts/backlog/ paso de la lista unica FORBIDDEN_PATHS a la lista blanda, asi que scripts/backlog/lanes/frontier.settings.json ya no falla el scope check (se admite y marca la PR harness-review). Pero la tarea SIGUE sin ser despachable, por dos guardianes nuevos: 1c bloquea la declaracion de backend/package.json (patron package.json de la lista dura) y 1d bloquea backend/.claude/skills/catalyst-schema-migrations/SKILL.md (segmento .claude). Los dos ficheros son necesarios: sin el script db:query y sin jest.roots ampliado en backend/package.json, el propio Test command de la tarea no encuentra el spec. Por eso va a To Do y no a Queued: se trabaja en sesion interactiva. El intento 1 dejo backend/scripts/db/query.ts y query.spec.ts ya escritos en origin/task/T-9 (86e7b5f); partir de ahi. Anadido el AC #4: la fuga no la crea el acceso a la base de datos, la crea copiar filas a un sitio publico, porque close.ts:712 empalma las Implementation Notes del worker literales en el cuerpo de una PR publica.
---
<!-- COMMENTS:END -->
