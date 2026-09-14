---
id: T-70
title: Inventariar los modos de fallo del proceso manual del tablero con su incidente
status: Queued
assignee: []
created_date: '2026-09-13 20:06'
updated_date: '2026-09-14 11:55'
labels:
  - 'tier:minor'
  - 'lane:frontier'
  - 'path:direct'
  - 'bc:harness'
milestone: m-7
dependencies: []
documentation:
  - .backlog/docs/doc-6 - PRD-—-Agente-supervisor-aurora-supervisor.md
priority: medium
type: spike
ordinal: 500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Problema: el supervisor heredará los modos de fallo del proceso manual actual (tableros que caducan, ramas fantasma que revierten un Done, Blocked reencoladas sin comprobar) si nadie los inventaría antes con su incidente.

Evidencia: PRD doc-6 §7 y §8 (riesgo 2). Incidentes en `.backlog/.dispatch/*/intento-N` y en los comentarios de las tareas que pasaron por Blocked.

Hecho cuando: el §7 del PRD lista cada modo de fallo con su incidente, su clasificación y su cobertura.

Modo: supervisada. Trabajo de análisis y escritura en un documento del tablero.

Test command: pnpm test:backlog

Files to touch:
- .backlog/docs/
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Cada modo de fallo cita una ruta de incidente (.backlog/.dispatch/<id>/intento-N o el comentario de una tarea Blocked); sin incidente no entra
- [ ] #2 Cada modo de fallo está clasificado como entorno, proceso o idoneidad
- [ ] #3 Cada modo de fallo indica su cobertura: mecanismo existente (con ruta) o pieza pendiente; una pieza pendiente solo pasa al tablero con su incidente
- [ ] #4 El inventario está en el §7 del PRD doc-6
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scoped tests pass with the command declared in the task
- [ ] #2 Prettier and barrels lint pass on the diff
- [ ] #3 Every acceptance criterion is checked with evidence
- [ ] #4 PR opened to main or to the parent branch
<!-- DOD:END -->
