---
id: T-75
title: El scope check bloquea toda tarea que construya el CLI
status: Queued
assignee: []
created_date: '2026-09-13 22:57'
updated_date: '2026-09-13 22:58'
labels:
  - 'tier:medium'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-0
dependencies: []
references:
  - T-73
  - T-49
priority: high
type: bug
ordinal: 71000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: cualquier tarea despachada que ejecute `pnpm cli:build` falla el scope check y acaba en `Blocked`, aunque su diff real sea correcto. El build escribe `packages/cli/dist/templates/`, que es una COPIA del andamiaje del propio repo; `matchesAnyPathPattern` (scripts/backlog/guards.ts:283-286) compara por subcadena, así que `packages/cli/dist/templates/monorepo/package.json` casa con el patrón duro `package.json`, y lo mismo ocurre con `.claude/hooks/`, `.claude/scripts/`, `.husky/`, `.backlog/` y `scripts/harness-rules/` dentro de ese árbol, más `CLAUDE.md` por nombre de fichero.

Evidencia: T-73 (`.backlog/.dispatch/T-73/intento-1/run.log`). El worker terminó `status: completed`, con los 6 criterios marcados, 1930 tests en verde y una revisión en contexto limpio APPROVED; el cierre lo bloqueó con `scope-check-failed` listando ~55 ficheros, todos bajo `packages/cli/dist/templates/`. La tarea ORDENA ese build en su propia descripción, así que la orden y el guardián se contradicen. Regresión introducida por T-49 (commit e60c0ee31, 2026-09-10), que añadió `IGNORED_SCAN_PATHS = ['packages/cli/dist']` en scripts/backlog/close.ts:368: T-39 (09-09) y T-51 (09-10) cerraron antes y no la vieron; T-73 (09-13) es la primera regeneración posterior. Verifica estas cifras y estas líneas antes de tocar nada; no las des por buenas.

El agujero que T-49 cerró era «ficheros gitignorados que el worker escribe Y EJECUTA». `packages/cli/dist/templates/` no se ejecuta nunca dentro del slot: son plantillas inertes que solo se leen al andamiar un proyecto nuevo. Lo que sí se ejecuta en el slot es el resto de `packages/cli/dist/` (la tarea lanza `node packages/cli/bin/run.js`), y esa vigilancia NO se toca. Decide tú si el arreglo va en la recogida (`collectChangedFiles`) o en la clasificación (`classifyChangedPaths`), y razona la elección en el cuerpo de la PR.

Hecho cuando: una tarea que ejecuta `pnpm cli:build` pasa el scope check, y un fichero escrito bajo `packages/cli/dist/` fuera de `templates/` sigue apareciendo.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/close.ts
- scripts/backlog/close.test.ts
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Un fichero bajo packages/cli/dist/templates/ deja de contar como ruta prohibida en el scope check, en ambos carriles
- [ ] #2 El resto de packages/cli/dist/ sigue vigilado: un fichero escrito ahi fuera de templates/ sigue siendo recogido por collectChangedFiles, de modo que T-49 no queda revertida
- [ ] #3 Existe un test en close.test.ts que falla con el codigo actual y pasa con el arreglo, usando rutas reales del incidente de T-73 (packages/cli/dist/templates/monorepo/package.json y packages/cli/dist/templates/monorepo/CLAUDE.md)
- [ ] #4 La lista dura sigue bloqueando el package.json real del repo y el de cualquier workspace, y sigue bloqueando cualquier CLAUDE.md fuera de packages/cli/dist/templates/
- [ ] #5 pnpm test:backlog pasa en verde
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
