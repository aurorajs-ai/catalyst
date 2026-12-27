---
id: T-535
title: Leer el tablero en JSON para que el dispatcher funcione con Backlog.md 2.1.0
status: In Progress
assignee:
  - '@carlos'
created_date: '2026-12-27T22:42:21Z'
updated_date: '2026-12-27T22:58:30Z'
labels:
  - tier:medium
  - lane:frontier
  - path:direct
  - mode:supervised
  - bc:harness
dependencies: []
priority: high
type: enhancement
ordinal: 407001
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: Backlog.md 2.x cambia el texto de `task view --plain` y pagina `task list --plain` a 50 tareas. El dispatcher lee ese texto, así que con la 2.1.0 no despacha ni cierra nada.
Evidencia: ensayo del 2026-12-27 con copias de los tableros: en 81 de 81 tareas el estado sale `Unknown`, y `task list` muestra 50 de 392.
Hecho cuando: el dispatcher lee `--json` (esquema 3) y obtiene de cada tarea lo mismo que leía con la 1.57.4.

Test command: pnpm test:backlog

Files to touch:
- scripts/backlog/
- packages/cli/src/templates/monorepo/scripts/backlog/
- packages/cli/src/templates/monorepo/.github/workflows/
- .github/workflows/backlog-graph.yml
- .github/workflows/scaffold-build-check.yml
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 El dispatcher lee cada tarea y la lista completa con --json y rechaza un esquema distinto del 3
- [x] #2 Con los tableros reales, los datos leídos con la 2.1.0 coinciden con los de la 1.57.4
- [x] #3 Una tarea con el PR fusionado pasa a Done aunque queden casillas sin marcar
- [x] #4 Los workflows y la copia de las plantillas del CLI usan Backlog.md 2.1.0
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Evidencia (2026-12-27, rama task/T-535):
- #1: `parseCliJson` en `task-view.ts` exige `schemaVersion` 3; tests en `task-view.test.ts` y `dispatch.test.ts`.
- #2: 410 de 410 tareas de tres tableros reales coinciden con la lectura de la 1.57.4 en todos los campos y el grafo generado es idéntico.
- #3: `setStatus` añade `--force` solo con `Done`; pasada real del dispatcher con la 2.1.0 en un tablero de prueba.
- #4: `backlog-graph.yml` y `scaffold-build-check.yml` fijan la 2.1.0; copia regenerada con `publish.mjs`.

La fusión y la instalación de Backlog.md 2.1.0 deben ir juntas: con la 1.57.4 este código no despacha nada. La migración del tablero actualiza el bloque de Backlog.md en `CLAUDE.md`.
<!-- SECTION:NOTES:END -->
