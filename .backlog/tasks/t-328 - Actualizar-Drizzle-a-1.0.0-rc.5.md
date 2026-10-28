---
id: T-328
title: Actualizar Drizzle a 1.0.0-rc.5
status: In Progress
assignee: []
created_date: '2026-10-28T22:03:00Z'
updated_date: '2026-10-28T22:03:00Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:core-back
dependencies: []
references:
  - T-324
priority: medium
type: chore
ordinal: 200001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: core-back y backend usan drizzle-orm y drizzle-kit 1.0.0-rc.4. La rc.5 (2026-10-21) cambia las APIs internas que usa drizzle.criteria.ts y el comportamiento de rqb.

Evidencia: notas de la release v1.0.0-rc.5 (drizzle-team/drizzle-orm): relationsFilterToSQL y relationToSQL devuelven SQLChunk[]; undefined en un where de rqb lanza error; un filtro de relación vacío ya no genera EXISTS; nueva estrategia de rqb para Postgres; getSQL() sin cast codecs.

Hecho cuando: core-back y backend compilan y pasan sus tests con rc.5, cada breaking change está revisado contra el código y el banco de T-161 tiene una medida nueva, que es la línea base de T-324.

Test command: pnpm --filter @aurorajs.dev/core-back test

Files to touch:
- packages/core-back/
- backend/package.json
- backend/src/
- backend/.claude/skills/catalyst-schema-migrations/SKILL.md
- pnpm-lock.yaml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 drizzle-orm y drizzle-kit están en 1.0.0-rc.5 en packages/core-back y backend, y pnpm install --frozen-lockfile pasa
- [ ] #2 tsc de core-back y de backend termina sin errores
- [ ] #3 Los tests de core-back y de backend pasan
- [ ] #4 Cada breaking change de las notas de rc.5 está revisado contra el código, con el resultado anotado en la tarea (aplica o no aplica, y dónde)
- [ ] #5 El comportamiento del migrador citado como verificado en rc.4 (catalyst-schema-migrations y el README de migraciones) está verificado otra vez en rc.5
- [ ] #6 El banco de carga de T-161 mide la página por defecto y la página profunda con rc.5, y los p50/p95 están anotados en la tarea
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
