---
id: AU-9
title: 'Consulta SQL de solo lectura para workers headless (pnpm db:query)'
status: To Do
assignee: []
created_date: '2026-09-08 10:31'
updated_date: '2026-09-09 09:22'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:database'
milestone: m-0
dependencies: []
references:
  - AU-1
  - AU-6.3
  - AU-6.5
priority: medium
type: enhancement
ordinal: 14000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Un worker headless no tiene forma de hacer una consulta de solo lectura al catalogo de Postgres: no hay psql en el entorno y backend/scripts/db/ solo expone generate.ts, migrate.ts y check.ts. En AU-6.3 el worker no pudo identificar el cuarto tipo enum_sap_integration_* y en AU-6.5 no pudo medir las filas de o_auth_credential; en ambos casos lo dejo anotado con honestidad y una persona ejecuto la consulta desde el checkout principal.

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
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
