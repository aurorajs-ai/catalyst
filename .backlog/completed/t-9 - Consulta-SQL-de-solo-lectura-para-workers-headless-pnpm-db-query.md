---
id: T-9
title: 'Consulta SQL de solo lectura para workers headless (pnpm db:query)'
status: Done
assignee: []
created_date: '2026-09-08 10:31'
updated_date: '2026-09-14 11:10'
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
ordinal: 3500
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
- [x] #1 pnpm db:query rechaza toda sentencia que no empiece por SELECT o WITH y cualquier punto y coma intermedio
- [x] #2 La consulta corre en una transaccion READ ONLY y devuelve texto tabulado o JSON
- [x] #3 El carril frontera concede el comando como par glob y el skill de migraciones lo documenta como via de descubrimiento
- [x] #4 El skill documenta db:query como via de catalogo y recuentos, y prohibe pegar filas de datos en notas de tarea, comentarios o cuerpo de PR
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
1) backend/scripts/db/query.ts: nuevo script standalone (patron de migrate.ts: loadEnvFile propio + pg.Pool), con funciones puras exportadas validateReadOnlyQuery/formatAsTable/formatAsJson para TDD sin BD real; ejecuta BEGIN TRANSACTION READ ONLY / COMMIT / ROLLBACK con pool.connect(). 2) backend/scripts/db/query.spec.ts primero (rojo), con tests de validacion (SELECT/WITH ok, INSERT/UPDATE rechazado, punto y coma intermedio rechazado, un ; final tolerado), formato tabla/JSON, y pg mockeado para BEGIN/COMMIT/ROLLBACK. 3) backend/package.json: script db:query + jest.roots ampliado a scripts/ para que el test command descubra el spec. 4) package.json raiz: proxy db:query igual que db:generate/db:check (no listado en Files to touch pero necesario para que pnpm db:query funcione, mismo patron declarativo ya existente). 5) scripts/backlog/lanes/frontier.settings.json: par glob Bash(pnpm --filter * db:query) / Bash(pnpm --filter * db:query *) junto a db:check. 6) catalyst-schema-migrations/SKILL.md: fila db:query en la tabla de Scripts, ejemplo en Commands, y subseccion de descubrimiento citando la consulta D5 real (catalogo pg_type/pg_attribute) de openspec/changes/archive/2026-09-08-normalize-legacy-native-enums/design.md, el caso real que motiva la tarea (T-6.3). Gate de seguridad: /security-review obligatorio (superficie de raw queries). Gate de calidad: /code-review con checklist de conformidad (medium + direct).
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Registro de ejecución

- **Modo:** headless — lane:frontier
- **Resultado del intento 1:** Done
- **Rondas de corrección:** 1 — revisor: code-review
- **Arreglos posteriores al merge:** ninguno conocido al cierre
- **Intervenciones humanas:** 1 — tipo: otra
- **Fallos de entorno:** desconocido
- **Tiempo de ciclo:** desconocido
- **Fuente:** .backlog/.dispatch/T-9/intento-1
<!-- SECTION:NOTES:END -->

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

created: 2026-09-10 22:25
---
PR mergeado: tarea completada.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
`pnpm db:query "<SQL>"` (`--json` opcional) ejecuta UNA sentencia de solo lectura. PR #144, rama `task/T-9`.

Read-only descansa en tres capas, y la PRIMERA es el control:

1. **El rol que conecta.** `DATABASE_QUERY_USER` / `DATABASE_QUERY_PASSWORD` propias, sin fallback a `DATABASE_USER`: si faltan, falla cerrado. Después SONDEA la conexión viva y aborta si el rol resulta ser superusuario o miembro de un rol de ficheros del servidor.
2. **`validateReadOnlyQuery()`**, antes de abrir conexión: una sola sentencia `SELECT`/`WITH`, sin `;` intermedio, y sin funciones que alcancen el sistema de ficheros u otro host (`DENIED_SQL_FUNCTIONS`, 15 nombres). Incompleta por construcción: segunda línea, no el arreglo.
3. **`BEGIN TRANSACTION READ ONLY`**, en ejecución: Postgres rechaza cualquier plan que modifique datos, a cualquier profundidad. Para ESCRITURAS, no lecturas.

**Por qué existe la capa 1.** `/security-review` en contexto fresco encontró un ALTO medido: `aurora-user` era superusuario, así que `SELECT pg_read_file('...')` atravesaba las dos capas originales. El comentario del código y el skill afirmaban lo contrario. Medido tras el arreglo con la propia herramienta: rol `catalyst_readonly`, `is_superuser = off`, `EXECUTE` sobre `pg_read_file` = `false`, membresía en roles de ficheros = `false`, 74 tablas de `public` legibles.

**Evidencia por criterio de aceptación**

- AC1 — `query.ts` valida antes de conectar; verificado en vivo: `DROP TABLE foo` sale con código 1 y razón explícita.
- AC2 — `BEGIN TRANSACTION READ ONLY` / `COMMIT`; `formatAsTable` y `formatAsJson`; `--json` medido a través de los dos saltos de `pnpm`.
- AC3 — `scripts/backlog/lanes/frontier.settings.json`: par glob `--filter` MÁS par glob de la forma raíz, que es la que enseña el skill (sin ese segundo par el worker headless ejecutaría un comando denegado). `SKILL.md` documenta la vía con la consulta D5 real citada literalmente.
- AC4 — El skill enruta catálogo y recuentos, y prohíbe pegar filas en notas, comentarios, mensajes de commit y cuerpo de PR, nombrando el mecanismo (`composePrBody` empalma sin redactar). Documenta además que `db:query` lee columnas CRUDAS, saltándose el enmascarado de `@Format` (`BR-IAM-USER-001`, `BR-IAM-USER-002`) — el rol de solo lectura no arregla eso: conserva `SELECT`.

**Puertas**: 44 tests en `scripts/db`, 1093 en `test:backlog`, 219 en `test:packager`, Prettier y `tsc --noEmit` limpios. `/code-review` alto con lista de conformidad: 11 hallazgos, todos corregidos — dos dejaban CI en rojo (el test del carril sin actualizar y el espejo del generador sin regenerar).

**Paso de operador por entorno**: crear el rol y añadir las dos variables. El `CREATE ROLE` vive en el skill, ya con el esquema `drizzle` del diario y la forma `FOR ROLE` de `ALTER DEFAULT PRIVILEGES`; ambos faltaban en el primer borrador y ambos se verificaron contra una base viva.

**Aplazado, no construido**: (a) la plantilla del generador no declara las dos variables, así que un proyecto nuevo fallaría cerrado hasta que alguien las añada — es un cambio del contrato de generación; (b) `db:check`, `db:generate` y `db:migrate` arrastran el mismo desajuste forma-raíz vs `--filter` en el carril, preexistente.
<!-- SECTION:FINAL_SUMMARY:END -->
